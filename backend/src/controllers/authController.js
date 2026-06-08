const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../database/connection");

/**
 * POST /auth/register
 */
const generateSlug = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-");
};
const register = async (req, res) => {
  const { name, email, password, phone, business_name } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: "Name, email, and password are required.",
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 6 characters.",
    });
  }

  try {
    // Check if email already exists
    const [existing] = await db.execute(
      "SELECT id FROM users WHERE email = ?",
      [email],
    );
    if (existing.length > 0) {
      return res
        .status(409)
        .json({ success: false, message: "Email already registered." });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const [result] = await db.execute(
      "INSERT INTO users (name, email, password, phone, business_name, role) VALUES (?, ?, ?, ?, ?, ?)",
      [
        name,
        email.toLowerCase().trim(),
        hashedPassword,
        phone || null,
        business_name || null,
        "admin",
      ],
    );
    const userId = result.insertId;
    const restaurantName = business_name || name;
    const baseSlug = generateSlug(restaurantName);

    // Check whether the slug already exists
    const [exists] = await db.execute(
      "SELECT id FROM restaurants WHERE slug = ?",
      [baseSlug],
    );

    let slug = baseSlug;

    // If it exists, find an available numbered slug
    if (exists.length > 0) {
      let counter = 1;

      while (true) {
        const candidateSlug = `${baseSlug}-${counter}`;

        const [rows] = await db.execute(
          "SELECT id FROM restaurants WHERE slug = ?",
          [candidateSlug],
        );

        if (rows.length === 0) {
          slug = candidateSlug;
          break;
        }

        counter++;
      }
    }

    const [restaurantResult] = await db.execute(
      `INSERT INTO restaurants 
   (restaurant_name, admin_id, slug, subscription_plan, subscription_status)
   VALUES (?, ?, ?, ?, ?)`,
      [restaurantName, userId, slug, "basic", "active"],
    );
    const restaurantId = restaurantResult.insertId;
    await db.execute(`UPDATE users SET restaurant_id = ? WHERE id = ?`, [
      restaurantId,
      userId,
    ]);
    if (!restaurantResult.affectedRows) {
      console.error("Restaurant insert failed:", {
        business_name,
        user_id: result.insertId,
        slug,
      });

      throw new Error("Restaurant creation failed");
    }

    const token = jwt.sign(
      { id: result.insertId, email, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
    );

    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      data: {
        token,
        user: {
          id: result.insertId,
          name,
          email,
          phone,
          business_name,
          role: "admin",
        },
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error during registration." });
  }
};

/**
 * POST /auth/login
 */
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res
      .status(400)
      .json({ success: false, message: "Email and password are required." });
  }

  try {
    const [rows] = await db.execute(
      "SELECT id, name, email, password, phone, business_name, role, is_active FROM users WHERE email = ?",
      [email.toLowerCase().trim()],
    );

    if (!rows.length) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password." });
    }

    const user = rows[0];

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password." });
    }
    if (user.role !== "admin" && user.role !== "superadmin") {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this resource.",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        restaurant_id: user.restaurant_id,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
    );

    return res.json({
      success: true,
      message: "Login successful.",
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          business_name: user.business_name,
          role: user.role,
        },
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error during login." });
  }
};

/**
 * GET /auth/me
 */
const getMe = async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, name, email, phone, business_name, role, created_at FROM users WHERE id = ?",
      [req.user.id],
    );
    if (!rows.length) {
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    }
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("GetMe error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = { register, login, getMe };
