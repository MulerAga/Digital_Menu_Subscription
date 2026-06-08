/**
 * UPDATED SUBSCRIPTION CONTROLLER - Multi-Tenant
 *
 * All queries must:
 * 1. Filter by restaurant_id (from JWT token or URL slug)
 * 2. Verify user access to restaurant
 * 3. Update restaurant.subscription_status and restaurant.subscription_plan
 */

const db = require("../database/connection");
const {
  getRestaurantBySlug,
  verifyUserRestaurantAccess,
} = require("../utils/multiTenant");

// ==================== GET RESTAURANT SUBSCRIPTION ====================
/**
 * Get subscription for a specific restaurant
 * URL: GET /api/subscriptions/:slug
 * JWT Token must contain: restaurant_id, role
 */
exports.getSubscription = async (req, res) => {
  try {
    const { slug } = req.params;
    const { restaurant_id: userRestaurantId } = req.user;

    // Get restaurant by slug
    const restaurant = await getRestaurantBySlug(slug, db);

    // Verify access
    const hasAccess = await verifyUserRestaurantAccess(
      req.user.id,
      restaurant.id,
      db,
    );

    if (!hasAccess) {
      return res.status(403).json({
        message: "Access denied to this restaurant",
      });
    }

    // Get subscription (filtered by restaurant_id)
    const [subscriptions] = await db.execute(
      `SELECT s.*, sp.display_name, sp.branch_limit, sp.features
       FROM subscriptions s
       LEFT JOIN subscription_plans sp ON s.plan_name = sp.name
       WHERE s.restaurant_id = ? AND s.user_id = ?
       ORDER BY s.created_at DESC
       LIMIT 1`,
      [restaurant.id, req.user.id],
    );

    res.json({
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        slug: restaurant.slug,
        subscription_plan: restaurant.subscription_plan,
        subscription_status: restaurant.subscription_status,
      },
      subscription: subscriptions[0] || null,
    });
  } catch (error) {
    console.error("Get subscription error:", error);
    res.status(error.statusCode || 500).json({
      message: error.message || "Failed to fetch subscription",
    });
  }
};

// ==================== UPGRADE SUBSCRIPTION ====================
/**
 * Upgrade restaurant subscription plan
 * URL: POST /api/subscriptions/:slug/upgrade
 * Body: { planName, billingCycle, price }
 */
exports.upgradeSubscription = async (req, res) => {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const { slug } = req.params;
    const { planName, billingCycle, price } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!planName || !billingCycle || price === undefined) {
      return res.status(400).json({
        message: "Missing required fields: planName, billingCycle, price",
      });
    }

    // Get restaurant by slug
    const [restaurants] = await conn.execute(
      "SELECT * FROM restaurants WHERE slug = ?",
      [slug],
    );

    if (restaurants.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const restaurant = restaurants[0];

    // Verify user is admin of this restaurant
    const [users] = await conn.execute(
      'SELECT id FROM users WHERE id = ? AND restaurant_id = ? AND role IN ("admin", "superadmin")',
      [userId, restaurant.id],
    );

    if (users.length === 0) {
      await conn.rollback();
      return res.status(403).json({
        message: "Only admin users can upgrade subscriptions",
      });
    }

    // Create new subscription (or update existing)
    const [result] = await conn.execute(
      `INSERT INTO subscriptions 
       (user_id, restaurant_id, plan_name, billing_cycle, price, status)
       VALUES (?, ?, ?, ?, ?, 'pending_payment')
       ON DUPLICATE KEY UPDATE
       plan_name = VALUES(plan_name),
       billing_cycle = VALUES(billing_cycle),
       price = VALUES(price),
       status = 'pending_payment',
       updated_at = NOW()`,
      [userId, restaurant.id, planName, billingCycle, price],
    );

    // Update restaurant subscription info
    await conn.execute(
      `UPDATE restaurants 
       SET subscription_plan = ?, subscription_status = 'pending_payment'
       WHERE id = ?`,
      [planName, restaurant.id],
    );

    await conn.commit();

    res.status(201).json({
      message: "Subscription plan updated. Please proceed to payment.",
      subscription: {
        id: result.insertId,
        planName,
        billingCycle,
        price,
        status: "pending_payment",
      },
    });
  } catch (error) {
    await conn.rollback();
    console.error("Upgrade subscription error:", error);
    res.status(500).json({
      message: "Failed to upgrade subscription",
      error: error.message,
    });
  } finally {
    conn.release();
  }
};

// ==================== ADMIN: GET ALL RESTAURANT SUBSCRIPTIONS ====================
/**
 * Get all subscriptions across restaurants (Admin/Superadmin only)
 * URL: GET /api/admin/subscriptions
 * Query: ?restaurantId=123 (optional filter)
 */
exports.getAllSubscriptions = async (req, res) => {
  try {
    const userRole = req.user.role;

    if (userRole !== "superadmin" && userRole !== "admin") {
      return res.status(403).json({
        message: "Only admins can view all subscriptions",
      });
    }

    let query = `
      SELECT s.*, 
             u.name as user_name, u.email,
             r.name as restaurant_name, r.slug,
             sp.display_name, sp.features
      FROM subscriptions s
      INNER JOIN users u ON s.user_id = u.id
      INNER JOIN restaurants r ON s.restaurant_id = r.id
      LEFT JOIN subscription_plans sp ON s.plan_name = sp.name
    `;

    let params = [];

    // Superadmin sees all, admin sees only their restaurant
    if (userRole === "admin") {
      query += " WHERE r.admin_id = ?";
      params.push(req.user.id);
    }

    query += " ORDER BY s.created_at DESC";

    const [subscriptions] = await db.execute(query, params);

    res.json({
      total: subscriptions.length,
      subscriptions,
    });
  } catch (error) {
    console.error("Get all subscriptions error:", error);
    res.status(500).json({
      message: "Failed to fetch subscriptions",
      error: error.message,
    });
  }
};

// ==================== CANCEL SUBSCRIPTION ====================
/**
 * Cancel restaurant subscription
 * URL: POST /api/subscriptions/:slug/cancel
 */
exports.cancelSubscription = async (req, res) => {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const { slug } = req.params;
    const userId = req.user.id;

    // Get restaurant by slug
    const [restaurants] = await conn.execute(
      "SELECT * FROM restaurants WHERE slug = ?",
      [slug],
    );

    if (restaurants.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const restaurant = restaurants[0];

    // Verify user is admin of this restaurant
    const [users] = await conn.execute(
      'SELECT id FROM users WHERE id = ? AND restaurant_id = ? AND role = "admin"',
      [userId, restaurant.id],
    );

    if (users.length === 0) {
      await conn.rollback();
      return res.status(403).json({
        message: "Only the admin can cancel subscriptions",
      });
    }

    // Cancel active subscription
    await conn.execute(
      `UPDATE subscriptions 
       SET status = 'canceled', updated_at = NOW()
       WHERE restaurant_id = ? AND user_id = ? AND status = 'active'`,
      [restaurant.id, userId],
    );

    // Update restaurant status
    await conn.execute(
      `UPDATE restaurants 
       SET subscription_status = 'canceled'
       WHERE id = ?`,
      [restaurant.id],
    );

    await conn.commit();

    res.json({
      message: "Subscription canceled successfully",
    });
  } catch (error) {
    await conn.rollback();
    console.error("Cancel subscription error:", error);
    res.status(500).json({
      message: "Failed to cancel subscription",
      error: error.message,
    });
  } finally {
    conn.release();
  }
};
