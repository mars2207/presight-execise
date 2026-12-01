import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { getDb } from "./db/connection.js";
import { rootLogger } from "./lib/logger.js";

// Opens (and migrates) the database before accepting traffic.
getDb();

const app = createApp();

app.listen(env.PORT, () => {
  rootLogger.info({ port: env.PORT, nodeEnv: env.NODE_ENV }, "presight-server listening");
});
