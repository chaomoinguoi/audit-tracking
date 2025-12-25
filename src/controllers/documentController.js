
// ============================================
// src/controllers/documentController.js
// ============================================
const fs = require('fs');
const path = require('path');
const os = require('os');
const axios = require('axios');
const { ExifTool } = require("exiftool-vendored");
const exiftool = new ExifTool();

const supabase = require('../config/supabase');
const catchAsync = require('../common/catchAsync');
const { successResponse } = require('../common/response');
const httpStatus = require('../common/httpStatus');

// ⚠️ CẤU HÌNH: Thay đổi URL này bằng Webhook thật bên n8n của bạn
const N8N_WEBHOOK_URL = 'https://n8n.docsops.me/webhook/check-date'; 

/**
 * HÀM BỔ TRỢ: Tự động trích xuất ngày tạo gốc từ mọi loại file
 * (Dùng ExifTool để quét Metadata)
 */
const extractCreationDate = async (fileBuffer, originalName) => {
  // 1. Tạo đường dẫn file tạm trên ổ cứng (Exiftool cần file vật lý để đọc)
  const tempFilePath = path.join(os.tmpdir(), `temp_${Date.now()}_${originalName}`);
  
  try {
    // 2. Ghi buffer ra file tạm
    await fs.promises.writeFile(tempFilePath, fileBuffer);

    // 3. Đọc Metadata
    const tags = await exiftool.read(tempFilePath);

    // 4. Tìm các trường ngày tháng phổ biến (Ưu tiên ngày gốc)
    // CreateDate: Phổ biến nhất (Ảnh, Video, PDF)
    // DateTimeOriginal: Ảnh chụp Camera
    // ContentCreated: File Office (Word/Excel)
    const dateValue = tags.CreateDate || tags.DateTimeOriginal || tags.ContentCreated || tags.ModifyDate;

    // Convert sang đối tượng Date chuẩn
    if (dateValue && dateValue.toDate) {
      return dateValue.toDate();
    } else if (typeof dateValue === 'string') {
        return new Date(dateValue);
    }
    
    return new Date(); // Nếu không tìm thấy, trả về ngày hiện tại

  } catch (error) {
    console.error("⚠️ Lỗi đọc Metadata:", error.message);
    return new Date(); // Fallback về ngày hiện tại
  } finally {
    // 5. Dọn dẹp: Xóa file tạm để tránh đầy bộ nhớ
    try {
      if (fs.existsSync(tempFilePath)) {
        await fs.promises.unlink(tempFilePath);
      }
    } catch (e) { /* Bỏ qua lỗi xóa file */ }
  }
};

/**
 * 1. DOWNLOAD DOCUMENT (Secure Version)
 * Frontend chỉ cần gửi documentId + userId. Backend tự tra cứu path.
 */
const requestDownloadUrl = catchAsync(async (req, res) => {
  const { documentId, userId } = req.body;

  if (!documentId || !userId) {
    return res.status(400).json({ success: false, message: 'Thiếu thông tin: documentId hoặc userId' });
  }

  // Tra cứu Database
  const { data: docInfo, error: dbError } = await supabase
    .from('documents')
    .select('storage_path, title')
    .eq('id', documentId)
    .single();

  if (dbError || !docInfo) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy file trong hệ thống.' });
  }

  // Ghi Log Audit
  await supabase.from('audit_logs').insert([{
    user_id: userId,
    action: 'download',
    resource_type: 'documents',
    resource_id: documentId,
    details: { filename: docInfo.title },
    ip_address: req.ip,
    created_at: new Date().toISOString()
  }]);

  // Tạo Signed URL
  const { data, error: storageError } = await supabase.storage
    .from('documents')
    .createSignedUrl(docInfo.storage_path, 60);

  if (storageError || !data) {
    return res.status(404).json({ success: false, message: 'File vật lý không tồn tại trên Storage.' });
  }

  successResponse(res, httpStatus.OK, { downloadUrl: data.signedUrl }, 'Tạo link download thành công');
});

/**
 * 2. UPLOAD DOCUMENT (Smart Agent Version)
 * - Tự động đọc Metadata -> Tìm ngày tạo.
 * - Gửi sang n8n -> Check Cũ/Mới.
 * - Upload Storage & Lưu DB.
 */
