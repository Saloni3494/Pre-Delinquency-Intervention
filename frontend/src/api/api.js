import axios from "axios";

const BASE_URL = "http://127.0.0.1:8000";

export const fetchPrediction = async (customerId) => {
  const res = await axios.get(`${BASE_URL}/predict/${customerId}`);
  return res.data;
};

export const fetchMetrics = async () => {
  const res = await axios.get(`${BASE_URL}/metrics`);
  return res.data;
};

// Real-time data fetching functions
export const fetchRealtimeMetrics = async () => {
  const res = await axios.get(`${BASE_URL}/metrics/realtime`);
  return res.data;
};

export const fetchPortfolioMetrics = async () => {
  const res = await axios.get(`${BASE_URL}/metrics/portfolio`);
  return res.data;
};

export const fetchRecentTransactions = async (limit = 50) => {
  const res = await axios.get(`${BASE_URL}/transactions/recent?limit=${limit}`);
  return res.data;
};

export const fetchRecentAlerts = async (limit = 20) => {
  const res = await axios.get(`${BASE_URL}/alerts/recent?limit=${limit}`);
  return res.data;
};

// Server-Sent Events (SSE) for real-time transaction stream
export const createTransactionStream = (onMessage, onError) => {
  const eventSource = new EventSource(`${BASE_URL}/stream/transactions`);
  
  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (error) {
      console.error("Error parsing transaction stream data:", error);
    }
  };
  
  eventSource.onerror = (error) => {
    console.error("Transaction stream error:", error);
    if (onError) onError(error);
  };
  
  return eventSource;
};

// Server-Sent Events (SSE) for real-time alert stream
export const createAlertStream = (onMessage, onError) => {
  const eventSource = new EventSource(`${BASE_URL}/stream/alerts`);
  
  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (error) {
      console.error("Error parsing alert stream data:", error);
    }
  };
  
  eventSource.onerror = (error) => {
    console.error("Alert stream error:", error);
    if (onError) onError(error);
  };
  
  return eventSource;
};

// Fetch customer details by customer ID
export const fetchCustomerDetails = async (customerId) => {
  const res = await axios.get(`${BASE_URL}/customer/${customerId}`);
  return res.data;
};

// ========================
// MODEL PERFORMANCE API
// ========================

// Fetch model performance metrics (AUC, precision, recall, F1, confusion matrix)
export const fetchModelPerformance = async () => {
  const res = await axios.get(`${BASE_URL}/model/performance`);
  return res.data;
};

// Fetch model version history
export const fetchModelVersions = async () => {
  const res = await axios.get(`${BASE_URL}/model/versions`);
  return res.data;
};

// Fetch model feature importance/factors
export const fetchModelFactors = async () => {
  const res = await axios.get(`${BASE_URL}/model/factors`);
  return res.data;
};

// Fetch feature drift detection data (PSI values)
export const fetchFeatureDrift = async () => {
  const res = await axios.get(`${BASE_URL}/model/drift`);
  return res.data;
};

// Fetch training history and retraining schedule
export const fetchTrainingHistory = async () => {
  const res = await axios.get(`${BASE_URL}/model/training-history`);
  return res.data;
};
