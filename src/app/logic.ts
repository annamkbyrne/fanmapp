// DOM-free app logic: deadlines, sorting, filters, the weekly task and the Me badge.
import { daysUntil } from "../shared/matcher.ts";
import type { Listing, MatchResult, ShortlistItem } from "../shared/types.ts";

export type Kind = Listing["kind"];
export const KIND_ORDER: readonly Kind[] = ["grant", "microgrant", "competition", "loan", "microloan", "program", "advising"];
export const CLOSING_SOON_DAYS = 7;

// ---- deadlines ----
export type DeadlineInfo =
  | { kind: "rolling" }
  | { kind: "dated"; iso: string; days: number }
  | { kind: "unknown" };

export function deadlineInfo(deadline: string, today: string): DeadlineInfo {
  if (deadline === "rolling") return { kind: "rolling" };
  try {
    const days = daysUntil(deadline, today);
    return days === null ? { kind: "rolling" } : { kind: "dated", iso: deadline, days };
  } catch {
    return { kind: "unknown" };
  }
}

/** Whole days left, or null for rolling, unknown or already closed. */
export function daysLeft(deadline: string, today: string): number | null {
  const d = deadlineInfo(deadline, today);
  return d.kind === "dated" && d.days >= 0 ? d.days : null;
}

export function isClosingSoon(deadline: string, today: string): boolean {
  const d = daysLeft(deadline, today);
  return d !== null && d <= CLOSING_SOON_DAYS;
}

export function isClosed(deadline: string, today: string): boolean {
  const d = deadlineInfo(deadline, today);
  return d.kind === "dated" && d.days < 0;
}

/** "Jan 15", or "Jan 15, 2027" when the year isn't this year. UTC so the day never shifts. */
export function formatDate(iso: string, today: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const sameYear = iso.slice(0, 4) === today.slice(0, 4);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: sameYear ? undefined : "numeric", timeZone: "UTC" });
}

// ---- sorting ----
function daysKey(m: MatchResult, today: string): number {
  const d = daysLeft(m.listing.deadline, today);
  return d === null ? Number.POSITIVE_INFINITY : d; // no deadline goes last
}

function byName(a: MatchResult, b: MatchResult): number {
  return a.listing.name.localeCompare(b.listing.name);
}

/** Funding tab: closest deadline first, no deadline last. */
export function sortByDeadline(matches: readonly MatchResult[], today: string): MatchResult[] {
  return [...matches].sort((a, b) => {
    const da = daysKey(a, today);
    const db = daysKey(b, today);
    if (da !== db) return da < db ? -1 : 1;
    if (a.fit !== b.fit) return a.fit === "eligible" ? -1 : 1;
    return byName(a, b);
  });
}

/** Home: "Looks like a fit" first, then the soonest deadline. */
export function sortForHome(matches: readonly MatchResult[], today: string): MatchResult[] {
  return [...matches].sort((a, b) => {
    if (a.fit !== b.fit) return a.fit === "eligible" ? -1 : 1;
    const da = daysKey(a, today);
    const db = daysKey(b, today);
    if (da !== db) return da < db ? -1 : 1;
    return byName(a, b);
  });
}

// ---- filters ----
export type Filters = { fit: "all" | "eligible" | "check"; kinds: Kind[]; closing: boolean };
export const NO_FILTERS: Filters = { fit: "all", kinds: [], closing: false };

export function activeFilterCount(f: Filters): number {
  return (f.fit !== "all" ? 1 : 0) + (f.kinds.length > 0 ? 1 : 0) + (f.closing ? 1 : 0);
}

export function filterMatches(matches: readonly MatchResult[], f: Filters, today: string): MatchResult[] {
  return matches.filter((m) => {
    if (f.fit !== "all" && m.fit !== f.fit) return false;
    if (f.kinds.length > 0 && !f.kinds.includes(m.listing.kind)) return false;
    if (f.closing && !isClosingSoon(m.listing.deadline, today)) return false;
    return true;
  });
}

export function availableKinds(matches: readonly MatchResult[]): Kind[] {
  const present = new Set(matches.map((m) => m.listing.kind));
  return KIND_ORDER.filter((k) => present.has(k));
}

// ---- "Do this this week" (rule based, no AI) ----
export type WeekTask = "save" | "start" | "finish" | "wait";

export function weekTask(list: readonly ShortlistItem[]): WeekTask {
  if (list.length === 0) return "save";
  if (list.some((i) => i.stage === "applying")) return "finish";
  if (list.some((i) => i.stage === "saved")) return "start";
  return "wait";
}

// ---- Me tab badge: Saved or Applying items closing within 7 days ----
export function deadlineBadgeCount(list: readonly ShortlistItem[], listings: readonly Listing[], today: string): number {
  const byId = new Map(listings.map((l) => [l.id, l]));
  let n = 0;
  for (const item of list) {
    if (item.stage !== "saved" && item.stage !== "applying") continue;
    const l = byId.get(item.listingId);
    if (l && isClosingSoon(l.deadline, today)) n++;
  }
  return n;
}

// ---- "This week" on Home ----
/** Monday of the week that holds `today` (both YYYY-MM-DD). */
export function weekStart(today: string): string {
  const [y, m, d] = today.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  const back = (date.getUTCDay() + 6) % 7; // Mon=0 ... Sun=6
  date.setUTCDate(date.getUTCDate() - back);
  return date.toISOString().slice(0, 10);
}

/** Week number since 2026-01-05 (a Monday), used to rotate the article of the week. Never negative. */
export function weekIndex(today: string): number {
  const ms = Date.parse(`${weekStart(today)}T00:00:00Z`) - Date.parse("2026-01-05T00:00:00Z");
  return Math.max(0, Math.round(ms / (7 * 86_400_000)));
}

/** The saved or in-progress item with the soonest open dated deadline, if any. */
export function closestDeadline(
  items: readonly ShortlistItem[],
  listings: readonly Listing[],
  today: string,
): { listing: Listing; days: number } | null {
  let best: { listing: Listing; days: number } | null = null;
  for (const it of items) {
    if (it.stage !== "saved" && it.stage !== "applying") continue;
    const l = listings.find((x) => x.id === it.listingId);
    if (!l) continue;
    const days = daysLeft(l.deadline, today);
    if (days === null || days < 0) continue;
    if (!best || days < best.days) best = { listing: l, days };
  }
  return best;
}
