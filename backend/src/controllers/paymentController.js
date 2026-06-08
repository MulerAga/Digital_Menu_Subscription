const db = require('../database/connection');
const { generateInvoiceId } = require('../utils/invoiceGenerator');
const path = require('path');

/**
 * POST /payments/submit
 * Submit payment for a subscription (creates invoice)
 */
const submitPayment = async (req, res) => {
  const { subscription_id, payment_method, transaction_reference } = req.body;
  const userId = req.user.id;
  const receiptFile = req.file;

  // Validation
  if (!subscription_id || !payment_method || !transaction_reference) {
    return res.status(400).json({
      success: false,
      message: 'subscription_id, payment_method, and transaction_reference are required.',
    });
  }

  if (!['bank_transfer', 'mobile_wallet'].includes(payment_method)) {
    return res.status(400).json({
      success: false,
      message: 'payment_method must be bank_transfer or mobile_wallet.',
    });
  }

  if (!receiptFile) {
    return res.status(400).json({
      success: false,
      message: 'Receipt image is required.',
    });
  }

  try {
    // Verify subscription belongs to user and is pending_payment
    const [subs] = await db.execute(
      'SELECT * FROM subscriptions WHERE id = ? AND user_id = ?',
      [subscription_id, userId]
    );

    if (!subs.length) {
      return res.status(404).json({ success: false, message: 'Subscription not found.' });
    }

    const subscription = subs[0];

    if (subscription.status !== 'pending_payment') {
      return res.status(400).json({
        success: false,
        message: `Cannot submit payment for a ${subscription.status} subscription.`,
      });
    }

    // Check if invoice already exists for this subscription
    const [existingInvoice] = await db.execute(
      "SELECT id, status FROM invoices WHERE subscription_id = ? AND status IN ('pending', 'approved')",
      [subscription_id]
    );

    if (existingInvoice.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An invoice already exists for this subscription.',
        data: { invoice_id: existingInvoice[0].id },
      });
    }

    const invoiceId = generateInvoiceId();
    const receiptImagePath = receiptFile
      ? `receipts/${receiptFile.filename}`
      : null;

    const [result] = await db.execute(
      `INSERT INTO invoices 
        (invoice_id, user_id, subscription_id, amount, payment_method, transaction_reference, receipt_image, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        invoiceId,
        userId,
        subscription_id,
        subscription.price,
        payment_method,
        transaction_reference.trim(),
        receiptImagePath,
      ]
    );

    const [newInvoice] = await db.execute('SELECT * FROM invoices WHERE id = ?', [result.insertId]);

    return res.status(201).json({
      success: true,
      message: 'Payment submitted successfully. Awaiting admin approval.',
      data: newInvoice[0],
    });
  } catch (err) {
    console.error('Submit payment error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /invoices/me
 * Get current user's invoices
 */
const getMyInvoices = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT i.*, s.plan_name, s.billing_cycle, s.status as subscription_status
       FROM invoices i
       JOIN subscriptions s ON i.subscription_id = s.id
       WHERE i.user_id = ?
       ORDER BY i.created_at DESC`,
      [req.user.id]
    );

    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Get invoices error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /invoices/:id
 * Get a specific invoice
 */
const getInvoiceById = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT i.*, s.plan_name, s.billing_cycle, s.status as subscription_status,
              u.name as user_name, u.email as user_email, u.business_name
       FROM invoices i
       JOIN subscriptions s ON i.subscription_id = s.id
       JOIN users u ON i.user_id = u.id
       WHERE i.id = ? AND i.user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('Get invoice error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /payments/info
 * Get payment instructions (bank details + Telebirr)
 */
const getPaymentInfo = async (req, res) => {
  return res.json({
    success: true,
    data: {
      bank_transfer: {
        bank_name: process.env.BANK_NAME || 'Commercial Bank of Ethiopia',
        account_number: process.env.BANK_ACCOUNT_NUMBER || '1000123456789',
        account_holder: process.env.BANK_ACCOUNT_HOLDER || 'Digital Menu PLC',
        instructions: 'Transfer the exact amount and keep your transaction reference number.',
      },
      mobile_wallet: {
        provider: 'Telebirr',
        phone_number: process.env.TELEBIRR_PHONE || '0911234567',
        instructions: 'Send the exact amount via Telebirr and take a screenshot of the confirmation.',
      },
    },
  });
};

module.exports = {
  submitPayment,
  getMyInvoices,
  getInvoiceById,
  getPaymentInfo,
};
