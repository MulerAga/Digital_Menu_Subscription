-- Migration 2: Migrate existing admin users to restaurants
-- Safe version

USE digital_menu_saas;

-- ==========================================
-- STEP 1: Create restaurants from admin users
-- ==========================================

INSERT INTO restaurants (
    restaurant_name,
    admin_id,
    slug,
    created_at,
    updated_at
)
SELECT
    COALESCE(
        u.business_name,
        CONCAT(u.name, ' Restaurant')
    ) AS restaurant_name,

    u.id AS admin_id,

    CONCAT(
        LOWER(
            REGEXP_REPLACE(
                REGEXP_REPLACE(
                    REPLACE(
                        TRIM(
                            COALESCE(
                                u.business_name,
                                CONCAT(u.name, ' Restaurant')
                            )
                        ),
                        ' ',
                        '-'
                    ),
                    '[^a-z0-9-]',
                    ''
                ),
                '-+',
                '-'
            )
        ),
        '-',
        u.id
    ) AS slug,

    u.created_at,
    u.updated_at

FROM users u
WHERE u.role = 'admin'
AND NOT EXISTS (
    SELECT 1
    FROM restaurants r
    WHERE r.admin_id = u.id
);

-- ==========================================
-- STEP 2: Link admin users to restaurants
-- ==========================================

UPDATE users u
INNER JOIN restaurants r
ON u.id = r.admin_id
SET u.restaurant_id = r.id
WHERE u.role = 'admin';

-- ==========================================
-- STEP 3: Update subscriptions
-- ==========================================

UPDATE subscriptions s
INNER JOIN users u
ON s.user_id = u.id
SET s.restaurant_id = u.restaurant_id
WHERE u.restaurant_id IS NOT NULL;

-- ==========================================
-- STEP 4: Update invoices
-- ==========================================

UPDATE invoices i
INNER JOIN users u
ON i.user_id = u.id
SET i.restaurant_id = u.restaurant_id
WHERE u.restaurant_id IS NOT NULL;

-- ==========================================
-- STEP 5: Update payments
-- ==========================================

UPDATE payments p
INNER JOIN users u
ON p.user_id = u.id
SET p.restaurant_id = u.restaurant_id
WHERE u.restaurant_id IS NOT NULL;

-- ==========================================
-- STEP 6: Copy subscription plan
-- ==========================================

UPDATE restaurants r
INNER JOIN users u
ON r.admin_id = u.id
INNER JOIN subscriptions s
ON s.user_id = u.id
SET r.subscription_plan = s.plan_name
WHERE r.subscription_plan IS NULL;

-- ==========================================
-- STEP 7: Verification
-- ==========================================

SELECT
    'Restaurants Created' AS step,
    COUNT(*) AS count
FROM restaurants;

SELECT
    'Users Linked' AS step,
    COUNT(*) AS count
FROM users
WHERE restaurant_id IS NOT NULL;

SELECT
    'Subscriptions Linked' AS step,
    COUNT(*) AS count
FROM subscriptions
WHERE restaurant_id IS NOT NULL;

SELECT
    'Invoices Linked' AS step,
    COUNT(*) AS count
FROM invoices
WHERE restaurant_id IS NOT NULL;

SELECT
    'Payments Linked' AS step,
    COUNT(*) AS count
FROM payments
WHERE restaurant_id IS NOT NULL;

-- ==========================================
-- STEP 8: Check for duplicate slugs
-- ==========================================

SELECT
    slug,
    COUNT(*) AS count
FROM restaurants
GROUP BY slug
HAVING COUNT(*) > 1;

-- ==========================================
-- STEP 9: View migrated restaurants
-- ==========================================

SELECT
    id,
    restaurant_name,
    admin_id,
    slug
FROM restaurants
ORDER BY id;