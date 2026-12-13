// App-level spend stop (ADR 0002, "Spend stop"): kill switch + daily USD budget in the
// assistant-quota store, key `budget/<yyyy-mm-dd>` (UTC), value { usd }.
import { MAX_TOKENS, type FinalInfo } from "./assistant-claude.ts";
import type { QuotaStore } from "./assistant-quota.ts";

// USD per million tokens. List prices checked 2026-12-13 (claude-opus-5-5, and the higher
// fallback rates so we over-count rather than under-count). Update if prices change.
export const PRICE_OPUS_5_5 = { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 };
// R4: the SDK types only say "default" is the requested model's "server-defined default fallback
// configuration" (node_modules/@anthropic-ai/sdk resources/beta/messages/messages.d.ts, BetaFallbacksParam),
// and nothing in knowledge/ lists the models. UNVERIFIED, so this is deliberately the highest list price in
// the claude-api skill's model table (Fable 5 / 5.1 and Mythos 5.1 at $10 / $50), with cache read at 0.1x
// and cache write at 1.25x of input. Over-counting is safe; lower it only after checking the live docs.
export const PRICE_FALLBACK = { input: 10, output: 50, cacheRead: 1, cacheWrite: 12.5 };
export const DEFAULT_DAILY_BUDGET_USD = 20;
const MAX_ATTEMPTS = 3;

export type SpendStop = { stopped: false; budget: number } | { stopped: true; reason: "disabled" | "bad_budget" | "over_budget" };

export function isDisabled(v: string | undefined): boolean {
  const t = (v ?? "").trim().toLowerCase();
  return t === "1" || t === "true";
}

/** Unset or blank -> 20. Anything that isn't a positive finite number -> null (fail closed). */
export function parseBudget(v: string | undefined): number | null {
  if (v === undefined || v.trim() === "") return DEFAULT_DAILY_BUDGET_USD;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export const budgetKey = (now: Date) => `budget/${now.toISOString().slice(0, 10)}`;

export function estimateUsd(info: Pick<FinalInfo, "usage" | "fallbackUsed">): number {
  const p = info.fallbackUsed ? PRICE_FALLBACK : PRICE_OPUS_5_5;
  const u = info.usage;
  return (u.inputTokens * p.input + u.outputTokens * p.output + u.cacheReadTokens * p.cacheRead + u.cacheWriteTokens * p.cacheWrite) / 1_000_000;
}

/** Throws if the store can't be read (the caller fails closed). */
export async function checkSpendStop(
  store: QuotaStore,
  now: Date,
  env: { disabled: string | undefined; dailyBudgetUsd: string | undefined },
): Promise<SpendStop> {
  if (isDisabled(env.disabled)) return { stopped: true, reason: "disabled" };
  const budget = parseBudget(env.dailyBudgetUsd);
  if (budget === null) return { stopped: true, reason: "bad_budget" };
  const cur = await store.getUsd(budgetKey(now));
  if (cur !== null && cur.usd >= budget) return { stopped: true, reason: "over_budget" };
  return { stopped: false, budget };
}

/** Best-effort add. Returns the before/after totals, or null if the CAS lost every attempt. Never throws. */
export async function addSpend(store: QuotaStore, now: Date, usd: number): Promise<{ before: number; after: number } | null> {
  if (!(usd > 0)) return null;
  const key = budgetKey(now);
  try {
    for (let i = 0; i < MAX_ATTEMPTS; i++) {
      const cur = await store.getUsd(key);
      if (cur === null) {
        if (await store.createUsd(key, usd)) return { before: 0, after: usd };
        continue;
      }
      if (await store.updateUsd(key, cur.usd + usd, cur.etag)) return { before: cur.usd, after: cur.usd + usd };
    }
  } catch {
    // best effort
  }
  return null;
}

/**
 * R1: worst-case cost of a call that was cancelled, timed out or aborted. Anthropic still bills those.
 * Input comes from the request (about 3 characters per token) unless the stream already reported it;
 * output is the full max_tokens unless the stream reported it. Opus 5.5 list prices.
 */
export function estimateWorstCaseUsd(requestChars: number, partial?: { inputTokens?: number; outputTokens?: number } | null): number {
  const input = partial?.inputTokens ?? Math.ceil(requestChars / 3);
  const output = partial?.outputTokens ?? MAX_TOKENS;
  return (input * PRICE_OPUS_5_5.input + output * PRICE_OPUS_5_5.output) / 1_000_000;
}

/** Which alert thresholds (80, 100) did this increment cross? */
export function crossedThresholds(budget: number, before: number, after: number): (80 | 100)[] {
  const out: (80 | 100)[] = [];
  if (before < budget * 0.8 && after >= budget * 0.8) out.push(80);
  if (before < budget && after >= budget) out.push(100);
  return out;
}
