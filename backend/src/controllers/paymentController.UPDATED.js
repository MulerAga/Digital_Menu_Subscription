/**
 * UPDATED PAYMENTS CONTROLLER - Multi-Tenant
 *
 * All operations filtered by restaurant_id from URL slug
 * Ensures complete data isolation between restaurants
 */

const db = require("../database/connection");
const path = require("path");
const fs = require("fs").promises;
const { getRestaurantBySlug } = require("../utils/multiTenant");

// ==================== GET INVOICES FOR RESTAURANT ====================
/**
 * Get all invoices for a restaurant
 * URL: GET /api/:slug/invoices
 * Query params: ?status=pending&page=1&limit=10
 */
exports.getInvoices = async (req, res) => {
  try {
    const { slug } = req.params;
    const { status, page = 1, limit = 10 } = req.query;
    const userId = req.user.id;

    // Get restaurant by slug
    const restaurant = await getRestaurantBySlug(slug, db);

    // Verify user has access to this restaurant
    const [users] = await db.execute(
      `SELECT u.id FROM users u 
       WHERE u.id = ? AND (u.restaurant_id = ? OR u.role = 'superadmin')`,
      [userId, restaurant.id],
    );

    if (users.length === 0) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Build query
    let query = `
      SELECT i.*, u.name as user_name, u.email,
             s.plan_name, s.billing_cycle, s.price
      FROM invoices i
      INNER JOIN users u ON i.user_id = u.id
      LEFT JOIN subscriptions s ON i.subscription_id = s.id
      WHERE i.restaurant_id = ?
    `;

    let params = [restaurant.id];

    if (status) {
      query += ` AND i.status = ?`;
      params.push(status);
    }

    // Add pagination
    const offset = (page - 1) * limit;
    query += ` ORDER BY i.created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);

    const [invoices] = await db.execute(query, params);

    // Get total count for pagination
    let countQuery = `SELECT COUNT(*) as total FROM invoices WHERE restaurant_id = ?`;
    let countParams = [restaurant.id];
    if (status) {
      countQuery += ` AND status = ?`;
      countParams.push(status);
    }

    const [totalResult] = await db.execute(countQuery, countParams);
    const total = totalResult[0].total;

    res.json({
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        slug: restaurant.slug,
      },
      invoices,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get invoices error:", error);
    res.status(error.statusCode || 500).json({
      message: error.message || "Failed to fetch invoices",
    });
  }
};

// ==================== UPLOAD PAYMENT RECEIPT ====================
/**
 * Upload payment receipt for pending invoice
 * URL: POST /api/:slug/payments/upload
 * Body: { invoiceId, transactionReference, paymentMethod }
 * File: receipt (image)
 */
exports.uploadPaymentReceipt = async (req, res) => {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const { slug } = req.params;
    const { invoiceId, transactionReference, paymentMethod } = req.body;
    const userId = req.user.id;

    if (!invoiceId || !transactionReference || !paymentMethod) {
      return res.status(400).json({
        message:
          "Missing required fields: invoiceId, transactionReference, paymentMethod",
      });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Receipt image is required" });
    }

    // Get restaurant
    const [restaurants] = await conn.execute(
      "SELECT * FROM restaurants WHERE slug = ?",
      [slug],
    );

    if (restaurants.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const restaurant = restaurants[0];

    // Get invoice and verify it belongs to this restaurant
    const [invoices] = await conn.execute(
      `SELECT i.*, u.id as user_id FROM invoices i
       INNER JOIN users u ON i.user_id = u.id
       WHERE i.id = ? AND i.restaurant_id = ?`,
      [invoiceId, restaurant.id],
    );

    if (invoices.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Invoice not found" });
    }

    const invoice = invoices[0];

    // Verify user is the invoice owner or admin
    if (
      userId !== invoice.user_id &&
      req.user.role !== "admin" &&
      req.user.role !== "superadmin"
    ) {
      await conn.rollback();
      return res.status(403).json({ message: "Access denied" });
    }

    // Save receipt file
    const receiptsDir = path.join(__dirname, "../../uploads/receipts");
    await fs.mkdir(receiptsDir, { recursive: true });

    const filename = `receipt-${invoice.id}-${Date.now()}${path.extname(req.file.originalname)}`;
    const filepath = path.join(receiptsDir, filename);

    await fs.writeFile(filepath, req.file.buffer);

    // Update invoice with payment info
    await conn.execute(
      `UPDATE invoices 
       SET transaction_reference = ?, receipt_image = ?, status = 'pending'
       WHERE id = ? AND restaurant_id = ?`,
      [transactionReference, filename, invoiceId, restaurant.id],
    );

    // Create payment record
    await conn.execute(
      `INSERT INTO payments 
       (invoice_id, user_id, restaurant_id, amount, payment_method, transaction_reference, status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [
        invoiceId,
        userId,
        restaurant.id,
        invoice.amount,
        paymentMethod,
        transactionReference,
      ],
    );

    await conn.commit();

    res.status(201).json({
      message: "Receipt uploaded successfully. Awaiting admin approval.",
      invoice: {
        id: invoice.id,
        status: "pending",
        receipt_image: filename,
      },
    });
  } catch (error) {
    await conn.rollback();
    console.error("Upload receipt error:", error);
    res.status(500).json({
      message: "Failed to upload receipt",
      error: error.message,
    });
  } finally {
    conn.release();
  }
};

