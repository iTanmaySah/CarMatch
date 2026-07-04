const AppError = require("../errors/AppError");

class ShortlistService {
  constructor(shortlistRepository, carRepository, options = {}) {
    this.shortlistRepository = shortlistRepository;
    this.carRepository = carRepository;
    this.shortlistLimit = options.shortlistLimit || 5;
  }

  getState() {
    return this.shortlistRepository.getState();
  }

  saveCar(carId, note) {
    const car = this.carRepository.findById(carId);
    if (!car) {
      throw AppError.notFound("Car not found");
    }

    const state = this.shortlistRepository.getState();
    const nextState = {
      shortlist: Array.from(new Set([...state.shortlist, carId])).slice(0, this.shortlistLimit),
      notes: this.buildNotes(state.notes, carId, note)
    };

    return this.shortlistRepository.saveState(nextState);
  }

  removeCar(carId) {
    const state = this.shortlistRepository.getState();
    const nextState = {
      shortlist: state.shortlist.filter((id) => id !== carId),
      notes: state.notes.filter((entry) => entry.carId !== carId)
    };

    return this.shortlistRepository.saveState(nextState);
  }

  ensureStore() {
    this.shortlistRepository.ensureStore();
  }

  buildNotes(notes, carId, note) {
    if (!note) {
      return notes;
    }

    return [
      ...notes.filter((entry) => entry.carId !== carId),
      {
        carId,
        note: String(note).slice(0, 240)
      }
    ];
  }
}

module.exports = ShortlistService;
