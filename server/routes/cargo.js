const express = require('express');
const router = express.Router();
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');
const { 
  saveCargoAllocation,
  getCargoAllocations,
  updateCargoAllocation,
  deleteCargoAllocation,
  getAllocatedShipBookings
} = require('../controllers/operationsController');

// POST /api/cargo/allocate - Save new cargo allocation
router.post('/allocate', 
  authMiddleware, 
  requireRole(['Operations Manager', 'Admin']), 
  saveCargoAllocation
);

// GET /api/cargo/allocations - Get all cargo allocations
router.get('/allocations', authMiddleware, getCargoAllocations);

// GET /api/cargo/allocated - Get all allocated ship bookings for port authority
router.get('/allocated', authMiddleware, getAllocatedShipBookings);

// PUT /api/cargo/allocate/:allocationId - Update cargo allocation
router.put('/allocate/:allocationId', 
  authMiddleware, 
  requireRole(['Operations Manager', 'Admin']), 
  updateCargoAllocation
);

// DELETE /api/cargo/allocate/:allocationId - Delete cargo allocation
router.delete('/allocate/:allocationId', 
  authMiddleware, 
  requireRole(['Operations Manager', 'Admin']), 
  deleteCargoAllocation
);

module.exports = router;