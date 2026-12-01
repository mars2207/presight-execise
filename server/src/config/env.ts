import path from "node:path";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  DB_PATH: z.string().default("./data/app.db"),
  CLIENT_DIST_PATH: z.string().default("../client/dist"),
  SEED_USER_COUNT: z.coerce.number().int().positive().default(10_000),
  SEED_RANDOM_SEED: z.string().default("presight-2026"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration");
}

// Resolve paths relative to the server package root (this file lives in src/config,
// so the package root is two levels up from the compiled/dev output).
const packageRoot = path.resolve(import.meta.dirname, "..", "..");

export const env = {
  ...parsed.data,
  dbPath: path.resolve(packageRoot, parsed.data.DB_PATH),
  clientDistPath: path.resolve(packageRoot, parsed.data.CLIENT_DIST_PATH),
};
