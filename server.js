const app = require("./src/app");
const env = require("./src/config/env");

app.locals.container.services.shortlistService.ensureStore();

app.listen(env.port, () => {
  console.log(`Dream Car Guide running on http://localhost:${env.port}`);
});
