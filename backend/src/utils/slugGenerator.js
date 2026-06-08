/**
 * Slug generation utility for restaurants
 * Ensures unique, URL-friendly identifiers for each restaurant
 */

/**
 * Generate a slug from restaurant/business name
 * Process: lowercase → replace spaces with dash → remove special chars → ensure unique
 *
 * @param {string} name - Restaurant or business name
 * @returns {string} - Generated slug
 *
 * Examples:
 * "Canoe Restaurant" → "canoe-restaurant"
 * "Bahir Dar Hotel" → "bahir-dar-hotel"
 * "The Coffee's Place & Bakery" → "the-coffees-place-bakery"
 */
function generateSlug(name) {
  if (!name || typeof name !== "string") {
    throw new Error("Name must be a non-empty string");
  }

  return name
    .toLowerCase() // Convert to lowercase
    .trim() // Remove leading/trailing spaces
    .replace(/\s+/g, "-") // Replace spaces with dash
    .replace(/[^a-z0-9-]/g, "") // Remove special characters
    .replace(/-+/g, "-") // Replace multiple dashes with single
    .replace(/^-+|-+$/g, ""); // Remove leading/trailing dashes
}

/**
 * Ensure slug is unique by appending a number if needed
 * @param {string} baseSlug - The base slug
 * @param {Object} db - Database connection pool
 * @param {number} attemptCount - Current attempt (starts at 0)
 * @returns {Promise<string>} - Unique slug
 */
async function ensureUniqueSlug(baseSlug, db, attemptCount = 0) {
  if (!baseSlug || baseSlug.length === 0) {
    throw new Error("Base slug cannot be empty");
  }

  const slugToCheck =
    attemptCount === 0 ? baseSlug : `${baseSlug}-${attemptCount}`;

  const [existingSlug] = await db.execute(
    "SELECT id FROM restaurants WHERE slug = ?",
    [slugToCheck],
  );

  if (existingSlug.length === 0) {
    return slugToCheck;
  }

  // Recursively try next number
  return ensureUniqueSlug(baseSlug, db, attemptCount + 1);
}

/**
 * Create a restaurant with auto-generated unique slug
 * @param {Object} restaurantData - { name, admin_id, subscription_plan, subscription_status }
 * @param {Object} db - Database connection pool
 * @returns {Promise<Object>} - Created restaurant with slug
 */
async function createRestaurantWithSlug(restaurantData, db) {
  const {
    name,
    admin_id,
    subscription_plan = null,
    subscription_status = "pending_payment",
  } = restaurantData;

  if (!name || !admin_id) {
    throw new Error("name and admin_id are required");
  }

  // Generate base slug
  const baseSlug = generateSlug(name);

  if (!baseSlug) {
    throw new Error("Could not generate a valid slug from the given name");
  }

  // Ensure uniqueness
  const uniqueSlug = await ensureUniqueSlug(baseSlug, db);

  // Insert restaurant
  const [result] = await db.execute(
    `INSERT INTO restaurants (name, admin_id, slug, subscription_plan, subscription_status)
     VALUES (?, ?, ?, ?, ?)`,
    [name, admin_id, uniqueSlug, subscription_plan, subscription_status],
  );

  return {
    id: result.insertId,
    name,
    admin_id,
    slug: uniqueSlug,
    subscription_plan,
    subscription_status,
    created_at: new Date(),
  };
}

module.exports = {
  generateSlug,
  ensureUniqueSlug,
  createRestaurantWithSlug,
};
