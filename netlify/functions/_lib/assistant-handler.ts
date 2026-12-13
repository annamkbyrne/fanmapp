// Core of POST /api/assistant, with every dependency injected so tests run offline.
// Order: method -> body schema -> listing -> key -> quota reserve -> Claude.
import type { Listing } from "../../../src/shared/listing-schema.ts";
import type { ClaudeClient } from "./assistant-claude.ts";
import { addSpend, checkSpendStop, crossedThresholds, estimateUsd, estimateWorstCaseUsd, isDisabled } from "./assistant-budget.ts";
import { demoAppAnswer } from "./assistant-demo.ts";
import { jsonError, mapUpstreamError, RESTING_MESSAGE, STREAM_MESSAGES, type StreamErrorCode } from "./assistant-errors.ts";
import type { Logger } from "./assistant-log.ts";
import { buildUserMessage, SYSTEM_PROMPT } from "./assistant-prompt.ts";
import { MONTHLY_LIMIT, quotaKey, refundQuota, reserveQuota, type QuotaStore } from "./assistant-quota.ts";
import { AssistantRequestSchema } from "./assistant-schema.ts";
import { encodeSse, SSE_HEADERS, type SseEvent } from "./assistant-sse.ts";

export const MAX_BODY_CHARS = 8_000;
export const STREAM_DEADLINE_MS = 50_000;

export type AssistantDeps = {
  listings: readonly Listing[];
  getApiKey: () => string | undefined;
  /** Non-secret settings. `allowedOrigins` = URL and DEPLOY_PRIME_URL when set. */
  getEnv: () => {
    disabled: string | undefined;
    dailyBudgetUsd: string | undefined;
    allowedOrigins: string[];
    /** ASSISTANT_DEMO: "1"/"true" forces demo mode, "0"/"false" turns it off. Unset: demo mode when there is no API key. */
    demo?: string | undefined;
  };
  getQuotaStore: () => QuotaStore;
  createClaude: (apiKey: string) => ClaudeClient;
  now: () => Date;
  log: Logger;
  requestId: () => string;
  /** Pause between demo chunks. Tests pass 0. */
  demoDelayMs?: number;
};

const norm = (o: string) => o.trim().replace(/\/+$/, "").toLowerCase();

/** Cross-site checks (ADR 0002). Returns true if the request may proceed. */
function passesCrossSiteChecks(req: Request, allowedOrigins: string[]): boolean {
  const ct = (req.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
  if (ct !== "application/json") return false;
  const sfs = req.headers.get("sec-fetch-site");
  if (sfs !== null) return sfs === "same-origin";
  const origin = req.headers.get("origin");
  if (origin !== null) return allowedOrigins.map(norm).includes(norm(origin));
  return true; // curl, server-to-server: bounded by the rate limit and the spend stop
}

/** Demo mode (class demo): scripted, labeled SAMPLE answers instead of Claude. No key, quota, Blobs or spend. */
export function isDemoMode(demo: string | undefined, hasKey: boolean): boolean {
  const t = (demo ?? "").trim().toLowerCase();
  if (t === "1" || t === "true") return true;
  if (t === "0" || t === "false") return false;
  return !hasKey;
}

export const DEMO_CHUNK_DELAY_MS = 25;

/** Streams a scripted answer a few words at a time, so the demo looks like the real stream. */
function streamDemo(text: string, signal: AbortSignal, delayMs: number): Response {
  const enc = new TextEncoder();
  const chunks = text.match(/\S+\s*/g) ?? [text];
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (let i = 0; i < chunks.length; i += 3) {
        if (cancelled || signal.aborted) return;
        controller.enqueue(enc.encode(encodeSse({ event: "delta", data: { text: chunks.slice(i, i + 3).join("") } })));
        if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      }
      if (cancelled || signal.aborted) return;
      controller.enqueue(enc.encode(encodeSse({ event: "done", data: { remaining: MONTHLY_LIMIT } })));
      controller.close();
    },
    cancel() {
      cancelled = true;
    },
  });
  return new Response(body, { status: 200, headers: SSE_HEADERS });
}

