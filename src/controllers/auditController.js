

// // ============================================
// // src/controllers/auditController.js
// // ============================================
// const auditService = require('../services/auditService');
// const { successResponse, paginatedResponse } = require('../common/response');
// const httpStatus = require('../common/httpStatus');
// const catchAsync = require('../common/catchAsync');
// const ApiError = require('../common/ApiError');
// const logger = require('../config/logger');

// /**
//  * GET /api/audit
//  * Lấy logs và tự động tính toán thống kê (Stats) cho Dashboard React
//  */
// const getAuditLogs = catchAsync(async (req, res) => {
//   logger.info('GET /api/audit/logs');
  
//   // 1. Lấy dữ liệu thô
//   const logs = await auditService.getAuditLogs24h();

//   // 2. TÍNH TOÁN THỐNG KÊ (Logic mới thêm)
//   const totalEvents = logs.length;
  
//   // Đếm download
//   const downloadCount = logs.filter(log => log.action === 'download').length;
  
//   // Đếm user active
//   const uniqueUsers = new Set(logs.map(log => log.user_id)).size;
  
//   // Đếm cảnh báo (Ví dụ: delete hoặc download nhiều)
//   const riskWarnings = logs.filter(log => 
//       log.action === 'delete' || log.action === 'mass_download'
//   ).length;

//   // 3. Trả về cấu trúc { logs, stats } khớp với Frontend
//   successResponse(
//     res,
//     httpStatus.OK,
//     {
//         logs: logs,
//         stats: {
//             totalEvents,
//             downloadCount,
//             activeUsers: uniqueUsers,
//             riskWarnings,
//             complianceScore: 98 // Điểm giả định
//         }
//     },
//     'Audit logs and stats retrieved successfully'
//   );
// });

// /**
//  * POST /api/audit/analyze
//  * Phân tích logs bằng AI
//  */
// const analyzeAuditLogs = catchAsync(async (req, res) => {
//   logger.info('POST /api/audit/analyze');
//   const logs = await auditService.getAuditLogs24h();

//   if (logs.length === 0) {
//     return successResponse(res, httpStatus.OK, {
//        analysis: { risk_level: 'Low', summary: 'Không có hoạt động.', anomalies: [], recommendations: [] },
//        stats: { totalLogs: 0 }
//     }, 'No logs');
//   }

//   const { stats, prompt, userActions } = auditService.buildStatsAndPrompt(logs);
//   const aiResponse = await auditService.callGeminiAPI(prompt);
//   const analysisData = auditService.parseAIResponse(aiResponse);
  
//   // Bổ sung dữ liệu trước khi lưu
//   analysisData.total_logs_analyzed = stats.totalLogs;
//   analysisData.time_range_start = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
//   analysisData.time_range_end = new Date().toISOString();

//   const saved = await auditService.saveAnalysisResult(analysisData);

//   return res.status(201).json({
//       success: true,
//       message: 'Analysis completed',
//       data: { analysis: analysisData, stats, saved: saved?.[0] }
//   });
// });

// /**
//  * POST /api/audit/analysis-result (Từ N8N)
//  */
// const receiveAnalysisResult = catchAsync(async (req, res) => {
//   logger.info('POST /api/audit/analysis-result', { body: req.body });
//   const { analysis, stats } = req.body;

//   if (!analysis || !analysis.risk_level) {
//     throw new ApiError(httpStatus.BAD_REQUEST, 'Missing analysis data');
//   }

//   const finalDataToSave = {
//       ...analysis,
//       time_range_start: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
//       time_range_end: new Date().toISOString(),
//       total_logs_analyzed: stats?.totalLogs || 0 
//   };

//   const saved = await auditService.saveAnalysisResult(finalDataToSave);
  
//   return res.status(201).json({
//       success: true,
//       message: 'Result saved',
//       data: { id: saved?.[0]?.id, analysis }
//   });
// });

// // --- Các hàm CRUD cơ bản ---
// const getLatestResult = catchAsync(async (req, res) => {
//   const result = await auditService.getLatestResult();
//   if (!result) throw new ApiError(httpStatus.NOT_FOUND, 'No results found');
//   successResponse(res, httpStatus.OK, result, 'Latest result');
// });

// const getAllResults = catchAsync(async (req, res) => {
//   const limit = Math.min(parseInt(req.query.limit) || 10, 100);
//   const offset = parseInt(req.query.offset) || 0;
//   const { data, count } = await auditService.getAnalysisResults(limit, offset);
//   paginatedResponse(res, httpStatus.OK, data, { total: count, limit, offset, totalPages: Math.ceil(count/limit) });
// });

