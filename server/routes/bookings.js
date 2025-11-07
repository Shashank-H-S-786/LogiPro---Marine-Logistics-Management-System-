const express = require('express');
const { 
  getBookings, 
  getBookingById,
  createBooking, 
  updateBookingStatus, 
  updateBooking,
  deleteBooking,
  getProducts, 
  getPorts 
} = require('../controllers/bookingController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/', getBookings);
router.get('/products', getProducts);
router.get('/ports', getPorts);
router.get('/:bookingId', requireRole(['Port Authority', 'Admin', 'Operations Manager']), getBookingById);
router.post('/', requireRole(['Customer']), createBooking);
router.put('/:bookingId/status', requireRole(['Port Authority', 'Operations Manager', 'Admin']), updateBookingStatus);
router.put('/:bookingId', requireRole(['Customer', 'Admin', 'Operations Manager']), updateBooking);
router.delete('/:bookingId', requireRole(['Customer']), deleteBooking);

module.exports = router;