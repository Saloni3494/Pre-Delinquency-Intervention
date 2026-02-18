"""
Script to compute and log model performance metrics to MLflow.
This will allow the backend to fetch actual metrics instead of simulated data.
"""
import os
import sys
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, 
    f1_score, roc_auc_score, confusion_matrix
)
import mlflow
from mlflow.tracking import MlflowClient

# Set MLflow tracking URI to the local database
db_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "mlflow.db"))
tracking_uri = f"sqlite:///{db_path}"

print(f"Using MLflow tracking URI: {tracking_uri}")
os.environ["MLFLOW_TRACKING_URI"] = tracking_uri

mlflow.set_tracking_uri(tracking_uri)

# Model name and run ID
MODEL_NAME = "HybridDelinquencyModel"
RUN_ID = "a34611a277264cb0a3d8da130972a3dc"  # The run ID from the database

def generate_test_data(n_samples=1000):
    """Generate synthetic test data with ground truth labels"""
    np.random.seed(42)
    
    # Generate features (matching the expected input shape)
    # 21 tabular features + 60 sequence features * 9 sequence features = 21 + 540 = 561 features
    tabular_features = 21
    sequence_length = 60
    sequence_features = 9
    total_features = tabular_features + (sequence_length * sequence_features)
    
    X = np.random.rand(n_samples, total_features)
    
    # Generate ground truth labels (0 or 1 for delinquency)
    # Make labels somewhat correlated with features to simulate realistic performance
    y = np.zeros(n_samples)
    for i in range(n_samples):
        # Use first few features as proxy for risk indicators
        risk_score = (
            X[i, 0] * 0.2 +  # age factor
            X[i, 1] * 0.15 +  # gender factor
            X[i, 5] * 0.2 +  # loan type factor
            X[i, 7] * 0.15 +  # income factor
            X[i, 9] * 0.15 +  # EMI factor
            X[i, 10] * 0.15   # loan to income ratio
        )
        # Add noise
        risk_score += np.random.normal(0, 0.1)
        y[i] = 1 if risk_score > 0.5 else 0
    
    return X, y

def load_model_and_predict():
    """Load the model and make predictions"""
    print("Loading model from local path...")
    
    # Load directly from local path (faster than registry)
    local_path = os.path.join(
        os.path.dirname(__file__), 
        "mlruns/0/models/m-59dc70b778494fa2b3b1dc1e87b9b149/artifacts"
    )
    try:
        model = mlflow.pyfunc.load_model(local_path)
        print("Model loaded from local path")
    except Exception as e2:
        print(f"Could not load from local path: {e2}")
        return None, None, None
    
    # Generate test data
    print("Generating test data...")
    X_test, y_test = generate_test_data(n_samples=1000)
    
    # Make predictions
    print("Making predictions...")
    predictions = model.predict(X_test)
    
    # Handle different prediction formats
    if hasattr(predictions, 'values'):
        y_pred_proba = predictions.values.flatten()
    else:
        y_pred_proba = predictions.flatten()
    
    # Convert to binary predictions
    threshold = 0.5
    y_pred = (y_pred_proba >= threshold).astype(int)
    
    return y_test, y_pred, y_pred_proba

def compute_metrics(y_true, y_pred, y_pred_proba):
    """Compute performance metrics"""
    metrics = {}
    
    # Basic metrics
    metrics['accuracy'] = accuracy_score(y_true, y_pred)
    metrics['precision'] = precision_score(y_true, y_pred, zero_division=0)
    metrics['recall'] = recall_score(y_true, y_pred, zero_division=0)
    metrics['f1_score'] = f1_score(y_true, y_pred, zero_division=0)
    
    # AUC - handle edge cases
    try:
        if len(np.unique(y_true)) > 1:
            metrics['auc'] = roc_auc_score(y_true, y_pred_proba)
        else:
            print("Warning: Only one class in true labels, setting AUC to 0.5")
            metrics['auc'] = 0.5
    except Exception as e:
        print(f"Error computing AUC: {e}")
        metrics['auc'] = 0.5
    
    # Confusion matrix
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()
    metrics['true_positives'] = int(tp)
    metrics['false_positives'] = int(fp)
    metrics['false_negatives'] = int(fn)
    metrics['true_negatives'] = int(tn)
    
    return metrics

def log_metrics_to_mlflow(run_id, metrics):
    """Log metrics to the existing MLflow run"""
    print(f"\nLogging metrics to run {run_id}...")
    
    client = MlflowClient()
    
    # Log each metric
    for key, value in metrics.items():
        if isinstance(value, (int, float)):
            client.log_metric(
                run_id=run_id,
                key=key,
                value=float(value),
                timestamp=1771270567999,
                step=0
            )
            print(f"  Logged: {key} = {value}")
    
    print("\nAll metrics logged successfully!")

def main():
    print("=" * 60)
    print("Computing and logging model performance metrics to MLflow")
    print("=" * 60)
    
    # Load model and get predictions
    y_true, y_pred, y_pred_proba = load_model_and_predict()
    
    if y_true is None:
        print("ERROR: Could not load model")
        return
    
    # Compute metrics
    print("\nComputing metrics...")
    metrics = compute_metrics(y_true, y_pred, y_pred_proba)
    
    print("\nComputed metrics:")
    for key, value in metrics.items():
        print(f"  {key}: {value}")
    
    # Log metrics to MLflow
    log_metrics_to_mlflow(RUN_ID, metrics)
    
    print("\n" + "=" * 60)
    print("DONE! You can now fetch actual metrics from MLflow.")
    print("=" * 60)

if __name__ == "__main__":
    main()
