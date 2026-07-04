const cars = require("../../data/cars");
const env = require("../config/env");
const CarRepository = require("../repositories/CarRepository");
const ShortlistRepository = require("../repositories/ShortlistRepository");
const RecommendationService = require("../services/RecommendationService");
const ShortlistService = require("../services/ShortlistService");
const createCarsController = require("../controllers/createCarsController");
const createRecommendationController = require("../controllers/createRecommendationController");
const createShortlistController = require("../controllers/createShortlistController");

function createContainer() {
  const carRepository = new CarRepository(cars);
  const shortlistRepository = new ShortlistRepository(env.stateFilePath);
  const recommendationService = new RecommendationService(carRepository);
  const shortlistService = new ShortlistService(shortlistRepository, carRepository, {
    shortlistLimit: env.shortlistLimit
  });

  return {
    repositories: {
      carRepository,
      shortlistRepository
    },
    services: {
      recommendationService,
      shortlistService
    },
    controllers: {
      carsController: createCarsController({ carRepository }),
      recommendationController: createRecommendationController({ recommendationService }),
      shortlistController: createShortlistController({ shortlistService })
    }
  };
}

module.exports = createContainer;
