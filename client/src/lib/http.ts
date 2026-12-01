export const REQUEST_ID_HEADER = "x-request-id";

export class ApiError extends Error {
  status: number;
  requestId: string;

  constructor(message: string, status: number, requestId: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.requestId = requestId;
  }
}

/**
 * Every API call goes through here, so this is the one place that starts a
 * trace: it mints an x-request-id, sends it to the server (which reuses it
 * in all its logs and forwards it to any downstream service), and logs it on
 * failure so a browser-side error can be matched to the server-side logs.
 */
export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const requestId = crypto.randomUUID();
  const start = performance.now();

  let res: Response;
  try {
    res = await fetch(url, { signal, headers: { [REQUEST_ID_HEADER]: requestId } });
  } catch (err) {
    // Aborts are routine (React Query cancels stale requests while typing);
    // anything else never reached the server, so this log is the only trace.
    if (!(err instanceof DOMException && err.name === "AbortError")) {
      console.error(`[api] network error GET ${url} requestId=${requestId}`, err);
    }
    throw err;
  }

  const durationMs = Math.round(performance.now() - start);

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const body: unknown = await res.json();
      if (body && typeof body === "object" && "message" in body && typeof body.message === "string") {
        message = body.message;
      }
    } catch {
      // Non-JSON error body — fall back to the generic message above.
    }
    console.error(`[api] ${res.status} GET ${url} requestId=${requestId} ${durationMs}ms — ${message}`);
    throw new ApiError(message, res.status, requestId);
  }

  if (import.meta.env.DEV) {
    console.debug(`[api] ${res.status} GET ${url} requestId=${requestId} ${durationMs}ms`);
  }

  return (await res.json()) as T;
}