// ==================== ADMIN: GET PENDING PAYMENTS ====================
/**
 * Get pending payments for admin review
 * URL: GET /api/:slug/admin/payments
 * Admin/Superadmin only
 */
exports.getPendingPayments = async (req, res) => {
  try {
    const { slug } = req.params;
    const userId = req.user.id;

    if (req.user.role !== "admin" && req.user.role !== "superadmin") {
      return res.status(403).json({
        message: "Only admins can review payments",
      });
    }

    // Get restaurant
    const [restaurants] = await db.execute(
      "SELECT * FROM restaurants WHERE slug = ?",
      [slug],
    );

    if (restaurants.length === 0) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const restaurant = restaurants[0];

    // Verify user is admin of this restaurant
    if (req.user.role === "admin" && restaurant.admin_id !== userId) {
      return res.status(403).json({
        message: "You are not an admin of this restaurant",
      });
    }

    // Get pending payments
    const [payments] = await db.execute(
      `SELECT p.*, i.invoice_id, i.amount, i.receipt_image,
              u.name as user_name, u.email, r.name as restaurant_name
       FROM payments p
       INNER JOIN invoices i ON p.invoice_id = i.id
       INNER JOIN users u ON p.user_id = u.id
       INNER JOIN restaurants r ON p.restaurant_id = r.id
       WHERE p.restaurant_id = ? AND p.status = 'pending'
       ORDER BY p.created_at ASC`,
      [restaurant.id],
    );

    res.json({
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        slug: restaurant.slug,
      },
      pendingPayments: payments,
      count: payments.length,
    });
  } catch (error) {
    console.error("Get pending payments error:", error);
    res.status(500).json({
      message: "Failed to fetch pending payments",
      error: error.message,
    });
  }
};

// ==================== ADMIN: APPROVE PAYMENT ====================
/**
 * Approve pending payment and activate subscription
 * URL: POST /api/:slug/admin/payments/:paymentId/approve
 */
