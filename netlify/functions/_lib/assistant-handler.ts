// Core of POST /api/assistant, with every dependency injected so tests run offline.
// Order: method -> body schema -> listing -> key -> quota reserve -> Claude.
import type { Listing } from "../../../src/shared/listing-schema.ts";
import type { ClaudeClient } from "./assistant-claude.ts";
import { jsonError, mapUpstreamError, STREAM_MESSAGES, type StreamErrorCode } from "./assistant-errors.ts";
import type { Logger } from "./assistant-log.ts";
import { buildUserMessage, SYSTEM_PROMPT } from "./assistant-prompt.ts";
import { quotaKey, refundQuota, reserveQuota, type QuotaStore } from "./assistant-quota.ts";
import { AssistantRequestSchema } from "./assistant-schema.ts";
import { encodeSse, SSE_HEADERS, type SseEvent } from "./assistant-sse.ts";

export const MAX_BODY_CHARS = 8_000;
export const STREAM_DEADLINE_MS = 50_000;

export type AssistantDeps = {
  listings: readonly Listing[];
  getApiKey: () => string | undefined;
  getQuotaStore: () => QuotaStore;
  createClaude: (apiKey: string) => ClaudeClient;
  now: () => Date;
  log: Logger;
  requestId: () => string;
};

export async function handleAssistant(req: Request, deps: AssistantDeps): Promise<Response> {
  const id = deps.requestId();
  try {
    if (req.method !== "POST") return jsonError("method_not_allowed", { allow: "POST" });

    const raw = await req.text();
    let json: unknown;
    try {
      if (raw.length > MAX_BODY_CHARS) throw new Error("too large");
      json = JSON.parse(raw);
    } catch {
      deps.log({ evt: "assistant", id, outcome: "bad_request" });
      return jsonError("bad_request");
    }
    const parsed = AssistantRequestSchema.safeParse(json);
    if (!parsed.success) {
      deps.log({ evt: "assistant", id, outcome: "bad_request" }); // never log issues: they can echo input
      return jsonError("bad_request");
    }
    const { listingId, question, profile, deviceId } = parsed.data;

    const listing = deps.listings.find((l) => l.id === listingId);
    if (!listing) {
      deps.log({ evt: "assistant", id, outcome: "unknown_listing" });
      return jsonError("unknown_listing");
    }

    const apiKey = deps.getApiKey();
    if (!apiKey) {
      deps.log({ evt: "assistant", id, listingId: listing.id, outcome: "not_configured", alert: true });
      return jsonError("not_configured");
    }

    const now = deps.now();
    const store = deps.getQuotaStore();
    const key = await quotaKey(deviceId, now);
    const reservation = await reserveQuota(store, key);
    if (!reservation.ok) {
      const code = reservation.reason === "quota_exceeded" ? "quota_exceeded" : "rate_limited";
      deps.log({ evt: "assistant", id, listingId: listing.id, outcome: code });
      return jsonError(code);
    }

    const user = buildUserMessage(listing, profile, question, now.toISOString().slice(0, 10));
    return streamAnswer({ deps, id, listing, apiKey, user, store, key, remaining: reservation.remaining });
  } catch {
    // Quota store or anything unexpected. Fail closed with a safe message; details are not logged.
    deps.log({ evt: "assistant", id, outcome: "internal_error", alert: true });
    return jsonError("unavailable");
  }
}

function streamAnswer(a: {
  deps: AssistantDeps;
  id: string;
  listing: Listing;
  apiKey: string;
  user: string;
  store: QuotaStore;
  key: string;
  remaining: number;
}): Response {
  const { deps, id, listing, store, key } = a;
  const enc = new TextEncoder();
  const ac = new AbortController();
  const deadline = setTimeout(() => ac.abort(), STREAM_DEADLINE_MS);
  let claudeStream: ReturnType<ClaudeClient["stream"]> | undefined;
  let closed = false;

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: SseEvent) => {
        if (!closed) controller.enqueue(enc.encode(encodeSse(e)));
      };
      const finish = () => {
        clearTimeout(deadline);
        if (!closed) {
          closed = true;
          controller.close();
        }
      };
      const fail = (code: StreamErrorCode) => send({ event: "error", data: { code, message: STREAM_MESSAGES[code] } });

      let sentText = false;
      let emitted = "";
      try {
        claudeStream = deps.createClaude(a.apiKey).stream({ system: SYSTEM_PROMPT, user: a.user }, ac.signal);
        for await (const text of claudeStream.text) {
          if (text.length === 0) continue;
          sentText = true;
          emitted += text;
          send({ event: "delta", data: { text } });
        }
        const info = await claudeStream.final();
        const usage = info.usage;
        if (info.stopReason === "refusal") {
          fail("declined"); // counts against the quota, like any answered question
          deps.log({ evt: "assistant", id, listingId: listing.id, outcome: "declined", upstreamRequestId: info.requestId, usage });
        } else {
          if (!emitted.includes(listing.sourceUrl)) {
            // Guarantee the answer ends at the official page even if the model forgot.
            send({ event: "delta", data: { text: `\n\nCheck the official page for the latest details: ${listing.sourceUrl}` } });
          }
          send({ event: "done", data: { remaining: a.remaining } });
          deps.log({ evt: "assistant", id, listingId: listing.id, outcome: "ok", upstreamRequestId: info.requestId, usage });
        }
      } catch (err) {
        const m = mapUpstreamError(err);
        const refunded = sentText ? false : await refundQuota(store, key);
        fail(m.code);
        deps.log({
          evt: "assistant",
          id,
          listingId: listing.id,
          outcome: m.code,
          upstreamRequestId: m.requestId,
          upstreamStatus: m.status,
          alert: m.alert || undefined,
          refunded,
        });
      } finally {
        finish();
      }
    },
    cancel() {
      // The founder closed the page. Stop paying for tokens.
      closed = true;
      clearTimeout(deadline);
      ac.abort();
      claudeStream?.abort();
    },
  });
  return new Response(body, { status: 200, headers: SSE_HEADERS });
}
