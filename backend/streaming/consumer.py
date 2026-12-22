import json
import os
import requests
from kafka import KafkaConsumer, KafkaProducer

BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
FASTAPI_URL = os.getenv("FASTAPI_URL", "http://127.0.0.1:8000").rstrip("/")

consumer = KafkaConsumer(
    "pre_delinquency.transaction_stream",
    bootstrap_servers=BOOTSTRAP_SERVERS,
    value_deserializer=lambda m: json.loads(m.decode("utf-8"))
)

producer = KafkaProducer(
    bootstrap_servers=BOOTSTRAP_SERVERS,
    value_serializer=lambda v: json.dumps(v).encode("utf-8")
)

for message in consumer:
    event = message.value
    customer_id = event["customer_id"]

    print("Transaction received:", event)

    # Call FastAPI inference endpoint first to get the risk score
    try:
        response = requests.get(
            f"{FASTAPI_URL}/predict/{customer_id}",
            timeout=15
        )
        result = response.json()
        print("Risk Result:", result)

        # Add risk score to event
        event["risk_score"] = result.get("risk_score", 0.5)
        event["risk_band"] = result.get("risk_band", "LOW")

        # Determine change in risk score (simulated)
        event["change"] = f"{'+' if event['risk_score'] > 0.5 else '-'}{abs(event['risk_score'] - 0.5):.2f}"

        # Push transaction to FastAPI for real-time monitoring AFTER adding risk score
        try:
            requests.post(f"{FASTAPI_URL}/ingest/transaction", json=event, timeout=10)
        except Exception as e:
            print(f"Error pushing transaction to FastAPI: {e}")

        if result.get("risk_band") == "HIGH":
            alert = {
                "customer_id": customer_id,
                "risk_score": result.get("risk_score", 0.5),
                "risk_band": result.get("risk_band", "HIGH"),
                "intervention": "Immediate intervention required"
            }

            # Push alert to FastAPI for real-time monitoring
            try:
                requests.post(f"{FASTAPI_URL}/ingest/alert", json=alert, timeout=10)
            except Exception as e:
                print(f"Error pushing alert to FastAPI: {e}")

            producer.send("pre_delinquency.risk_alerts", alert)
            print("Alert Sent:", alert)
    except Exception as e:
        print(f"Error calling prediction endpoint: {e}")
