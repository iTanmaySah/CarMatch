const path = require("path");

function parseNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const rootDir = path.join(__dirname, "..", "..");

module.exports = {
  port: parseNumber(process.env.PORT, 3000),
  jsonBodyLimit: process.env.JSON_BODY_LIMIT || "1mb",
  shortlistLimit: parseNumber(process.env.SHORTLIST_LIMIT, 5),
  stateFilePath: process.env.STATE_FILE_PATH || path.join(rootDir, "data", "state.json"),
  frontendPublicDir: path.join(rootDir, "frontend", "public")
};
