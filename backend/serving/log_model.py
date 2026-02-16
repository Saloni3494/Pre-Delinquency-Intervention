import mlflow
import mlflow.pyfunc
import os
from backend.hybrid_wrapper import HybridDelinquencyModel

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

MODEL_NAME = "HybridDelinquencyModel"

with mlflow.start_run() as run:

    mlflow.pyfunc.log_model(
        artifact_path="hybrid_delinquency_model",
        python_model=HybridDelinquencyModel(),
        artifacts={
            "scaler": os.path.join(BASE_DIR, "models", "sequence_scaler.pkl"),
            "lgb": os.path.join(BASE_DIR, "models", "lgb_model.pkl"),
            "xgb": os.path.join(BASE_DIR, "models", "xgb_model.pkl"),
            "cat": os.path.join(BASE_DIR, "models", "cat_model.pkl"),
            "meta": os.path.join(BASE_DIR, "models", "meta_model.pkl"),
            "lstm": os.path.join(BASE_DIR, "models", "best_lstm_model_v2.pth"),
        }
    )

    model_uri = f"runs:/{run.info.run_id}/hybrid_delinquency_model"

    mlflow.register_model(model_uri=model_uri, name=MODEL_NAME)

print("Model logged and registered.")
