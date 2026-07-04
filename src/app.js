const express = require("express");
const env = require("./config/env");
const createContainer = require("./bootstrap/container");
const createApiRouter = require("./routes/api");
const { errorHandler, notFoundHandler } = require("./middlewares/errorHandler");

const app = express();
const container = createContainer();
app.locals.container = container;

app.use(express.json({ limit: env.jsonBodyLimit }));
app.use("/api", createApiRouter(container.controllers));
app.use(express.static(env.frontendPublicDir));

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
