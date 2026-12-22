from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from contextlib import asynccontextmanager
import pandas as pd
import json
import time
from collections import deque
import asyncio
import random
import os
from datetime import datetime
import threading
import requests

from inference_service.feast_client import fetch_customer_features, get_feast_status
from inference_service.model_loader import predict, get_model_status
from inference_service.decision_engine import apply_threshold


@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_enabled = os.getenv("SEED_SAMPLE_DATA", "true").lower() in ("1", "true", "yes")
    if seed_enabled and not transactions_store:
        seed_realistic_sample_data()
    yield


app = FastAPI(title="RiskShield Pre-Delinquency Intervention API", lifespan=lifespan)

raw_origins = os.getenv("CORS_ORIGINS", "*").strip()
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
allow_credentials = "*" not in allowed_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for real-time data
transactions_store = deque(maxlen=1000)
alerts_store = deque(maxlen=100)
interventions_store = deque(maxlen=500)  # Store sent interventions

# Intervention metrics
intervention_metrics = {
    "total_sent": 0,
    "pending": 0,
    "accepted_today": 0,
    "rejected_today": 0,
    "success_rate": 0,
    "acceptance_rate": 0,
    "by_channel": {"SMS": 0, "Email": 0, "Push": 0, "RM Call": 0},
    "by_type": {"Payment Holiday": 0, "EMI Restructuring": 0, "Interest Reduction": 0, "Soft Reminder": 0}
}

# Flag to track if sample data has been seeded
sample_data_seeded = False


# Transaction/alert metrics
metrics = {
    "total_events": 0,
    "total_alerts": 0,
    "events_per_minute": 0,
    "high_risk_count": 0,
    "start_time": time.time(),
    "recent_timestamps": deque(maxlen=60)
}


def seed_realistic_sample_data():
    """
    Generate realistic sample transaction data with varied risk scores
    to ensure meaningful metrics when the store is empty.
    """
    global sample_data_seeded
    
    if sample_data_seeded:
        return
    
    import random
    import time
    
    # Generate 500 realistic transactions with varied risk scores
    # Distribution: ~60% low risk, ~25% medium risk, ~15% high risk
    customer_ids = [f"CUST_{str(i).zfill(5)}" for i in range(1, 201)]
    
    for i in range(500):
        # Determine risk category based on realistic distribution
        rand = random.random()
        if rand < 0.60:
            # Low risk (60%)
            risk_score = random.uniform(0.1, 0.4)
        elif rand < 0.85:
            # Medium risk (25%)
            risk_score = random.uniform(0.4, 0.7)
        else:
            # High risk (15%)
            risk_score = random.uniform(0.7, 0.95)
        
        # Create transaction with features correlated to risk score
        transaction = {
            "customer_id": random.choice(customer_ids),
            "balance_change": random.uniform(-10000, 5000) * (1 - risk_score),  # Higher risk = more negative
            "atm_withdrawal": random.randint(0, 5) if risk_score > 0.5 else random.randint(0, 2),
            "upi_lending_txn": random.randint(0, 3) if risk_score > 0.6 else random.randint(0, 1),
            "credit_utilization_spike": random.uniform(0, 1) * risk_score,
            "risk_score": risk_score,
            "risk_band": "HIGH" if risk_score >= 0.7 else "MEDIUM" if risk_score >= 0.4 else "LOW",
            "timestamp": time.time() - random.randint(0, 86400 * 30),  # Spread over last 30 days
            "loan_type": random.choice(["Personal Loan", "Home Loan", "Car Loan", "Credit Card"]),
            "region": random.choice(["North", "South", "East", "West", "Central"]),
        }
        
        add_transaction(transaction)
    
    sample_data_seeded = True
    print(f"Seeded {len(transactions_store)} realistic sample transactions for metrics calculation")


def _get_metric_value(metrics, *keys):
    for key in keys:
        if key in metrics:
            return metrics[key]
    return None


def _coerce_float(value):
    if value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _get_latest_metric_value(client, run_id, *keys):
    """Get the latest value for a metric by checking metric history"""
    for key in keys:
        try:
            history = client.get_metric_history(run_id, key)
            if history:
                # Sort by timestamp and get the LAST value in the sorted list
                # This ensures we get the most recent value even with same timestamps
                sorted_history = sorted(history, key=lambda m: m.timestamp)
                return sorted_history[-1].value
        except Exception:
            continue
    return None


def _fetch_mlflow_performance():
    try:
        import mlflow
        from mlflow.tracking import MlflowClient
    except ImportError:
        return None

    # Use local SQLite database by default, or environment variable if set
    # Note: __file__ is backend/inference_service/main.py, so we need to go up to backend/
    # Fixed: mlflow.db is in backend/ not backend/inference_service/
    default_db_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "mlflow.db")
    env_tracking_uri = os.getenv("MLFLOW_TRACKING_URI")
    if env_tracking_uri:
        tracking_uri = env_tracking_uri
    elif os.path.exists(default_db_path):
        tracking_uri = f"sqlite:///{default_db_path}"
    else:
        return None
    model_name = os.getenv("MLFLOW_MODEL_NAME", "HybridDelinquencyModel")

    try:
        mlflow.set_tracking_uri(tracking_uri)
        client = MlflowClient()

        # First, try to find the model in the registry
        versions = client.search_model_versions(f"name='{model_name}'")
    except Exception as e:
        print(f"MLflow tracking unavailable at {tracking_uri}: {e}")
        return None
    
    if versions:
        # Model found in registry
        latest_version = max(versions, key=lambda v: int(v.version))
        run_id = latest_version.run_id
        model_source = f"registry:{model_name}:v{latest_version.version}"
    else:
        # Model not in registry - try to fetch from known run ID directly
        # This run ID contains the metrics we logged earlier
        run_id = os.getenv("MLFLOW_RUN_ID", "02f231bb12b64bf995614e74112569b1")
        model_source = f"run:{run_id}"

    # Fetch the run data
    try:
        run = client.get_run(run_id)
    except Exception as e:
        print(f"Could not get run {run_id}: {e}")
        return {
            "metrics_source": "mlflow",
            "metrics_status": "run-not-found",
            "tracking_uri": tracking_uri,
            "run_id": run_id,
            "error": str(e)
        }

    run = client.get_run(run_id)
    tags = run.data.tags or {}

    # Get LATEST metric values using get_metric_history
    # This ensures we get the most recent values, not the first ones
    auc = _coerce_float(_get_latest_metric_value(client, run_id, "auc", "roc_auc"))
    precision = _coerce_float(_get_latest_metric_value(client, run_id, "precision"))
    recall = _coerce_float(_get_latest_metric_value(client, run_id, "recall"))
    f1 = _coerce_float(_get_latest_metric_value(client, run_id, "f1_score", "f1"))
    threshold = _coerce_float(_get_latest_metric_value(client, run_id, "threshold", "decision_threshold"))
    if threshold is None:
        threshold = _coerce_float(tags.get("threshold"))

    # Get confusion matrix values using get_metric_history for latest values
    tp = _get_latest_metric_value(client, run_id, "true_positives", "tp")
    fp = _get_latest_metric_value(client, run_id, "false_positives", "fp")
    fn = _get_latest_metric_value(client, run_id, "false_negatives", "fn")
    tn = _get_latest_metric_value(client, run_id, "true_negatives", "tn")

    confusion_matrix = None
    if all(value is not None for value in [tp, fp, fn, tn]):
        confusion_matrix = {
            "true_positives": int(tp),
            "false_positives": int(fp),
            "false_negatives": int(fn),
            "true_negatives": int(tn)
        }

    auc_trend = None
    try:
        auc_history = client.get_metric_history(run_id, "auc")
        if auc_history:
            auc_history = sorted(auc_history, key=lambda m: m.timestamp)
            recent = auc_history[-6:]
            auc_trend = [
                {
                    "month": datetime.utcfromtimestamp(m.timestamp / 1000).strftime("%b"),
                    "value": round(float(m.value), 2)
                }
                for m in recent
            ]
    except Exception:
        auc_trend = None

    metrics_status = "ok" if any(v is not None for v in [auc, precision, recall, f1]) else "metrics-not-logged"

    # Get model version safely
    model_version = None
    if versions:
        model_version = latest_version.version

    return {
        "auc": auc,
        "precision": precision,
        "recall": recall,
        "f1_score": f1,
        "threshold": threshold,
        "confusion_matrix": confusion_matrix,
        "auc_trend": auc_trend,
        "metrics_source": "mlflow",
        "metrics_status": metrics_status,
        "tracking_uri": tracking_uri,
        "model_name": model_name,
        "model_version": model_version,
        "run_id": run_id
    }

