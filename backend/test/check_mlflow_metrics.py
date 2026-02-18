"""
Script to check and retrieve actual MLflow model metrics from the local database
"""
import os
import sys

# Set the MLflow tracking URI to the local SQLite database
# This should be an absolute path for reliability
db_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "mlflow.db"))
tracking_uri = f"sqlite:///{db_path}"

print(f"Using MLflow tracking URI: {tracking_uri}")
print(f"Database exists: {os.path.exists(db_path)}")

os.environ["MLFLOW_TRACKING_URI"] = tracking_uri

import mlflow
from mlflow.tracking import MlflowClient

mlflow.set_tracking_uri(tracking_uri)
client = MlflowClient()

# List all experiments
print("\n=== Experiments ===")
experiments = client.search_experiments()
for exp in experiments:
    print(f"Experiment: {exp.name} (ID: {exp.experiment_id})")

# Search for the model
model_name = "HybridDelinquencyModel"
print(f"\n=== Searching for model: {model_name} ===")
versions = client.search_model_versions(f"name='{model_name}'")

if not versions:
    print("No model versions found!")
    # Let's search for any registered models
    print("\n=== All registered models ===")
    try:
        registered_models = client.search_registered_models()
        for model in registered_models:
            print(f"  - {model.name}")
            for version in model.latest_versions:
                print(f"    Version: {version.version}, Status: {version.current_stage}")
    except Exception as e:
        print(f"Error searching registered models: {e}")
else:
    print(f"Found {len(versions)} version(s)")
    for v in versions:
        print(f"  Version: {v.version}, Stage: {v.current_stage}, Run ID: {v.run_id}")
    
    # Get the latest version
    latest = max(versions, key=lambda x: int(x.version))
    run_id = latest.run_id
    
    print(f"\n=== Getting run data for run_id: {run_id} ===")
    run = client.get_run(run_id)
    
    print("\nMetrics:")
    if run.data.metrics:
        for key, value in run.data.metrics.items():
            print(f"  {key}: {value}")
    else:
        print("  No metrics found!")
    
    print("\nParameters:")
    if run.data.params:
        for key, value in run.data.params.items():
            print(f"  {key}: {value}")
    else:
        print("  No parameters found!")
    
    print("\nTags:")
    if run.data.tags:
        for key, value in run.data.tags.items():
            print(f"  {key}: {value}")
    else:
        print("  No tags found!")
    
    # Try to get metric history
    print("\n=== Metric History ===")
    metric_names = ["auc", "precision", "recall", "f1_score", "f1"]
    for metric_name in metric_names:
        try:
            history = client.get_metric_history(run_id, metric_name)
            if history:
                print(f"\n{metric_name}:")
                for m in history:
                    print(f"  {m.timestamp}: {m.value}")
        except Exception as e:
            print(f"Could not get history for {metric_name}: {e}")
