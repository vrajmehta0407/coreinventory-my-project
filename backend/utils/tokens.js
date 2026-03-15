const crypto = require('crypto');

/**
 * Generate a cryptographically secure random token.
 * @param {number} bytes - Number of random bytes (default 32)
 * @returns {string} hex-encoded token
 */
function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

module.exports = { generateToken };
