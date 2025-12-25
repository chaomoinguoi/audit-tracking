// src/controllers/userController.js
const supabase = require('../config/supabase');
const { successResponse } = require('../common/response');
const catchAsync = require('../common/catchAsync');
const httpStatus = require('../common/httpStatus');

// Hàm kiểm tra trạng thái (Chỉ trả về 0 hoặc 1)
const getUserStatus = catchAsync(async (req, res) => {
  const { id } = req.params;

  const { data, error } = await supabase
    .from('user_profiles')
    .select('is_blocked')
    .eq('user_id', id)
    .single();

  // Nếu không tìm thấy user, coi như không bị block (an toàn)
  if (error || !data) {
     return successResponse(res, httpStatus.OK, { is_blocked: 0 });
  }

  successResponse(res, httpStatus.OK, data);
});

module.exports = { getUserStatus };