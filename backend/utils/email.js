/**
 * Email utility — sends emails via Resend API.
 * Falls back to console logging if RESEND_API_KEY is not set (dev mode).
 */
const nodemailer = require('nodemailer');

const FROM_EMAIL = process.env.FROM_EMAIL || 'CoreInventory App <noreply@coreinventory.app>';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Create generic transporter (Will use standard Google SMTP if provided)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER || '', // Must be provided in .env
    pass: process.env.GMAIL_APP_PASSWORD || '' // Must be provided in .env
  }
});

async function sendEmail({ to, subject, html }) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.log('\n📧 [DEV EMAIL - no GMAIL credentials set]');
    console.log(`   To: ${to}`);
    console.log(`   Subject: ${subject}`);
    return { id: 'dev-console' };
  }

  try {
    const info = await transporter.sendMail({
      from: FROM_EMAIL,
      to,
      subject,
      html
    });
    console.log('\n=======================================');
    console.log('📧 TEST EMAIL SENT!');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log('=======================================\n');
    return info;
  } catch (error) {
    console.error('Email send failed:', error);
    throw error;
  }
}

async function sendVerificationEmail(email, token) {
  const link = `${CLIENT_URL}/verify-email?token=${token}`;
  return sendEmail({
    to: email,
    subject: 'Verify your CoreInventory account',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;">
        <h2 style="color:#6366f1;">Verify your email</h2>
        <p>Click the button below to verify your CoreInventory account. This link expires in <strong>10 minutes</strong>.</p>
        <a href="${link}" style="display:inline-block;margin:16px 0;padding:12px 28px;background:#6366f1;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">Verify Email</a>
        <p style="color:#64748b;font-size:13px;">Or copy this link: <br/><code>${link}</code></p>
        <p style="color:#64748b;font-size:12px;">If you didn't create this account, you can ignore this email.</p>
      </div>
    `,
  });
}

async function sendPasswordResetEmail(email, token) {
  const link = `${CLIENT_URL}/reset-password?token=${token}`;
  return sendEmail({
    to: email,
    subject: 'Reset your CoreInventory password',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;">
        <h2 style="color:#6366f1;">Reset your password</h2>
        <p>Click the button below to reset your CoreInventory password. This link expires in <strong>15 minutes</strong>.</p>
        <a href="${link}" style="display:inline-block;margin:16px 0;padding:12px 28px;background:#6366f1;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">Reset Password</a>
        <p style="color:#64748b;font-size:13px;">Or copy this link: <br/><code>${link}</code></p>
        <p style="color:#64748b;font-size:12px;">If you didn't request a password reset, you can ignore this email.</p>
      </div>
    `,
  });
}

async function sendOtpEmail(email, otp) {
  return sendEmail({
    to: email,
    subject: `Your CoreInventory Login Code: ${otp}`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;">
        <h2 style="color:#6366f1;">Two-Factor Authentication</h2>
        <p>Your CoreInventory login verification code is:</p>
        <div style="margin:24px 0;padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;text-align:center;">
          <strong style="font-size:32px;letter-spacing:8px;color:#0f172a;">${otp}</strong>
        </div>
        <p style="color:#64748b;font-size:13px;">This code expires in 5 minutes. Do not share it with anyone.</p>
        <p style="color:#64748b;font-size:12px;">If you didn't request this code, you can ignore this email.</p>
      </div>
    `,
  });
}

module.exports = { sendVerificationEmail, sendPasswordResetEmail, sendEmail, sendOtpEmail };
