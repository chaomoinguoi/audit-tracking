// src/middlewares/uploadMiddleware.js
const multer = require('multer');

// Lưu file vào RAM (MemoryStorage) để xử lý nhanh trước khi bắn lên Supabase
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Giới hạn 5MB (Tùy chỉnh)
});

module.exports = upload;