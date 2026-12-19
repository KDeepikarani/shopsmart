require('dotenv').config({ quiet: true });
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

// ---- refuse to start with missing/weak settings (clear messages for beginners) ----
const need = (k) => { if (!process.env[k]) { console.error(`\n❌ "${k}" is missing in backend/.env  (copy .env.example to .env and fill it in - see docs/HOW_TO_RUN.md)\n`); process.exit(1); } };
need('MONGODB_URI'); need('JWT_SECRET');
if (process.env.JWT_SECRET.length < 32 || /PASTE_A_LONG/.test(process.env.JWT_SECRET)) {
  console.error('\n❌ JWT_SECRET must be a random text of at least 32 characters. Run:  npm run gen-secret   and paste the result into backend/.env\n'); process.exit(1);
}
if (/YOUR_DB_USER|YOUR_DB_PASSWORD|xxxxx/.test(process.env.MONGODB_URI)) {
  console.error('\n❌ MONGODB_URI in backend/.env still contains the example text. Paste your real MongoDB Atlas connection string (docs/DATABASE_SETUP.md).\n'); process.exit(1);
}

const app = express();
app.set('trust proxy', 1);
const isProd = process.env.NODE_ENV === 'production';

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: { useDefaults: true, directives: {
    'script-src': ["'self'", 'https://cdn.jsdelivr.net', 'https://checkout.razorpay.com'],
    'style-src': ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
    'font-src': ["'self'", 'https://cdn.jsdelivr.net', 'data:'],
    'img-src': ["'self'", 'data:', 'blob:', 'https:'],
    'connect-src': ["'self'", 'https://api.razorpay.com', 'https://lumberjack.razorpay.com', 'https://cdn.jsdelivr.net'],
    'frame-src': ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
    'upgrade-insecure-requests': null
  } }
}));

const allowed = (process.env.CLIENT_ORIGINS || 'http://localhost:5000').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({ origin: (origin, cb) => (!origin || allowed.includes(origin) ? cb(null, true) : cb(new Error('CORS: this website is not allowed to call the API'))), credentials: true }));
if (!isProd) app.use(morgan('dev'));

// Razorpay webhook needs the RAW body to verify its signature -> must be before express.json()
app.post('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }), require('./controllers/paymentController').webhook);

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(mongoSanitize());                              // blocks NoSQL-injection like {"$gt": ""}
app.use(require('./middleware/sanitize'));             // strips HTML from text input

const limiter = (max, minutes = 15) => rateLimit({ windowMs: minutes * 60 * 1000, max, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many requests. Please wait a few minutes and try again.' } });
app.use('/api', limiter(isProd ? 600 : 3000));
['/api/auth/login', '/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password', '/api/admin/auth/login'].forEach((p) => app.use(p, limiter(isProd ? 20 : 200)));
app.use('/api/payments/create-order', limiter(isProd ? 40 : 200));

app.get('/api/health', (req, res) => {
  const state = ['disconnected', 'connected', 'connecting', 'disconnecting'][require('mongoose').connection.readyState];
  res.status(state === 'connected' ? 200 : 503).json({ success: state === 'connected', database: state, name: require('mongoose').connection.name, razorpayConfigured: require('./services/razorpay').isConfigured(), time: new Date() });
});
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api', require('./routes/publicRoutes'));
app.use('/api', require('./routes/shopRoutes'));
app.use('/api', require('./middleware/error').notFound);

// The same server also serves the website, so beginners only run ONE command.
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));
app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use(require('./middleware/error').errorHandler);

const PORT = process.env.PORT || 5000;
(async () => {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`🚀 ShopSmart is running:  http://localhost:${PORT}`);
    console.log(`   Admin panel:           http://localhost:${PORT}/admin/login.html`);
    console.log(`   Payments (Razorpay):   ${require('./services/razorpay').isConfigured() ? 'configured' : 'NOT configured (Cash on Delivery still works)'}`);
  });
  server.on('error', (e) => { if (e.code === 'EADDRINUSE') console.error(`\n❌ Port ${PORT} is already in use. Close the other program or change PORT in backend/.env\n`); else console.error(e); process.exit(1); });
})();
process.on('unhandledRejection', (e) => console.error('Unhandled rejection:', e));
