module.exports = (err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] ${err.message}`);
  if (err.message?.includes('UNIQUE constraint')) {
    return res.status(409).json({ success: false, error: 'Record already exists', code: 'DUPLICATE' });
  }
  if (err.message?.includes('FOREIGN KEY constraint')) {
    return res.status(400).json({ success: false, error: 'Referenced record not found', code: 'FK_ERROR' });
  }
  if (err.message?.includes('Insufficient stock')) {
    return res.status(422).json({ success: false, error: err.message, code: 'INSUFFICIENT_STOCK' });
  }
  res.status(500).json({ success: false, error: 'Internal server error', code: 'SERVER_ERROR' });
};
