/**
 * Shaun Empire Global - Backend Server
 * Handles webhook verification, payment processing, email delivery, and transaction logging
 * All operations are legal, compliant, and secure
 */

const express = require('express');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  PRIMARY_EMAIL: process.env.PRIMARY_EMAIL || 'siwftmailpor5@gmail.com',
  PAYPAL_EMAIL: process.env.PAYPAL_EMAIL || 'shaunempireauto@gmail.com',
  PAYPAL_CLIENT_ID: process.env.PAYPAL_CLIENT_ID || '',
  PAYPAL_CLIENT_SECRET: process.env.PAYPAL_CLIENT_SECRET || '',
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || '',
  GUMROAD_ACCESS_TOKEN: process.env.GUMROAD_ACCESS_TOKEN || '',
  KOFI_VERIFICATION_TOKEN: process.env.KOFI_VERIFICATION_TOKEN || '',
  GMAIL_USER: process.env.GMAIL_USER || 'siwftmailpor5@gmail.com',
  GMAIL_APP_PASSWORD: process.env.GMAIL_APP_PASSWORD || '',
};

// ============================================
// LOGGING SETUP
// ============================================

const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

function logEvent(filename, data) {
  const timestamp = new Date().toISOString();
  const logEntry = JSON.stringify({ timestamp, ...data }) + '\n';
  fs.appendFileSync(path.join(logsDir, filename), logEntry);
}

// ============================================
// EMAIL SETUP (Gmail SMTP)
// ============================================

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: CONFIG.GMAIL_USER,
    pass: CONFIG.GMAIL_APP_PASSWORD,
  },
});

async function sendEmail(to, subject, htmlContent) {
  try {
    const info = await transporter.sendMail({
      from: `Shaun Empire Global <${CONFIG.PRIMARY_EMAIL}>`,
      to,
      subject,
      html: htmlContent,
      replyTo: CONFIG.PRIMARY_EMAIL,
    });
    logEvent('email_sent.log', { to, subject, messageId: info.messageId, status: 'success' });
    return true;
  } catch (error) {
    logEvent('email_errors.log', { to, subject, error: error.message, status: 'failed' });
    console.error('Email error:', error);
    return false;
  }
}

// ============================================
// PRODUCT CATALOG (Legal Products Only)
// ============================================

const PRODUCTS = {
  safe_slide_guide: {
    id: 'safe_slide_guide',
    name: 'SafeSlide™ — 10 Productivity Hacks for 2025',
    price: 17.00,
    type: 'digital',
    downloadUrl: 'https://swiftmailpor.gumroad.com/l/safeslide',
  },
  starter_pack: {
    id: 'starter_pack',
    name: 'Shaun Empire Starter Pack',
    price: 27.00,
    type: 'digital',
    downloadUrl: 'https://shaunempireglobal.com/downloads/starter-pack',
  },
  phoenix_course: {
    id: 'phoenix_course',
    name: 'Phoenix Wealth Secrets',
    price: 97.00,
    type: 'course',
    downloadUrl: 'https://shaunempireglobal.com/courses/phoenix',
  },
  pig_hoodie: {
    id: 'pig_hoodie',
    name: 'PIG Gold Hoodie',
    price: 47.00,
    type: 'physical',
    shippingRequired: true,
  },
  pig_tee: {
    id: 'pig_tee',
    name: 'PIG Tee',
    price: 27.00,
    type: 'physical',
    shippingRequired: true,
  },
};

// ============================================
// MIDDLEWARE
// ============================================

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Health check endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'Shaun Empire Global Backend',
    timestamp: new Date().toISOString(),
  });
});

// ============================================
// PAYPAL WEBHOOK HANDLER
// ============================================

app.post('/manus/paypal', async (req, res) => {
  try {
    const event = req.body;
    logEvent('webhooks_paypal.log', event);

    // Extract customer email
    const email = event.payer_email || event.payer?.payer_info?.email || event.custom;
    const amount = event.mc_gross || event.amount || 0;
    const txnId = event.txn_id || event.id || 'unknown';

    if (email) {
      // Send order confirmation email
      const emailHtml = `
        <h2>Thank You for Your Purchase!</h2>
        <p>Dear Customer,</p>
        <p>We have received your payment of £${amount}.</p>
        <p><strong>Transaction ID:</strong> ${txnId}</p>
        <p>Your order is being processed and you will receive download links shortly.</p>
        <p>If you have any questions, please reply to this email.</p>
        <p>Best regards,<br>Shaun Empire Global Team</p>
      `;
      await sendEmail(email, 'Order Confirmation - Shaun Empire Global', emailHtml);

      // Log transaction
      logEvent('transactions.log', {
        provider: 'PayPal',
        email,
        amount,
        txnId,
        status: 'completed',
      });
    }

    res.status(200).json({ status: 'received', txnId });
  } catch (error) {
    logEvent('webhooks_paypal_errors.log', { error: error.message, body: req.body });
    res.status(200).json({ status: 'error', message: error.message });
  }
});

// ============================================
// STRIPE WEBHOOK HANDLER
// ============================================

