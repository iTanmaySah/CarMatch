const RecommendationService = require("../src/services/RecommendationService");

function recommendCars(cars, rawPreferences) {
  return new RecommendationService({ getAll: () => cars }).recommend(rawPreferences);
}

module.exports = { recommendCars };
