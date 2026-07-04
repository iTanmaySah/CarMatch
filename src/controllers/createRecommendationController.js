function createRecommendationController({ recommendationService }) {
  return {
    recommend(req, res) {
      res.json(recommendationService.recommend(req.body || {}));
    },

    compare(req, res) {
      res.json({ cars: recommendationService.compare(req.body.ids.slice(0, 3)) });
    }
  };
}

module.exports = createRecommendationController;
