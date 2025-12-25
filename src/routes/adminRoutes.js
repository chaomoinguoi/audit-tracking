// src/routes/adminRoutes.js
const express = require('express');
const router = express.Router();

// --- SỬA DÒNG NÀY ---
// Cũ (SAI): const documentController = require('../controllers/documentController');
// Mới (ĐÚNG): Phải trỏ tới adminController
const adminController = require('../controllers/adminController'); 

// --- SỬA DÒNG NÀY ---
// Cũ (SAI): router.post('/users/block', documentController.toggleBlockUser);
// ✅ MỚI (ĐÚNG - Phải khớp với frontend /block-user):
router.post('/block-user', adminController.toggleBlockUser);

module.exports = router;  