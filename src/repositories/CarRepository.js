class CarRepository {
  constructor(cars) {
    this.cars = cars;
  }

  count() {
    return this.cars.length;
  }

  getAll() {
    return this.cars;
  }

  findById(id) {
    return this.cars.find((car) => car.id === id) || null;
  }

  findByIds(ids) {
    return this.cars.filter((car) => ids.includes(car.id));
  }

  buildComparisonSnapshot(ids) {
    return this.findByIds(ids).map((car) => ({
      id: car.id,
      name: car.name,
      priceLakh: car.priceLakh,
      mileageKmpl: car.mileageKmpl,
      safetyRating: car.safetyRating,
      seating: car.seating,
      bootLitres: car.bootLitres,
      tech: car.tech,
      cityComfort: car.cityComfort,
      highwayComfort: car.highwayComfort,
      value: car.value,
      reliability: car.reliability,
      features: car.features
    }));
  }
}

module.exports = CarRepository;
