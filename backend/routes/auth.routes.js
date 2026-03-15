/**
 * auth.routes.js — All authentication routes
 */
const router = require('express').Router();
const c      = require('../controllers/auth.controller');
const auth   = require('../middleware/auth');

// ── Public routes ─────────────────────────────────────────────────────────────
router.post('/register',               c.register);
router.post('/signup',                 c.register);          // legacy alias
router.post('/login',                  c.login);
router.post('/2fa/verify',             c.verifyOtp);
router.get ('/verify-email',           c.verifyEmail);
router.post('/resend-verification',    c.resendVerification);
router.post('/forgot-password',        c.forgotPassword);
router.post('/reset-password',         c.resetPassword);
router.post('/refresh',                c.refresh);
router.post('/google',                 c.googleAuth);

// ── Authenticated routes ──────────────────────────────────────────────────────
router.get   ('/me',                   auth, c.me);
router.patch ('/me',                   auth, c.updateMe);
router.post  ('/change-password',      auth, c.changePassword);
router.post  ('/logout',               c.logout);
router.post  ('/logout-all',           auth, c.logoutAll);
router.get   ('/sessions',             auth, c.getSessions);
router.delete('/sessions/:id',         auth, c.revokeSession);

// ── Legacy OTP routes (deprecated — returns 410 Gone) ─────────────────────────
router.post('/verify-otp',             c.verifyOtp);

module.exports = router;