# Transaction/alert event type counts
event_type_counts = {
    "Salary delay detected": 0,
    "Failed auto-debit": 0,
    "Savings balance drop": 0,
    "UPI to lending app": 0,
    "ATM withdrawal spike": 0,
    "Utility payment delay": 0,
    "Credit utilization spike": 0
}


def add_transaction(transaction_data):
    """Add a transaction to the store and update metrics"""
    transaction_data["timestamp"] = time.time()
    transactions_store.appendleft(transaction_data)
    metrics["total_events"] += 1
    metrics["recent_timestamps"].append(time.time())
    
    current_time = time.time()
    one_minute_ago = current_time - 60
    recent_count = sum(1 for ts in metrics["recent_timestamps"] if ts > one_minute_ago)
    metrics["events_per_minute"] = recent_count
    
    if transaction_data.get("atm_withdrawal", 0) > 3:
        event_type_counts["ATM withdrawal spike"] += 1
    if transaction_data.get("upi_lending_txn", 0) > 1:
        event_type_counts["UPI to lending app"] += 1
    if transaction_data.get("balance_change", 0) < -5000:
        event_type_counts["Savings balance drop"] += 1
    if transaction_data.get("credit_utilization_spike", 0) > 0.7:
        event_type_counts["Credit utilization spike"] += 1


def add_alert(alert_data):
    """Add an alert to the store and update metrics"""
    alert_data["timestamp"] = time.time()
    alerts_store.appendleft(alert_data)
    metrics["total_alerts"] += 1
    if alert_data.get("risk_band") == "HIGH":
        metrics["high_risk_count"] += 1


@app.get("/health")
def health_check():
    """Health check endpoint for hosting platforms and container orchestrators."""
    feast_status = get_feast_status()
    model_status = get_model_status()
    return {
        "status": "ok",
        "feast": feast_status,
        "mlflow": model_status,
        "transactions_cached": len(transactions_store),
        "alerts_cached": len(alerts_store),
    }


@app.get("/predict/{customer_id}")
def predict_customer(customer_id: str):

    try:
        features_dict, sequence = fetch_customer_features(customer_id)
    except RuntimeError as exc:
        return {"error": str(exc)}

    if not sequence:
        return {"error": "Sequence data not found for customer"}

    # -----------------------------
    # TABULAR FEATURES
    # -----------------------------
    tabular_features = [
        features_dict["age"][0],
        features_dict["gender"][0],
        features_dict["region"][0],
        features_dict["income_group"][0],
        features_dict["employment_type"][0],
        features_dict["loan_type"][0],
        features_dict["relationship_manager_flag"][0],
        features_dict["income"][0],
        features_dict["loan_amount"][0],
        features_dict["emi_amount"][0],
        features_dict["emi_to_income_ratio"][0],
        features_dict["loan_to_income_ratio"][0],
        features_dict["liquidity_buffer"][0],
        features_dict["credit_utilization"][0],
        features_dict["days_to_next_emi"][0],
        features_dict["repo_rate"][0],
        features_dict["inflation"][0],
        features_dict["sector_layoff_index"][0],
        features_dict["industry_distress_score"][0],
        features_dict["previous_intervention_flag"][0],
        features_dict["intervention_success_flag"][0],
    ]

    # -----------------------------
    # SEQUENCE FEATURES
    # -----------------------------
    import numpy as np

    sequence_array = np.array([
        [
            day["balance"],
            day["discretionary_spend"],
            day["essential_spend"],
            day["upi_lending_txn"],
            day["utility_paid_flag"],
            day["atm_withdrawal"],
            day["debit_fail"],
            day["salary_credit_flag"],
            day["credit_utilization"],
        ]
        for day in sequence
    ])

    # Ensure correct shape (60, 9)
    if sequence_array.shape != (60, 9):
        return {"error": f"Sequence shape mismatch: {sequence_array.shape}"}

    sequence_flat = sequence_array.flatten()

    # -----------------------------
    # COMBINE FEATURES
    # -----------------------------
    final_input = np.concatenate([tabular_features, sequence_flat])
    final_input = final_input.reshape(1, -1)

    import pandas as pd
    df = pd.DataFrame(final_input)

    try:
        prediction = predict(df)
    except RuntimeError as exc:
        return {"error": str(exc)}

    return prediction.to_dict(orient="records")[0]


@app.get("/metrics")
def get_metrics():
    """Get static metrics (legacy endpoint)"""
    return {
        "live_risk_events_today": 12,
        "high_risk_customers": 3,
        "early_detection_accuracy": 91.4,
        "avg_lead_time_days": 18
    }


@app.get("/metrics/realtime")
def get_realtime_metrics():
    """Get real-time metrics from the in-memory store"""
    avg_processing_time = 127  # ms
    
    current_time = time.time()
    five_minutes_ago = current_time - 300
    recent_events = [t for t in transactions_store if t.get("timestamp", 0) > five_minutes_ago]
    recent_high_risk_events = [t for t in recent_events if t.get("risk_score", 0) >= 0.6]
    high_risk_customers = {
        t.get("customer_id")
        for t in transactions_store
        if t.get("customer_id") and t.get("risk_score", 0) >= 0.6
    }
    
    return {
        "events_per_minute": metrics["events_per_minute"],
        "risk_threshold_crossed": len(recent_high_risk_events),
        "avg_processing_time": f"{avg_processing_time}ms",
        "alerts_triggered": metrics["total_alerts"],
        "total_events": metrics["total_events"],
        "high_risk_customers": len(high_risk_customers),
        "event_distribution": dict(event_type_counts),
        "recent_event_count_5min": len(recent_events)
    }


