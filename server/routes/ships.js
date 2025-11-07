const express = require('express');
const router = express.Router();

// Import middleware correctly
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

// Test route first
router.get('/test', (req, res) => {
  res.json({ message: 'Ships API is working' });
});

// Import controller
const shipController = require('../controllers/shipController');

// Get all ships
router.get('/', authMiddleware, shipController.getShips);

// Create new ship (Operations Manager and Admin only)
router.post('/', 
  authMiddleware, 
  requireRole(['Operations Manager', 'Admin']), 
  shipController.createShip
);

// Get all containers
router.get('/containers', authMiddleware, shipController.getContainers);

// Get available containers
router.get('/containers/available', authMiddleware, shipController.getAvailableContainers);

// Get all captains
router.get('/captains', authMiddleware, shipController.getCaptains);

// Get available captains
router.get('/captains/available', authMiddleware, shipController.getAvailableCaptains);

// Create cargo allocation (Operations Manager only)
router.post('/cargo-allocation', 
  authMiddleware, 
  requireRole(['Operations Manager', 'Admin']), 
  shipController.createCargoAllocation
);

// Get all cargo allocations
router.get('/cargo-allocations', authMiddleware, shipController.getCargoAllocations);

// Get cargo allocation by booking ID
router.get('/cargo-allocation/:bookingId', authMiddleware, shipController.getCargoAllocationByBooking);

// Update ship status (Port Authority only)
router.put('/:shipId/status', 
  authMiddleware, 
  requireRole(['Port Authority', 'Admin']), 
  shipController.updateShipStatus
);

module.exports = router;