// const getResultById = catchAsync(async (req, res) => {
//   const supabase = require('../config/supabase');
//   const { data, error } = await supabase.from('audit_analysis_results').select('*').eq('id', req.params.id).single();
//   if (error || !data) throw new ApiError(httpStatus.NOT_FOUND, 'Result not found');
//   successResponse(res, httpStatus.OK, data);
// });

// const deleteResult = catchAsync(async (req, res) => {
//   const supabase = require('../config/supabase');
//   const { error } = await supabase.from('audit_analysis_results').delete().eq('id', req.params.id);
//   if (error) throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to delete');
//   successResponse(res, httpStatus.OK, { id: req.params.id });
// });

// const getStats = catchAsync(async (req, res) => {
//     // Hàm này lấy thống kê lịch sử Risk (High/Low) cho biểu đồ nếu cần
//     const supabase = require('../config/supabase');
//     const { data: results } = await supabase.from('audit_analysis_results').select('risk_level').gte('created_at', new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString());
//     const riskCounts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
//     results?.forEach((r) => { if(riskCounts[r.risk_level] !== undefined) riskCounts[r.risk_level]++; });
//     successResponse(res, httpStatus.OK, { total: results?.length || 0, riskDistribution: riskCounts });
// });

// // Trigger Manual
// const triggerAnalysis = catchAsync(async (req, res) => {
//   const axios = require('axios');
//   require('dotenv').config();
//   // Gọi N8N Webhook
//   const response = await axios.post(process.env.N8N_WEBHOOK_URL, { triggeredAt: new Date().toISOString(), source: 'manual_trigger' });
//   successResponse(res, httpStatus.OK, { n8nResponse: response.data }, 'Triggered successfully');
// });

// module.exports = {
//   getAuditLogs,
//   analyzeAuditLogs,
//   receiveAnalysisResult,
//   getLatestResult,
//   getAllResults,
//   getResultById,
//   deleteResult,
//   getStats,
//   triggerAnalysis
// }; 

// ============================================
// src/controllers/auditController.js
// ============================================
const auditService = require('../services/auditService');
const { successResponse, paginatedResponse } = require('../common/response');
const httpStatus = require('../common/httpStatus');
const catchAsync = require('../common/catchAsync');
const ApiError = require('../common/ApiError');
const logger = require('../config/logger');
const supabase = require('../config/supabase'); // <--- Import Supabase ở đầu file

/**
 * GET /api/audit
 * Lấy logs và tự động tính toán thống kê (Stats) cho Dashboard React
 */
const getAuditLogs = catchAsync(async (req, res) => {
  logger.info('GET /api/audit/logs');
  
  // 1. Lấy dữ liệu logs thô (Chỉ có user_id)
  const logs = await auditService.getAuditLogs24h();

  // --- [NEW LOGIC START] ---
  // Lấy danh sách các user_id duy nhất từ logs để truy vấn database 1 lần
  const userIds = [...new Set(logs.map(log => log.user_id).filter(id => id))];

  let enrichedLogs = logs;

  if (userIds.length > 0) {
      // Gọi Supabase lấy thông tin email, full_name từ bảng user_profiles
      const { data: users, error } = await supabase
          .from('user_profiles')
          .select('user_id, email, full_name')
          .in('user_id', userIds);

      if (!error && users) {
          // Tạo Map để tra cứu cho nhanh: { 'user_id_1': {email: ...}, 'user_id_2': ... }
          const userMap = {};
          users.forEach(u => { userMap[u.user_id] = u; });

          // Gán thông tin user vào logs
          enrichedLogs = logs.map(log => ({
              ...log,
              user_email: userMap[log.user_id]?.email || 'Unknown',
              full_name: userMap[log.user_id]?.full_name || 'Unknown User'
          }));
      }
  }
  // --- [NEW LOGIC END] ---

  // 2. TÍNH TOÁN THỐNG KÊ (Dựa trên enrichedLogs)
  const totalEvents = enrichedLogs.length;
  
  // Đếm download
  const downloadCount = enrichedLogs.filter(log => log.action === 'download').length;
  
  // Đếm user active
  const uniqueUsers = new Set(enrichedLogs.map(log => log.user_id)).size;
  
  // Đếm cảnh báo (Ví dụ: delete hoặc download nhiều)
  const riskWarnings = enrichedLogs.filter(log => 
      log.action === 'delete' || log.action === 'mass_download'
  ).length;

  // 3. Trả về cấu trúc { logs, stats } khớp với Frontend
  successResponse(
    res,
    httpStatus.OK,
    {
        logs: enrichedLogs, // Trả về logs đã có email/tên
        stats: {
            totalEvents,
            downloadCount,
            activeUsers: uniqueUsers,
            riskWarnings,
            complianceScore: 98 // Điểm giả định
        }
    },
    'Audit logs and stats retrieved successfully'
  );
});