const uploadDocument = catchAsync(async (req, res) => {
  const file = req.file;
  const { userId } = req.body;

  if (!file || !userId) {
    return res.status(400).json({ success: false, message: 'Thiếu file hoặc userId' });
  }

  // --- BƯỚC 1: TỰ ĐỘNG BÓC TÁCH NGÀY TẠO ---
  console.log(`📂 Đang phân tích metadata file: ${file.originalname}...`);
  const detectedDate = await extractCreationDate(file.buffer, file.originalname);
  console.log(`📅 Ngày gốc tìm thấy: ${detectedDate.toISOString()}`);

  // --- BƯỚC 2: GỌI N8N ĐỂ CHECK LOGIC (CŨ/MỚI) ---
  let n8nResult = { is_old: false }; // Mặc định là mới nếu n8n lỗi
  // try {
  //   const response = await axios.post(N8N_WEBHOOK_URL, {
  //     dateToCheck: detectedDate.toISOString()
  //   });
  //   n8nResult = response.data;
  //   console.log(`🤖 n8n phản hồi: ${JSON.stringify(n8nResult)}`);
  // } catch (error) {
  //   console.error("⚠️ Không gọi được n8n (Server có thể đang tắt):", error.message);
  // }
  try {
    console.log(`📡 Đang gọi n8n tại: ${N8N_WEBHOOK_URL}`); // <--- In ra URL để kiểm tra
    const response = await axios.post(N8N_WEBHOOK_URL, {
      dateToCheck: detectedDate.toISOString()
    });
    n8nResult = response.data;
    console.log(`🤖 n8n phản hồi: ${JSON.stringify(n8nResult)}`);
  } catch (error) {
    // --- SỬA LẠI ĐOẠN LOG NÀY ĐỂ DEBUG ---
    if (error.response) {
        // n8n CÓ trả lời, nhưng báo lỗi (404, 405, 500)
        console.error("❌ n8n từ chối yêu cầu:");
        console.error("   - Status:", error.response.status); // Ví dụ: 404 hoặc 405
        console.error("   - Data:", JSON.stringify(error.response.data));
    } else if (error.request) {
        // Không kết nối được tới n8n (Server tắt hoặc sai Port)
        console.error("❌ Không tìm thấy n8n (Network Error): Kiểm tra lại xem n8n có đang chạy không?");
        console.error("   - Code:", error.code); // Ví dụ: ECONNREFUSED
    } else {
        console.error("❌ Lỗi Code:", error.message);
    }
    // Không return lỗi ở đây để code vẫn chạy tiếp xuống bước upload (Fallback)
  }

  // --- BƯỚC 3: UPLOAD LÊN STORAGE ---
  const fileExt = file.originalname.split('.').pop();
  const storagePath = `uploads/${userId}/${Date.now()}_${file.originalname}`;
  
  const { error: storageError } = await supabase.storage
    .from('documents')
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false
    });

  if (storageError) {
    console.error("Upload Storage Error:", storageError);
    return res.status(500).json({ success: false, message: 'Lỗi khi lưu file lên Storage.' });
  }

  // --- BƯỚC 4: LƯU DB VỚI TRẠNG THÁI TỪ AGENT ---
  const { data: dbData, error: dbError } = await supabase
    .from('documents')
    .insert([{
      owner_id: userId,
      title: file.originalname,
      storage_path: storagePath,
      mime_type: file.mimetype,
      
      // Lưu ngày thực tế tìm được từ Metadata
      document_date: detectedDate,
      
      // Status & Ghi chú từ n8n quyết định
      status: n8nResult.is_old ? 'archived' : 'uploaded',
      ai_analysis_result: n8nResult.is_old 
          ? `⚠️ Tài liệu cũ (Ngày: ${detectedDate.toISOString().split('T')[0]}). Đã lưu kho.` 
          : '✅ Tài liệu mới.'
    }])
    .select()
    .single();

  if (dbError) {
    return res.status(500).json({ success: false, message: 'Lỗi khi lưu thông tin vào Database.' });
  }

  successResponse(res, httpStatus.CREATED, dbData, 'Upload và kiểm tra thành công');
});

// Dọn dẹp tiến trình ExifTool khi tắt server
process.on("exit", () => exiftool.end());

module.exports = { requestDownloadUrl, uploadDocument };