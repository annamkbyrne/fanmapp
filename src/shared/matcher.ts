// FANM Matcher: which listings fit a founder's business, and why.
// Contract: docs/v1-plan.md ("Matching"). Business criteria only. The matcher
// reads only the named Profile fields below, so extra fields on a profile
// object (for example identity data that must never exist) cannot change a result.
// Pure: no Date.now, no I/O. The caller passes `today` as YYYY-MM-DD in the
// founder's local time zone (see `isoDateLocal`).
import type { County, Fit, Listing, MatchResult, Need, Profile, Stage } from "./types.ts";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

const COUNTY_LABEL: Record<County, string> = {
  "miami-dade": "Miami-Dade",
  broward: "Broward",
  "palm-beach": "Palm Beach",
};

const STAGE_LABEL: Record<Stage, string> = {
  idea: "idea",
  started: "just started",
  growing: "growing",
};

/** Milliseconds since epoch (UTC midnight) for a real YYYY-MM-DD date, or null. */
function parseIsoDate(value: string): number | null {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return null;
  const y = Number(value.slice(0, 4));
  const m = Number(value.slice(5, 7));
  const d = Number(value.slice(8, 10));
  const ms = Date.UTC(y, m - 1, d);
  const back = new Date(ms);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== m - 1 || back.getUTCDate() !== d) return null;
  return ms;
}

/**
 * Whole days from `today` to `deadline` (both YYYY-MM-DD). 0 means the deadline
 * is today, negative means it has passed. Returns null for "rolling".
 * Throws RangeError for anything that isn't a real date.
 */
export function daysUntil(deadline: string, today: string): number | null {
  if (deadline === "rolling") return null;
  const end = parseIsoDate(deadline);
  const start = parseIsoDate(today);
  if (end === null) throw new RangeError(`Invalid deadline: ${deadline}`);
  if (start === null) throw new RangeError(`Invalid today: ${today}`);
  return Math.round((end - start) / DAY_MS);
}

/** A Date as YYYY-MM-DD in the device's local time zone (not UTC). */
export function isoDateLocal(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** A known, usable count from an optional profile answer. */
function known(n: number | undefined): n is number {
  return typeof n === "number" && Number.isFinite(n) && n >= 0;
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function listWords(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function deadlineReason(days: number | null, deadline: string): string {
  if (days === null) return "No deadline listed. Check the official page";
  if (days === 0) return "Deadline is today";
  if (days === 1) return "Deadline is tomorrow";
  return `Deadline in ${days} days (${deadline})`;
}

type Scored = { result: MatchResult; needsOverlap: boolean; days: number | null };

/** Evaluate one listing. Returns null when the listing is excluded. */
function evaluate(profile: Profile, listing: Listing, today: string): Scored | null {
  // Read only business fields. Nothing else on `profile` is ever looked at.
  const { county, stage, forProfit } = profile;
  const district = county === "miami-dade" && known(profile.district) ? profile.district : undefined;
  const years = known(profile.yearsInBusiness) ? profile.yearsInBusiness : undefined;
  const employees = known(profile.employees) ? profile.employees : undefined;
  const needs: Need[] = Array.isArray(profile.needs) ? profile.needs : [];

  // Hard exclusions.
  if (listing.applicationFee !== 0) return null; // never pay to apply (also excludes NaN)
  if (listing.deadline !== "rolling" && parseIsoDate(listing.deadline) === null) return null;
  const days = daysUntil(listing.deadline, today);
  if (days !== null && days < 0) return null;
  if (!listing.counties.includes(county)) return null;
  if (listing.forProfitOnly && !forProfit) return null;
  if (!listing.stages.includes(stage)) return null;
  if (listing.districts && district !== undefined && !listing.districts.includes(district)) return null;
  if (listing.minYearsInBusiness !== undefined && years !== undefined && years < listing.minYearsInBusiness) {
    return null;
  }
  if (listing.maxEmployees !== undefined && employees !== undefined && employees > listing.maxEmployees) {
    return null;
  }

  const checks: string[] = [];
  const fits: string[] = [];

  fits.push(`Open to ${COUNTY_LABEL[county]} businesses`);

  if (listing.districts) {
    const list = listWords([...listing.districts].sort((a, b) => a - b).map(String));
    const label = listing.districts.length === 1 ? `District ${list}` : `Districts ${list}`;
    if (district === undefined) checks.push(`Check: only for Miami-Dade ${label}`);
    else fits.push(`Open to your Miami-Dade district (District ${district})`);
  }

  fits.push(`Open to businesses at the ${STAGE_LABEL[stage]} stage`);

  if (listing.forProfitOnly) fits.push("For for-profit businesses, like yours");

  if (listing.minYearsInBusiness !== undefined && listing.minYearsInBusiness > 0) {
    const need = `${listing.minYearsInBusiness}+ ${listing.minYearsInBusiness === 1 ? "year" : "years"} in business`;
    if (years === undefined) checks.push(`Check: needs ${need}`);
    else fits.push(`You have the ${need} it asks for`);
  }

  if (listing.maxEmployees !== undefined) {
    const limit = `${plural(listing.maxEmployees, "employee")} or fewer`;
    if (employees === undefined) checks.push(`Check: for businesses with ${limit}`);
    else fits.push(`Fits the limit of ${limit}`);
  }

  const shared = listing.needs.filter((n) => needs.includes(n));
  if (shared.length > 0) fits.push(`Can help with what you need: ${listWords(shared)}`);

  fits.push("No application fee listed");
  fits.push(deadlineReason(days, listing.deadline));

  const fit: Fit = checks.length > 0 ? "check" : "eligible";
  return { result: { listing, fit, reasons: [...checks, ...fits] }, needsOverlap: shared.length > 0, days };
}

function compareText(a: string, b: string): number {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  return x < y ? -1 : x > y ? 1 : 0;
}

function compare(a: Scored, b: Scored): number {
  if (a.result.fit !== b.result.fit) return a.result.fit === "eligible" ? -1 : 1;
  if (a.needsOverlap !== b.needsOverlap) return a.needsOverlap ? -1 : 1;
  // Soonest real deadline first; "rolling" sorts after every dated listing.
  if (a.days !== b.days) {
    if (a.days === null) return 1;
    if (b.days === null) return -1;
    return a.days - b.days;
  }
  return compareText(a.result.listing.name, b.result.listing.name) || compareText(a.result.listing.id, b.result.listing.id);
}

/**
 * Match a founder's Profile against listings on business criteria only.
 * Excludes expired listings, listings with an application fee, and listings
 * whose county, for-profit rule, stage, district, years or employee limits
 * she clearly doesn't meet. A criterion she hasn't answered gives "check",
 * never a silent exclusion. Does not mutate its inputs.
 */
export function match(profile: Profile, listings: readonly Listing[], today: string): MatchResult[] {
  if (parseIsoDate(today) === null) throw new RangeError(`Invalid today: ${today}`);
  const scored: Scored[] = [];
  for (const listing of listings) {
    const s = evaluate(profile, listing, today);
    if (s) scored.push(s);
  }
  return scored.sort(compare).map((s) => s.result);
}
