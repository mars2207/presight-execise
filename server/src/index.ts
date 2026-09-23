import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { getDb } from "./db/connection.js";

// Opens (and migrates) the database before accepting traffic.
getDb();

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`presight-server listening on http://localhost:${env.PORT}`);
});
