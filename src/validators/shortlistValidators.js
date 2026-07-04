const AppError = require("../errors/AppError");

function validateSaveShortlistRequest(req) {
  if (!req.body || typeof req.body.carId !== "string") {
    throw AppError.badRequest("Expected carId");
  }
}

function validateRemoveShortlistRequest(req) {
  if (!req.params || typeof req.params.carId !== "string" || req.params.carId.length === 0) {
    throw AppError.badRequest("Expected carId");
  }
}

module.exports = {
  validateSaveShortlistRequest,
  validateRemoveShortlistRequest
};
