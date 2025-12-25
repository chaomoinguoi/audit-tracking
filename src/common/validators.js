const Joi = require('joi');

const analysisResultSchema = Joi.object({
  risk_level: Joi.string().valid('Low', 'Medium', 'High', 'Critical').required(),
  summary: Joi.string().min(10).max(500).required(),
  anomalies: Joi.array().items(
    Joi.object({
      user: Joi.string().email().required(),
      issue: Joi.string().required(),
    })
  ),
  recommendations: Joi.array().items(Joi.string()),
});

module.exports = {
  analysisResultSchema,
};