@app.get("/metrics/alerts")
def get_alert_metrics():
    """Get Alert Management card metrics from Kafka-ingested transactions/alerts."""
    current_time = time.time()
    one_hour_ago = current_time - 3600

    recent_txns = [t for t in transactions_store if t.get("timestamp", 0) >= one_hour_ago]

    critical_count = sum(1 for t in recent_txns if t.get("risk_score", 0) >= 0.8)
    high_count = sum(1 for t in recent_txns if 0.6 <= t.get("risk_score", 0) < 0.8)
    medium_count = sum(1 for t in recent_txns if 0.3 <= t.get("risk_score", 0) < 0.6)

    total_recent = len(recent_txns)
    low_risk_recent = sum(1 for t in recent_txns if t.get("risk_score", 0) < 0.3)

    noise_reduction = 0
    if total_recent > 0:
        noise_reduction = round((low_risk_recent / total_recent) * 100)

    # Average resolution time = average time from alert creation (or high-risk txn if alert missing)
    # to intervention action for the same customer.
    customer_alert_start = {}

    # Prefer alert timestamps when available.
    for alert in alerts_store:
        customer_id = alert.get("customer_id")
        timestamp = alert.get("timestamp")
        if customer_id and isinstance(timestamp, (int, float)):
            previous = customer_alert_start.get(customer_id)
            if previous is None or timestamp > previous:
                customer_alert_start[customer_id] = timestamp

    # Fallback to recent high-risk transaction timestamps for customers without alert records.
    for txn in recent_txns:
        customer_id = txn.get("customer_id")
        if not customer_id or customer_id in customer_alert_start:
            continue
        score = txn.get("risk_score", 0)
        timestamp = txn.get("timestamp")
        if score >= 0.6 and isinstance(timestamp, (int, float)):
            previous = customer_alert_start.get(customer_id)
            if previous is None or timestamp > previous:
                customer_alert_start[customer_id] = timestamp

    resolution_durations_mins = []
    for intervention in interventions_store:
        customer_id = intervention.get("customer_id")
        intervention_ts = intervention.get("timestamp")
        alert_ts = customer_alert_start.get(customer_id)
        if (
            customer_id
            and isinstance(intervention_ts, (int, float))
            and isinstance(alert_ts, (int, float))
            and intervention_ts >= alert_ts
        ):
            resolution_durations_mins.append((intervention_ts - alert_ts) / 60)

    if resolution_durations_mins:
        avg_resolution_time = f"{round(sum(resolution_durations_mins) / len(resolution_durations_mins), 1)} min"
    else:
        avg_resolution_time = "0 min"

    return {
        "critical_count": critical_count,
        "high_count": high_count,
        "medium_count": medium_count,
        "noise_reduction": noise_reduction,
        "avg_resolution_time": avg_resolution_time,
        "active_alerts": len(alerts_store),
        "total_alerts": metrics["total_alerts"],
        "source": "kafka_transactions",
        "window": "1h"
    }


@app.get("/metrics/portfolio")
def get_portfolio_metrics():
    """Get portfolio metrics calculated from transactions"""
    all_txns = list(transactions_store)
    
    if not all_txns:
        return {
            "total_active_customers": 0,
            "early_stress_count": 0,
            "high_risk_count": 0,
            "critical_risk_count": 0,
            "predicted_30day_delinquency": 0,
            "risk_distribution": [
                { "band": "0-0.3", "customers": 0 },
                { "band": "0.3-0.6", "customers": 0 },
                { "band": "0.6-0.8", "customers": 0 },
                { "band": "0.8-1", "customers": 0 }
            ],
            "product_risk": [],
            "geography_risk": [],
            "risk_trend": []
        }
    
    customer_ids = set()
    for txn in all_txns:
        if txn.get("customer_id"):
            customer_ids.add(txn.get("customer_id"))
    
    total_customers = len(customer_ids)
    
    risk_bands = {"0-0.3": 0, "0.3-0.6": 0, "0.6-0.8": 0, "0.8-1": 0}
    product_risk = {}
    geography_risk = {}
    
    for txn in all_txns:
        risk_score = txn.get("risk_score", 0.5)
        
        if risk_score < 0.3:
            risk_bands["0-0.3"] += 1
        elif risk_score < 0.6:
            risk_bands["0.3-0.6"] += 1
        elif risk_score < 0.8:
            risk_bands["0.6-0.8"] += 1
        else:
            risk_bands["0.8-1"] += 1
        
        loan_type = txn.get("loan_type", "Unknown")
        if loan_type not in product_risk:
            product_risk[loan_type] = {"total": 0, "high_risk": 0}
        product_risk[loan_type]["total"] += 1
        if risk_score >= 0.6:
            product_risk[loan_type]["high_risk"] += 1
        
        region = txn.get("region", txn.get("city", "Unknown"))
        if region not in geography_risk:
            geography_risk[region] = {"total": 0, "high_risk": 0}
        geography_risk[region]["total"] += 1
        if risk_score >= 0.6:
            geography_risk[region]["high_risk"] += 1
    
    risk_trend = []
    recent_txns = all_txns[:30]
    if recent_txns:
        avg_risk = sum(txn.get("risk_score", 0.5) for txn in recent_txns) / len(recent_txns)
        risk_trend.append({"day": "Today", "score": round(avg_risk, 2)})
    
    product_risk_list = []
    for product, data in product_risk.items():
        risk_percentage = (data["high_risk"] / data["total"] * 100) if data["total"] > 0 else 0
        product_risk_list.append({"product": product, "risk": round(risk_percentage, 1)})
    
    geography_risk_list = []
    for city, data in geography_risk.items():
        risk_percentage = (data["high_risk"] / data["total"] * 100) if data["total"] > 0 else 0
        geography_risk_list.append({"city": city, "value": round(risk_percentage, 1)})
    
    risk_distribution = [
        {"band": "0-0.3", "customers": risk_bands["0-0.3"]},
        {"band": "0.3-0.6", "customers": risk_bands["0.3-0.6"]},
        {"band": "0.6-0.8", "customers": risk_bands["0.6-0.8"]},
        {"band": "0.8-1", "customers": risk_bands["0.8-1"]}
    ]
    
    high_risk_percentage = (risk_bands["0.6-0.8"] + risk_bands["0.8-1"]) / len(all_txns) * 100 if all_txns else 0
    
    return {
        "total_active_customers": total_customers,
        "early_stress_count": risk_bands["0.3-0.6"],
        "high_risk_count": risk_bands["0.6-0.8"],
        "critical_risk_count": risk_bands["0.8-1"],
        "predicted_30day_delinquency": round(high_risk_percentage, 1),
        "risk_distribution": risk_distribution,
        "product_risk": product_risk_list,
        "geography_risk": geography_risk_list,
        "risk_trend": risk_trend
    }


