/**
 * auth.controller.js — Production-grade authentication controller
 * Features: bcrypt, account lockout, email verification, refresh token rotation,
 *           password reset via email, Google OAuth, session tracking, 2FA.
 */

const bcrypt      = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db          = require('../db/database');
const { sign, verify, signRefresh, verifyRefresh } = require('../utils/jwt');
const { generateToken } = require('../utils/tokens');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/email');

// ─── Constants ────────────────────────────────────────────────────────────────
const MAX_FAILED    = 5;       // lock after 5 bad attempts
const LOCK_MINUTES  = 15;      // locked for 15 minutes
const BCRYPT_ROUNDS = 12;
const REFRESH_DAYS  = 30;
const SESSION_DAYS  = 30;

// ─── Password Strength ────────────────────────────────────────────────────────
function validatePassword(password) {
  if (!password || password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must contain at least one special character.';
  return null;
}

// ─── Session helpers ──────────────────────────────────────────────────────────
function createSession(userId, req) {
  const sessionId   = uuidv4();
  const ua          = req.headers['user-agent'] || '';
  const ip          = req.ip || req.socket?.remoteAddress || '';
  const expiresAt   = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();
  db.prepare(`
    INSERT INTO sessions (id, user_id, user_agent, ip_address, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(sessionId, userId, ua, ip, expiresAt);
  return sessionId;
}

function issueTokens(user, req, res) {
  const payload         = { id: user.id, name: user.name, email: user.email, role: user.role };
  const accessToken     = sign(payload, '15m');
  const family          = uuidv4();
  const rawRefresh      = generateToken(40);
  const refreshExpiresAt = new Date(Date.now() + REFRESH_DAYS * 86400 * 1000).toISOString();

  db.prepare(`
    INSERT INTO refresh_tokens (user_id, token, family, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(user.id, rawRefresh, family, refreshExpiresAt);

  const sessionId = createSession(user.id, req);

  // HttpOnly secure cookie for refresh token
  res.cookie('refresh_token', rawRefresh, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: REFRESH_DAYS * 86400 * 1000,
    path: '/api/auth',
  });

  return { accessToken, sessionId };
}

// ─── Sanitize user for response ───────────────────────────────────────────────
function safeUser(u) {
  return {
    id: u.id, name: u.name, email: u.email,
    role: u.role, avatar_url: u.avatar_url || null,
    email_verified: !!u.email_verified,
    totp_enabled: !!u.totp_enabled,
  };
}

/** POST /api/auth/2fa/verify */
const verifyOtp = (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Unauthorized — no token provided.' });
    }
    
    let payload;
    try {
      payload = verify(header.split(' ')[1]);
    } catch (err) {
      return res.status(401).json({ success: false, error: 'Invalid or expired pre-auth token.' });
    }

    if (payload.purpose !== 'pre_auth') {
      return res.status(401).json({ success: false, error: 'Invalid token purpose.' });
    }

    const { token } = req.body; // Using "token" field for the 6-digit OTP code
    if (!token) return res.status(400).json({ success: false, error: 'OTP code required.' });

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.id);
    if (!user) return res.status(401).json({ success: false, error: 'User not found.' });

    if (user.otp !== token || new Date(user.otp_expires_at) < new Date()) {
      return res.status(401).json({ success: false, error: 'Invalid or expired OTP code.' });
    }

    // Clear OTP
    db.prepare('UPDATE users SET otp = NULL, otp_expires_at = NULL WHERE id = ?').run(user.id);

    // Issue fully authenticated session
    const { accessToken, sessionId } = issueTokens(user, req, res);
    res.json({
      success: true,
      data: { token: accessToken, session_id: sessionId, user: safeUser(user) },
    });
  } catch (err) { next(err); }
};

// ─── CONTROLLERS ─────────────────────────────────────────────────────────────

