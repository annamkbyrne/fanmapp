// App-level spend stop (ADR 0002, "Spend stop"): kill switch + daily USD budget in the
// assistant-quota store, key `budget/<yyyy-mm-dd>` (UTC), value { usd }.
import type { FinalInfo } from "./assistant-claude.ts";
import type { QuotaStore } from "./assistant-quota.ts";

// USD per million tokens. List prices checked 2026-12-13 (claude-opus-5-5, and the higher
// fallback rates so we over-count rather than under-count). Update if prices change.
export const PRICE_OPUS_5_5 = { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 };
export const PRICE_FALLBACK = { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 };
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

/** Which alert thresholds (80, 100) did this increment cross? */
export function crossedThresholds(budget: number, before: number, after: number): (80 | 100)[] {
  const out: (80 | 100)[] = [];
  if (before < budget * 0.8 && after >= budget * 0.8) out.push(80);
  if (before < budget && after >= budget) out.push(100);
  return out;
}
