/**
 * UPDATED REGISTRATION FLOW - Multi-Tenant
 *
 * Flow:
 * 1. Create user with role = 'admin'
 * 2. Generate slug from business_name
 * 3. Create restaurant with generated slug
 * 4. Link user to restaurant via restaurant_id
 * 5. Return slug in response
 */

const db = require("../database/connection");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { createRestaurantWithSlug } = require("../utils/slugGenerator");

// ==================== REGISTRATION ====================
exports.register = async (req, res) => {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const { name, email, password, phone, business_name } = req.body;

    // Validate input
    if (!name || !email || !password || !business_name) {
      return res.status(400).json({
        message:
          "Missing required fields: name, email, password, business_name",
      });
    }

    // Check if user already exists
    const [existingUser] = await conn.execute(
      "SELECT id FROM users WHERE email = ?",
      [email],
    );

    if (existingUser.length > 0) {
      await conn.rollback();
      return res.status(409).json({ message: "Email already registered" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Step 1: Create user (initially without restaurant_id)
    const [userResult] = await conn.execute(
      `INSERT INTO users (name, email, password, phone, business_name, role, is_active)
       VALUES (?, ?, ?, ?, ?, 'admin', TRUE)`,
      [name, email, hashedPassword, phone || null, business_name],
    );

    const userId = userResult.insertId;

    // Step 2: Create restaurant with auto-generated unique slug
    const restaurant = await createRestaurantWithSlug(
      {
        name: business_name,
        admin_id: userId,
        subscription_plan: null,
        subscription_status: "pending_payment",
      },
      conn,
    );

    // Step 3: Link user to restaurant
    await conn.execute("UPDATE users SET restaurant_id = ? WHERE id = ?", [
      restaurant.id,
      userId,
    ]);

    // Step 4: Create initial pending subscription (optional)
    await conn.execute(
      `INSERT INTO subscriptions 
       (user_id, restaurant_id, plan_name, billing_cycle, price, status)
       VALUES (?, ?, 'basic', 'quarterly', 0.00, 'pending_payment')`,
      [userId, restaurant.id],
    );

    await conn.commit();

    // Return response with slug
    res.status(201).json({
      message: "Registration successful. Redirecting to dashboard...",
      slug: restaurant.slug,
      user: {
        id: userId,
        name,
        email,
        business_name,
        role: "admin",
      },
    });
  } catch (error) {
    await conn.rollback();
    console.error("Registration error:", error);
    res.status(500).json({
      message: "Registration failed",
      error: error.message,
    });
  } finally {
    conn.release();
  }
};

// ==================== LOGIN ====================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Get user with restaurant info
    const [users] = await db.execute(
      `SELECT u.id, u.password, u.role, u.is_active, 
              r.id as restaurant_id, r.slug 
       FROM users u
       LEFT JOIN restaurants r ON u.restaurant_id = r.id
       WHERE u.email = ?`,
      [email],
    );

    if (users.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const user = users[0];

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.is_active) {
      return res.status(403).json({ message: "Account is inactive" });
    }

    // Generate JWT with restaurant info
    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
        restaurant_id: user.restaurant_id,
        slug: user.slug, // Include slug for easy access
      },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "7d" },
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        role: user.role,
        restaurant_id: user.restaurant_id,
        slug: user.slug, // Return slug for frontend redirect
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      message: "Login failed",
      error: error.message,
    });
  }
};

// ==================== GET USER DASHBOARD ====================
exports.getUserDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const restaurantId = req.user.restaurant_id;

    // Get user's restaurant info
    const [restaurants] = await db.execute(
      "SELECT * FROM restaurants WHERE id = ? AND admin_id = ?",
      [restaurantId, userId],
    );

    if (restaurants.length === 0) {
      return res.status(403).json({
        message: "Access denied - you are not an admin of this restaurant",
      });
    }

    const restaurant = restaurants[0];

    // Get current subscription (filtered by restaurant_id)
    const [subscriptions] = await db.execute(
      `SELECT s.*, sp.display_name, sp.features
       FROM subscriptions s
       LEFT JOIN subscription_plans sp ON s.plan_name = sp.name
       WHERE s.user_id = ? AND s.restaurant_id = ?
       ORDER BY s.created_at DESC
       LIMIT 1`,
      [userId, restaurantId],
    );

    // Get pending invoices (filtered by restaurant_id)
    const [invoices] = await db.execute(
      `SELECT i.* FROM invoices i
       WHERE i.user_id = ? AND i.restaurant_id = ? 
       AND i.status = 'pending'
       ORDER BY i.created_at DESC`,
      [userId, restaurantId],
    );

    res.json({
      restaurant,
      subscription: subscriptions[0] || null,
      pendingInvoices: invoices,
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    res.status(500).json({
      message: "Failed to fetch dashboard",
      error: error.message,
    });
  }
};
