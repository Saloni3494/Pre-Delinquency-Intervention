"""
Test script to verify MLflow model loading and serving
"""
import os
import sys

# Set MLflow tracking URI
os.environ["MLFLOW_TRACKING_URI"] = "sqlite:///mlflow.db"

import mlflow
import mlflow.pyfunc
import pandas as pd

# Change to serving directory
os.chdir(os.path.dirname(__file__))

def test_load_from_registry():
    """Test loading model from MLflow registry"""
    try:
        model = mlflow.pyfunc.load_model("models:/HybridDelinquencyModel/latest")
        print("✓ Model loaded from registry successfully")
        return model
    except Exception as e:
        print(f"✗ Failed to load from registry: {e}")
        return None


def test_load_from_path():
    """Test loading model from local path"""
    try:
        local_path = os.path.join(
            os.path.dirname(__file__),
            "mlruns/0/models/m-66965acd90934428a1db1c6f23eccd10/artifacts"
        )
        model = mlflow.pyfunc.load_model(local_path)
        print("✓ Model loaded from local path successfully")
        return model
    except Exception as e:
        print(f"✗ Failed to load from local path: {e}")
        return None


def test_prediction(model):
    """Test making predictions"""
    if model is None:
        print("✗ Cannot test prediction - model is None")
        return
    
    # Create sample input data (should match the expected features)
    # Using dummy features for testing
    sample_data = pd.DataFrame({
        'feature1': [0.1, 0.2, 0.3],
        'feature2': [0.4, 0.5, 0.6],
        'feature3': [0.7, 0.8, 0.9]
    })
    
    try:
        predictions = model.predict(sample_data)
        print(f"✓ Prediction successful: {predictions.to_dict(orient='records')}")
    except Exception as e:
        print(f"✗ Prediction failed: {e}")


if __name__ == "__main__":
    print("Testing MLflow model loading...")
    print("=" * 50)
    
    # Try loading from registry first
    model = test_load_from_registry()
    
    # If registry fails, try local path
    if model is None:
        print("\nTrying local path...")
        model = test_load_from_path()
    
    # Test prediction
    if model is not None:
        print("\nTesting prediction...")
        test_prediction(model)
    else:
        print("\n✗ Could not load model - please check MLflow setup")
