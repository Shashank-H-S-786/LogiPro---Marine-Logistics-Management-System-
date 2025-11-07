const express = require('express');
const router = express.Router();
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');
const { getAllProducts, addProduct, updateProduct } = require('../controllers/productController');

// Apply authentication middleware to all routes
router.use(authMiddleware);

// Get all products
router.get('/', getAllProducts);

// Add new product (Operations Manager and Admin only)
router.post('/', requireRole(['Operations Manager', 'Admin']), addProduct);

// Update product (Operations Manager and Admin only)
router.put('/:id', requireRole(['Operations Manager', 'Admin']), updateProduct);

module.exports = router;