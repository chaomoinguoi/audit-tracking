// src/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// Route kiểm tra status
router.get('/:id/status', userController.getUserStatus);

// --- QUAN TRỌNG: PHẢI CÓ DÒNG NÀY ---
module.exports = router;