/**
 * POST /api/audit/analyze
 * Phân tích logs bằng AI
 */
const analyzeAuditLogs = catchAsync(async (req, res) => {
  logger.info('POST /api/audit/analyze');
  const logs = await auditService.getAuditLogs24h();

  if (logs.length === 0) {
    return successResponse(res, httpStatus.OK, {
       analysis: { risk_level: 'Low', summary: 'Không có hoạt động.', anomalies: [], recommendations: [] },
       stats: { totalLogs: 0 }
    }, 'No logs');
  }

  const { stats, prompt, userActions } = auditService.buildStatsAndPrompt(logs);
  const aiResponse = await auditService.callGeminiAPI(prompt);
  const analysisData = auditService.parseAIResponse(aiResponse);
  
  // Bổ sung dữ liệu trước khi lưu
  analysisData.total_logs_analyzed = stats.totalLogs;
  analysisData.time_range_start = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  analysisData.time_range_end = new Date().toISOString();

  const saved = await auditService.saveAnalysisResult(analysisData);

  return res.status(201).json({
      success: true,
      message: 'Analysis completed',
      data: { analysis: analysisData, stats, saved: saved?.[0] }
  });
});

/**
 * POST /api/audit/analysis-result (Từ N8N)
 */
const receiveAnalysisResult = catchAsync(async (req, res) => {
  logger.info('POST /api/audit/analysis-result', { body: req.body });
  const { analysis, stats } = req.body;

  if (!analysis || !analysis.risk_level) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Missing analysis data');
  }

  const finalDataToSave = {
      ...analysis,
      time_range_start: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      time_range_end: new Date().toISOString(),
      total_logs_analyzed: stats?.totalLogs || 0 
  };

  const saved = await auditService.saveAnalysisResult(finalDataToSave);
  
  return res.status(201).json({
      success: true,
      message: 'Result saved',
      data: { id: saved?.[0]?.id, analysis }
  });
});

// --- Các hàm CRUD cơ bản ---
const getLatestResult = catchAsync(async (req, res) => {
  const result = await auditService.getLatestResult();
  if (!result) throw new ApiError(httpStatus.NOT_FOUND, 'No results found');
  successResponse(res, httpStatus.OK, result, 'Latest result');
});

const getAllResults = catchAsync(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 100);
  const offset = parseInt(req.query.offset) || 0;
  const { data, count } = await auditService.getAnalysisResults(limit, offset);
  paginatedResponse(res, httpStatus.OK, data, { total: count, limit, offset, totalPages: Math.ceil(count/limit) });
});

const getResultById = catchAsync(async (req, res) => {
  // const supabase = require('../config/supabase'); // Đã import ở đầu
  const { data, error } = await supabase.from('audit_analysis_results').select('*').eq('id', req.params.id).single();
  if (error || !data) throw new ApiError(httpStatus.NOT_FOUND, 'Result not found');
  successResponse(res, httpStatus.OK, data);
});

const deleteResult = catchAsync(async (req, res) => {
  // const supabase = require('../config/supabase'); // Đã import ở đầu
  const { error } = await supabase.from('audit_analysis_results').delete().eq('id', req.params.id);
  if (error) throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to delete');
  successResponse(res, httpStatus.OK, { id: req.params.id });
});

const getStats = catchAsync(async (req, res) => {
    // const supabase = require('../config/supabase'); // Đã import ở đầu
    const { data: results } = await supabase.from('audit_analysis_results').select('risk_level').gte('created_at', new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString());
    const riskCounts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    results?.forEach((r) => { if(riskCounts[r.risk_level] !== undefined) riskCounts[r.risk_level]++; });
    successResponse(res, httpStatus.OK, { total: results?.length || 0, riskDistribution: riskCounts });
});

// Trigger Manual
const triggerAnalysis = catchAsync(async (req, res) => {
  const axios = require('axios');
  require('dotenv').config();
  // Gọi N8N Webhook
  const response = await axios.post(process.env.N8N_WEBHOOK_URL, { triggeredAt: new Date().toISOString(), source: 'manual_trigger' });
  successResponse(res, httpStatus.OK, { n8nResponse: response.data }, 'Triggered successfully');
});

module.exports = {
  getAuditLogs,
  analyzeAuditLogs,
  receiveAnalysisResult,
  getLatestResult,
  getAllResults,
  getResultById,
  deleteResult,
  getStats,
  triggerAnalysis
};