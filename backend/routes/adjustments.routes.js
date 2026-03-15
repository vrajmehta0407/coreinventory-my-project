const router = require('express').Router();
const c = require('../controllers/adjustments.controller');
const auth = require('../middleware/auth');
router.get('/', auth, c.list);
router.post('/', auth, c.create);
router.get('/:id', auth, c.getOne);
module.exports = router;
