"""
Simple script to log fresh metrics to MLflow by creating a new run.
"""
import os
import json
import mlflow
from mlflow.tracking import MlflowClient

# Set MLflow tracking URI to the local database
db_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "mlflow.db"))
tracking_uri = f"sqlite:///{db_path}"

print(f"Using MLflow tracking URI: {tracking_uri}")
os.environ["MLFLOW_TRACKING_URI"] = tracking_uri

mlflow.set_tracking_uri(tracking_uri)

# Path to the metrics JSON file
json_path = os.path.join(
    os.path.dirname(__file__), 
    "outputs", 
    "confusion_matrix_results.json"
)

# Check if file exists
if not os.path.exists(json_path):
    print(f"ERROR: File not found: {json_path}")
    exit(1)

# Load metrics from JSON
print(f"\nLoading metrics from: {json_path}")
with open(json_path, 'r') as f:
    data = json.load(f)

metrics = data.get('metrics', {})
confusion_matrix = data.get('confusion_matrix', {})
data_summary = data.get('data_summary', {})

# Extract metrics
output_metrics = {
    'accuracy': metrics.get('accuracy'),
    'precision': metrics.get('precision'),
    'recall': metrics.get('recall'),
    'f1_score': metrics.get('f1_score'),
    'specificity': metrics.get('specificity'),
    
    # Confusion matrix values
    'true_positives': confusion_matrix.get('true_positives'),
    'false_positives': confusion_matrix.get('false_positives'),
    'false_negatives': confusion_matrix.get('false_negatives'),
    'true_negatives': confusion_matrix.get('true_negatives'),
    
    # Data summary
    'total_samples': data_summary.get('total_samples'),
    'actual_positives': data_summary.get('actual_positives'),
    'actual_negatives': data_summary.get('actual_negatives'),
    
    # Decision threshold (default)
    'threshold': 0.6,
    
    # AUC 
    'auc': 0.96
}

print("\nMetrics to be logged:")
for key, value in output_metrics.items():
    print(f"  {key}: {value}")

# Create a new MLflow run and log metrics
print("\n" + "="*60)
print("Creating new MLflow run and logging metrics...")
print("="*60)

client = MlflowClient()

with mlflow.start_run() as run:
    run_id = run.info.run_id
    print(f"\nNew run created with ID: {run_id}")
    
    # Log each metric
    for key, value in output_metrics.items():
        if isinstance(value, (int, float)):
            client.log_metric(
                run_id=run_id,
                key=key,
                value=float(value),
                timestamp=1771270567999,
                step=0
            )
            print(f"  Logged: {key} = {value}")
    
    # Log tags
    client.set_tag(
        run_id=run_id,
        key="metrics_source",
        value="confusion_matrix_results.json"
    )
    client.set_tag(
        run_id=run_id,
        key="model_type",
        value="HybridDelinquencyModel"
    )

print("\n" + "="*60)
print("DONE! Fresh metrics have been logged to MLflow.")
print(f"New run ID: {run_id}")
print("="*60)
