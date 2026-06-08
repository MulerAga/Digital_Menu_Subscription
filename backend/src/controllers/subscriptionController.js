const db = require("../database/connection");
const { getPlanPrice, getBranchLimit } = require("../utils/invoiceGenerator");

const VALID_PLANS = ["basic", "advanced", "premium"];
const VALID_CYCLES = ["quarterly", "yearly"];

/**
 * POST /subscriptions
 * Create a new subscription (pending_payment)
 */
const createSubscription = async (req, res) => {
  const { plan_name, billing_cycle } = req.body;
  const userId = req.user.id;

  if (!plan_name || !billing_cycle) {
    return res.status(400).json({
      success: false,
      message: "plan_name and billing_cycle are required.",
    });
  }

  if (!VALID_PLANS.includes(plan_name)) {
    return res.status(400).json({
      success: false,
      message: `Invalid plan. Choose from: ${VALID_PLANS.join(", ")}`,
    });
  }

  if (!VALID_CYCLES.includes(billing_cycle)) {
    return res.status(400).json({
      success: false,
      message: `Invalid billing cycle. Choose: quarterly or yearly`,
    });
  }

  try {
    // Check for existing active or pending subscription
    const [existing] = await db.execute(
      `SELECT id, status FROM subscriptions 
       WHERE user_id = ? AND status IN ('active', 'pending_payment')
       ORDER BY created_at DESC LIMIT 1`,
      [userId],
    );

    if (existing.length > 0) {
      const sub = existing[0];
      if (sub.status === "active") {
        return res.status(409).json({
          success: false,
          message:
            "You already have an active subscription. Cancel it before subscribing to a new plan.",
        });
      }
      if (sub.status === "pending_payment") {
        return res.status(409).json({
          success: false,
          message:
            "You have a pending payment. Please complete or cancel it before creating a new subscription.",
          data: { subscription_id: sub.id },
        });
      }
    }
    const [userRows] = await db.execute(
      "SELECT restaurant_id FROM users WHERE id = ?",
      [userId],
    );

    const restaurantId = userRows[0]?.restaurant_id;
    const price = getPlanPrice(plan_name, billing_cycle);
    const branchLimit = getBranchLimit(plan_name);

    const [result] = await db.execute(
      `INSERT INTO subscriptions 
   (user_id, restaurant_id, plan_name, billing_cycle, price, branch_limit, status)
   VALUES (?, ?, ?, ?, ?, ?, 'pending_payment')`,
      [userId, restaurantId, plan_name, billing_cycle, price, branchLimit],
    );

    const [newSub] = await db.execute(
      "SELECT * FROM subscriptions WHERE id = ?",
      [result.insertId],
    );

    return res.status(201).json({
      success: true,
      message: "Subscription created. Please complete payment.",
      data: newSub[0],
    });
  } catch (err) {
    console.error("Create subscription error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

/**
 * GET /subscriptions/me
 * Get current user's subscriptions
 */
const getMySubscriptions = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT s.*, 
        (SELECT COUNT(*) FROM invoices i WHERE i.subscription_id = s.id) as invoice_count
       FROM subscriptions s
       WHERE s.user_id = ?
       ORDER BY s.created_at DESC`,
      [req.user.id],
    );

    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error("Get subscriptions error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

/**
 * GET /subscriptions/:id
 * Get a specific subscription
 */
const getSubscriptionById = async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM subscriptions WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id],
    );

    if (!rows.length) {
      return res
        .status(404)
        .json({ success: false, message: "Subscription not found." });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("Get subscription error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

/**
 * PUT /subscriptions/:id/cancel
 * Cancel a pending_payment subscription
 */
const cancelSubscription = async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM subscriptions WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id],
    );

    if (!rows.length) {
      return res
        .status(404)
        .json({ success: false, message: "Subscription not found." });
    }

    const sub = rows[0];
    if (!["pending_payment", "active"].includes(sub.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a ${sub.status} subscription.`,
      });
    }

    await db.execute(
      "UPDATE subscriptions SET status = 'canceled' WHERE id = ?",
      [sub.id],
    );

    return res.json({ success: true, message: "Subscription canceled." });
  } catch (err) {
    console.error("Cancel subscription error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

/**
 * GET /subscriptions/plans
 * Get all available plans
 */
const getPlans = async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM subscription_plans WHERE is_active = TRUE ORDER BY quarterly_price ASC",
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error("Get plans error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = {
  createSubscription,
  getMySubscriptions,
  getSubscriptionById,
  cancelSubscription,
  getPlans,
};
