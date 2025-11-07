const express = require('express');
const { 
  getInvoices, 
  updatePaymentStatus, 
  getInvoiceById,
  downloadInvoice,
  updateInvoice
} = require('../controllers/invoiceController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/', getInvoices);
router.get('/download/:invoiceId', downloadInvoice);
router.get('/:invoiceId', getInvoiceById);
router.put('/:invoiceId/payment', updatePaymentStatus);
router.put('/:invoiceId', requireRole(['Admin', 'Finance']), updateInvoice);

module.exports = router;