function createShortlistController({ shortlistService }) {
  return {
    getShortlist(req, res) {
      res.json(shortlistService.getState());
    },

    saveShortlistCar(req, res) {
      res.json(shortlistService.saveCar(req.body.carId, req.body.note));
    },

    removeShortlistCar(req, res) {
      res.json(shortlistService.removeCar(req.params.carId));
    }
  };
}

module.exports = createShortlistController;
