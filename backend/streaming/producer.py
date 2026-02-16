import json
import random
import time
from kafka import KafkaProducer

producer = KafkaProducer(
    bootstrap_servers="localhost:9092",
    value_serializer=lambda v: json.dumps(v).encode("utf-8")
)

NUM_CUSTOMERS = 200  # 🔥 Increase this

customer_ids = [f"CUST_{str(i).zfill(5)}" for i in range(NUM_CUSTOMERS)]

while True:
    customer_id = random.choice(customer_ids)

    transaction = {
        "customer_id": customer_id,
        "balance_change": random.uniform(-10000, 5000),
        "atm_withdrawal": random.randint(0, 5),
        "upi_lending_txn": random.randint(0, 3),
        "credit_utilization_spike": random.uniform(0, 1),
        "timestamp": time.time()
    }

    producer.send("pre_delinquency.transaction_stream", transaction)

    print("Produced:", transaction)

    time.sleep(1)
