// Listing schema, scam screen and expiry for the FANM feed.
// Sources: knowledge/content-curator/docs/*.md
import { z } from "zod";

export const County = z.enum(["miami-dade", "broward", "palm-beach"]);
export const Listing = z.object({
  id: z.string().min(1),
  title: z.string().min(3).max(120),
  kind: z.enum(["grant", "loan", "program", "competition"]),
  funder: z.string().min(2),
  sourceUrl: z.url({ protocol: /^https$/ }),
  counties: z.array(County).min(1),
  district: z.number().int().min(1).max(13).optional(), // Miami-Dade commission districts 1–13
  forProfitOnly: z.boolean(),
  amountMax: z.number().int().positive().optional(),
  applicationFee: z.number().min(0).default(0),
  deadline: z.iso.date().optional(),
  eligibilityText: z.string().min(10),
  lastVerified: z.iso.date().optional(),
  verifiedBy: z.string().optional(), // a human's staff id; AI never sets this
  verified: z.boolean().default(false),
}).refine((l) => !l.district || (l.counties.length === 1 && l.counties[0] === "miami-dade"), {
  message: "district applies only to Miami-Dade listings", path: ["district"],
}).refine((l) => !l.verified || (l.verifiedBy && l.lastVerified), {
  message: "verified listings need verifiedBy and lastVerified (a human checked it)", path: ["verified"],
});
export type Listing = z.infer<typeof Listing>;

export type ScamResult = { action: "publish" | "review" | "exclude"; reasons: string[] };
export function scamScreen(l: Listing): ScamResult {
  const text = `${l.title} ${l.eligibilityText}`.toLowerCase();
  const exclude: string[] = [], review: string[] = [];
  if (l.applicationFee > 0 || /\b(application|processing|release|filing) fee\b/.test(text)) exclude.push("charges to apply");
  if (/\bguarantee/.test(text)) exclude.push("guarantees funding");
  if (/\b(bank account|routing number|ssn|social security)\b/.test(text)) exclude.push("asks for bank or SSN details");
  const host = new URL(l.sourceUrl).hostname;
  if (/\bsba\b/.test(text) && /\bgrant/.test(text) && /\b(start|starting|launch)\b/.test(text)) review.push("SBA doesn't give startup grants");
  if (/\b(federal|government|grants\.gov|sba)\b/.test(text) && !host.endsWith(".gov")) review.push("government-sounding but not a .gov source");
  if (/\b(black|african[- ]american)\b[^.]{0,40}\b(only|must|required)\b|\b(only|must)\b[^.]{0,40}\b(black|african[- ]american)\b/.test(text)) review.push("race-based eligibility: quote the program's terms, flag compliance");
  return { action: exclude.length ? "exclude" : review.length ? "review" : "publish", reasons: [...exclude, ...review] };
}

/** Expires at the deadline, or 30 days after the last human verification, whichever is first. */
export function expiresOn(l: Listing): string | null {
  const dates: number[] = [];
  if (l.deadline) dates.push(Date.parse(l.deadline));
  if (l.lastVerified) dates.push(Date.parse(l.lastVerified) + 30 * 864e5);
  return dates.length ? new Date(Math.min(...dates)).toISOString().slice(0, 10) : null;
}
export const isLive = (l: Listing, today: string) => { const e = expiresOn(l); return e === null ? false : today <= e; };
