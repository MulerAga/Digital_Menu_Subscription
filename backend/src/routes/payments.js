const express = require('express');
const router = express.Router();
const {
  submitPayment,
  getMyInvoices,
  getInvoiceById,
  getPaymentInfo,
} = require('../controllers/paymentController');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public - payment instructions
router.get('/info', getPaymentInfo);

// Protected routes
router.use(authenticate);
router.post('/submit', upload.single('receipt_image'), submitPayment);
router.get('/invoices/me', getMyInvoices);
router.get('/invoices/:id', getInvoiceById);

module.exports = router;
