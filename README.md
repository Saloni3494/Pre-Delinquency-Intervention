<!-- To show the working of feast: -->

1. terminal 1:
    cd backend
    uvicorn inference_service.main:app --reload

2. terminal 2:
    cd backend\serving
    mlflow server --host 127.0.0.1 --port 5000

3. Open http://127.0.0.1:8000/docs in browser