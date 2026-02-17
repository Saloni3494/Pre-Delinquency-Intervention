from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import pandas as pd
import json
import time
from collections import deque
import asyncio
import random

from inference_service.feast_client import fetch_customer_features
from inference_service.model_loader import predict
from inference_service.decision_engine import apply_threshold

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development only
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for real-time data
transactions_store = deque(maxlen=1000)
alerts_store = deque(maxlen=100)
metrics = {
    "total_events": 0,
    "total_alerts": 0,
    "events_per_minute": 0,
    "high_risk_count": 0,
    "start_time": time.time(),
    "recent_timestamps": deque(maxlen=60)
}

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


@app.get("/predict/{customer_id}")
def predict_customer(customer_id: str):

    features_dict, sequence = fetch_customer_features(customer_id)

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

    prediction = predict(df)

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
    
    return {
        "events_per_minute": metrics["events_per_minute"],
        "risk_threshold_crossed": metrics["high_risk_count"],
        "avg_processing_time": f"{avg_processing_time}ms",
        "alerts_triggered": metrics["total_alerts"],
        "total_events": metrics["total_events"],
        "high_risk_customers": metrics["high_risk_count"],
        "event_distribution": dict(event_type_counts),
        "recent_event_count_5min": len(recent_events)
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
    features_dict, sequence = fetch_customer_features(customer_id)
    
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
