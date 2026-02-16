<!-- To show the working of feast: -->

1. terminal 1:
    cd backend
    uvicorn inference_service.main:app --reload

2. terminal 2:
    cd backend\serving
    mlflow server --host 127.0.0.1 --port 5000

3. Open http://127.0.0.1:8000/docs in browser



<!-- Real time transaction stream using kafka + Feast(Feature Store) + MLFlow -->

1. terminal 1: (start kafka -> controller + broker)
    cd C:\kafka
    bin\windows\kafka-server-start.bat config\server.properties

2. terminal 2: (start fastAPI)
    cd backend
    uvicorn inference_service.main:app --reload

3. terminal 3: (start mlflow)
    cd backend\serving
    mlflow server --host 127.0.0.1 --port 5000

4. terminal 4: (start consumer)
    cd backend
    python -m streaming.consumer

5. terminal 5: (start producer)
    cd backend\streaming
    python producer.py

