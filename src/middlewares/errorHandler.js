const { errorResponse } = require('../common/response');
const ApiError = require('../common/ApiError');
const httpStatus = require('../common/httpStatus');
const logger = require('../config/logger');

const errorHandler = (err, req, res, next) => {
  logger.error('Unhandled Error', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
  });

  if (err instanceof ApiError) {
    return errorResponse(res, err.statusCode, err.message);
  }

  errorResponse(
    res,
    httpStatus.INTERNAL_SERVER_ERROR,
    'Internal Server Error',
    process.env.NODE_ENV === 'development' ? err.message : null
  );
};

module.exports = errorHandler;