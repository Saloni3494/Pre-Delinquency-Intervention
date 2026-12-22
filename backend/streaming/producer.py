import json
import os
import random
import time
from kafka import KafkaProducer

BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")

producer = KafkaProducer(
    bootstrap_servers=BOOTSTRAP_SERVERS,
    value_serializer=lambda v: json.dumps(v).encode("utf-8")
)

NUM_CUSTOMERS = int(os.getenv("NUM_CUSTOMERS", "200"))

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