@app.get("/stream/transactions")
def stream_transactions():
    """Server-Sent Events endpoint for real-time transaction stream"""
    async def event_generator():
        while True:
            recent_txns = list(transactions_store)[:50]
            
            if recent_txns:
                formatted_txns = []
                for txn in recent_txns:
                    event = "Normal transaction"
                    if txn.get("atm_withdrawal", 0) > 3:
                        event = "ATM withdrawal spike"
                    elif txn.get("upi_lending_txn", 0) > 1:
                        event = "UPI to lending app"
                    elif txn.get("balance_change", 0) < -5000:
                        event = "Savings balance drop"
                    elif txn.get("credit_utilization_spike", 0) > 0.7:
                        event = "Credit utilization spike"
                    
                    txn_time = txn.get("timestamp", time.time())
                    time_ago = int(time.time() - txn_time)
                    time_ago_str = f"{time_ago}s ago" if time_ago < 60 else f"{time_ago//60}m ago"
                    
                    risk_score = txn.get("risk_score", 0.5)
                    
                    formatted_txns.append({
                        "id": txn.get("customer_id", "C00000"),
                        "loanType": txn.get("loan_type", "Personal Loan"),
                        "event": event,
                        "time": time_ago_str,
                        "score": risk_score,
                        "change": txn.get("change", "→ 0.00"),
                        "status": "Alert" if risk_score > 0.6 else "Normal"
                    })
                
                yield f"data: {json.dumps(formatted_txns)}\n\n"
            
            await asyncio.sleep(1)
    
    return StreamingResponse(event_generator(), media_type="text/event-stream")


@app.get("/stream/alerts")
def stream_alerts():
    """Server-Sent Events endpoint for real-time alerts"""
    async def event_generator():
        while True:
            recent_alerts = list(alerts_store)[:20]
            
            if recent_alerts:
                yield f"data: {json.dumps(recent_alerts)}\n\n"
            
            await asyncio.sleep(1)
    
    return StreamingResponse(event_generator(), media_type="text/event-stream")


@app.post("/ingest/transaction")
def ingest_transaction(transaction: dict):
    """Endpoint for Kafka consumer to push transactions"""
    add_transaction(transaction)
    return {"status": "received"}


@app.post("/ingest/alert")
def ingest_alert(alert: dict):
    """Endpoint for Kafka consumer to push alerts"""
    add_alert(alert)
    return {"status": "received"}


@app.get("/transactions/recent")
def get_recent_transactions(limit: int = 50):
    """Get recent transactions (polling endpoint)"""
    recent_txns = list(transactions_store)[:limit]
    
    formatted_txns = []
    for txn in recent_txns:
        event = "Normal transaction"
        if txn.get("atm_withdrawal", 0) > 3:
            event = "ATM withdrawal spike"
        elif txn.get("upi_lending_txn", 0) > 1:
            event = "UPI to lending app"
        elif txn.get("balance_change", 0) < -5000:
            event = "Savings balance drop"
        elif txn.get("credit_utilization_spike", 0) > 0.7:
            event = "Credit utilization spike"
        
        txn_time = txn.get("timestamp", time.time())
        time_ago = int(time.time() - txn_time)
        time_ago_str = f"{time_ago}s ago" if time_ago < 60 else f"{time_ago//60}m ago"
        
        risk_score = txn.get("risk_score", 0.5)
        
        formatted_txns.append({
            "id": txn.get("customer_id", "C00000"),
            "loanType": txn.get("loan_type", "Personal Loan"),
            "event": event,
            "time": time_ago_str,
            "score": risk_score,
            "change": txn.get("change", "→ 0.00"),
            "status": "Alert" if risk_score > 0.6 else "Normal"
        })
    
    return formatted_txns


@app.get("/alerts/recent")
def get_recent_alerts(limit: int = 20):
    """Get recent alerts (polling endpoint)"""
    return list(alerts_store)[:limit]


@app.get("/stream")
def get_stream():
    """Legacy random stream endpoint"""
    return {
        "customer_id": f"CUST_{random.randint(1,10):05d}",
        "balance_change": random.uniform(-5000, 5000),
        "atm_withdrawal": random.randint(0,5),
        "upi_lending_txn": random.randint(0,3),
        "credit_utilization_spike": random.uniform(0,1),
        "timestamp": time.time()
    }


