# MLflow Model Serving

This directory contains the FastAPI server to serve the registered MLflow HybridDelinquencyModel.

## Files

- `app.py` - FastAPI server that loads and serves the MLflow model
- `test_model.py` - Test script to verify model loading
- `requirements.txt` - Python dependencies for serving
- `hybrid_wrapper.py` - The model wrapper class
- `log_model.py` - Script to log and register the model to MLflow

## Setup

1. Install dependencies:
```
bash
pip install -r requirements.txt
```

2. Make sure the MLflow tracking database exists:
```
bash
# The mlflow.db should be in the serving directory
```

## Running the Server

### Option 1: Run directly with Python
```
bash
cd backend/serving
python app.py
```

### Option 2: Run with Uvicorn
```
bash
cd backend/serving
uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```

The server will start on http://localhost:8000

## API Endpoints

- `GET /` - Health check and model info
- `GET /health` - Health check
- `POST /predict` - Make predictions
- `POST /predict_proba` - Get risk probabilities

## Example Request

```
json
POST /predict
{
  "features": [
    {
      "feature1": 0.1,
      "feature2": 0.4,
      "feature3": 0.7
    }
  ]
}
```

Response:
```
json
{
  "predictions": [
    {
      "risk_score": 0.25,
      "risk_band": "LOW",
      "model_type": "Hybrid_Stack_v1"
    }
  ]
}
```

## Testing Model Loading

To test if the model can be loaded correctly:
```
bash
python test_model.py
