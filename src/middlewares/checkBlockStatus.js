// src/middlewares/checkBlockStatus.js
const supabase = require('../config/supabase');
const ApiError = require('../common/ApiError');
const httpStatus = require('../common/httpStatus');

const checkBlockStatus = async (req, res, next) => {
  try {
    // 1. Lấy ID user từ request (Giả sử bạn đã có middleware xác thực auth trước đó)
    // Nếu req.body.userId được gửi lên (trường hợp download/upload)
    // Hoặc req.user.id (nếu dùng JWT Authentication)
    const userId = req.body.userId || req.user?.id || req.query.userId;

    if (!userId) {
      // Nếu không tìm thấy ID, cứ cho qua (để middleware Auth xử lý sau) hoặc chặn tùy logic
      return next(); 
    }

    // 2. Tra cứu trạng thái trong Database
    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('is_blocked, full_name')
      .eq('user_id', userId)
      .single();

    if (error || !profile) {
      // Không tìm thấy profile -> Có thể lỗi hệ thống hoặc user ảo
      return next();
    }

    // 3. KIỂM TRA QUAN TRỌNG
    if (profile.is_blocked === 1) {
      console.warn(`⛔ CẢNH BÁO: User ${profile.full_name} đang cố thao tác nhưng đã bị CHẶN.`);
      
      return res.status(403).json({
        success: false,
        message: 'Tài khoản của bạn đã bị khóa do phát hiện hành vi bất thường. Vui lòng liên hệ Admin.'
      });
    }

    // 4. Nếu is_blocked = 0 -> Cho qua
    next();

  } catch (err) {
    console.error("Lỗi checkBlockStatus:", err);
    next(err);
  }
};

module.exports = checkBlockStatus;