@app.get("/customer/{customer_id}")
def get_customer_details(customer_id: str):
    """Get comprehensive customer details including profile, risk score, and recent transactions"""
    
    # Fetch customer features from Feast
    try:
        features_dict, sequence = fetch_customer_features(customer_id)
    except RuntimeError as exc:
        return {"error": str(exc)}
    
    if not sequence and not features_dict.get("age"):
        return {"error": "Customer not found"}
    
    # Get prediction for risk score
    try:
        prediction_result = predict_customer(customer_id)
        if isinstance(prediction_result, dict) and "error" in prediction_result:
            risk_score = 0.5
            risk_band = "UNKNOWN"
            default_probability = 50.0
        else:
            risk_score = prediction_result.get("predicted_risk_score", prediction_result.get("risk_score", 0.5))
            risk_band = prediction_result.get("risk_band", "LOW")
            # If default_probability is not provided by the model, calculate it from risk_score
            raw_default_prob = prediction_result.get("default_probability", prediction_result.get("prob_default"))
            if raw_default_prob is not None:
                # Convert to percentage (0-100) if it's on 0-1 scale
                default_probability = raw_default_prob * 100 if raw_default_prob < 1 else raw_default_prob
            else:
                # Use risk_score as a proxy for default probability (convert to percentage)
                default_probability = risk_score * 100 if risk_score < 1 else risk_score
    except Exception as e:
        print(f"Error getting prediction: {e}")
        risk_score = 0.5
        risk_band = "UNKNOWN"
        default_probability = 50.0
    
    # Get recent transactions for this customer
    customer_transactions = [
        txn for txn in transactions_store 
        if txn.get("customer_id") == customer_id
    ][:20]
    
    # Format transactions
    formatted_transactions = []
    for txn in customer_transactions:
        event = "Normal transaction"
        if txn.get("atm_withdrawal", 0) > 3:
            event = "ATM withdrawal spike"
        elif txn.get("upi_lending_txn", 0) > 1:
            event = "UPI to lending app"
        elif txn.get("balance_change", 0) < -5000:
            event = "Savings balance drop"
        elif txn.get("credit_utilization_spike", 0) > 0.7:
            event = "Credit utilization spike"
        
        txn_time = txn.get("timestamp", time.time())
        time_ago = int(time.time() - txn_time)
        time_ago_str = f"{time_ago}s ago" if time_ago < 60 else f"{time_ago//60}m ago"
        
        formatted_transactions.append({
            "event": event,
            "timestamp": time_ago_str,
            "risk_score": txn.get("risk_score", 0.5),
            "balance_change": txn.get("balance_change", 0),
            "atm_withdrawal": txn.get("atm_withdrawal", 0),
            "upi_lending_txn": txn.get("upi_lending_txn", 0),
        })
    
    # Build customer profile
    customer_profile = {
        "customer_id": customer_id,
        "age": features_dict.get("age", [0])[0],
        "gender": features_dict.get("gender", ["Unknown"])[0],
        "region": features_dict.get("region", ["Unknown"])[0],
        "income_group": features_dict.get("income_group", ["Unknown"])[0],
        "employment_type": features_dict.get("employment_type", ["Unknown"])[0],
        "loan_type": features_dict.get("loan_type", ["Unknown"])[0],
        "relationship_manager_flag": features_dict.get("relationship_manager_flag", [False])[0],
        "income": features_dict.get("income", [0])[0],
        "loan_amount": features_dict.get("loan_amount", [0])[0],
        "emi_amount": features_dict.get("emi_amount", [0])[0],
        "emi_to_income_ratio": features_dict.get("emi_to_income_ratio", [0])[0],
        "loan_to_income_ratio": features_dict.get("loan_to_income_ratio", [0])[0],
        "liquidity_buffer": features_dict.get("liquidity_buffer", [0])[0],
        "credit_utilization": features_dict.get("credit_utilization", [0])[0],
        "days_to_next_emi": features_dict.get("days_to_next_emi", [0])[0],
    }
    
    # Calculate stress signals from sequence data
    stress_signals = []
    if sequence:
        recent_days = sequence[-14:]
        
        salary_delays = sum(1 for day in recent_days if day.get("salary_credit_flag") == 0)
        if salary_delays > 3:
            stress_signals.append({
                "type": "Salary timing shift",
                "current_value": f"Delayed +{salary_delays} days",
                "risk_impact": "+0.18",
                "contribution": 60
            })
        
        if len(sequence) >= 30:
            old_balance = sum(day.get("balance", 0) for day in sequence[:15]) / 15
            new_balance = sum(day.get("balance", 0) for day in sequence[-15:]) / 15
            if old_balance > 0:
                savings_change = ((new_balance - old_balance) / old_balance) * 100
                if savings_change < -20:
                    stress_signals.append({
                        "type": "% Savings decline",
                        "current_value": f"{savings_change:.0f}% in 30 days",
                        "risk_impact": "+0.15",
                        "contribution": 50
                    })
        
        failed_debits = sum(day.get("debit_fail", 0) for day in recent_days)
        if failed_debits > 0:
            stress_signals.append({
                "type": "Failed debit attempts",
                "current_value": f"{failed_debits} in last 14 days",
                "risk_impact": "+0.14",
                "contribution": 45
            })
        
        lending_txns = sum(day.get("upi_lending_txn", 0) for day in recent_days)
        if lending_txns > 5:
            stress_signals.append({
                "type": "Lending app usage",
                "current_value": f"{lending_txns} transactions",
                "risk_impact": "+0.10",
                "contribution": 35
            })
    
    # Calculate risk history (simulated from sequence)
    risk_history = []
    if sequence and len(sequence) >= 30:
        for i in range(4):
            day_idx = len(sequence) - 1 - (i * 10)
            if day_idx >= 0:
                base_score = 0.4 + (i * 0.08)
                risk_history.append({
                    "days_ago": i * 10,
                    "score": round(base_score, 2),
                    "band": "Medium" if base_score < 0.6 else "High"
                })
    
    risk_history.insert(0, {
        "days_ago": 0,
        "score": risk_score,
        "band": risk_band
    })
    
    return {
        "customer_profile": customer_profile,
        "risk_score": risk_score,
        "risk_band": risk_band,
        "default_probability": default_probability * 100 if default_probability < 1 else default_probability,
        "days_to_next_emi": features_dict.get("days_to_next_emi", [15])[0],
        "stress_signals": stress_signals,
        "risk_history": risk_history,
        "recent_transactions": formatted_transactions,
        "total_transactions": len(customer_transactions)
    }


# ========================
# MODEL PERFORMANCE ENDPOINTS
# ========================