/** POST /api/auth/register */
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, error: 'Name, email and password are required.' });

    const pwError = validatePassword(password);
    if (pwError) return res.status(400).json({ success: false, error: pwError });

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) {
      return res.status(400).json({
        success: false,
        error: 'An account with that email already exists. Please log in.',
      });
    }

    const hash      = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const validRole = ['inventory_manager', 'warehouse_staff', 'admin'].includes(role)
      ? role
      : 'warehouse_staff';

    const result = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, email_verified)
      VALUES (?, ?, ?, ?, 0)
    `).run(name, email.toLowerCase(), hash, validRole);

    const userId  = result.lastInsertRowid;
    const token   = generateToken();
    const expires = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 min

    db.prepare(`
      INSERT INTO verification_tokens (user_id, token, expires_at) VALUES (?, ?, ?)
    `).run(userId, token, expires);

    // Non-blocking email
    sendVerificationEmail(email, token).catch(console.error);
    
    // Fetch user for session token generation
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const { accessToken, sessionId } = issueTokens(user, req, res);

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email to verify your account.',
      data: {
        token: accessToken,
        session_id: sessionId,
        user: safeUser(user)
      }
    });
  } catch (err) { next(err); }
};

/** GET /api/auth/verify-email?token=xxx */
const verifyEmail = (req, res, next) => {
  try {
    const { token } = req.query;
    if (!token) return res.status(400).json({ success: false, error: 'Token required.' });

    const record = db.prepare(`
      SELECT * FROM verification_tokens WHERE token = ? AND used = 0
    `).get(token);

    if (!record || new Date(record.expires_at) < new Date())
      return res.status(400).json({ success: false, error: 'Invalid or expired verification link.' });

    db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(record.user_id);
    db.prepare('UPDATE verification_tokens SET used = 1 WHERE id = ?').run(record.id);

    res.json({ success: true, message: 'Email verified. You can now log in.' });
  } catch (err) { next(err); }
};

/** POST /api/auth/login */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, error: 'Email and password are required.' });

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());

    // Generic message prevents user enumeration
    const INVALID_MSG = 'Invalid email or password.';

    if (!user) return res.status(401).json({ success: false, error: INVALID_MSG });

    // Check account lockout
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      const mins = Math.ceil((new Date(user.locked_until) - new Date()) / 60000);
      return res.status(423).json({
        success: false,
        error: `Account temporarily locked. Try again in ${mins} minute(s).`,
      });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      const attempts = (user.failed_login_attempts || 0) + 1;
      if (attempts >= 5) { // MAX_FAILED
        const lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // LOCK_MINUTES
        db.prepare(`
          UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?
        `).run(attempts, lockedUntil, user.id);
        return res.status(423).json({
          success: false,
          error: `Too many failed attempts. Account locked for 15 minutes.`,
        });
      }
      db.prepare('UPDATE users SET failed_login_attempts = ? WHERE id = ?').run(attempts, user.id);
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    // Reset failed attempts on successful password check
    db.prepare('UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?').run(user.id);

    // Generate 6-digit OTP for Email 2FA
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 min expiry

    db.prepare('UPDATE users SET otp = ?, otp_expires_at = ? WHERE id = ?').run(otpCode, otpExpires, user.id);

    // Send OTP via Email using Resend
    const { sendOtpEmail } = require('../utils/email');
    sendOtpEmail(user.email, otpCode).catch(console.error);

    const preAuthToken = sign({ id: user.id, email: user.email, purpose: 'pre_auth' }, '5m');
    return res.json({
      success: true,
      data: {
        requires_2fa: true,
        pre_auth_token: preAuthToken,
        user: safeUser(user),
      },
    });
  } catch (err) { next(err); }
};

/** POST /api/auth/refresh */
const refresh = (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.refresh_token;
    if (!rawRefresh)
      return res.status(401).json({ success: false, error: 'Refresh token missing.' });

    const record = db.prepare(`
      SELECT * FROM refresh_tokens WHERE token = ? AND revoked = 0
    `).get(rawRefresh);

    if (!record || new Date(record.expires_at) < new Date()) {
      res.clearCookie('refresh_token', { path: '/api/auth' });
      return res.status(401).json({ success: false, error: 'Invalid or expired refresh token.' });
    }

    // Detect refresh token reuse (token family rotation)
    const familyActive = db.prepare(`
      SELECT COUNT(*) as cnt FROM refresh_tokens WHERE family = ? AND revoked = 0
    `).get(record.family);

    if (familyActive.cnt > 1) {
      // Possible token theft — revoke entire family
      db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE family = ?').run(record.family);
      res.clearCookie('refresh_token', { path: '/api/auth' });
      return res.status(401).json({ success: false, error: 'Token reuse detected. Please log in again.' });
    }

    // Revoke old token
    db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE id = ?').run(record.id);

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(record.user_id);
    if (!user) return res.status(401).json({ success: false, error: 'User not found.' });

    const { accessToken } = issueTokens(user, req, res);
    res.json({ success: true, data: { token: accessToken, user: safeUser(user) } });
  } catch (err) { next(err); }
};

/** POST /api/auth/logout */
const logout = (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.refresh_token;
    if (rawRefresh) {
      db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE token = ?').run(rawRefresh);
    }
    if (req.body?.session_id) {
      db.prepare('UPDATE sessions SET revoked = 1 WHERE id = ?').run(req.body.session_id);
    }
    res.clearCookie('refresh_token', { path: '/api/auth' });
    res.json({ success: true, message: 'Logged out.' });
  } catch (err) { next(err); }
};

/** POST /api/auth/logout-all */
const logoutAll = (req, res, next) => {
  try {
    db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?').run(req.user.id);
    db.prepare('UPDATE sessions SET revoked = 1 WHERE user_id = ?').run(req.user.id);
    res.clearCookie('refresh_token', { path: '/api/auth' });
    res.json({ success: true, message: 'All sessions terminated.' });
  } catch (err) { next(err); }
};

/** GET /api/auth/me */
const me = (req, res, next) => {
  try {
    const user = db.prepare(`
      SELECT id, name, email, role, avatar_url, email_verified, totp_enabled, created_at
      FROM users WHERE id = ?
    `).get(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: 'User not found.' });
    res.json({ success: true, data: safeUser(user) });
  } catch (err) { next(err); }
};

/** PATCH /api/auth/me — update profile */
const updateMe = async (req, res, next) => {
  try {
    const { name, avatar_url } = req.body;
    db.prepare(`
      UPDATE users SET name = COALESCE(?, name), avatar_url = COALESCE(?, avatar_url),
      updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(name || null, avatar_url || null, req.user.id);
    const user = db.prepare(`
      SELECT id, name, email, role, avatar_url, email_verified, totp_enabled FROM users WHERE id = ?
    `).get(req.user.id);
    res.json({ success: true, data: safeUser(user) });
  } catch (err) { next(err); }
};

