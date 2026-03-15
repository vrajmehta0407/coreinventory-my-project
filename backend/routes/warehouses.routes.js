const router = require('express').Router();
const c = require('../controllers/warehouses.controller');
const auth = require('../middleware/auth');
router.get('/', auth, c.listWarehouses);
router.post('/', auth, c.createWarehouse);
router.put('/:id', auth, c.updateWarehouse);
router.delete('/:id', auth, c.deleteWarehouse);
router.get('/:id/locations', auth, c.getLocations);
module.exports = router;
