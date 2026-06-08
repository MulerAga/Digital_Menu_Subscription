/**
 * Multi-tenant utilities for enforcing restaurant isolation
 * All database queries must filter by restaurant_id to prevent data leaks
 */

/**
 * Get restaurant by slug
 * @param {string} slug - Restaurant slug from URL
 * @param {Object} db - Database connection pool
 * @returns {Promise<Object>} - Restaurant record
 */
async function getRestaurantBySlug(slug, db) {
  const [restaurants] = await db.execute(
    "SELECT * FROM restaurants WHERE slug = ?",
    [slug],
  );

  if (restaurants.length === 0) {
    const error = new Error("Restaurant not found");
    error.statusCode = 404;
    throw error;
  }

  return restaurants[0];
}

/**
 * Verify user has access to restaurant
 * @param {number} userId - User ID from JWT
 * @param {number} restaurantId - Restaurant ID
 * @param {Object} db - Database connection pool
 * @returns {Promise<boolean>} - Whether user has access
 */
async function verifyUserRestaurantAccess(userId, restaurantId, db) {
  const [user] = await db.execute(
    `SELECT u.id, u.role, u.restaurant_id 
     FROM users u 
     WHERE u.id = ? AND (u.restaurant_id = ? OR u.role = 'superadmin')`,
    [userId, restaurantId],
  );

  return user.length > 0;
}

/**
 * Get user's restaurant
 * @param {number} userId - User ID
 * @param {Object} db - Database connection pool
 * @returns {Promise<Object>} - Restaurant record
 */
async function getUserRestaurant(userId, db) {
  const [restaurants] = await db.execute(
    `SELECT r.* FROM restaurants r
     INNER JOIN users u ON r.id = u.restaurant_id
     WHERE u.id = ?`,
    [userId],
  );

  if (restaurants.length === 0) {
    const error = new Error("User has no associated restaurant");
    error.statusCode = 404;
    throw error;
  }

  return restaurants[0];
}

/**
 * Validate that query results belong to the restaurant
 * Used as a safety check after queries
 * @param {Array} results - Query results
 * @param {number} restaurantId - Expected restaurant ID
 * @returns {Array} - Filtered results
 */
function filterByRestaurant(results, restaurantId) {
  if (!Array.isArray(results)) {
    return results;
  }

  return results.filter((item) => item.restaurant_id === restaurantId);
}

module.exports = {
  getRestaurantBySlug,
  verifyUserRestaurantAccess,
  getUserRestaurant,
  filterByRestaurant,
};
