const router = require('express').Router();
const c = require('../controllers/categories.controller');
const auth = require('../middleware/auth');
router.get('/', auth, c.list);
router.post('/', auth, c.create);
router.put('/:id', auth, c.update);
router.delete('/:id', auth, c.remove);
module.exports = router;
