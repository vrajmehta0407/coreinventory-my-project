/**
 * AI Controller — proxies requests from Node.js to Python AI service.
 * All routes are JWT-protected (auth middleware applied in routes file).
 */
const axios = require('axios');

const AI_BASE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
const AI_KEY      = process.env.AI_INTERNAL_KEY || 'coreinventory-ai-secret-key';

const aiHeaders = { 'x-internal-key': AI_KEY, 'Content-Type': 'application/json' };

async function proxy(req, res, next, method, path, bodyOverride) {
  try {
    const url    = `${AI_BASE_URL}${path}`;
    const body   = bodyOverride || req.body;
    const response = method === 'post'
      ? await axios.post(url, body, { headers: aiHeaders, timeout: 30000 })
      : await axios.get(url, { headers: aiHeaders, params: req.query, timeout: 30000 });
    res.json(response.data);
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || err.code === 'ECONNRESET') {
      return res.status(503).json({ success: false, error: 'AI service is unavailable. Please ensure the Python AI service is running on port 8000.' });
    }
    if (err.response) {
      return res.status(err.response.status).json({ success: false, error: err.response.data?.detail || 'AI service error' });
    }
    next(err);
  }
}

const forecast          = (req, res, next) => proxy(req, res, next, 'get',  '/forecast');
const reorderSuggestions= (req, res, next) => proxy(req, res, next, 'get',  '/reorder-suggestions');
const lowStock          = (req, res, next) => proxy(req, res, next, 'get',  '/low-stock');
const deadStock         = (req, res, next) => proxy(req, res, next, 'get',  '/dead-stock');
const anomalyDetection  = (req, res, next) => proxy(req, res, next, 'get',  '/anomaly-detection');
const insights          = (req, res, next) => proxy(req, res, next, 'get',  '/insights');
const categorize        = (req, res, next) => proxy(req, res, next, 'post', '/categorize');
const optimize          = (req, res, next) => proxy(req, res, next, 'get',  '/optimize');
const assistant         = (req, res, next) => proxy(req, res, next, 'post', '/assistant');
const health            = (req, res, next) => proxy(req, res, next, 'get',  '/health');

module.exports = { forecast, reorderSuggestions, lowStock, deadStock, anomalyDetection, insights, categorize, optimize, assistant, health };
