"""
Script to delete old MLflow runs and metrics.
This solves the issue of "old positives and negatives" being fetched
by cleaning up old/incorrect metrics from the MLflow database.

Usage:
    python delete_old_mlflow_metrics.py
"""
import os
import sys

# Set MLflow tracking URI
db_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "mlflow.db"))
tracking_uri = f"sqlite:///{db_path}"

print(f"Using MLflow tracking URI: {tracking_uri}")
print(f"Database path: {db_path}")
print(f"Database exists: {os.path.exists(db_path)}")

os.environ["MLFLOW_TRACKING_URI"] = tracking_uri

import mlflow
from mlflow.tracking import MlflowClient

mlflow.set_tracking_uri(tracking_uri)
client = MlflowClient()

def delete_old_runs():
    """Delete old MLflow runs to clear stale metrics"""
    
    print("\n" + "="*60)
    print("DELETING OLD MLFLOW RUNS AND METRICS")
    print("="*60)
    
    # Get all experiments
    experiments = client.search_experiments()
    print(f"\nFound {len(experiments)} experiment(s)")
    
    total_deleted = 0
    
    for exp in experiments:
        print(f"\n--- Experiment: {exp.name} (ID: {exp.experiment_id}) ---")
        
        # Get all runs in this experiment
        runs = client.search_runs(experiment_ids=[exp.experiment_id], filter_string="", max_results=1000)
        print(f"Found {len(runs)} run(s)")
        
        if runs:
            print("\nRuns found:")
            for run in runs:
                run_id = run.info.run_id
                start_time = run.info.start_time
                end_time = run.info.end_time
                status = run.info.status
                
                # Get metrics for this run
                metrics = run.data.metrics
                metrics_str = ", ".join([f"{k}: {v}" for k, v in metrics.items()]) if metrics else "No metrics"
                
                print(f"  - Run ID: {run_id}")
                print(f"    Status: {status}, Start: {start_time}")
                print(f"    Metrics: {metrics_str}")
                
                # Delete this run
                try:
                    client.delete_run(run_id)
                    print(f"    ✓ Deleted run {run_id}")
                    total_deleted += 1
                except Exception as e:
                    print(f"    ✗ Failed to delete run {run_id}: {e}")
    
    print(f"\n{'='*60}")
    print(f"Total runs deleted: {total_deleted}")
    print("="*60)

def verify_deletion():
    """Verify that metrics have been deleted"""
    print("\n" + "="*60)
    print("VERIFYING DELETION")
    print("="*60)
    
    experiments = client.search_experiments()
    print(f"\nRemaining experiments: {len(experiments)}")
    
    total_runs = 0
    for exp in experiments:
        runs = client.search_runs(experiment_ids=[exp.experiment_id], filter_string="", max_results=1000)
        print(f"  - {exp.name}: {len(runs)} run(s)")
        total_runs += len(runs)
    
    print(f"\nTotal remaining runs: {total_runs}")
    
    # Check for registered models and their metrics
    print("\n--- Checking registered models ---")
    try:
        registered_models = client.search_registered_models()
        for model in registered_models:
            print(f"  Model: {model.name}")
            for version in model.latest_versions:
                print(f"    Version: {version.version}, Run ID: {version.run_id}")
                
                # Try to get metrics from this run
                try:
                    run = client.get_run(version.run_id)
                    metrics = run.data.metrics
                    if metrics:
                        print(f"    Metrics: {metrics}")
                    else:
                        print(f"    No metrics found")
                except Exception as e:
                    print(f"    Error getting run: {e}")
    except Exception as e:
        print(f"  Error searching registered models: {e}")

def main():
    print("\n" + "="*60)
    print("MLFLOW METRICS CLEANUP TOOL")
    print("="*60)
    
    if not os.path.exists(db_path):
        print(f"\nERROR: MLflow database not found at: {db_path}")
        print("No MLflow data to delete.")
        return
    
    # Show current state before deletion
    print("\n--- Current State ---")
    experiments = client.search_experiments()
    print(f"Total experiments: {len(experiments)}")
    
    total_runs = 0
    for exp in experiments:
        runs = client.search_runs(experiment_ids=[exp.experiment_id], filter_string="", max_results=1000)
        total_runs += len(runs)
    
    print(f"Total runs: {total_runs}")
    
    # Auto-confirm deletion (skip prompt)
    print("\n" + "="*60)
    print("Auto-confirming deletion of old MLflow runs and metrics...")
    print("="*60)
    
    # Delete old runs
    delete_old_runs()
    
    # Verify deletion
    verify_deletion()
    
    print("\n" + "="*60)
    print("DONE! Old MLflow metrics have been deleted.")
    print("You can now log fresh metrics using the logging scripts.")
    print("="*60)

if __name__ == "__main__":
    main()
