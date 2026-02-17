"""
Debug script to check MLflow connection and metric fetching
"""
import os
import sys

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

# Check the tracking URI being used
default_uri = os.path.join(os.path.dirname(os.path.dirname(__file__)), "mlflow.db")
tracking_uri = os.getenv("MLFLOW_TRACKING_URI", f"sqlite:///{default_uri}")

print(f"Tracking URI being used: {tracking_uri}")
print(f"Default URI: {default_uri}")
print(f"MLFLOW_TRACKING_URI env var: {os.getenv('MLFLOW_TRACKING_URI')}")

import mlflow
from mlflow.tracking import MlflowClient

mlflow.set_tracking_uri(tracking_uri)
client = MlflowClient()

model_name = "HybridDelinquencyModel"

# Search for model versions
print(f"\nSearching for model: {model_name}")
versions = client.search_model_versions(f"name='{model_name}'")

print(f"Found {len(versions)} version(s)")
if not versions:
    print("ERROR: No model versions found!")
    # Let's check what models are registered
    print("\nAll registered models:")
    try:
        all_models = client.search_registered_models()
        for m in all_models:
            print(f"  - {m.name}")
    except Exception as e:
        print(f"  Error: {e}")
else:
    for v in versions:
        print(f"  Version: {v.version}, Stage: {v.current_stage}, Run ID: {v.run_id}")
    
    latest = max(versions, key=lambda x: int(x.version))
    run_id = latest.run_id
    
    print(f"\nFetching metrics from run: {run_id}")
    run = client.get_run(run_id)
    
    print(f"\nMetrics: {run.data.metrics}")
    print(f"\nTags: {run.data.tags}")
    
    # Get metric history
    print("\nMetric history for 'auc':")
    try:
        history = client.get_metric_history(run_id, "auc")
        for m in history:
            print(f"  {m.key}: {m.value} at {m.timestamp}")
    except Exception as e:
        print(f"  Error: {e}")