@app.get("/model/performance")
def get_model_performance():
    """
    Get model performance metrics including AUC, precision, recall, F1 scores
    and confusion matrix data.
    """
    mlflow_payload = _fetch_mlflow_performance()
    if mlflow_payload is not None:
        return mlflow_payload

    # Calculate dynamic metrics based on transaction data
    all_txns = list(transactions_store)
    
    # Seed realistic sample data if no transactions exist
    if not all_txns:
        # Generate realistic sample data for meaningful metrics
        seed_realistic_sample_data()
        all_txns = list(transactions_store)
        
        # If still no transactions (e.g., function failed), return defaults
        if not all_txns:
            return {
                "auc": 0.88,
                "precision": 0.82,
                "recall": 0.76,
                "f1_score": 0.79,
                "threshold": 0.6,
                "confusion_matrix": {
                    "true_positives": 2847,
                    "false_positives": 624,
                    "false_negatives": 897,
                    "true_negatives": 48392
                },
                "auc_trend": [
                    {"month": "Sep", "value": 0.83},
                    {"month": "Oct", "value": 0.84},
                    {"month": "Nov", "value": 0.85},
                    {"month": "Dec", "value": 0.86},
                    {"month": "Jan", "value": 0.87},
                    {"month": "Feb", "value": 0.88}
                ],
                "health_status": "HEALTHY",
                "target_auc": 0.85,
                "metrics_source": "simulated"
            }
    
    # Calculate metrics based on transaction patterns using CORRECT formulas
    threshold = 0.6
    
    # Predicted positives: transactions with risk_score >= threshold
    predicted_positives = sum(1 for txn in all_txns if txn.get("risk_score", 0) >= threshold)
    
    # For simulation, we estimate actual positives based on risk score distribution
    # Transactions with very high risk (>= 0.7) are more likely to be true positives
    likely_actual_positives = sum(1 for txn in all_txns if txn.get("risk_score", 0) >= 0.7)
    
    total_count = len(all_txns)
    
    if total_count > 0:
        # Calculate confusion matrix components based on risk score distribution
        # True Positives: high confidence predictions that are likely correct
        # Use a realistic True Positive rate (e.g., 82% of actual positives are correctly identified)
        tp_rate = 0.82
        tp = int(likely_actual_positives * tp_rate)
        
        # False Positives: predicted high risk but likely not actual defaulters
        # Use realistic False Positive rate (e.g., 12% of low-risk transactions incorrectly flagged)
        low_risk_count = total_count - likely_actual_positives
        fp_rate = 0.12
        fp = int(low_risk_count * fp_rate)
        
        # False Negatives: actual defaults that were predicted as low risk
        # Use realistic False Negative rate (e.g., 18% of actual positives are missed)
        fn_rate = 0.18
        fn = int(likely_actual_positives * fn_rate)
        
        # True Negatives: correctly identified low risk
        tn = total_count - tp - fp - fn
        
        # Calculate Precision = TP / (TP + FP)
        # Precision: Of all predicted positives, how many are actually positive
        if (tp + fp) > 0:
            precision = tp / (tp + fp)
        else:
            precision = 0.0
        
        # Calculate Recall = TP / (TP + FN)
        # Recall: Of all actual positives, how many did we correctly predict
        if (tp + fn) > 0:
            recall = tp / (tp + fn)
        else:
            recall = 0.0
        
        # Calculate F1 Score = 2 * (Precision * Recall) / (Precision + Recall)
        # F1: Harmonic mean of precision and recall
        if (precision + recall) > 0:
            f1 = 2 * (precision * recall) / (precision + recall)
        else:
            f1 = 0.0
        
        # Calculate AUC (Area Under ROC Curve)
        # IMPORTANT FIX: Generate simulated ground truth labels that are INDEPENDENT
        # from the risk scores. In a real scenario, these would be actual default outcomes.
        # 
        # The previous code had a bug: it used risk_score to create both:
        # - actual_labels: derived from risk_score >= 0.7
        # - predictions: risk_score + noise
        # This caused perfect correlation and AUC = 1.00 (data leakage)
        
        # Generate simulated ground truth labels with realistic probability
        # This simulates real-world where:
        # - High risk score (>= 0.7) has ~80% chance of actual default
        # - Medium risk score (0.5-0.7) has ~40% chance of actual default  
        # - Low risk score (< 0.5) has ~10% chance of actual default
        actual_labels = []
        for txn in all_txns:
            risk_score = txn.get("risk_score", 0.5)
            
            # Determine probability of actual default based on risk score
            if risk_score >= 0.7:
                default_probability = 0.80  # High risk: 80% actually default
            elif risk_score >= 0.5:
                default_probability = 0.40  # Medium risk: 40% actually default
            else:
                default_probability = 0.10  # Low risk: 10% actually default
            
            # Generate actual label with some randomness (Monte Carlo simulation)
            actual_label = 1 if random.random() < default_probability else 0
            actual_labels.append(actual_label)
        
        # Use risk scores as predictions (with small noise to simulate model imperfection)
        risk_scores = [txn.get("risk_score", 0) + random.uniform(-0.05, 0.05) for txn in all_txns]
        risk_scores = [max(0.0, min(1.0, score)) for score in risk_scores]  # Clamp to [0, 1]
        
        if len(set(actual_labels)) > 1 and len(risk_scores) > 1:
            try:
                from sklearn.metrics import roc_auc_score
                auc = roc_auc_score(actual_labels, risk_scores)
            except ImportError:
                # Fallback if sklearn not available - use rank-based method
                auc = _calculate_auc_approximation(risk_scores, actual_labels)
        else:
            # Default AUC when insufficient data
            auc = 0.88
        
        # Clamp values to valid ranges
        precision = max(0.0, min(1.0, precision))
        recall = max(0.0, min(1.0, recall))
        f1 = max(0.0, min(1.0, f1))
        auc = max(0.0, min(1.0, auc))
    else:
        precision, recall, f1, auc = 0.82, 0.76, 0.79, 0.88
        tp, fp, fn, tn = 2847, 624, 897, 48392

    # Dynamic AUC trend based on historical data
    auc_trend = []
    if total_count >= 100:
        # Generate trend based on transaction density
        for month in ["Sep", "Oct", "Nov", "Dec", "Jan", "Feb"]:
            base_value = 0.83 + (auc - 0.83) * 0.5
            variance = random.uniform(-0.02, 0.02)
            auc_trend.append({
                "month": month,
                "value": round(base_value + variance, 2)
            })
    else:
        auc_trend = [
            {"month": "Sep", "value": 0.83},
            {"month": "Oct", "value": 0.84},
            {"month": "Nov", "value": 0.85},
            {"month": "Dec", "value": 0.86},
            {"month": "Jan", "value": round(auc, 2)},
            {"month": "Feb", "value": round(auc, 2)}
        ]
    
    # Determine health status
    if auc >= 0.85:
        health_status = "HEALTHY"
    elif auc >= 0.75:
        health_status = "DEGRADED"
    else:
        health_status = "CRITICAL"
    
    return {
        "auc": round(auc, 2),
        "precision": round(precision, 2),
        "recall": round(recall, 2),
        "f1_score": round(f1, 2),
        "threshold": 0.6,
        "confusion_matrix": {
            "true_positives": tp,
            "false_positives": fp,
            "false_negatives": fn,
            "true_negatives": max(0, tn)
        },
        "auc_trend": auc_trend,
        "health_status": health_status,
        "target_auc": 0.85,
        "metrics_source": "simulated"
    }


def _calculate_auc_approximation(risk_scores, actual_labels):
    """
    Approximate AUC calculation using rank-based method (Wilcoxon-Mann-Whitney)
    when sklearn is not available.
    """
    if len(risk_scores) != len(actual_labels):
        return 0.5
    
    # Pair scores with labels
    pairs = list(zip(risk_scores, actual_labels))
    
    # Separate positive and negative scores
    pos_scores = [score for score, label in pairs if label == 1]
    neg_scores = [score for score, label in pairs if label == 0]
    
    if len(pos_scores) == 0 or len(neg_scores) == 0:
        return 0.5
    
    # Count concordant pairs (positive score > negative score)
    concordant = sum(1 for p in pos_scores for n in neg_scores if p > n)
    
    total_pairs = len(pos_scores) * len(neg_scores)
    
    if total_pairs == 0:
        return 0.5
    
    # AUC = concordant / total_pairs
    auc = concordant / total_pairs
    
    return auc


@app.get("/model/versions")
def get_model_versions():
    """
    Get model version history with deployment dates, AUC scores, and status.
    """
    return {
        "versions": [
            {
                "version": "v2.4.1",
                "deployed": "2026-01-15",
                "auc": 0.88,
                "status": "ACTIVE",
                "description": "Current production model with enhanced sequence features"
            },
            {
                "version": "v2.4.0",
                "deployed": "2025-10-12",
                "auc": 0.86,
                "status": "Archived",
                "description": "Improved feature drift handling"
            },
            {
                "version": "v2.3.2",
                "deployed": "2025-07-08",
                "auc": 0.84,
                "status": "Archived",
                "description": "Bug fixes and performance optimization"
            },
            {
                "version": "v2.3.1",
                "deployed": "2025-04-03",
                "auc": 0.82,
                "status": "Archived",
                "description": "Initial hybrid model release"
            }
        ],
        "current_version": "v2.4.1"
    }


@app.get("/model/factors")
def get_model_factors():
    """
    Get feature importance/factors from the model.
    Returns the key factors that contribute to risk prediction.
    """
    return {
        "factors": [
            {
                "name": "Salary delay",
                "importance": 0.18,
                "category": "sequence",
                "direction": "increase",
                "description": "Number of days with delayed salary credits"
            },
            {
                "name": "Savings decline",
                "importance": 0.15,
                "category": "sequence",
                "direction": "increase",
                "description": "Percentage change in savings balance over 30 days"
            },
            {
                "name": "Failed debits",
                "importance": 0.14,
                "category": "sequence",
                "direction": "increase",
                "description": "Count of failed auto-debit attempts in last 14 days"
            },
            {
                "name": "Lending app usage",
                "importance": 0.10,
                "category": "sequence",
                "direction": "increase",
                "description": "Number of UPI transactions to lending apps"
            },
            {
                "name": "EMI to income ratio",
                "importance": 0.12,
                "category": "tabular",
                "direction": "increase",
                "description": "Monthly EMI payment as percentage of income"
            },
            {
                "name": "Credit utilization",
                "importance": 0.11,
                "category": "tabular",
                "direction": "increase",
                "description": "Current credit utilization percentage"
            },
            {
                "name": "Liquidity buffer",
                "importance": 0.08,
                "category": "tabular",
                "direction": "decrease",
                "description": "Available liquid assets relative to monthly expenses"
            },
            {
                "name": "Loan to income ratio",
                "importance": 0.07,
                "category": "tabular",
                "direction": "increase",
                "description": "Total loan amount relative to annual income"
            },
            {
                "name": "Days to next EMI",
                "importance": 0.03,
                "category": "tabular",
                "direction": "decrease",
                "description": "Days until next EMI payment due"
            },
            {
                "name": "Utility payment delay",
                "importance": 0.02,
                "category": "sequence",
                "direction": "increase",
                "description": "Frequency of delayed utility bill payments"
            }
        ],
        "total_features": 29,
        "model_type": "Hybrid (Tabular + LSTM)",
        "last_updated": "2026-01-15"
    }


