// Per-device monthly quota in the Blobs store `assistant-quota` (strong consistency).
// Compare-and-set (onlyIfMatch / onlyIfNew) keeps counts exact under concurrency.
// Key: sha256hex(deviceId)/yyyy-mm (UTC). The raw device ID is never stored or logged.

export const QUOTA_STORE_NAME = "assistant-quota";
export const MONTHLY_LIMIT = 3;
const MAX_ATTEMPTS = 3;

/** The slice of a Blobs store this module needs. assistant.mts adapts the real store to it. */
export interface QuotaStore {
  getCount(key: string): Promise<{ count: number; etag: string } | null>;
  /** Create only if the key doesn't exist. Returns false if it lost the race. */
  createCount(key: string, count: number): Promise<boolean>;
  /** Write only if the etag still matches. Returns false if it lost the race. */
  updateCount(key: string, count: number, etag: string): Promise<boolean>;
  /** Daily spend counters (`budget/<yyyy-mm-dd>`, value { usd }). Same compare-and-set rules. */
  getUsd(key: string): Promise<{ usd: number; etag: string } | null>;
  createUsd(key: string, usd: number): Promise<boolean>;
  updateUsd(key: string, usd: number, etag: string): Promise<boolean>;
}

export type Reservation =
  | { ok: true; key: string; remaining: number }
  | { ok: false; reason: "quota_exceeded" | "contended" };

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function quotaKey(deviceId: string, now: Date): Promise<string> {
  return `${await sha256Hex(deviceId)}/${now.toISOString().slice(0, 7)}`;
}

export async function reserveQuota(store: QuotaStore, key: string): Promise<Reservation> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const cur = await store.getCount(key);
    if (cur === null) {
      if (await store.createCount(key, 1)) return { ok: true, key, remaining: MONTHLY_LIMIT - 1 };
      continue;
    }
    if (cur.count >= MONTHLY_LIMIT) return { ok: false, reason: "quota_exceeded" };
    if (await store.updateCount(key, cur.count + 1, cur.etag)) {
      return { ok: true, key, remaining: Math.max(0, MONTHLY_LIMIT - (cur.count + 1)) };
    }
  }
  return { ok: false, reason: "contended" };
}

/** Best-effort give-back. Never goes below 0 and never throws. Returns true if it applied. */
export async function refundQuota(store: QuotaStore, key: string): Promise<boolean> {
  try {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const cur = await store.getCount(key);
      if (cur === null || cur.count <= 0) return false;
      if (await store.updateCount(key, cur.count - 1, cur.etag)) return true;
    }
  } catch {
    // A failed refund must not hide the original error from the founder.
  }
  return false;
}
