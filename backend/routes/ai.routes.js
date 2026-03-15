const router = require('express').Router();
const auth   = require('../middleware/auth');
const c      = require('../controllers/ai.controller');

// All AI routes require a valid JWT
router.use(auth);

router.get('/health',               c.health);
router.get('/forecast',             c.forecast);
router.get('/reorder-suggestions',  c.reorderSuggestions);
router.get('/low-stock',            c.lowStock);
router.get('/dead-stock',           c.deadStock);
router.get('/anomaly-detection',    c.anomalyDetection);
router.get('/insights',             c.insights);
router.post('/categorize',          c.categorize);
router.get('/optimize',             c.optimize);
router.post('/assistant',           c.assistant);

module.exports = router;
