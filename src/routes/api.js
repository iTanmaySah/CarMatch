const express = require("express");
const validateRequest = require("../middlewares/validateRequest");
const {
  validateRecommendationRequest,
  validateCompareRequest
} = require("../validators/recommendationValidators");
const {
  validateSaveShortlistRequest,
  validateRemoveShortlistRequest
} = require("../validators/shortlistValidators");

function createApiRouter({ carsController, recommendationController, shortlistController }) {
  const router = express.Router();

  router.get("/health", carsController.healthCheck);
  router.get("/cars", carsController.listCars);
  router.post("/recommend", validateRequest(validateRecommendationRequest), recommendationController.recommend);
  router.post("/compare", validateRequest(validateCompareRequest), recommendationController.compare);
  router.get("/shortlist", shortlistController.getShortlist);
  router.post("/shortlist", validateRequest(validateSaveShortlistRequest), shortlistController.saveShortlistCar);
  router.delete("/shortlist/:carId", validateRequest(validateRemoveShortlistRequest), shortlistController.removeShortlistCar);

  return router;
}

module.exports = createApiRouter;
