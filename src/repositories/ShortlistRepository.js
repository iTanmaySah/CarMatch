const fs = require("fs");
const path = require("path");

class ShortlistRepository {
  constructor(storePath) {
    this.storePath = storePath;
  }

  ensureStore() {
    const directory = path.dirname(this.storePath);
    if (!fs.existsSync(directory)) {
      fs.mkdirSync(directory, { recursive: true });
    }

    if (!fs.existsSync(this.storePath)) {
      fs.writeFileSync(this.storePath, JSON.stringify({ shortlist: [], notes: [] }, null, 2));
    }
  }

  getState() {
    this.ensureStore();
    return JSON.parse(fs.readFileSync(this.storePath, "utf8"));
  }

  saveState(state) {
    this.ensureStore();
    fs.writeFileSync(this.storePath, JSON.stringify(state, null, 2));
    return state;
  }
}

module.exports = ShortlistRepository;
