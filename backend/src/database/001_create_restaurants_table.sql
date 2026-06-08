-- Migration 1: Create restaurants table
-- This migration introduces the restaurants table for multi-tenant architecture

USE digital_menu_saas;

-- Create the restaurants table
CREATE TABLE IF NOT EXISTS restaurants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_name VARCHAR(255) NOT NULL,
  admin_id INT NOT NULL,
  subscription_plan VARCHAR(50),
  subscription_status VARCHAR(50) DEFAULT 'pending_payment',
  slug VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_admin_id (admin_id),
  INDEX idx_slug (slug),
  INDEX idx_subscription_status (subscription_status)
);

-- Add restaurant_id to users table (nullable for now)
ALTER TABLE users ADD FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE;

-- Add restaurant_id to subscriptions table (denormalization for efficiency)

ALTER TABLE subscriptions ADD FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE;
ALTER TABLE subscriptions ADD INDEX idx_restaurant_subscription (restaurant_id, status);

-- Add restaurant_id to invoices table
ALTER TABLE invoices ADD COLUMN restaurant_id INT AFTER user_id;
ALTER TABLE invoices ADD FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE;
ALTER TABLE invoices ADD INDEX idx_restaurant_invoice (restaurant_id, status);

-- Add restaurant_id to payments table
ALTER TABLE payments ADD COLUMN restaurant_id INT AFTER user_id;
ALTER TABLE payments ADD FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE;
ALTER TABLE payments ADD INDEX idx_restaurant_payment (restaurant_id, status);

-- Note: Don't drop business_name from users yet - keep it for backward compatibility during transition
