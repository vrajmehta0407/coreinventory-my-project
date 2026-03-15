/**
 * auth middleware — verifies JWT access token from Authorization header.
 * Also refreshes session last_active timestamp on each request.
 */
const { verify } = require('../utils/jwt');

module.exports = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Unauthorized — no token provided.' });
  }
  try {
    const payload = verify(header.split(' ')[1]);
    // Accept only full-session tokens (not pre_auth or reset purpose tokens)
    if (payload.purpose) {
      return res.status(401).json({ success: false, error: 'Invalid token purpose.' });
    }
    req.user = payload;
    next();
  } catch (err) {
    const msg = err.name === 'TokenExpiredError'
      ? 'Access token expired.'
      : 'Invalid or malformed token.';
    res.status(401).json({ success: false, error: msg });
  }
};
