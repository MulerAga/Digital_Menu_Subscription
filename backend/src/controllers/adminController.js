const db = require('../database/connection');
const { calculateEndDate } = require('../utils/invoiceGenerator');
const { sendSubscriptionApprovedEmail, sendSubscriptionRejectedEmail } = require('../utils/emailService');

/**
 * GET /admin/payments
 * Get all payments/invoices with filters
 */

const getAllPayments = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
  const offset = (page - 1) * limit;

  const { status } = req.query;

  try {
    let whereClause = '1=1';
    const params = [];

    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      whereClause += ' AND i.status = ?';
      params.push(status);
    }

    // LIMIT/OFFSET are inserted only after being converted
    // and validated as integers.
    const [rows] = await db.execute(
      `SELECT i.*, 
              u.name as user_name, u.email as user_email, u.business_name,
              s.plan_name, s.billing_cycle, s.status as subscription_status,
              admin.name as reviewed_by_name
       FROM invoices i
       JOIN users u ON i.user_id = u.id
       JOIN subscriptions s ON i.subscription_id = s.id
       LEFT JOIN users admin ON i.reviewed_by = admin.id
       WHERE ${whereClause}
       ORDER BY i.created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    const [countRows] = await db.execute(
      `SELECT COUNT(*) as total
       FROM invoices i
       WHERE ${whereClause}`,
      params
    );

    const total = Number(countRows[0].total);

    return res.json({
      success: true,
      data: rows,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('Admin get payments error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error.',
    });
  }
};


/**
 * PUT /admin/payments/:id/approve
 * Approve a payment and activate subscription
 */
const approvePayment = async (req, res) => {
  const { id } = req.params;
  const { admin_note } = req.body;
  const adminId = req.user.id;

  try {
    // Get invoice with subscription and user info
    const [invoices] = await db.execute(
      `SELECT i.*, s.billing_cycle, s.plan_name, u.name as user_name, u.email as user_email
       FROM invoices i
       JOIN subscriptions s ON i.subscription_id = s.id
       JOIN users u ON i.user_id = u.id
       WHERE i.id = ?`,
      [id]
    );

    if (!invoices.length) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    const invoice = invoices[0];

    if (invoice.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Invoice is already ${invoice.status}. Cannot approve.`,
      });
    }

    const now = new Date();
    const endDate = calculateEndDate(now, invoice.billing_cycle);

    // Update invoice status
    await db.execute(
      `UPDATE invoices 
       SET status = 'approved', admin_note = ?, reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [admin_note || null, adminId, id]
    );

    // Activate subscription
    await db.execute(
      `UPDATE subscriptions 
       SET status = 'active', start_date = ?, end_date = ?
       WHERE id = ?`,
      [now, endDate, invoice.subscription_id]
    );

    // Mark user as active
    await db.execute(
      `UPDATE users SET is_active = TRUE WHERE id = ?`,
      [invoice.user_id]
    );

    // Send approval email (non-blocking)
    const [updatedSub] = await db.execute('SELECT * FROM subscriptions WHERE id = ?', [invoice.subscription_id]);
    sendSubscriptionApprovedEmail(
      { name: invoice.user_name, email: invoice.user_email },
      updatedSub[0],
      invoice
    ).catch(console.error);

    return res.json({
      success: true,
      message: 'Payment approved. Subscription is now active.',
      data: {
        invoice_id: invoice.invoice_id,
        subscription_id: invoice.subscription_id,
        start_date: now,
        end_date: endDate,
      },
    });
  } catch (err) {
    console.error('Approve payment error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * PUT /admin/payments/:id/reject
 * Reject a payment (works on both pending and approved invoices)
 */
const rejectPayment = async (req, res) => {
  const { id } = req.params;
  const { admin_note } = req.body;
  const adminId = req.user.id;

  if (!admin_note) {
    return res.status(400).json({ success: false, message: 'admin_note (rejection reason) is required.' });
  }

  try {
    const [invoices] = await db.execute(
      `SELECT i.*, u.name as user_name, u.email as user_email
       FROM invoices i
       JOIN users u ON i.user_id = u.id
       WHERE i.id = ?`,
      [id]
    );

    if (!invoices.length) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    const invoice = invoices[0];

    if (!['pending', 'approved'].includes(invoice.status)) {
      return res.status(400).json({
        success: false,
        message: `Invoice is already ${invoice.status}. Cannot reject.`,
      });
    }

    // Update invoice status to rejected
    await db.execute(
      `UPDATE invoices 
       SET status = 'rejected', admin_note = ?, reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [admin_note, adminId, id]
    );

    // Revert subscription back to pending_payment and clear dates
    await db.execute(
      `UPDATE subscriptions 
       SET status = 'pending_payment', start_date = NULL, end_date = NULL
       WHERE id = ?`,
      [invoice.subscription_id]
    );

    // Deactivate user if they have no other active subscription
    const [activeSubs] = await db.execute(
      `SELECT id FROM subscriptions WHERE user_id = ? AND status = 'active'`,
      [invoice.user_id]
    );
    if (activeSubs.length === 0) {
      await db.execute(`UPDATE users SET is_active = FALSE WHERE id = ?`, [invoice.user_id]);
    }

    // Send rejection email (non-blocking)
    sendSubscriptionRejectedEmail(
      { name: invoice.user_name, email: invoice.user_email },
      invoice,
      admin_note
    ).catch(console.error);

    return res.json({
      success: true,
      message: 'Payment rejected. Subscription reverted to pending.',
    });
  } catch (err) {
    console.error('Reject payment error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /admin/dashboard
 * Dashboard stats
 */
const getDashboardStats = async (req, res) => {
  try {
    const [[pendingPayments]] = await db.execute(
      "SELECT COUNT(*) as count FROM invoices WHERE status = 'pending'"
    );
    const [[activeSubscriptions]] = await db.execute(
      "SELECT COUNT(*) as count FROM subscriptions WHERE status = 'active'"
    );
    const [[totalUsers]] = await db.execute(
      "SELECT COUNT(*) as count FROM users WHERE role = 'admin'"
    );
    const [[totalRevenue]] = await db.execute(
      "SELECT COALESCE(SUM(amount), 0) as total FROM invoices WHERE status = 'approved'"
    );
    const [recentPayments] = await db.execute(
      `SELECT i.*, u.name as user_name, u.business_name, s.plan_name
       FROM invoices i
       JOIN users u ON i.user_id = u.id
       JOIN subscriptions s ON i.subscription_id = s.id
       ORDER BY i.created_at DESC LIMIT 5`
    );

    return res.json({
      success: true,
      data: {
        pending_payments: pendingPayments.count,
        active_subscriptions: activeSubscriptions.count,
        total_users: totalUsers.count,
        total_revenue: parseFloat(totalRevenue.total),
        recent_payments: recentPayments,
      },
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * GET /admin/users
 * Get all users
 */
const getAllUsers = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
  const offset = (page - 1) * limit;

  try {
    const [rows] = await db.execute(
      `SELECT u.id, u.name, u.email, u.phone, u.business_name, u.role, u.is_active, u.created_at,
              s.plan_name, s.status as subscription_status, s.end_date
       FROM users u
       LEFT JOIN subscriptions s
         ON s.user_id = u.id
         AND s.status = 'active'
       WHERE u.role = 'admin'
       ORDER BY u.created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      []
    );

    const [countRows] = await db.execute(
      `SELECT COUNT(*) as total
       FROM users
       WHERE role = 'admin'`
    );

    const total = Number(countRows[0].total);

    return res.json({
      success: true,
      data: rows,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('Get users error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error.',
    });
  }
};

/**
 * GET /admin/payments/:id
 * Get single invoice detail for admin
 */
const getPaymentDetail = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT i.*, 
              u.name as user_name, u.email as user_email, u.phone as user_phone, u.business_name,
              s.plan_name, s.billing_cycle, s.status as subscription_status, s.start_date, s.end_date,
              admin.name as reviewed_by_name
       FROM invoices i
       JOIN users u ON i.user_id = u.id
       JOIN subscriptions s ON i.subscription_id = s.id
       LEFT JOIN users admin ON i.reviewed_by = admin.id
       WHERE i.id = ?`,
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('Get payment detail error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = {
  getAllPayments,
  approvePayment,
  rejectPayment,
  getDashboardStats,
  getAllUsers,
  getPaymentDetail,
};
