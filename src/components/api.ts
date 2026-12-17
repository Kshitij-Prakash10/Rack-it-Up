/** Small typed fetch helpers for the browser. Surfaces `{ error: { message } }` from our route handlers. */

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fallbackUsed: boolean;
  /** Optional, non-sensitive context from the server (e.g. the coverage suggestion). */
  readonly details: Record<string, unknown> | null;
  constructor(message: string, status: number, code: string, fallbackUsed = false, details: Record<string, unknown> | null = null) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fallbackUsed = fallbackUsed;
    this.details = details;
  }
}

interface RequestOpts {
  signal?: AbortSignal;
  timeoutMs?: number;
}

function readError(json: unknown): { code: string; message: string; fallbackUsed: boolean; details: Record<string, unknown> | null } | null {
  if (!json || typeof json !== "object" || !("error" in json)) return null;
  const err = (json as { error: unknown; fallbackUsed?: unknown }).error;
  if (!err || typeof err !== "object") return null;
  const e = err as { code?: unknown; message?: unknown; details?: unknown };
  return {
    details: e.details && typeof e.details === "object" && !Array.isArray(e.details) ? (e.details as Record<string, unknown>) : null,
    code: typeof e.code === "string" ? e.code : "error",
    message: typeof e.message === "string" ? e.message : "Something went wrong",
    fallbackUsed: (json as { fallbackUsed?: unknown }).fallbackUsed === true,
  };
}

async function request<T>(url: string, init: RequestInit, opts: RequestOpts = {}): Promise<T> {
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(new DOMException("timeout", "TimeoutError")), opts.timeoutMs ?? 35_000);
  const onAbort = () => ctrl.abort(opts.signal?.reason);
  opts.signal?.addEventListener("abort", onAbort);

  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: ctrl.signal, headers: { "content-type": "application/json", ...init.headers } });
  } catch (e) {
    if (opts.signal?.aborted) throw e;
    const timedOut = e instanceof DOMException && e.name === "TimeoutError";
    throw new ApiClientError(
      timedOut ? "The server took too long to answer. Try again." : "Couldn't reach the server. Check your connection and try again.",
      0,
      timedOut ? "timeout" : "network",
    );
  } finally {
    clearTimeout(timeout);
    opts.signal?.removeEventListener("abort", onAbort);
  }

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    // non-JSON (e.g. 404 HTML page)
  }

  if (!res.ok) {
    const err = readError(json);
    if (err) throw new ApiClientError(err.message, res.status, err.code, err.fallbackUsed, err.details);
    if (res.status === 404) throw new ApiClientError("This feature isn't available yet (endpoint not found).", 404, "not_found");
    throw new ApiClientError(`Request failed (${res.status}). Try again.`, res.status, "http_error");
  }
  if (json === null) throw new ApiClientError("The server sent an unreadable response.", res.status, "bad_response");
  return json as T;
}

export function postJson<TRes, TBody = unknown>(url: string, body: TBody, opts?: RequestOpts): Promise<TRes> {
  return request<TRes>(url, { method: "POST", body: JSON.stringify(body) }, opts);
}

export function getJson<TRes>(url: string, opts?: RequestOpts): Promise<TRes> {
  return request<TRes>(url, { method: "GET" }, opts);
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiClientError) return e.message;
  if (e instanceof Error) return e.message;
  return "Something went wrong.";
}

export function isAbort(e: unknown): boolean {
  return e instanceof DOMException && e.name === "AbortError";
}