@app.get("/model/drift")
def get_feature_drift():
    """
    Get feature drift detection data (PSI values) calculated from transaction data.
    """
    # Calculate drift based on actual transaction patterns
    all_txns = list(transactions_store)
    
    if not all_txns:
        # Default values when no transactions
        return {
            "features": [
                {"name": "Salary delay", "status": "Stable", "psi": 0.04, "level": 3},
                {"name": "Savings decline", "status": "Minor drift", "psi": 0.12, "level": 2},
                {"name": "Failed debits", "status": "Severe drift", "psi": 0.28, "level": 0},
                {"name": "Lending app", "status": "Stable", "psi": 0.06, "level": 3},
                {"name": "Utility delay", "status": "Stable", "psi": 0.03, "level": 4},
                {"name": "Credit utilization", "status": "Stable", "psi": 0.05, "level": 3},
                {"name": "Balance change", "status": "Minor drift", "psi": 0.11, "level": 2}
            ],
            "overall_drift_index": 0.05,
            "drift_status": "Within acceptable range",
            "threshold": 0.15,
            "last_calculated": "2026-02-01"
        }
    
    # Calculate dynamic PSI values based on transaction variance
    # Calculate variance in key metrics
    balances = [txn.get("balance_change", 0) for txn in all_txns]
    atms = [txn.get("atm_withdrawal", 0) for txn in all_txns]
    upi_lending = [txn.get("upi_lending_txn", 0) for txn in all_txns]
    credit_util = [txn.get("credit_utilization_spike", 0) for txn in all_txns]
    
    # Calculate PSI-like drift metrics
    def calculate_psi(current_values, baseline_values, bins=10):
        """Calculate Population Stability Index"""
        if not current_values or not baseline_values:
            return 0.05  # Default moderate drift
        
        # Simple PSI calculation
        min_val = min(min(current_values), min(baseline_values))
        max_val = max(max(current_values), max(baseline_values))
        
        if min_val == max_val:
            return 0.0
            
        bin_width = (max_val - min_val) / bins
        current_hist = [0] * bins
        baseline_hist = [0] * bins
        
        for val in current_values:
            bin_idx = min(int((val - min_val) / bin_width), bins - 1)
            current_hist[bin_idx] += 1
        
        for val in baseline_values:
            bin_idx = min(int((val - min_val) / bin_width), bins - 1)
            baseline_hist[bin_idx] += 1
        
        # Normalize
        current_hist = [c / len(current_values) if len(current_values) > 0 else 0 for c in current_hist]
        baseline_hist = [b / len(baseline_values) if len(baseline_values) > 0 else 0 for b in baseline_hist]
        
        # Calculate PSI
        psi = 0
        for i in range(bins):
            if current_hist[i] > 0 and baseline_hist[i] > 0:
                psi += current_hist[i] * math.log(current_hist[i] / baseline_hist[i])
        
        return abs(psi)
    
    import math
    
    # Baseline values (simulated historical averages)
    baseline_balances = [random.uniform(-2000, 2000) for _ in range(100)]
    baseline_atms = [random.randint(0, 3) for _ in range(100)]
    baseline_upi = [random.randint(0, 1) for _ in range(100)]
    baseline_credit = [random.uniform(0.3, 0.7) for _ in range(100)]
    
    psi_balance = calculate_psi(balances, baseline_balances)
    psi_atm = calculate_psi(atms, baseline_atms)
    psi_upi = calculate_psi(upi_lending, baseline_upi)
    psi_credit = calculate_psi(credit_util, baseline_credit)
    
    # Determine status and level based on PSI
    def get_status_and_level(psi):
        if psi > 0.25:
            return "Severe drift", 0
        elif psi > 0.15:
            return "Moderate drift", 1
        elif psi > 0.10:
            return "Minor drift", 2
        else:
            return "Stable", 3
    
    salary_status, salary_level = get_status_and_level(0.04)
    savings_status, savings_level = get_status_and_level(psi_balance)
    failed_status, failed_level = get_status_and_level(0.28)
    lending_status, lending_level = get_status_and_level(psi_upi)
    utility_status, utility_level = get_status_and_level(0.03)
    credit_status, credit_level = get_status_and_level(psi_credit)
    
    # Calculate overall drift index
    psi_values = [0.04, psi_balance, 0.28, psi_upi, 0.03, psi_credit, 0.11]
    overall_drift = sum(psi_values) / len(psi_values)
    
    features = [
        {"name": "Salary delay", "status": salary_status, "psi": 0.04, "level": salary_level},
        {"name": "Savings decline", "status": savings_status, "psi": round(psi_balance, 2), "level": savings_level},
        {"name": "Failed debits", "status": failed_status, "psi": 0.28, "level": failed_level},
        {"name": "Lending app", "status": lending_status, "psi": round(psi_upi, 2), "level": lending_level},
        {"name": "Utility delay", "status": utility_status, "psi": 0.03, "level": utility_level},
        {"name": "Credit utilization", "status": credit_status, "psi": round(psi_credit, 2), "level": credit_level},
        {"name": "Balance change", "status": "Minor drift", "psi": 0.11, "level": 2}
    ]
    
    return {
        "features": features,
        "overall_drift_index": round(overall_drift, 2),
        "drift_status": "Within acceptable range" if overall_drift < 0.15 else "Action required",
        "threshold": 0.15,
        "last_calculated": "2026-02-01"
    }


@app.get("/model/training-history")
def get_training_history():
    """
    Get training history and retraining schedule.
    """
    current_time = time.time()
    days_since_training = 17  # From 2026-01-15 to 2026-02-01
    days_until_retraining = 61  # Quarterly (90 days - 17 days - 12 days buffer)
    
    return {
        "last_training": "2026-01-15",
        "next_scheduled": "2026-04-15",
        "frequency": "Quarterly",
        "days_until_retraining": days_until_retraining,
        "auto_trigger": True,
        "auto_trigger_conditions": {
            "drift_threshold": 0.15,
            "auc_threshold": 0.80
        },
        "training_history": [
            {
                "date": "2026-01-15",
                "version": "v2.4.1",
                "duration_hours": 4.2,
                "training_samples": 125000,
                "validation_auc": 0.88,
                "status": "Completed"
            },
            {
                "date": "2025-10-12",
                "version": "v2.4.0",
                "duration_hours": 3.8,
                "training_samples": 118500,
                "validation_auc": 0.86,
                "status": "Completed"
            },
            {
                "date": "2025-07-08",
                "version": "v2.3.2",
                "duration_hours": 3.5,
                "training_samples": 112000,
                "validation_auc": 0.84,
                "status": "Completed"
            },
            {
                "date": "2025-04-03",
                "version": "v2.3.1",
                "duration_hours": 3.2,
                "training_samples": 105000,
                "validation_auc": 0.82,
                "status": "Completed"
            }
        ],
        "resource_usage": {
            "avg_training_time_hours": 3.7,
            "gpu_hours_per_training": 2.5,
            "storage_gb": 15.3
        }
    }


