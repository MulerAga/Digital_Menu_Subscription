require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function seed() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'digital_menu_saas',
  });

  console.log('🌱 Starting database seed...');

  try {
    // Seed subscription plans
    await conn.execute(`
      INSERT INTO subscription_plans (name, display_name, quarterly_price, yearly_price, branch_limit, features)
      VALUES 
        ('basic', 'Basic Plan', 300.00, 1000.00, 1, '["1 Branch", "Digital Menu", "QR Code", "Basic Analytics"]'),
        ('advanced', 'Advanced Plan', 500.00, 1700.00, 5, '["Up to 5 Branches", "Digital Menu", "QR Code", "Advanced Analytics", "Custom Branding"]'),
        ('premium', 'Premium Plan', 1600.00, 4450.00, NULL, '["Unlimited Branches", "Digital Menu", "QR Code", "Full Analytics", "Custom Branding", "Priority Support", "API Access"]')
      ON DUPLICATE KEY UPDATE
        display_name = VALUES(display_name),
        quarterly_price = VALUES(quarterly_price),
        yearly_price = VALUES(yearly_price),
        branch_limit = VALUES(branch_limit),
        features = VALUES(features)
    `);
    console.log('✅ Subscription plans seeded');

    // Seed admin user
    const adminPassword = await bcrypt.hash('Admin@123', 12);
    await conn.execute(`
      INSERT INTO users (name, email, password, phone, business_name, role)
      VALUES ('System Admin', 'admin@digitalmenu.et', ?, '0911000000', 'Digital Menu PLC', 'superadmin')
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        role = VALUES(role)
    `, [adminPassword]);
    console.log('✅ Superadmin user seeded (email: admin@digitalmenu.et, password: Admin@123)');

    // Seed sample restaurant user
    const userPassword = await bcrypt.hash('User@123', 12);
    await conn.execute(`
      INSERT INTO users (name, email, password, phone, business_name, role)
      VALUES ('Abebe Kebede', 'abebe@restaurant.et', ?, '0912345678', 'Abebe Restaurant', 'admin')
      ON DUPLICATE KEY UPDATE name = VALUES(name)
    `, [userPassword]);
    console.log('✅ Sample admin seeded (email: abebe@restaurant.et, password: User@123)');

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('   Superadmin: admin@digitalmenu.et / Admin@123');
    console.log('   Admin:      abebe@restaurant.et / User@123');
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
  } finally {
    await conn.end();
  }
}

seed();
