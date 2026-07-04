const AppError = require("../errors/AppError");

function validateRecommendationRequest(req) {
  if (typeof req.body === "undefined") {
    return;
  }

  if (!isObjectLike(req.body)) {
    throw AppError.badRequest("Expected JSON object body");
  }
}

function validateCompareRequest(req) {
  if (!isObjectLike(req.body) || !Array.isArray(req.body.ids)) {
    throw AppError.badRequest("Expected ids array");
  }
}

function isObjectLike(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

module.exports = {
  validateRecommendationRequest,
  validateCompareRequest
};
