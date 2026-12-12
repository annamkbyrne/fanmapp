// Announces a streaming AI answer to screen readers without flooding them.
// The visible transcript gets every token; this polite status region gets sentence-sized updates.
// Source: knowledge/frontend-builder/docs/mdn-live-regions.md
export type Region = { textContent: string | null };

export function createAnnouncer(region: Region, opts: { minIntervalMs?: number; now?: () => number } = {}) {
  const minInterval = opts.minIntervalMs ?? 1500, now = opts.now ?? (() => Date.now());
  let pending = "", last = -Infinity;
  const flush = () => { const t = pending.trim(); if (t) { region.textContent = t; last = now(); } pending = ""; };
  return {
    /** Feed streamed text. Announces only at sentence ends and at most once per interval. */
    push(text: string) {
      pending += text;
      if (/[.!?]\s*$/.test(pending) && now() - last >= minInterval) flush();
    },
    done() { flush(); region.textContent = "Answer complete."; },
    error(msg: string) { pending = ""; region.textContent = msg; },
  };
}
