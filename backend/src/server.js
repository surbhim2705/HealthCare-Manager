const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { checkConnection } = require('./config/db');
const { initDatabase } = require('./config/initDb');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const dashboardRoutes = require('./routes/dashboard');
const calculatorRoutes = require('./routes/calculator');
const foodRoutes = require('./routes/foods');
const mealRoutes = require('./routes/meals');
const routineRoutes = require('./routes/routines');
const waterRoutes = require('./routes/water');
const recommendationRoutes = require('./routes/recommendations');
const reportRoutes = require('./routes/reports');

const app = express();
const PORT = Number(process.env.PORT || 5000);
const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: allowedOrigin.split(',').map((o) => o.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '2.5mb' }));

// General API rate limit
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down and try again.' },
});
app.use('/api', apiLimiter);

// Tighter auth limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait a few minutes.' },
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await checkConnection();
    res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({
      status: 'degraded',
      database: 'disconnected',
      message: 'MySQL is not reachable. Check backend/.env and ensure MySQL server is running.',
      code: err.code || 'DB_ERROR',
    });
  }
});

// Feature Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/calculator', calculatorRoutes);
app.use('/api/foods', foodRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/routines', routineRoutes);
app.use('/api/water', waterRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/reports', reportRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  if (process.env.AUTO_INIT_DB !== 'false') {
    try {
      await initDatabase();
    } catch (err) {
      console.warn('⚠️  Could not auto-initialize MySQL on startup:', err.message);
      console.warn('    The API server will still start. Once MySQL is running, run: npm run db:init');
    }
  }

  app.listen(PORT, () => {
    console.log(`🚀 Healthcare Manager API running on http://localhost:${PORT}`);
    console.log(`   CORS allowed origin: ${allowedOrigin}`);
  });
}

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection:', err?.message || err);
});

if (require.main === module) {
  start();
}

module.exports = app;
