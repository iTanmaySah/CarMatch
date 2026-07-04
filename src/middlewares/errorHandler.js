const AppError = require("../errors/AppError");

function notFoundHandler(req, res, next) {
  next(AppError.notFound("Not found"));
}

function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }

  if (err.type === "entity.too.large") {
    res.status(413).json({ error: "Payload too large" });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error" });
}

module.exports = {
  errorHandler,
  notFoundHandler
};
