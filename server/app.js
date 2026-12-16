const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { getPool } = require('./config/db');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const tutorRoutes = require('./routes/tutorRoutes');
const availabilityRoutes = require('./routes/availabilityRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();


// Ensure uploads directory exists for optional user avatars
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
  })
);
const { rateLimit } = require('./middleware/rateLimit');
app.use('/api', (_req,res,next)=>{res.set('Cache-Control','no-store');next();});
app.use('/api', rateLimit({limit: 1200, windowMs: 60000}));
app.use(['/api/auth/login','/api/auth/register'], rateLimit({limit: 30, windowMs: 60000}));
app.use(express.json({ limit: '3mb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb', parameterLimit: 100 }));
app.use(morgan('dev'));

// Serve uploaded profile images statically
app.use('/uploads', express.static(uploadsDir));

// Health check endpoint verifying Express + SQL Server connectivity
app.get('/api/health', async (_req, res) => {
  try {
    const pool = await getPool();
    await pool.request().query('SELECT 1 AS ok');
    res.status(200).json({
      success: true,
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      status: 'unhealthy',
      database: 'disconnected',
      message: 'Database unavailable.'
    });
  }
});

// Register REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/tutors', tutorRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/meetings', require('./routes/meetingRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/reviews', reviewRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

// Optional same-origin deployment of the built React application.
if (process.env.SERVE_CLIENT === 'true') {
  const dist = path.resolve(__dirname, '../client/dist');
  const entry = path.join(dist, 'index.html');
  if (!fs.existsSync(entry)) throw new Error('SERVE_CLIENT=true requires npm run build first.');
  app.use(express.static(dist, {index: false}));
  app.get('*', (req, res, next) => {
    if (/^\/(api|uploads)(\/|$)/.test(req.path) || path.extname(req.path) || !req.accepts('html')) return next();
    res.set('Cache-Control', 'no-cache');
    res.sendFile(entry);
  });
}
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
