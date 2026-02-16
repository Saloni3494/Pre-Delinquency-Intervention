import mlflow
import mlflow.pyfunc
from pathlib import Path
import sys
import os

# Ensure hybrid_wrapper is importable
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.append(str(BASE_DIR))

mlflow.set_tracking_uri("http://127.0.0.1:5000")

MODEL_URI = "models:/HybridDelinquencyModel/1"

print("Loading MLflow model...")
model = mlflow.pyfunc.load_model(MODEL_URI)
print("Model loaded successfully.")


def predict(features_df):
    return model.predict(features_df)
