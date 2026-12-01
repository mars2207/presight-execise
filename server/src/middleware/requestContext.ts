import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { REQUEST_ID_HEADER, rootLogger, runWithRequestContext } from "../lib/logger.js";

// Accept an upstream id only if it looks like one: bounded length, no spaces
// or newlines, so a client can't inject fake log lines or bloat every entry.
const VALID_REQUEST_ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Inbound side of request-id propagation (like a servlet Filter that fills MDC):
 * reuse the caller's x-request-id when present and valid, otherwise mint one,
 * echo it on the response, and log one access line when the response finishes.
 */
export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.get(REQUEST_ID_HEADER);
  const requestId = incoming && VALID_REQUEST_ID.test(incoming) ? incoming : randomUUID();

  res.setHeader(REQUEST_ID_HEADER, requestId);

  const logger = rootLogger.child({ requestId });
  const start = performance.now();

  res.on("finish", () => {
    const status = res.statusCode;
    const level = status >= 500 ? "error" : status >= 400 ? "warn" : "info";
    logger[level](
      { method: req.method, url: req.originalUrl, status, durationMs: Math.round(performance.now() - start) },
      "request completed"
    );
  });

  runWithRequestContext({ requestId, logger }, next);
}
