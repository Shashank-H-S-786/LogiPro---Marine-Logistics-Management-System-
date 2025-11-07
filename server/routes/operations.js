const express = require('express');
const router = express.Router();
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');
const {
  getPortNotices,
  getUnallocatedBookings,
  getCargoAllocations,
  saveCargoAllocation,
  updateCargoAllocation,
  deleteCargoAllocation,
  saveDispatchSchedule,
  getOperationsStats
} = require('../controllers/operationsController');

// All operations routes require authentication and Operations Manager role
router.use(authMiddleware);
router.use(requireRole(['Operations Manager', 'Admin']));



// GET /api/operations/notices - Get port authority notices
router.get('/notices', getPortNotices);

// Cargo Allocation endpoints
// GET /api/operations/unallocated-bookings - Get confirmed bookings not yet allocated
router.get('/unallocated-bookings', getUnallocatedBookings);

// GET /api/operations/cargo-allocations - Get all cargo allocations
router.get('/cargo-allocations', getCargoAllocations);

// POST /api/operations/cargo-allocation - Save new cargo allocation
router.post('/cargo-allocation', saveCargoAllocation);

// PUT /api/operations/cargo-allocation/:allocationId - Update cargo allocation
router.put('/cargo-allocation/:allocationId', updateCargoAllocation);

// DELETE /api/operations/cargo-allocation/:allocationId - Delete cargo allocation
router.delete('/cargo-allocation/:allocationId', deleteCargoAllocation);

// POST /api/operations/dispatch-schedule - Save dispatch schedule
router.post('/dispatch-schedule', saveDispatchSchedule);

// GET /api/operations/stats - Get operations dashboard stats
router.get('/stats', getOperationsStats);

module.exports = router;