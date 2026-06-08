const cron = require('node-cron');
const db = require('../database/connection');

/**
 * Cron job: Check and expire subscriptions daily at midnight
 * Schedule: '0 0 * * *' = every day at 00:00
 */
const startExpiryChecker = () => {
  cron.schedule('0 0 * * *', async () => {
    console.log('⏰ Running subscription expiry check...');
    try {
      const [result] = await db.execute(
        `UPDATE subscriptions 
         SET status = 'expired'
         WHERE status = 'active' AND end_date < NOW()`
      );
      if (result.affectedRows > 0) {
        console.log(`✅ Expired ${result.affectedRows} subscription(s).`);
      } else {
        console.log('✅ No subscriptions to expire.');
      }
    } catch (err) {
      console.error('❌ Expiry check failed:', err.message);
    }
  });

  console.log('⏰ Subscription expiry checker scheduled (daily at midnight).');
};

module.exports = { startExpiryChecker };
