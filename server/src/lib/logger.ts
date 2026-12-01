import { AsyncLocalStorage } from "node:async_hooks";
import pino, { type Logger } from "pino";
import { env } from "../config/env.js";

export const REQUEST_ID_HEADER = "x-request-id";

export const rootLogger = pino({
  level: env.LOG_LEVEL,
  // Human-readable output in dev; raw JSON lines everywhere else so a log
  // platform can index fields like requestId, status and durationMs.
  ...(env.NODE_ENV === "development" ? { transport: { target: "pino-pretty" } } : {}),
});

interface RequestContext {
  requestId: string;
  logger: Logger;
}

// Per-request context that follows the async call chain — Node's equivalent
// of a ThreadLocal / SLF4J MDC. Lets any layer log with the current requestId
// (and forward it downstream) without threading it through every signature.
const store = new AsyncLocalStorage<RequestContext>();

export function runWithRequestContext(context: RequestContext, fn: () => void): void {
  store.run(context, fn);
}

/** The current request's logger (tagged with its requestId), or the root logger outside a request. */
export function log(): Logger {
  return store.getStore()?.logger ?? rootLogger;
}

/** The current request's id, or undefined outside a request (e.g. startup, seed scripts). */
export function currentRequestId(): string | undefined {
  return store.getStore()?.requestId;
}
