const express = require('express');
const router = express.Router();
const {
  getAllPayments,
  approvePayment,
  rejectPayment,
  getDashboardStats,
  getAllUsers,
  getPaymentDetail,
} = require('../controllers/adminController');
const { authenticate, requireAdmin } = require('../middleware/auth');

// All admin routes require authentication + admin role
router.use(authenticate, requireAdmin);

router.get('/dashboard', getDashboardStats);
router.get('/payments', getAllPayments);
router.get('/payments/:id', getPaymentDetail);
router.put('/payments/:id/approve', approvePayment);
router.put('/payments/:id/reject', rejectPayment);
router.get('/users', getAllUsers);

module.exports = router;
