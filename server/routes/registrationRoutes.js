const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/authMiddleware');
const {
  getContainers,
  getSuppliers,
  getProducts,
  getShips,
  updateContainer,
  updateShip,
  updateSupplier,
  updateProduct,
} = require('../controllers/registrationController');

// Apply authentication middleware to all routes
router.use(authMiddleware);

// Registration endpoints
router.get('/containers', getContainers);
router.get('/suppliers', getSuppliers);
router.get('/products', getProducts);
router.get('/ships', getShips);

// 🛠 Update routes
router.put('/containers/:id', updateContainer);
router.put('/ships/:id', updateShip);
router.put('/suppliers/:id', updateSupplier);
router.put('/products/:id', updateProduct);

module.exports = router;