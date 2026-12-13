// App error codes and the mapping from upstream failures. Nothing upstream
// (message, body, headers, stack) is ever copied into a response.

export type PreStreamCode =
  | "bad_request"
  | "unknown_listing"
  | "method_not_allowed"
  | "quota_exceeded"
  | "rate_limited"
  | "not_configured"
  | "unavailable"
  | "forbidden";
export type StreamErrorCode = "busy" | "bad_input" | "unavailable" | "declined";

const PRE_STREAM: Record<PreStreamCode, { status: number; message: string }> = {
  bad_request: { status: 400, message: "That request wasn't valid. Check your question and try again." },
  unknown_listing: { status: 404, message: "We couldn't find that listing." },
  method_not_allowed: { status: 405, message: "Use POST for this endpoint." },
  quota_exceeded: { status: 429, message: "You've used your 3 free questions for this month. They reset next month." },
  rate_limited: { status: 429, message: "Lots of questions right now. Try again in a minute." },
  not_configured: { status: 503, message: "The assistant isn't set up yet." },
  unavailable: { status: 503, message: "The assistant is unavailable right now. Try again soon." },
  forbidden: { status: 403, message: "That request isn't allowed from this page." },
};

export const RESTING_MESSAGE = "The assistant is resting for today. Try again tomorrow.";

export const STREAM_MESSAGES: Record<StreamErrorCode, string> = {
  busy: "Lots of founders are asking right now. Try again in a minute.",
  bad_input: "That was too long or unclear. Try a shorter question.",
  unavailable: "The assistant is unavailable right now. Try again soon.",
  declined: "I can't help with that one.",
};

export const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

export function jsonError(code: PreStreamCode, extraHeaders: Record<string, string> = {}, message?: string): Response {
  const { status } = PRE_STREAM[code];
  return new Response(JSON.stringify({ code, message: message ?? PRE_STREAM[code].message }), { status, headers: { ...JSON_HEADERS, ...extraHeaders } });
}

export type UpstreamFailure = { code: StreamErrorCode; alert: boolean; status: number | null; requestId: string | null };

/** Maps any thrown value to an app code. Duck-typed on `status`, never on message text. */
export function mapUpstreamError(err: unknown): UpstreamFailure {
  const e = (typeof err === "object" && err !== null ? err : {}) as { status?: unknown; requestID?: unknown; request_id?: unknown };
  const status = typeof e.status === "number" ? e.status : null;
  const rid = typeof e.requestID === "string" ? e.requestID : typeof e.request_id === "string" ? e.request_id : null;
  const base = { status, requestId: rid };
  if (status === 429 || status === 529) return { ...base, code: "busy", alert: false };
  if (status === 400 || status === 413) return { ...base, code: "bad_input", alert: false };
  // 401/402/403/404 are our configuration or billing problem: unavailable, and alert the team.
  if (status === 401 || status === 402 || status === 403 || status === 404) return { ...base, code: "unavailable", alert: true };
  return { ...base, code: "unavailable", alert: false };
}
