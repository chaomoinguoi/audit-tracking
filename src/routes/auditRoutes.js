// const express = require('express');
// const router = express.Router();
// const auditController = require('../controllers/auditController');
// const { apiKeyAuth } = require('../middlewares');

// /**
//  * Routes công khai (không cần API key)
//  */
// router.post('/analysis-result', auditController.receiveAnalysisResult);

// /**
//  * Routes cần xác thực API key
//  */
// router.get('/logs', apiKeyAuth, auditController.getAuditLogs);
// router.post('/analyze', apiKeyAuth, auditController.analyzeAuditLogs);
// router.get('/latest-result', apiKeyAuth, auditController.getLatestResult);
// router.get('/results', apiKeyAuth, auditController.getAllResults);
// router.get('/results/:id', apiKeyAuth, auditController.getResultById);
// router.delete('/results/:id', apiKeyAuth, auditController.deleteResult);
// router.post('/trigger-analysis', apiKeyAuth, auditController.triggerAnalysis);
// router.get('/stats', apiKeyAuth, auditController.getStats);

// module.exports = router; 


// ============================================
// src/routes/auditRoute.js (ĐÃ SỬA)
// ============================================
const express = require('express');
const router = express.Router();
const auditController = require('../controllers/auditController');
const { apiKeyAuth } = require('../middlewares');

/**
 * 1. Route lấy danh sách logs + Stats (Cho bảng và các thẻ số liệu)
 * Tình trạng: PUBLIC (Đã mở)
 */
router.get('/', auditController.getAuditLogs);

/**
 * 2. Route lấy kết quả phân tích AI mới nhất (Cho khung cảnh báo AI)
 * Tình trạng: PUBLIC (ĐÃ SỬA - Bỏ apiKeyAuth để Frontend gọi được)
 */
router.get('/latest-result', auditController.getLatestResult);

/**
 * 3. Route nhận kết quả từ n8n (Webhook)
 * Tình trạng: PUBLIC (Để n8n gọi vào)
 */
router.post('/analysis-result', auditController.receiveAnalysisResult);


// --- CÁC ROUTE DƯỚI ĐÂY NẾU CẦN BẢO MẬT THÌ GIỮ LẠI API KEY ---

// Route phân tích AI (Chủ động gọi phân tích)
router.post('/analyze', apiKeyAuth, auditController.analyzeAuditLogs);

// Lấy tất cả lịch sử phân tích
router.get('/results', apiKeyAuth, auditController.getAllResults);
router.get('/results/:id', apiKeyAuth, auditController.getResultById);
router.delete('/results/:id', apiKeyAuth, auditController.deleteResult);

// Thống kê lịch sử và trigger thủ công
router.get('/stats', apiKeyAuth, auditController.getStats);
router.post('/trigger-analysis', apiKeyAuth, auditController.triggerAnalysis);

module.exports = router;