// Client side of POST /api/assistant (docs/v1-plan.md, ADR 2). No DOM in this file.
import type { Profile } from "../shared/types.ts";
import type { SSEEvent } from "./sse.ts";

export type AssistantRequest = {
  listingId: string;
  question: string;
  profile: Profile;
  deviceId: string;
};

export type AssistantEvent =
  | { type: "delta"; text: string }
  | { type: "done"; remaining: number | null }
  | { type: "error"; code: string; message: string };

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Turns one SSE frame into a typed event. Unknown or malformed frames give null (ignored). */
export function parseAssistantEvent(e: SSEEvent): AssistantEvent | null {
  const body = safeJson(e.data);
  if (typeof body !== "object" || body === null) return null;
  const o = body as Record<string, unknown>;
  if (e.event === "delta") return typeof o["text"] === "string" ? { type: "delta", text: o["text"] } : null;
  if (e.event === "done") {
    const r = o["remaining"];
    return { type: "done", remaining: typeof r === "number" && Number.isFinite(r) ? Math.max(0, Math.floor(r)) : null };
  }
  if (e.event === "error") {
    return {
      type: "error",
      code: typeof o["code"] === "string" ? o["code"] : "unavailable",
      message: typeof o["message"] === "string" ? o["message"] : "",
    };
  }
  return null;
}

export type StartResult =
  | { ok: true; response: Response }
  | { ok: false; status: number; code: string | null };

type FetchFn = (input: string, init: RequestInit) => Promise<Response>;

/** Sends the question. A non-2xx answer is read as JSON `{ code, message }` (code only; the message is ours to write). */
export async function startAssistant(fetchFn: FetchFn, req: AssistantRequest, signal?: AbortSignal): Promise<StartResult> {
  const res = await fetchFn("/api/assistant", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "text/event-stream" },
    body: JSON.stringify(req),
    signal,
  });
  const type = res.headers.get("content-type") ?? "";
  if (res.ok && type.includes("text/event-stream")) return { ok: true, response: res };
  if (res.ok) return { ok: false, status: 502, code: "unavailable" }; // 200 but not a stream (for example a proxy page)
  let code: string | null = null;
  try {
    const body = (await res.json()) as { code?: unknown };
    if (typeof body.code === "string") code = body.code;
  } catch {
    // Not JSON (for example a proxy error page). The status alone decides the message.
  }
  return { ok: false, status: res.status, code };
}
