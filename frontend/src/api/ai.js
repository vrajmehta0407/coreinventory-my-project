import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function getHeaders() {
  const token = JSON.parse(localStorage.getItem('auth-storage') || '{}')?.state?.token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const ai = {
  health: () =>
    axios.get(`${API_BASE}/ai/health`, { headers: getHeaders() }).then(r => r.data),

  forecast: (productId, days = 7) =>
    axios.get(`${API_BASE}/ai/forecast`, {
      headers: getHeaders(),
      params: { product_id: productId, days }
    }).then(r => r.data),

  reorderSuggestions: () =>
    axios.get(`${API_BASE}/ai/reorder-suggestions`, { headers: getHeaders() }).then(r => r.data),

  lowStock: (thresholdDays = 7) =>
    axios.get(`${API_BASE}/ai/low-stock`, {
      headers: getHeaders(),
      params: { threshold_days: thresholdDays }
    }).then(r => r.data),

  deadStock: (thresholdDays = 90) =>
    axios.get(`${API_BASE}/ai/dead-stock`, {
      headers: getHeaders(),
      params: { threshold_days: thresholdDays }
    }).then(r => r.data),

  anomalyDetection: (daysBack = 30) =>
    axios.get(`${API_BASE}/ai/anomaly-detection`, {
      headers: getHeaders(),
      params: { days_back: daysBack }
    }).then(r => r.data),

  insights: () =>
    axios.get(`${API_BASE}/ai/insights`, { headers: getHeaders() }).then(r => r.data),

  categorize: (name, description = '') =>
    axios.post(`${API_BASE}/ai/categorize`, { name, description }, { headers: getHeaders() }).then(r => r.data),

  optimize: () =>
    axios.get(`${API_BASE}/ai/optimize`, { headers: getHeaders() }).then(r => r.data),

  assistant: (query) =>
    axios.post(`${API_BASE}/ai/assistant`, { query }, { headers: getHeaders() }).then(r => r.data),
};

export default ai;
