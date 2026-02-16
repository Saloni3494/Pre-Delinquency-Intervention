import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from kafka import KafkaConsumer, KafkaProducer
import json
from inference_service.model_loader import predict

import os
from feast import FeatureStore

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

repo_path = os.path.join(
    BASE_DIR,
    "pre_delinquency_feature_store",
    "feature_repo"
)

print("Using Feast repo path:", repo_path)

store = FeatureStore(repo_path=repo_path)


consumer = KafkaConsumer(
    "pre_delinquency.transaction_stream",
    bootstrap_servers="localhost:9092",
    value_deserializer=lambda m: json.loads(m.decode("utf-8"))
)

producer = KafkaProducer(
    bootstrap_servers="localhost:9092",
    value_serializer=lambda v: json.dumps(v).encode("utf-8")
)

import requests

for message in consumer:
    event = message.value
    customer_id = event["customer_id"]

    print("Transaction received:", event)

    # Call FastAPI inference endpoint
    response = requests.get(
        f"http://127.0.0.1:8000/predict/{customer_id}"
    )

    result = response.json()

    print("Risk Result:", result)

    if result["risk_band"] == "HIGH":
        alert = {
            "customer_id": customer_id,
            "risk_score": result["risk_score"],
            "intervention": "Immediate intervention required"
        }

        producer.send("pre_delinquency.risk_alerts", alert)
        print("🚨 Alert Sent:", alert)
