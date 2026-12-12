// Job lease with compare-and-set, the pattern behind FANM's console-jobs store.
// The `Store` interface mirrors @netlify/blobs: setJSON(..., { onlyIfNew | onlyIfMatch }) and
// getWithMetadata(..., { type: "json", consistency: "strong" }) returning { data, etag }.
export type Store = {
  getWithMetadata(key: string, o: { type: "json"; consistency: "strong" }): Promise<{ data: any; etag: string } | null>;
  setJSON(key: string, v: unknown, o: { onlyIfNew?: boolean; onlyIfMatch?: string }): Promise<{ modified: boolean; etag?: string }>;
};

export async function createJob(store: Store, jobId: string) {
  const r = await store.setJSON(`job/${jobId}`, { status: "queued", step: 0, lease: null }, { onlyIfNew: true });
  return r.modified; // false => duplicate enqueue, ignore
}

/** Take the lease if it's free or expired. Exactly one worker wins a race. */
export async function acquireLease(store: Store, jobId: string, workerId: string, now: number, ttlMs = 60_000) {
  const cur = await store.getWithMetadata(`job/${jobId}`, { type: "json", consistency: "strong" });
  if (!cur) return false;
  const { lease } = cur.data;
  if (lease && lease.until > now && lease.by !== workerId) return false;
  const r = await store.setJSON(`job/${jobId}`, { ...cur.data, status: "running", lease: { by: workerId, until: now + ttlMs } }, { onlyIfMatch: cur.etag });
  return r.modified;
}

/** In-memory store with the same conditional-write semantics, for tests. */
export function memoryStore(): Store {
  const m = new Map<string, { data: any; etag: string }>(); let n = 0;
  return {
    async getWithMetadata(k) { const v = m.get(k); return v ? { data: structuredClone(v.data), etag: v.etag } : null; },
    async setJSON(k, v, o) {
      await Promise.resolve(); // yield, so concurrent callers interleave
      const cur = m.get(k);
      if (o.onlyIfNew && cur) return { modified: false };
      if (o.onlyIfMatch !== undefined && (!cur || cur.etag !== o.onlyIfMatch)) return { modified: false };
      const etag = `"${++n}"`; m.set(k, { data: structuredClone(v), etag }); return { modified: true, etag };
    },
  };
}
