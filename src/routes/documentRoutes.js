const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const checkBlockStatus = require('../middlewares/checkBlockStatus'); // <--- Import vào
const upload = require('../middlewares/uploadMiddleware');


// API Upload
router.post(
  '/upload', 
  checkBlockStatus, // 1. Kiểm tra chặn user trước
  upload.single('file'), // 2. Xử lý file
  documentController.uploadDocument // 3. Upload lên Supabase
);
// API Download: Gắn thêm checkBlockStatus vào giữa
router.post(
  '/request-download', 
  checkBlockStatus, // <--- Chặn ở đây. Nếu bị Block, code sẽ dừng ngay lập tức.
  documentController.requestDownloadUrl
);

module.exports = router; 