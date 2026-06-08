const jwt = require("jsonwebtoken");
const db = require("../database/connection");

/**
 * Verify JWT token and attach user to request
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access denied. No token provided.",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch fresh user data from DB
    const [rows] = await db.execute(
      "SELECT id, name, email, role, is_active FROM users WHERE id = ?",
      [decoded.id],
    );

    if (!rows.length) {
      return res.status(401).json({
        success: false,
        message: "User not found.",
      });
    }

    req.user = rows[0];
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res
        .status(401)
        .json({ success: false, message: "Token expired." });
    }
    return res.status(401).json({ success: false, message: "Invalid token." });
  }
};

/**
 * Allow admin and superadmin only
 */
const allowAdmin = (req, res, next) => {
  if (req.user?.role !== "admin" && req.user?.role !== "superadmin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin privileges required.",
    });
  }

  next();
};



/**
 * Restrict access to superadmin users only
 */
const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "superadmin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Superadmin privileges required.",
    });
  }
  next();
};

module.exports = { authenticate, allowAdmin, requireAdmin };
