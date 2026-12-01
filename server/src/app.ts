import fs from "node:fs";
import path from "node:path";
import express, { type Express } from "express";
import { env } from "./config/env.js";
import { avatarsRouter } from "./modules/avatars/avatars.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import { requestContext } from "./middleware/requestContext.js";

export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");

  // Must come before the API routes so every handler, service and repository
  // call runs inside the request's context (requestId-tagged logger).
  // Scoped to /api so static client assets don't flood the access log.
  app.use("/api", requestContext);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/users", usersRouter);
  app.use("/api/avatars", avatarsRouter);

  // In production the server also serves the built client (single-container
  // deployment). In dev the client runs on its own Vite dev server instead,
  // so this is skipped when the build output doesn't exist yet.
  const indexHtmlPath = path.join(env.clientDistPath, "index.html");
  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(env.clientDistPath));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  }

  app.use("/api", notFound);
  app.use(errorHandler);

  return app;
}
