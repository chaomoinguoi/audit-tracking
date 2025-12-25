const { RISK_LEVELS, THRESHOLDS } = require('../common/constants');

const calculateRiskScore = (userActions) => {
  let score = 0;

  if (userActions.download > THRESHOLDS.DOWNLOAD_LIMIT) {
    score += Math.ceil((userActions.download - THRESHOLDS.DOWNLOAD_LIMIT) / 5);
  }

  if (userActions.delete > THRESHOLDS.DELETE_LIMIT) {
    score += Math.ceil((userActions.delete - THRESHOLDS.DELETE_LIMIT) / 2) * 2;
  }

  if (userActions.export > 5) {
    score += (userActions.export - 5) * 3;
  }

  return Math.min(score, 100);
};

const getRiskLevel = (score) => {
  if (score >= 80) return RISK_LEVELS.CRITICAL;
  if (score >= 50) return RISK_LEVELS.HIGH;
  if (score >= 20) return RISK_LEVELS.MEDIUM;
  return RISK_LEVELS.LOW;
};

module.exports = { calculateRiskScore, getRiskLevel };