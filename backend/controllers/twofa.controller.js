const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const db = require('../db/database');

// Run migration to add 2FA columns if they don't exist
try {
  db.exec(`ALTER TABLE users ADD COLUMN totp_secret TEXT`);
  db.exec(`ALTER TABLE users ADD COLUMN totp_enabled INTEGER DEFAULT 0`);
} catch (e) {
  // Columns already exist — ignore
}

/**
 * GET /api/auth/2fa/setup
 * Generate a TOTP secret + QR code for the user (not yet enabled)
 */
const setup = async (req, res, next) => {
  try {
    const secret = speakeasy.generateSecret({
      name: `CoreInventory (${req.user.email})`,
      issuer: 'CoreInventory',
      length: 20,
    });

    // Store temp secret (overwrites any previous temp secret)
    db.prepare(`UPDATE users SET totp_secret = ? WHERE id = ?`).run(secret.base32, req.user.id);

    // Generate QR code as data URL
    const qrDataUrl = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      success: true,
      data: {
        secret: secret.base32,
        qr_code: qrDataUrl,
        otpauth_url: secret.otpauth_url,
      },
    });
  } catch (err) { next(err); }
};

/**
 * POST /api/auth/2fa/enable
 * Verify TOTP token and activate 2FA for the user
 */
const enable = (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, error: 'Token required' });

    const user = db.prepare(`SELECT totp_secret, totp_enabled FROM users WHERE id = ?`).get(req.user.id);
    if (!user?.totp_secret) return res.status(400).json({ success: false, error: 'Run 2FA setup first' });
    if (user.totp_enabled) return res.status(400).json({ success: false, error: '2FA already enabled' });

    const valid = speakeasy.totp.verify({
      secret: user.totp_secret,
      encoding: 'base32',
      token,
      window: 2, // Slightly larger window for clock skew
    });

    if (!valid) return res.status(400).json({ success: false, error: 'Invalid code — try again' });

    db.prepare(`UPDATE users SET totp_enabled = 1 WHERE id = ?`).run(req.user.id);
    res.json({ success: true, message: '2FA enabled successfully' });
  } catch (err) { next(err); }
};

/**
 * POST /api/auth/2fa/disable
 * Disable 2FA (requires current TOTP token for safety)
 */
const disable = (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, error: 'Token required' });

    const user = db.prepare(`SELECT totp_secret, totp_enabled FROM users WHERE id = ?`).get(req.user.id);
    if (!user?.totp_enabled) return res.status(400).json({ success: false, error: '2FA is not enabled' });

    const valid = speakeasy.totp.verify({
      secret: user.totp_secret,
      encoding: 'base32',
      token,
      window: 2,
    });

    if (!valid) return res.status(400).json({ success: false, error: 'Invalid code' });

    db.prepare(`UPDATE users SET totp_enabled = 0, totp_secret = NULL WHERE id = ?`).run(req.user.id);
    res.json({ success: true, message: '2FA disabled' });
  } catch (err) { next(err); }
};

/**
 * POST /api/auth/2fa/verify
 * Called after successful login when 2FA is required.
 * Expects a short-lived pre-auth token + TOTP code.
 * Returns the real JWT on success.
 */
const verify = (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, error: 'Token required' });

    // req.user comes from the pre-auth JWT (set by auth middleware)
    if (req.user.purpose !== 'pre_auth') {
      return res.status(403).json({ success: false, error: 'Invalid token purpose' });
    }

    const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
    if (!user?.totp_enabled) return res.status(400).json({ success: false, error: '2FA not enabled for this account' });

    const valid = speakeasy.totp.verify({
      secret: user.totp_secret,
      encoding: 'base32',
      token,
      window: 2,
    });

    if (!valid) return res.status(400).json({ success: false, error: 'Invalid authenticator code' });

    // Issue the full JWT
    const { sign } = require('../utils/jwt');
    const fullToken = sign({ id: user.id, name: user.name, email: user.email, role: user.role });

    res.json({
      success: true,
      data: {
        token: fullToken,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      },
    });
  } catch (err) { next(err); }
};

/**
 * GET /api/auth/2fa/status
 * Returns whether 2FA is enabled for the current user
 */
const status = (req, res, next) => {
  try {
    const user = db.prepare(`SELECT totp_enabled FROM users WHERE id = ?`).get(req.user.id);
    res.json({ success: true, data: { totp_enabled: Boolean(user?.totp_enabled) } });
  } catch (err) { next(err); }
};

module.exports = { setup, enable, disable, verify, status };
