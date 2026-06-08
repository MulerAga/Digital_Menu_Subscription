const { v4: uuidv4 } = require('uuid');

/**
 * Generate a unique invoice ID
 * Format: INV-YYYYMMDD-XXXXXXXX
 */
const generateInvoiceId = () => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const unique = uuidv4().replace(/-/g, '').slice(0, 8).toUpperCase();
  return `INV-${dateStr}-${unique}`;
};

/**
 * Calculate subscription end date based on billing cycle
 */
const calculateEndDate = (startDate, billingCycle) => {
  const end = new Date(startDate);
  if (billingCycle === 'quarterly') {
    end.setMonth(end.getMonth() + 3);
  } else if (billingCycle === 'yearly') {
    end.setFullYear(end.getFullYear() + 1);
  }
  return end;
};

/**
 * Get price based on plan and billing cycle
 */
const getPlanPrice = (planName, billingCycle) => {
  const prices = {
    basic:    { quarterly: 300,  yearly: 1000 },
    advanced: { quarterly: 500,  yearly: 1700 },
    premium:  { quarterly: 1600,  yearly: 4450 },
  };
  return prices[planName]?.[billingCycle] ?? null;
};

/**
 * Get branch limit for a plan
 */
const getBranchLimit = (planName) => {
  const limits = {
    basic: 1,
    advanced: 5,
    premium: null, // unlimited
  };
  return limits[planName] !== undefined ? limits[planName] : null;
};

module.exports = {
  generateInvoiceId,
  calculateEndDate,
  getPlanPrice,
  getBranchLimit,
};
