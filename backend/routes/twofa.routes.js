const router = require('express').Router();
const c = require('../controllers/twofa.controller');
const auth = require('../middleware/auth');

router.get('/status',  auth, c.status);   // Is 2FA enabled?
router.get('/setup',   auth, c.setup);    // Generate secret + QR code
router.post('/enable', auth, c.enable);   // Confirm token → enable
router.post('/disable',auth, c.disable);  // Confirm token → disable
router.post('/verify', auth, c.verify);   // Login step 2 → full JWT
module.exports = router;