exports.approvePayment = async (req, res) => {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const { slug, paymentId } = req.params;
    const adminId = req.user.id;
    const { adminNote } = req.body;

    if (req.user.role !== "admin" && req.user.role !== "superadmin") {
      return res
        .status(403)
        .json({ message: "Only admins can approve payments" });
    }

    // Get restaurant
    const [restaurants] = await conn.execute(
      "SELECT * FROM restaurants WHERE slug = ?",
      [slug],
    );

    if (restaurants.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const restaurant = restaurants[0];

    // Verify admin access
    if (req.user.role === "admin" && restaurant.admin_id !== adminId) {
      await conn.rollback();
      return res.status(403).json({ message: "Access denied" });
    }

    // Get payment with invoice and subscription
    const [payments] = await conn.execute(
      `SELECT p.*, i.id as invoice_id, i.subscription_id
       FROM payments p
       INNER JOIN invoices i ON p.invoice_id = i.id
       WHERE p.id = ? AND p.restaurant_id = ?`,
      [paymentId, restaurant.id],
    );

    if (payments.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Payment not found" });
    }

    const payment = payments[0];

    // Approve payment
    await conn.execute(
      `UPDATE payments 
       SET status = 'approved', processed_by = ?, processed_at = NOW()
       WHERE id = ?`,
      [adminId, paymentId],
    );

    // Approve invoice
    await conn.execute(
      `UPDATE invoices 
       SET status = 'approved', reviewed_by = ?, reviewed_at = NOW(), admin_note = ?
       WHERE id = ?`,
      [adminId, adminNote || null, payment.invoice_id],
    );

    // Activate subscription
    if (payment.subscription_id) {
      await conn.execute(
        `UPDATE subscriptions 
         SET status = 'active', start_date = NOW()
         WHERE id = ?`,
        [payment.subscription_id],
      );

      // Update restaurant subscription status
      const [subs] = await conn.execute(
        "SELECT plan_name FROM subscriptions WHERE id = ?",
        [payment.subscription_id],
      );

      if (subs.length > 0) {
        await conn.execute(
          `UPDATE restaurants 
           SET subscription_plan = ?, subscription_status = 'active'
           WHERE id = ?`,
          [subs[0].plan_name, restaurant.id],
        );
      }
    }

    await conn.commit();

    res.json({
      message: "Payment approved successfully. Subscription activated.",
      payment: { id: paymentId, status: "approved" },
    });
  } catch (error) {
    await conn.rollback();
    console.error("Approve payment error:", error);
    res.status(500).json({
      message: "Failed to approve payment",
      error: error.message,
    });
  } finally {
    conn.release();
  }
};

// ==================== ADMIN: REJECT PAYMENT ====================
/**
 * Reject pending payment
 * URL: POST /api/:slug/admin/payments/:paymentId/reject
 */
exports.rejectPayment = async (req, res) => {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const { slug, paymentId } = req.params;
    const adminId = req.user.id;
    const { reason } = req.body;

    if (req.user.role !== "admin" && req.user.role !== "superadmin") {
      return res
        .status(403)
        .json({ message: "Only admins can reject payments" });
    }

    // Get restaurant
    const [restaurants] = await conn.execute(
      "SELECT * FROM restaurants WHERE slug = ?",
      [slug],
    );

    if (restaurants.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const restaurant = restaurants[0];

    // Verify admin access
    if (req.user.role === "admin" && restaurant.admin_id !== adminId) {
      await conn.rollback();
      return res.status(403).json({ message: "Access denied" });
    }

    // Get payment
    const [payments] = await conn.execute(
      `SELECT p.*, i.id as invoice_id FROM payments p
       INNER JOIN invoices i ON p.invoice_id = i.id
       WHERE p.id = ? AND p.restaurant_id = ?`,
      [paymentId, restaurant.id],
    );

    if (payments.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Payment not found" });
    }

    const payment = payments[0];

    // Reject payment
    await conn.execute(
      `UPDATE payments 
       SET status = 'rejected', processed_by = ?, processed_at = NOW(), notes = ?
       WHERE id = ?`,
      [adminId, reason || null, paymentId],
    );

    // Reject invoice
    await conn.execute(
      `UPDATE invoices 
       SET status = 'rejected', reviewed_by = ?, reviewed_at = NOW(), admin_note = ?
       WHERE id = ?`,
      [adminId, reason || null, payment.invoice_id],
    );

    await conn.commit();

    res.json({
      message: "Payment rejected. User will be notified.",
      payment: { id: paymentId, status: "rejected" },
    });
  } catch (error) {
    await conn.rollback();
    console.error("Reject payment error:", error);
    res.status(500).json({
      message: "Failed to reject payment",
      error: error.message,
    });
  } finally {
    conn.release();
  }
};
