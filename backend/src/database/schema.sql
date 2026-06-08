-- Digital Menu SaaS - Database Schema
-- Run this file to create all required tables

CREATE DATABASE IF NOT EXISTS digital_menu_saas;
USE digital_menu_saas;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  business_name VARCHAR(255),
  role ENUM('admin', 'staff', 'superadmin') DEFAULT 'admin',
  is_active BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Subscription plans (reference data)
CREATE TABLE IF NOT EXISTS subscription_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name ENUM('basic', 'advanced', 'premium') NOT NULL UNIQUE,
  display_name VARCHAR(100) NOT NULL,
  quarterly_price DECIMAL(10, 2) NOT NULL,
  yearly_price DECIMAL(10, 2) NOT NULL,
  branch_limit INT NULL COMMENT 'NULL means unlimited',
  features JSON,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  plan_name ENUM('basic', 'advanced', 'premium') NOT NULL,
  billing_cycle ENUM('quarterly', 'yearly') NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  branch_limit INT NULL COMMENT 'NULL means unlimited',
  start_date DATETIME NULL,
  end_date DATETIME NULL,
  status ENUM('pending_payment', 'active', 'expired', 'canceled') DEFAULT 'pending_payment',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);

-- Invoices table
CREATE TABLE IF NOT EXISTS invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_id VARCHAR(50) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  subscription_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_method ENUM('bank_transfer', 'mobile_wallet') NOT NULL,
  transaction_reference VARCHAR(255),
  receipt_image VARCHAR(500),
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  admin_note TEXT,
  reviewed_by INT NULL,
  reviewed_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_invoice_id (invoice_id)
);

-- Payments tracking table (optional, for audit trail)
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT NOT NULL,
  user_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_method ENUM('bank_transfer', 'mobile_wallet') NOT NULL,
  transaction_reference VARCHAR(255),
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  processed_by INT NULL,
  processed_at DATETIME NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- -------------------------------------------------------
-- Seed Data
-- -------------------------------------------------------

-- Subscription plans
INSERT INTO subscription_plans (name, display_name, quarterly_price, yearly_price, branch_limit, features)
VALUES 
  ('basic',    'Basic Plan',    300.00, 1000.00, 1,    '["1 Branch", "Digital Menu", "QR Code", "Basic Analytics"]'),
  ('advanced', 'Advanced Plan', 500.00, 1700.00, 5,    '["Up to 5 Branches", "Digital Menu", "QR Code", "Advanced Analytics", "Custom Branding"]'),
  ('premium',  'Premium Plan',  1600.00, 4450.00, NULL, '["Unlimited Branches", "Digital Menu", "QR Code", "Full Analytics", "Custom Branding", "Priority Support", "API Access"]')
ON DUPLICATE KEY UPDATE
  display_name     = VALUES(display_name),
  quarterly_price  = VALUES(quarterly_price),
  yearly_price     = VALUES(yearly_price),
  branch_limit     = VALUES(branch_limit),
  features         = VALUES(features);

-- Superadmin user  (password: Admin@123)
INSERT INTO users (name, email, password, phone, business_name, role, is_active)
VALUES (
  'System Admin',
  'digitalmenuadmin@gmil.com',
  '$2a$12$6FVljfGTbZWBHMsY3vSU8Oc2Tg82VsrcKgRTW9QHiNbNRAeF43tbu',
  '0911000000',
  'Digital Menu PLC',
  'superadmin',
  TRUE
)
ON DUPLICATE KEY UPDATE role = 'superadmin', is_active = TRUE;

-- Sample admin user  (password: User@123)
-- INSERT INTO users (name, email, password, phone, business_name, role, is_active)
-- VALUES (
--   'Abebe Kebede',
--   'abeberestaurant@gmail.com',
--   '$2a$12$t.uKrKkBH5wq4Ih4SiqvDOxFOikChltVGBeHuLl8MYx6TBko7riIG',
--   '0912345678',
--   'Abebe Restaurant',
--   'admin',
--   TRUE
-- )
-- ON DUPLICATE KEY UPDATE name = VALUES(name);
