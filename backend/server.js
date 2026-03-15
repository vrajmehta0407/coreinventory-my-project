require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const rateLimit    = require('express-rate-limit');
const cookieParser = require('cookie-parser');

const app = express();

// ─── Security Headers ────────────────────────────────────────────────────────
app.use(helmet());

// ─── CORS ─────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,   // allow cookies for refresh tokens
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ─── Body & Cookie Parsers ────────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ─── Rate Limiting ────────────────────────────────────────────────────────────
// Strict limit on auth endpoints to prevent brute-force
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { success: false, error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
});

// General API limiter
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 120,
  message: { success: false, error: 'Too many requests.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', apiLimiter);
app.use('/api/auth', authLimiter);

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',        require('./routes/auth.routes'));
app.use('/api/auth/2fa',    require('./routes/twofa.routes'));
app.use('/api/products',    require('./routes/products.routes'));
app.use('/api/categories',  require('./routes/categories.routes'));
app.use('/api/warehouses',  require('./routes/warehouses.routes'));
app.use('/api/locations',   require('./routes/locations.routes'));
app.use('/api/receipts',    require('./routes/receipts.routes'));
app.use('/api/deliveries',  require('./routes/deliveries.routes'));
app.use('/api/transfers',   require('./routes/transfers.routes'));
app.use('/api/adjustments', require('./routes/adjustments.routes'));
app.use('/api/movements',   require('./routes/movements.routes'));
app.use('/api/dashboard',   require('./routes/dashboard.routes'));
app.use('/api/ai',          require('./routes/ai.routes'));

// ─── Error Handler ────────────────────────────────────────────────────────────
app.use(require('./middleware/errorHandler'));

if (process.env.LAMBDA_TASK_ROOT) {
  const serverless = require('serverless-http');
  module.exports.handler = serverless(app);
} else {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`✅ CoreInventory API running on http://localhost:${PORT}`));
}