export async function handleAssistant(req: Request, deps: AssistantDeps): Promise<Response> {
  const id = deps.requestId();
  try {
    if (req.method !== "POST") return jsonError("method_not_allowed", { allow: "POST" });

    const env = deps.getEnv();
    if (!passesCrossSiteChecks(req, env.allowedOrigins)) {
      deps.log({ evt: "assistant", id, outcome: "forbidden" });
      return jsonError("forbidden");
    }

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
    if (isDemoMode(env.demo, !!apiKey)) {
      if (isDisabled(env.disabled)) {
        deps.log({ evt: "assistant", id, listingId: listing.id, outcome: "stopped_disabled" });
        return jsonError("unavailable", {}, RESTING_MESSAGE);
      }
      // Security re-review 3 (D1 minimum): a demo that starts only because the key is missing still alerts,
      // so a lost production key is noticed. An explicit ASSISTANT_DEMO=1 is not an alert.
      deps.log({ evt: "assistant", id, listingId: listing.id, outcome: "demo", ...(apiKey ? {} : { alert: true }) });
      return streamDemo(demoAppAnswer(question, listing, listing.sourceUrl), req.signal, deps.demoDelayMs ?? DEMO_CHUNK_DELAY_MS);
    }
    if (!apiKey) {
      deps.log({ evt: "assistant", id, listingId: listing.id, outcome: "not_configured", alert: true });
      return jsonError("not_configured");
    }

    const now = deps.now();
    const store = deps.getQuotaStore();

    const stop = await checkSpendStop(store, now, env);
    if (stop.stopped) {
      deps.log({ evt: "assistant", id, listingId: listing.id, outcome: `stopped_${stop.reason}`, alert: stop.reason !== "disabled" });
      return jsonError("unavailable", {}, RESTING_MESSAGE);
    }
    const key = await quotaKey(deviceId, now);
    const reservation = await reserveQuota(store, key);
    if (!reservation.ok) {
      const code = reservation.reason === "quota_exceeded" ? "quota_exceeded" : "rate_limited";
      deps.log({ evt: "assistant", id, listingId: listing.id, outcome: code });
      return jsonError(code);
    }

    const user = buildUserMessage(listing, profile, question, now.toISOString().slice(0, 10));
    return streamAnswer({ deps, id, listing, apiKey, user, store, key, now, budget: stop.budget, remaining: reservation.remaining });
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
  now: Date;
  budget: number;
  remaining: number;
}): Response {
  const { deps, id, listing, store, key } = a;
  const enc = new TextEncoder();
  const ac = new AbortController();
  const deadline = setTimeout(() => ac.abort(), STREAM_DEADLINE_MS);
  let claudeStream: ReturnType<ClaudeClient["stream"]> | undefined;
  let closed = false;
  let cancelledByClient = false;
  const worstCase = () => estimateWorstCaseUsd(SYSTEM_PROMPT.length + a.user.length, claudeStream?.partialUsage?.());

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
        await recordSpend(a, estimateUsd(info));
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
        if (cancelledByClient) {
          // The founder left. Thinking tokens are already billed, so no refund (ADR 0002).
          deps.log({ evt: "assistant", id, listingId: listing.id, outcome: "client_closed", refunded: false });
          await recordSpend(a, worstCase()); // Anthropic bills the input and thinking tokens
          return;
        }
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
        // An error with an HTTP status came before generation (nothing billed). No status means a
        // timeout, deadline abort or dropped connection: count the worst case.
        if (m.status === null) await recordSpend(a, worstCase());
      } finally {
        finish();
      }
    },
    cancel() {
      // The founder closed the page. Stop paying for tokens.
      cancelledByClient = true;
      closed = true;
      clearTimeout(deadline);
      ac.abort();
      claudeStream?.abort();
    },
  });
  return new Response(body, { status: 200, headers: SSE_HEADERS });
}

/** Adds the estimated cost to today's counter and logs once at 80% and 100%. Never throws. */
async function recordSpend(a: { deps: AssistantDeps; id: string; listing: Listing; store: QuotaStore; now: Date; budget: number }, usd: number): Promise<void> {
  const r = await addSpend(a.store, a.now, usd);
  if (r === null) {
    a.deps.log({ evt: "assistant", id: a.id, outcome: "budget_write_lost", alert: true });
    return;
  }
  for (const pct of crossedThresholds(a.budget, r.before, r.after)) {
    a.deps.log({ evt: "assistant", id: a.id, outcome: "budget_alert", alert: true, budgetPct: pct });
  }
}