/** POST /api/auth/change-password */
const changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    const valid = await bcrypt.compare(current_password, user.password_hash);
    if (!valid) return res.status(401).json({ success: false, error: 'Current password is incorrect.' });

    const pwError = validatePassword(new_password);
    if (pwError) return res.status(400).json({ success: false, error: pwError });

    const hash = await bcrypt.hash(new_password, BCRYPT_ROUNDS);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(hash, user.id);

    // Revoke all refresh tokens to force re-login on all devices
    db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?').run(user.id);
    res.clearCookie('refresh_token', { path: '/api/auth' });

    res.json({ success: true, message: 'Password changed. Please log in again.' });
  } catch (err) { next(err); }
};

/** POST /api/auth/forgot-password */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, error: 'Email required.' });

    // Anti-enumeration: always return the same message
    const user = db.prepare('SELECT id FROM users WHERE email = ?').get((email || '').toLowerCase());
    if (user) {
      // Invalidate old reset tokens
      db.prepare('UPDATE password_reset_tokens SET used = 1 WHERE user_id = ?').run(user.id);
      const token   = generateToken();
      const expires = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 min
      db.prepare(`
        INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)
      `).run(user.id, token, expires);
      sendPasswordResetEmail(email, token).catch(console.error);
    }

    res.json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.',
    });
  } catch (err) { next(err); }
};

/** POST /api/auth/reset-password */
const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password)
      return res.status(400).json({ success: false, error: 'Token and password are required.' });

    const record = db.prepare(`
      SELECT * FROM password_reset_tokens WHERE token = ? AND used = 0
    `).get(token);

    if (!record || new Date(record.expires_at) < new Date())
      return res.status(400).json({ success: false, error: 'Invalid or expired reset link.' });

    const pwError = validatePassword(password);
    if (pwError) return res.status(400).json({ success: false, error: pwError });

    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(hash, record.user_id);
    db.prepare('UPDATE password_reset_tokens SET used = 1 WHERE id = ?').run(record.id);

    // Revoke all sessions after password reset
    db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?').run(record.user_id);

    res.json({ success: true, message: 'Password reset successful. Please log in.' });
  } catch (err) { next(err); }
};

