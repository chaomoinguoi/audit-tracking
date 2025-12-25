const express = require('express'); 
const healthRouter = express.Router();

healthRouter.get('/', (req, res) => {
  res.status(200).json({
    status: 'OK',
    service: 'AI Audit Tracking API',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
  });
});

module.exports = healthRouter;