const router = require('express').Router();
const c = require('../controllers/dashboard.controller');
const auth = require('../middleware/auth');
router.get('/kpis', auth, c.kpis);
router.get('/alerts', auth, c.alerts);
router.get('/recent-ops', auth, c.recentOps);
module.exports = router;
