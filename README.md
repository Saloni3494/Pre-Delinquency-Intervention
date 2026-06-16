# RiskShield – AI-Powered Pre-Delinquency Intervention Engine

PreDelinQ AI is an end-to-end pre-delinquency intervention platform that combines real-time transaction monitoring, feature-store-backed inference, explainability views, and intervention orchestration to help identify and mitigate customer credit risk early.

---

## Project Overview

This repository contains:

- **Backend API (FastAPI)** for risk scoring, metrics, model performance data, customer 360 details, and intervention workflows.
- **Streaming layer (Kafka)** for real-time transaction ingestion and alert generation.
- **Feature Store (Feast)** for consistent feature retrieval during inference.
- **Model lifecycle integration (MLflow)** for tracking metrics, runs, and model metadata.
- **Frontend dashboard (React + Vite + Tailwind + shadcn/ui)** for portfolio monitoring, explainability, alerts, decisions, and admin/compliance views.

---

## Architecture (High-Level)

1. Transactions are generated (simulated producer) and published to Kafka topic `pre_delinquency.transaction_stream`.
2. Consumer reads transactions, calls backend prediction endpoint (`/predict/{customer_id}`), enriches events with risk score/band, and pushes data back to backend ingestion endpoints.
3. Backend stores events in-memory and exposes real-time & historical style endpoints for dashboards.
4. Backend uses Feast + model loader for scoring and MLflow for model performance/metrics context.
5. Frontend consumes backend APIs for visual monitoring, customer insights, decision engine views, and intervention tracking.

---

## Repository Structure

```text
Pre-Delinquency-Intervention/
├── backend/
│   ├── inference_service/         # FastAPI app + prediction, metrics, interventions
│   ├── streaming/                 # Kafka producer/consumer
│   ├── pre_delinquency_feature_store/
│   │   ├── data/                  # Source JSON datasets
│   │   ├── feature_pipeline/      # Conversion pipeline (JSON -> Parquet)
│   │   └── feature_repo/          # Feast feature definitions/config
│   ├── models/                    # Trained model artifacts
│   ├── serving/                   # MLflow model serving helpers/scripts
│   └── test/                      # Utility/testing scripts
├── frontend/
│   └── src/
│       ├── pages/                 # Dashboard pages
│       ├── components/            # Reusable UI components
│       └── api/                   # API integration helpers
└── README.md
```

---

## Key Backend Endpoints

The backend (`backend/inference_service/main.py`) exposes endpoints including:

- **Prediction & customer context**
  - `GET /predict/{customer_id}`
  - `GET /customer/{customer_id}`
- **Monitoring & event streams**
  - `GET /metrics`
  - `GET /metrics/realtime`
  - `GET /metrics/alerts`
  - `GET /metrics/portfolio`
  - `GET /transactions/recent`
  - `GET /alerts/recent`
  - `GET /stream/transactions`
  - `GET /stream/alerts`
  - `GET /stream/interventions`
- **Event ingestion**
  - `POST /ingest/transaction`
  - `POST /ingest/alert`
- **Model intelligence**
  - `GET /model/performance`
  - `GET /model/versions`
  - `GET /model/factors`
  - `GET /model/drift`
  - `GET /model/training-history`
- **Interventions**
  - `GET /interventions/recommended`
  - `POST /interventions/send`
  - `GET /interventions/recent`
  - `GET /interventions/metrics`

Interactive docs are available through FastAPI Swagger UI.

---

## Frontend Views (Routes)

Configured in `frontend/src/App.jsx`:

- `/` → Portfolio Overview
- `/monitoring` → Real-Time Monitoring
- `/customer` → Customer 360
- `/explainability` → Explainability
- `/decision-engine` → Decision Engine
- `/intervention` → Intervention Management
- `/alerts` → Alert Management
- `/model` → Model Performance
- `/admin` → Admin & Compliance

---

## Technology Stack

### Backend
- Python
- FastAPI
- Feast
- MLflow
- PyTorch / scikit-learn ecosystem
- Kafka (`kafka-python` clients in streaming scripts)

### Frontend
- React 18 + Vite
- React Router
- Tailwind CSS
- shadcn/ui + Radix UI
- TanStack Query
- Recharts

---

## Prerequisites

Install and configure:

1. **Python 3.10+** (recommended)
2. **Node.js 18+** and npm
3. **Kafka** running locally (for streaming mode)
4. **MLflow** dependencies (installed via backend requirements)

---

## Setup Instructions

### 1) Backend setup

```bash
cd backend
pip install -r requirements.txt
```

### 2) Frontend setup

```bash
cd frontend
npm install
```

---

## Running the Platform

### A) Dashboard + API (without Kafka stream)

Terminal 1 (Backend API):

```bash
cd backend
uvicorn inference_service.main:app --reload
```

Terminal 2 (MLflow server):

```bash
cd backend/serving
mlflow server --host 127.0.0.1 --port 5000
```

Terminal 3 (Frontend):

```bash
cd frontend
npm run dev
```

Open:
- Frontend URL shown by Vite (commonly `http://127.0.0.1:5173`)
- Backend docs: `http://127.0.0.1:8000/docs`

### B) Real-time mode (Kafka + Feast + MLflow)

Terminal 1 (Kafka broker/controller):

```bash
cd C:\kafka
bin\windows\kafka-server-start.bat config\server.properties
```

Terminal 2 (FastAPI):

```bash
cd backend
uvicorn inference_service.main:app --reload
```

Terminal 3 (MLflow):

```bash
cd backend\serving
mlflow server --host 127.0.0.1 --port 5000
```

Terminal 4 (Kafka consumer):

```bash
cd backend
python -m streaming.consumer
```

Terminal 5 (Kafka producer):

```bash
cd backend\streaming
python producer.py
```

Terminal 6 (Frontend):

```bash
cd frontend
npm run dev
```

---

## Feast Notes

Feature store assets are in:

- `backend/pre_delinquency_feature_store/feature_repo`
- `backend/pre_delinquency_feature_store/feature_pipeline`
- `backend/pre_delinquency_feature_store/data`

The existing Feast quickstart README is available at:

- `backend/pre_delinquency_feature_store/README.md`

---

## Existing Runbook (Preserved)

Below is the original run instruction block retained from the previous README.

### To show the working of feast:

1. terminal 1:
    cd backend
    uvicorn inference_service.main:app --reload

2. terminal 2:
    cd backend\serving
    mlflow server --host 127.0.0.1 --port 5000

3. Open http://127.0.0.1:8000/docs in browser

### Real time transaction stream using kafka + Feast(Feature Store) + MLFlow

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

