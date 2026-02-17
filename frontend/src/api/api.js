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
