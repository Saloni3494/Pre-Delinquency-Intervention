# Hosting & Deployment Guide

This repository now includes configs for two hosting options:

1. **Vercel (Frontend) + Render (Backend)** — easiest for a public dashboard URL.
2. **Docker Compose (Single VPS / Local)** — best for running the full stack (including optional MLflow + Kafka).

> **Note on missing local ML artifacts:**  
> `backend/models/`, `backend/mlflow.db`, `backend/serving/mlruns/`, and `backend/pre_delinquency_feature_store/data/` are gitignored and not in this repo. The backend starts cleanly in **demo/seeded mode** without them (dashboard metrics, monitoring, alerts, interventions, and model performance views work immediately). Live `/predict/{customer_id}` and `/customer/{customer_id}` scoring require restoring those files and using `backend/requirements.txt`.

---

## Option 1: Vercel (Frontend) + Render (Backend)

### 1. Deploy Backend on Render
1. Push your updated code to GitHub.
2. In Render, click **New → Blueprint** and select this repository (it detects [render.yaml](render.yaml)).
   - Default uses `requirements.lite.txt` so it fits comfortably on the **512 MB Free plan**.
   - To enable real MLflow/Feast/PyTorch inference on a higher-RAM plan (2 GB+), set `REQUIREMENTS_FILE=requirements.txt` in the Docker build args and configure `MLFLOW_TRACKING_URI` + `FEAST_REPO_PATH`.
3. Copy your deployed backend URL (e.g. `https://riskshield-backend.onrender.com`).
4. Verify `GET https://<your-backend-url>/health` returns `{"status": "ok", ...}`.

### 2. Deploy Frontend on Vercel
1. In Vercel, import this repository.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite** (build command `npm run build`, output directory `dist`).
4. Add environment variable:
   - `VITE_API_URL` = `https://<your-backend-url>` (no trailing slash).
5. Deploy. SPA routing is handled automatically by [frontend/vercel.json](frontend/vercel.json).

### 3. Lock Down CORS
Back in Render, update `CORS_ORIGINS` from `*` to your exact Vercel URL (comma-separated if multiple):
```env
CORS_ORIGINS=https://your-app.vercel.app
```

---

## Option 2: Docker Compose (Any VPS / Local)

### Dashboard + API (Demo / Seeded Mode)
```bash
docker compose up --build
```
- Frontend: `http://localhost:8080`
- Backend API & Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

To point the frontend at a public domain or server IP:
```bash
VITE_API_URL=https://api.yourdomain.com CORS_ORIGINS=https://yourdomain.com docker compose up --build
```

### Full Stack (with MLflow + Kafka + Feast)
First restore your gitignored files on the host:
- `backend/mlflow.db` and `backend/serving/mlruns/`
- `backend/models/` (if registering/re-logging models)
- `backend/pre_delinquency_feature_store/feature_repo/data/` (`registry.db`, `online_store.db`, parquet files)

Then start with the `full` profile and full ML dependencies:
```bash
BACKEND_REQUIREMENTS_FILE=requirements.txt docker compose --profile full up --build
```

---

## Environment Variables Reference

| Service | Variable | Default | Purpose |
| --- | --- | --- | --- |
| Frontend | `VITE_API_URL` | `http://127.0.0.1:8000` | Base URL for FastAPI backend |
| Backend | `CORS_ORIGINS` | `*` | Comma-separated allowed origins |
| Backend | `SEED_SAMPLE_DATA` | `true` | Seed sample transactions on startup when empty |
| Backend | `MLFLOW_TRACKING_URI` | `http://127.0.0.1:5000` | MLflow tracking server URI |
| Backend | `MLFLOW_MODEL_URI` | `models:/HybridDelinquencyModel/1` | MLflow pyfunc model URI |
| Backend | `MLFLOW_MODEL_NAME` | `HybridDelinquencyModel` | Registry name for `/model/performance` |
| Backend | `FEAST_REPO_PATH` | `backend/pre_delinquency_feature_store/feature_repo` | Path to Feast feature repo |
| Streaming | `KAFKA_BOOTSTRAP_SERVERS` | `localhost:9092` | Kafka broker address |
| Streaming | `FASTAPI_URL` | `http://127.0.0.1:8000` | Backend URL called by Kafka consumer |
