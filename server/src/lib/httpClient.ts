import { REQUEST_ID_HEADER, currentRequestId, log } from "./logger.js";

/**
 * Outbound side of request-id propagation (like a Feign RequestInterceptor or
 * RestTemplate interceptor): every call to another service carries the
 * current request's x-request-id, so one user action can be traced across
 * all services' logs. Use this instead of bare `fetch` for service-to-service
 * calls. Nothing calls it yet — this app has no downstream services.
 */
export async function fetchDownstream(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const requestId = currentRequestId();
  if (requestId && !headers.has(REQUEST_ID_HEADER)) {
    headers.set(REQUEST_ID_HEADER, requestId);
  }

  const method = init.method ?? "GET";
  const start = performance.now();
  try {
    const res = await fetch(url, { ...init, headers });
    log().debug(
      { method, url, status: res.status, durationMs: Math.round(performance.now() - start) },
      "downstream call completed"
    );
    return res;
  } catch (err) {
    log().error({ err, method, url, durationMs: Math.round(performance.now() - start) }, "downstream call failed");
    throw err;
  }
}
