const express = require('express');
const router = express.Router();
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');
const { getAllSuppliers, addSupplier, updateSupplier } = require('../controllers/supplierController');

// Apply authentication middleware to all routes
router.use(authMiddleware);

// Get all suppliers
router.get('/', getAllSuppliers);

// Add new supplier (Operations Manager and Admin only)
router.post('/', requireRole(['Operations Manager', 'Admin']), addSupplier);

// Update supplier (Operations Manager and Admin only)
router.put('/:id', requireRole(['Operations Manager', 'Admin']), updateSupplier);

module.exports = router;