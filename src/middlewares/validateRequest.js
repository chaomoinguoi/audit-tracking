const { errorResponse } = require('../common/response');
const httpStatus = require('../common/httpStatus');

const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const messages = error.details.map((d) => d.message);
      return errorResponse(
        res,
        httpStatus.BAD_REQUEST,
        'Validation Error',
        messages
      );
    }

    req.validatedBody = value;
    next();
  };
};

module.exports = validateRequest;