const ApiError = require('../common/ApiError');
const httpStatus = require('../common/httpStatus');

const apiKeyAuth = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];

  if (!apiKey || apiKey !== process.env.API_KEY) {
    throw new ApiError(
      httpStatus.UNAUTHORIZED,
      'Invalid or missing API key'
    );
  }

  next();
};

module.exports = apiKeyAuth;