
// ============================================
// src/app.js
// ============================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const config = require('./config');
const { errorHandler, requestLogger } = require('./middlewares');
const logger = require('./config/logger');

//Routes
const auditRoutes = require('./routes/auditRoutes');
const healthRoutes = require('./routes/healthRoutes');
const userRoutes = require('./routes/userRoutes'); // <--- Import
// --- THÊM MỚI 2 DÒNG NÀY ---
const adminRoutes = require('./routes/adminRoutes');       // Import Admin Route
const documentRoutes = require('./routes/documentRoutes'); // Import Document Route
// ---------------------------

const app = express();

// ============ MIDDLEWARE ============
app.use(helmet()); // Security headers
app.use(cors()); // CORS
app.use(morgan(':method :url :status :res[content-length] - :response-time ms')); // Logging
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(requestLogger); // Custom request logger

// ============ HEALTH CHECK ============
app.use('/health', healthRoutes);

// ============ API ROUTES ============
app.use('/api/audit', auditRoutes);

// --- THÊM MỚI 2 DÒNG NÀY ĐỂ ĐĂNG KÝ ROUTE ---
app.use('/api/admin', adminRoutes);       // Đăng ký đường dẫn /api/admin
app.use('/api/documents', documentRoutes); // Đăng ký đường dẫn /api/documents
// --------------------------------------------


// ...
app.use('/api/users', userRoutes); // <--- Đăng ký đường dẫn
// ============ 404 HANDLER ============
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl,
    timestamp: new Date().toISOString(),
  });
});

// ============ ERROR HANDLER ============
app.use(errorHandler);

// ============ SERVER START ============
const PORT = config.port;
const server = app.listen(PORT, '0.0.0.0', () => {
  logger.info(`Server started`, {
    port: PORT,
    environment: config.nodeEnv,
    timestamp: new Date().toISOString(),
  });

  console.log(`
╔════════════════════════════════════════╗
║  AI Audit Tracking API                 ║
║  Server running on port ${PORT}          ║
║  Environment: ${config.nodeEnv}              ║
║  URL: ${config.server.url}             ║
╚════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
}); 

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', {
    message: error.message,
    stack: error.stack,
  });
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', {
    reason,
    promise: promise.toString(),
  });
  process.exit(1);
});

module.exports = app;