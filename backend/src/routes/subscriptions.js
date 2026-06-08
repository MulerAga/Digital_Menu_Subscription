const express = require('express');
const router = express.Router();
const {
  createSubscription,
  getMySubscriptions,
  getSubscriptionById,
  cancelSubscription,
  getPlans,
} = require('../controllers/subscriptionController');
const { authenticate } = require('../middleware/auth');

// Public route - get available plans
router.get('/plans', getPlans);

// Protected routes
router.use(authenticate);
router.post('/', createSubscription);
router.get('/me', getMySubscriptions);
router.get('/:id', getSubscriptionById);
router.put('/:id/cancel', cancelSubscription);

module.exports = router;