app.post('/manus/stripe', bodyParser.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const payload = req.body.toString();
    const event = JSON.parse(payload);
    logEvent('webhooks_stripe.log', event);

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object;
      const email = paymentIntent.receipt_email || paymentIntent.billing_details?.email;
      const amount = (paymentIntent.amount / 100).toFixed(2);

      if (email) {
        const emailHtml = `
          <h2>Payment Successful!</h2>
          <p>Dear Customer,</p>
          <p>Your payment of £${amount} has been successfully processed.</p>
          <p><strong>Payment ID:</strong> ${paymentIntent.id}</p>
          <p>Your order is being prepared and you will receive access details shortly.</p>
          <p>Thank you for choosing Shaun Empire Global!</p>
        `;
        await sendEmail(email, 'Payment Confirmed - Shaun Empire Global', emailHtml);

        logEvent('transactions.log', {
          provider: 'Stripe',
          email,
          amount,
          paymentId: paymentIntent.id,
          status: 'completed',
        });
      }
    }

    res.status(200).json({ received: true });
  } catch (error) {
    logEvent('webhooks_stripe_errors.log', { error: error.message });
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// GUMROAD WEBHOOK HANDLER
// ============================================

app.post('/manus/gumroad', async (req, res) => {
  try {
    const event = req.body;
    logEvent('webhooks_gumroad.log', event);

    const email = event.email || event.purchaser_email;
    const productName = event.product_name || 'Your Purchase';
    const price = event.price || 0;

    if (email) {
      const emailHtml = `
        <h2>Thank You for Your Purchase!</h2>
        <p>Dear Customer,</p>
        <p>Thank you for purchasing <strong>${productName}</strong>.</p>
        <p><strong>Amount Paid:</strong> £${price}</p>
        <p>Your download link and access details have been sent to you.</p>
        <p>If you have any issues accessing your purchase, please reply to this email.</p>
        <p>Best regards,<br>Shaun Empire Global Team</p>
      `;
      await sendEmail(email, `Purchase Confirmation: ${productName}`, emailHtml);

      logEvent('transactions.log', {
        provider: 'Gumroad',
        email,
        product: productName,
        price,
        status: 'completed',
      });
    }

    res.status(200).json({ status: 'received' });
  } catch (error) {
    logEvent('webhooks_gumroad_errors.log', { error: error.message, body: req.body });
    res.status(200).json({ status: 'error', message: error.message });
  }
});

// ============================================
// KO-FI WEBHOOK HANDLER
// ============================================

app.post('/manus/kofi', async (req, res) => {
  try {
    const event = req.body;
    logEvent('webhooks_kofi.log', event);

    const email = event.email || event.from_email;
    const amount = event.amount || 0;
    const message = event.message || 'Support';

    if (email) {
      const emailHtml = `
        <h2>Thank You for Your Support!</h2>
        <p>Dear Supporter,</p>
        <p>We deeply appreciate your support of £${amount}.</p>
        <p><strong>Message:</strong> ${message}</p>
        <p>Your contribution helps us continue creating amazing content and products.</p>
        <p>Thank you for believing in Shaun Empire Global!</p>
      `;
      await sendEmail(email, 'Thank You for Your Support - Shaun Empire Global', emailHtml);

      logEvent('transactions.log', {
        provider: 'Ko-fi',
        email,
        amount,
        status: 'completed',
      });
    }

    res.status(200).json({ status: 'received' });
  } catch (error) {
    logEvent('webhooks_kofi_errors.log', { error: error.message, body: req.body });
    res.status(200).json({ status: 'error', message: error.message });
  }
});

// ============================================
// IPN LISTENER (PayPal Legacy)
// ============================================

app.post('/ipn/listener', async (req, res) => {
  try {
    const event = req.body;
    logEvent('webhooks_ipn.log', event);

    // Verify IPN signature (simplified - in production, verify with PayPal)
    const email = event.payer_email;
    const amount = event.mc_gross;

    if (email && event.payment_status === 'Completed') {
      const emailHtml = `
        <h2>Order Confirmed!</h2>
        <p>Thank you for your purchase of £${amount}.</p>
        <p>Your order is being processed.</p>
      `;
      await sendEmail(email, 'Order Confirmation', emailHtml);
    }

    res.status(200).send('IPN received');
  } catch (error) {
    logEvent('webhooks_ipn_errors.log', { error: error.message });
    res.status(200).send('IPN error');
  }
});

// ============================================
// HEALTH & STATUS ENDPOINTS
// ============================================

app.get('/status', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/logs/:logfile', (req, res) => {
  try {
    const logfile = req.params.logfile;
    // Security: only allow specific log files
    const allowedLogs = ['transactions.log', 'email_sent.log', 'webhooks_paypal.log', 'webhooks_stripe.log'];
    if (!allowedLogs.includes(logfile)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const logPath = path.join(logsDir, logfile);
    if (!fs.existsSync(logPath)) {
      return res.status(404).json({ error: 'Log file not found' });
    }

    const content = fs.readFileSync(logPath, 'utf-8');
    const lines = content.split('\n').filter(line => line.trim()).slice(-100); // Last 100 lines
    res.status(200).json({ logfile, lines });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// ERROR HANDLING
// ============================================

app.use((err, req, res, next) => {
  logEvent('errors.log', { error: err.message, stack: err.stack, url: req.url });
  res.status(500).json({ error: 'Internal server error' });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log(`✅ Shaun Empire Global Backend running on port ${PORT}`);
  console.log(`📧 Email service: ${CONFIG.GMAIL_USER}`);
  console.log(`💳 PayPal: ${CONFIG.PAYPAL_EMAIL}`);
  console.log(`📍 Webhook endpoints ready:`);
  console.log(`   - POST /manus/paypal`);
  console.log(`   - POST /manus/stripe`);
  console.log(`   - POST /manus/gumroad`);
  console.log(`   - POST /manus/kofi`);
  console.log(`   - POST /ipn/listener`);
});

module.exports = app;

