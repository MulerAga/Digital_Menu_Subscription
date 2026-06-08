const nodemailer = require('nodemailer');

let transporter = null;

// Only initialize if email config is provided
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    console.log(`📧 [Email skipped - not configured] To: ${to}, Subject: ${subject}`);
    return;
  }
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject,
      html,
    });
    console.log(`📧 Email sent to ${to}`);
  } catch (err) {
    console.error('❌ Email send failed:', err.message);
  }
};

const sendSubscriptionApprovedEmail = async (user, subscription, invoice) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #16a34a;">✅ Subscription Approved!</h2>
      <p>Dear <strong>${user.name}</strong>,</p>
      <p>Your subscription has been approved and is now active.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr style="background: #f3f4f6;">
          <td style="padding: 10px; border: 1px solid #e5e7eb;"><strong>Plan</strong></td>
          <td style="padding: 10px; border: 1px solid #e5e7eb;">${subscription.plan_name.toUpperCase()}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #e5e7eb;"><strong>Billing Cycle</strong></td>
          <td style="padding: 10px; border: 1px solid #e5e7eb;">${subscription.billing_cycle}</td>
        </tr>
        <tr style="background: #f3f4f6;">
          <td style="padding: 10px; border: 1px solid #e5e7eb;"><strong>Amount Paid</strong></td>
          <td style="padding: 10px; border: 1px solid #e5e7eb;">${invoice.amount} ETB</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #e5e7eb;"><strong>Valid Until</strong></td>
          <td style="padding: 10px; border: 1px solid #e5e7eb;">${new Date(subscription.end_date).toLocaleDateString()}</td>
        </tr>
      </table>
      <p>Thank you for choosing Digital Menu!</p>
    </div>
  `;
  await sendEmail({ to: user.email, subject: '✅ Your Subscription is Now Active', html });
};

const sendSubscriptionRejectedEmail = async (user, invoice, adminNote) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #dc2626;">❌ Payment Rejected</h2>
      <p>Dear <strong>${user.name}</strong>,</p>
      <p>Unfortunately, your payment for invoice <strong>${invoice.invoice_id}</strong> has been rejected.</p>
      ${adminNote ? `<p><strong>Reason:</strong> ${adminNote}</p>` : ''}
      <p>Please resubmit your payment with a valid transaction reference and receipt.</p>
      <p>If you believe this is an error, please contact our support team.</p>
    </div>
  `;
  await sendEmail({ to: user.email, subject: '❌ Payment Rejected - Action Required', html });
};

module.exports = {
  sendEmail,
  sendSubscriptionApprovedEmail,
  sendSubscriptionRejectedEmail,
};