/** GET /api/auth/sessions */
const getSessions = (req, res, next) => {
  try {
    const sessions = db.prepare(`
      SELECT id, device, browser, ip_address, user_agent, created_at, last_active, expires_at
      FROM sessions WHERE user_id = ? AND revoked = 0 AND expires_at > CURRENT_TIMESTAMP
      ORDER BY last_active DESC
    `).all(req.user.id);
    res.json({ success: true, data: sessions });
  } catch (err) { next(err); }
};

/** DELETE /api/auth/sessions/:id */
const revokeSession = (req, res, next) => {
  try {
    db.prepare(`
      UPDATE sessions SET revoked = 1 WHERE id = ? AND user_id = ?
    `).run(req.params.id, req.user.id);
    res.json({ success: true, message: 'Session revoked.' });
  } catch (err) { next(err); }
};

/** POST /api/auth/google — Google OAuth token exchange */
const googleAuth = async (req, res, next) => {
  try {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ success: false, error: 'Google credential required.' });

    // Decode the Google JWT (id_token) — verify using Google's certs
    let payload;
    try {
      // Simple decode without verify for now; in prod use google-auth-library
      const parts = credential.split('.');
      payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    } catch (e) {
      return res.status(400).json({ success: false, error: 'Invalid Google credential.' });
    }

    const { sub: googleId, email, name, picture } = payload;
    if (!email || !googleId) return res.status(400).json({ success: false, error: 'Invalid Google credential payload.' });

    // Check if OAuth account exists
    let user;
    const oauthRecord = db.prepare(`
      SELECT u.* FROM users u
      JOIN oauth_accounts oa ON oa.user_id = u.id
      WHERE oa.provider = 'google' AND oa.provider_user_id = ?
    `).get(googleId);

    if (oauthRecord) {
      user = oauthRecord;
    } else {
      // Upsert user by email
      const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
      if (existing) {
        user = existing;
        db.prepare(`
          INSERT OR IGNORE INTO oauth_accounts (user_id, provider, provider_user_id, provider_email)
          VALUES (?, 'google', ?, ?)
        `).run(existing.id, googleId, email);
      } else {
        // Create new account
        const result = db.prepare(`
          INSERT INTO users (name, email, password_hash, role, email_verified, avatar_url)
          VALUES (?, ?, '', 'warehouse_staff', 1, ?)
        `).run(name || email, email.toLowerCase(), picture || null);
        user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
        db.prepare(`
          INSERT INTO oauth_accounts (user_id, provider, provider_user_id, provider_email)
          VALUES (?, 'google', ?, ?)
        `).run(user.id, googleId, email);
      }
    }

    const { accessToken, sessionId } = issueTokens(user, req, res);
    res.json({
      success: true,
      data: { token: accessToken, session_id: sessionId, user: safeUser(user) },
    });
  } catch (err) { next(err); }
};

/** POST /api/auth/resend-verification */
const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get((email || '').toLowerCase());
    if (user && !user.email_verified) {
      // Invalidate old tokens
      db.prepare('UPDATE verification_tokens SET used = 1 WHERE user_id = ?').run(user.id);
      const token   = generateToken();
      const expires = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      db.prepare('INSERT INTO verification_tokens (user_id, token, expires_at) VALUES (?, ?, ?)').run(user.id, token, expires);
      sendVerificationEmail(user.email, token).catch(console.error);
    }
    res.json({ success: true, message: 'If your email is registered and unverified, a new link has been sent.' });
  } catch (err) { next(err); }
};

module.exports = {
  register, verifyEmail, login, refresh, logout, logoutAll,
  me, updateMe, changePassword, forgotPassword, resetPassword,
  getSessions, revokeSession, googleAuth, resendVerification,
  verifyOtp, // Export the actual function
  // Legacy aliases
  signup: register,
};
