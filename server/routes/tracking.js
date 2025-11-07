const express = require('express');
const { 
  getShipmentStatus, 
  updateTrackingLocation, 
  getTrackingHistory,
  trackShipment,
  getAllShipments
} = require('../controllers/trackingController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/all', requireRole(['Admin', 'Port Authority', 'Operations Manager']), getAllShipments); // New route for all shipments
router.get('/shipment/:bookingId', getShipmentStatus);
router.get('/track/:bookingId', trackShipment); // New route for frontend tracking
router.get('/history/:bookingId', getTrackingHistory);
router.put('/:trackingId', requireRole(['Admin', 'Operations Manager', 'Port Authority']), updateTrackingLocation);

module.exports = router;