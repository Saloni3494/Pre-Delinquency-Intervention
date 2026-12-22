import os
import sys
import threading
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.append(str(BASE_DIR))

MLFLOW_TRACKING_URI = os.getenv("MLFLOW_TRACKING_URI", "http://127.0.0.1:5000")
MODEL_URI = os.getenv("MLFLOW_MODEL_URI", "models:/HybridDelinquencyModel/1")

_model = None
_model_error = None
_load_lock = threading.Lock()


def _load_model():
    global _model, _model_error
    if _model is not None:
        return _model

    with _load_lock:
        if _model is not None:
            return _model

        try:
            import mlflow
            import mlflow.pyfunc

            mlflow.set_tracking_uri(MLFLOW_TRACKING_URI)
            print(f"Loading MLflow model from {MODEL_URI} ({MLFLOW_TRACKING_URI})...")
            _model = mlflow.pyfunc.load_model(MODEL_URI)
            _model_error = None
            print("Model loaded successfully.")
            return _model
        except Exception as exc:
            _model_error = str(exc)
            print(f"MLflow model unavailable: {_model_error}")
            raise RuntimeError(f"MLflow model unavailable: {_model_error}") from exc


def get_model_status():
    return {
        "loaded": _model is not None,
        "tracking_uri": MLFLOW_TRACKING_URI,
        "model_uri": MODEL_URI,
        "error": _model_error,
    }


def predict(features_df):
    model = _load_model()
    return model.predict(features_df)