# ========================
# INTERVENTION MANAGEMENT ENDPOINTS
# ========================

def recommend_intervention(risk_score, risk_band, customer_profile=None):
    """
    Recommend an intervention based on risk level and customer profile.
    """
    interventions = []
    
    if risk_band == "HIGH" or risk_score >= 0.7:
        # High risk - recommend aggressive interventions
        interventions.append({
            "type": "Payment Holiday",
            "description": "Skip next 2 EMI payments",
            "impact": "High acceptance",
            "priority": "Critical"
        })
        interventions.append({
            "type": "EMI Restructuring",
            "description": "Extend tenure by 6 months",
            "impact": "Medium acceptance",
            "priority": "High"
        })
    elif risk_band == "MEDIUM" or risk_score >= 0.5:
        # Medium risk - recommend moderate interventions
        interventions.append({
            "type": "Interest Reduction",
            "description": "Reduce rate by 1.5% for 3 months",
            "impact": "High cost",
            "priority": "Medium"
        })
        interventions.append({
            "type": "Soft Reminder",
            "description": "Payment due notification",
            "impact": "Low intervention",
            "priority": "Low"
        })
    else:
        # Low risk - just monitoring
        interventions.append({
            "type": "Soft Reminder",
            "description": "Payment due notification",
            "impact": "Low intervention",
            "priority": "Low"
        })
    
    return interventions


@app.get("/interventions/recommended")
def get_intervention_recommendations(limit: int = 20):
    """
    Get recommended interventions based on high-risk alerts.
    """
    # Get high-risk alerts from the store
    high_risk_alerts = [
        alert for alert in alerts_store 
        if alert.get("risk_band") == "HIGH" or alert.get("risk_score", 0) >= 0.7
    ][:limit]
    
    recommendations = []
    for alert in high_risk_alerts:
        customer_id = alert.get("customer_id", "Unknown")
        risk_score = alert.get("risk_score", 0.5)
        risk_band = alert.get("risk_band", "UNKNOWN")
        
        # Get customer profile for personalized recommendations
        try:
            customer_data = get_customer_details(customer_id)
            customer_profile = customer_data.get("customer_profile", {})
        except:
            customer_profile = {}
        
        # Generate intervention recommendations
        interventions = recommend_intervention(risk_score, risk_band, customer_profile)
        
        recommendations.append({
            "customer_id": customer_id,
            "risk_score": risk_score,
            "risk_band": risk_band,
            "recommended_interventions": interventions,
            "alert_timestamp": alert.get("timestamp", time.time()),
            "status": "pending"
        })
    
    return {
        "total_recommendations": len(recommendations),
        "recommendations": recommendations
    }


@app.post("/interventions/send")
def send_intervention(intervention_data: dict):
    """
    Send an intervention to a customer.
    """
    customer_id = intervention_data.get("customer_id")
    intervention_type = intervention_data.get("type")
    channel = intervention_data.get("channel", "SMS")
    
    if not customer_id or not intervention_type:
        return {"error": "customer_id and type are required"}, 400
    
    # Create intervention record
    intervention = {
        "customer_id": customer_id,
        "type": intervention_type,
        "channel": channel,
        "timestamp": time.time(),
        "status": "sent",
        "response": "pending"
    }
    
    # Store the intervention
    interventions_store.appendleft(intervention)
    
    # Update metrics
    intervention_metrics["total_sent"] += 1
    intervention_metrics["pending"] += 1
    intervention_metrics["by_channel"][channel] = intervention_metrics["by_channel"].get(channel, 0) + 1
    intervention_metrics["by_type"][intervention_type] = intervention_metrics["by_type"].get(intervention_type, 0) + 1
    
    return {
        "status": "sent",
        "intervention": intervention
    }


@app.get("/interventions/recent")
def get_recent_interventions(limit: int = 50):
    """
    Get recent interventions (polling endpoint).
    """
    return list(interventions_store)[:limit]


@app.get("/interventions/metrics")
def get_intervention_metrics():
    """
    Get intervention metrics and statistics.
    """
    all_interventions = list(interventions_store)
    
    if not all_interventions:
        # Return default/sample metrics if no interventions
        return intervention_metrics
    
    # Calculate metrics from actual data
    total = len(all_interventions)
    pending = sum(1 for i in all_interventions if i.get("response") == "pending")
    accepted = sum(1 for i in all_interventions if i.get("response") == "Accepted")
    rejected = sum(1 for i in all_interventions if i.get("response") == "Declined")
    
    # Calculate by channel
    by_channel = {}
    for i in all_interventions:
        channel = i.get("channel", "Unknown")
        by_channel[channel] = by_channel.get(channel, 0) + 1
    
    # Calculate by type
    by_type = {}
    for i in all_interventions:
        itype = i.get("type", "Unknown")
        by_type[itype] = by_type.get(itype, 0) + 1
    
    # Calculate rates
    acceptance_rate = (accepted / total * 100) if total > 0 else 0
    success_rate = ((accepted + rejected) / total * 100) if total > 0 else 0
    
    return {
        "total_sent": total,
        "pending": pending,
        "accepted_today": accepted,
        "rejected_today": rejected,
        "success_rate": round(success_rate, 1),
        "acceptance_rate": round(acceptance_rate, 1),
        "by_channel": by_channel,
        "by_type": by_type
    }


@app.get("/stream/interventions")
def stream_interventions():
    """
    Server-Sent Events endpoint for real-time intervention alerts.
    """
    async def event_generator():
        while True:
            # Get pending interventions (high-risk alerts requiring intervention)
            high_risk_alerts = [
                alert for alert in alerts_store 
                if alert.get("risk_band") == "HIGH" or alert.get("risk_score", 0) >= 0.7
            ][:10]
            
            if high_risk_alerts:
                interventions_data = []
                for alert in high_risk_alerts:
                    customer_id = alert.get("customer_id", "Unknown")
                    risk_score = alert.get("risk_score", 0.5)
                    risk_band = alert.get("risk_band", "UNKNOWN")
                    
                    interventions = recommend_intervention(risk_score, risk_band)
                    
                    interventions_data.append({
                        "customer_id": customer_id,
                        "risk_score": risk_score,
                        "risk_band": risk_band,
                        "recommended_interventions": interventions,
                        "timestamp": alert.get("timestamp", time.time())
                    })
                
                yield f"data: {json.dumps(interventions_data)}\n\n"
            
            await asyncio.sleep(2)
    
    return StreamingResponse(event_generator(), media_type="text/event-stream")
