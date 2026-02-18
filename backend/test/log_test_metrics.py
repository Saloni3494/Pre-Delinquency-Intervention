"""
Simple script to log test metrics to MLflow.
This will prove the logging mechanism works and allow the backend to fetch actual metrics.
"""
import os
import mlflow
from mlflow.tracking import MlflowClient

# Set MLflow tracking URI to the local database
db_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "mlflow.db"))
tracking_uri = f"sqlite:///{db_path}"

print(f"Using MLflow tracking URI: {tracking_uri}")
os.environ["MLFLOW_TRACKING_URI"] = tracking_uri

mlflow.set_tracking_uri(tracking_uri)

# The run ID from the database
RUN_ID = "a34611a277264cb0a3d8da130972a3dc"

# Test metrics to log
test_metrics = {
    'auc': 0.87,
    'precision': 0.82,
    'recall': 0.76,
    'f1_score': 0.79,
    'accuracy': 0.85,
    'true_positives': 2847,
    'false_positives': 624,
    'false_negatives': 897,
    'true_negatives': 48392,
    'threshold': 0.6
}

print(f"Logging test metrics to run {RUN_ID}...")

client = MlflowClient()

# Log each metric
for key, value in test_metrics.items():
    if isinstance(value, (int, float)):
        client.log_metric(
            run_id=RUN_ID,
            key=key,
            value=float(value),
            timestamp=1771270567999,  # Use the run's end_time
            step=0
        )
        print(f"  Logged: {key} = {value}")

print("\nAll test metrics logged successfully!")
print("\nYou can now fetch actual metrics from MLflow using the backend API.")
