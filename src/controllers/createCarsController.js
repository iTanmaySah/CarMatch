function createCarsController({ carRepository }) {
  return {
    healthCheck(req, res) {
      res.json({ ok: true, cars: carRepository.count() });
    },

    listCars(req, res) {
      res.json({ cars: carRepository.getAll() });
    }
  };
}

module.exports = createCarsController;
