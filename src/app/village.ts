// Village: mentors (Givers) and pods. DEMO DATA ONLY. Every person and group here is made up and labeled
// "Sample". Nothing leaves the phone. Matching uses business facts only (need, stage, county, business type),
// never race, gender or identity. Plan: docs/v5-hub-plan.md.
import type { County, Stage } from "../shared/types.ts";

export type HelpNeed = "money" | "marketing" | "legal" | "books" | "ops" | "pricing" | "loanReady";
export const HELP_NEEDS: readonly HelpNeed[] = ["money", "marketing", "legal", "books", "ops", "pricing", "loanReady"];
export const COUNTIES: readonly County[] = ["miami-dade", "broward", "palm-beach"];
export const STAGES: readonly Stage[] = ["idea", "started", "growing"];

export type Mentor = {
  id: string;
  displayName: string; // first name and last initial only
  initials: string;
  photo?: string; // later: a path under /img/village/ the lead supplies. Initials until then.
  businessType: string;
  yearsInBusiness: number;
  county: County;
  needs: HelpNeed[]; // up to 3
  stages: Stage[];
  offers: string[];
  takingNew: boolean;
  availability: string;
  note: string;
  about: string;
  responseDays: number;
  sample: true;
};

export type Pod = {
  id: string;
  name: string;
  need: HelpNeed;
  stage: Stage;
  where: County | "online";
  startDate: string; // YYYY-MM-DD
  seatsTotal: number;
  seatsOpen: number;
  hostName: string;
  hostInitials: string;
  aims: [string, string, string];
  sample: true;
};

export const MENTORS: readonly Mentor[] = [
  { id: "tasha-m", displayName: "Tasha M.", initials: "TM", businessType: "Catering", yearsInBusiness: 6, county: "broward", needs: ["money", "loanReady", "books"], stages: ["started", "growing"], offers: ["30-minute call", "Review your one-page plan"], takingNew: true, availability: "Takes 2 new founders a month", note: "I can show you how I got my books ready before I asked for a loan.", about: "Sample profile. Runs a catering business with a small kitchen team. Went from home kitchen to a commercial lease. Likes helping founders get their numbers in order before they apply for money.", responseDays: 5, sample: true },
  { id: "carmen-r", displayName: "Carmen R.", initials: "CR", businessType: "Hair salon", yearsInBusiness: 9, county: "miami-dade", needs: ["pricing", "ops", "marketing"], stages: ["started", "growing"], offers: ["30-minute call", "Look over your price list"], takingNew: true, availability: "Takes 1 new founder a month", note: "Raising my prices was scary. I'll walk you through how I did it without losing clients.", about: "Sample profile. Owns a salon with booth renters. Has hired, fired and rewritten the price list more times than she can count.", responseDays: 7, sample: true },
  { id: "nadine-b", displayName: "Nadine B.", initials: "NB", businessType: "Bookkeeping firm", yearsInBusiness: 12, county: "palm-beach", needs: ["books", "loanReady", "money"], stages: ["idea", "started", "growing"], offers: ["Review your books setup", "Explain a profit and loss statement"], takingNew: true, availability: "Takes 2 new founders a month", note: "Clean books make every funding application easier. Bring your questions.", about: "Sample profile. Runs a small bookkeeping firm for local shops. Teaches the basics in plain words.", responseDays: 4, sample: true },
  { id: "keisha-l", displayName: "Keisha L.", initials: "KL", businessType: "Online boutique", yearsInBusiness: 5, county: "broward", needs: ["marketing", "pricing"], stages: ["idea", "started"], offers: ["30-minute call", "Look at your Instagram plan"], takingNew: true, availability: "Takes 2 new founders a month", note: "I grew my shop on a small budget. Happy to share what worked and what didn't.", about: "Sample profile. Sells clothing online and at pop-ups. Focuses on low-cost marketing and repeat customers.", responseDays: 6, sample: true },
  { id: "sophie-d", displayName: "Sophie D.", initials: "SD", businessType: "Cleaning company", yearsInBusiness: 8, county: "miami-dade", needs: ["ops", "legal"], stages: ["started", "growing"], offers: ["Talk through your first hire", "Share a sample contract checklist"], takingNew: false, availability: "Full until January", note: "Your first hire changes everything. Let's make sure you're ready.", about: "Sample profile. Runs a commercial cleaning company with a crew of 15. Knows hiring, payroll basics and client contracts.", responseDays: 7, sample: true },
  { id: "yolanda-t", displayName: "Yolanda T.", initials: "YT", businessType: "Daycare center", yearsInBusiness: 15, county: "palm-beach", needs: ["loanReady", "legal", "ops"], stages: ["growing"], offers: ["30-minute call", "Review a loan checklist"], takingNew: true, availability: "Takes 1 new founder a month", note: "I've been through two SBA loans. I'll tell you what the lender asked for.", about: "Sample profile. Owns a licensed daycare and has expanded twice. Can explain the paperwork side of borrowing.", responseDays: 10, sample: true },
  { id: "gabrielle-s", displayName: "Gabrielle S.", initials: "GS", businessType: "Graphic design studio", yearsInBusiness: 4, county: "broward", needs: ["marketing", "pricing"], stages: ["idea", "started"], offers: ["Look at your logo and brand", "30-minute call"], takingNew: true, availability: "Takes 3 new founders a month", note: "A clear brand helps you charge what you're worth.", about: "Sample profile. Designs brands for small businesses. Can help you see your business the way a customer does.", responseDays: 3, sample: true },
  { id: "monique-f", displayName: "Monique F.", initials: "MF", businessType: "Food truck", yearsInBusiness: 7, county: "miami-dade", needs: ["money", "ops", "legal"], stages: ["idea", "started"], offers: ["Talk through permits", "30-minute call"], takingNew: true, availability: "Takes 2 new founders a month", note: "Permits, commissary kitchens, event fees. I learned the hard way so you don't have to.", about: "Sample profile. Runs a food truck at events across the county. Knows the permits and the real costs of starting.", responseDays: 5, sample: true },
  { id: "danielle-w", displayName: "Danielle W.", initials: "DW", businessType: "Consulting practice", yearsInBusiness: 10, county: "palm-beach", needs: ["money", "pricing", "marketing"], stages: ["started", "growing"], offers: ["Review a grant answer", "30-minute call"], takingNew: true, availability: "Takes 2 new founders a month", note: "Writing a strong grant answer is a skill. I'll show you how I structure mine.", about: "Sample profile. Runs a small consulting practice for nonprofits and small businesses. Has written and reviewed many funding applications.", responseDays: 6, sample: true },
  { id: "rosa-v", displayName: "Rosa V.", initials: "RV", businessType: "Bakery", yearsInBusiness: 11, county: "broward", needs: ["books", "pricing", "ops"], stages: ["started", "growing"], offers: ["Walk through your costs", "30-minute call"], takingNew: false, availability: "Full until February", note: "If you don't know your cost per item, you don't know your profit. Let's fix that together.", about: "Sample profile. Owns a bakery with two locations. Teaches costing, pricing and how to plan for slow months, with simple tools anyone can use.", responseDays: 8, sample: true },
  { id: "jasmine-k", displayName: "Jasmine K.", initials: "JK", businessType: "Fitness studio", yearsInBusiness: 5, county: "miami-dade", needs: ["marketing", "money"], stages: ["idea", "started"], offers: ["30-minute call", "Look at your launch plan"], takingNew: true, availability: "Takes 2 new founders a month", note: "I opened my studio with a pitch competition prize and a lot of planning.", about: "Sample profile. Runs a small fitness studio. Can talk through pitch competitions and planning a launch.", responseDays: 5, sample: true },
  { id: "lourdes-a", displayName: "Lourdes A.", initials: "LA", businessType: "Staffing agency", yearsInBusiness: 13, county: "palm-beach", needs: ["legal", "ops", "books"], stages: ["growing"], offers: ["Share a sample contract checklist", "30-minute call"], takingNew: true, availability: "Takes 1 new founder a month", note: "Contracts protect you and your clients. I'll share what I check before I sign anything.", about: "Sample profile. Runs a staffing agency. Knows contracts, insurance basics and working with bigger clients.", responseDays: 9, sample: true },
];

export const PODS: readonly Pod[] = [
  { id: "loan-ready-broward", name: "Get loan-ready", need: "loanReady", stage: "started", where: "broward", startDate: "2027-01-12", seatsTotal: 6, seatsOpen: 2, hostName: "Tasha", hostInitials: "TM", aims: ["Gather the papers a lender asks for", "Clean up your books", "Practice your loan story"], sample: true },
  { id: "first-customers-online", name: "Find your first customers", need: "marketing", stage: "idea", where: "online", startDate: "2027-01-07", seatsTotal: 6, seatsOpen: 3, hostName: "Keisha", hostInitials: "KL", aims: ["Name who your customer is", "Test one offer", "Make your first 10 sales"], sample: true },
  { id: "price-and-get-paid-miami", name: "Price and get paid", need: "pricing", stage: "started", where: "miami-dade", startDate: "2027-01-14", seatsTotal: 5, seatsOpen: 1, hostName: "Carmen", hostInitials: "CR", aims: ["Know your cost per sale", "Set a price you can grow on", "Send invoices that get paid"], sample: true },
  { id: "grants-together-palm-beach", name: "Apply for grants together", need: "money", stage: "started", where: "palm-beach", startDate: "2027-01-20", seatsTotal: 6, seatsOpen: 4, hostName: "Danielle", hostInitials: "DW", aims: ["Pick 3 grants that fit", "Draft your answers", "Give each other feedback"], sample: true },
  { id: "books-clean-online", name: "Keep the books clean", need: "books", stage: "idea", where: "online", startDate: "2027-01-09", seatsTotal: 6, seatsOpen: 2, hostName: "Nadine", hostInitials: "NB", aims: ["Open a business bank account", "Set up simple bookkeeping", "Read your profit and loss"], sample: true },
  { id: "legal-basics-miami", name: "Legal basics", need: "legal", stage: "idea", where: "miami-dade", startDate: "2026-12-02", seatsTotal: 6, seatsOpen: 0, hostName: "Monique", hostInitials: "MF", aims: ["Choose a business structure", "Know your permits", "Read a contract before you sign"], sample: true },
  { id: "first-hire-broward", name: "Ready for your first hire", need: "ops", stage: "growing", where: "broward", startDate: "2026-11-18", seatsTotal: 4, seatsOpen: 0, hostName: "Rosa", hostInitials: "RV", aims: ["Know when you can afford help", "Write a clear job post", "Plan payroll"], sample: true },
  { id: "marketing-small-budget-palm-beach", name: "Marketing on a small budget", need: "marketing", stage: "started", where: "palm-beach", startDate: "2027-02-03", seatsTotal: 6, seatsOpen: 6, hostName: "Gabrielle", hostInitials: "GS", aims: ["Pick one channel and stick with it", "Plan a month of posts", "Track what brings sales"], sample: true },
];

export type PodStatus = "open" | "full" | "soon";
export function podStatus(p: Pod, today: string): PodStatus {
  if (p.seatsOpen <= 0) return "full";
  return p.startDate > today && p.seatsOpen === p.seatsTotal ? "soon" : "open";
}

// ---- filters ----
export type MentorFilters = { need: HelpNeed | "all"; county: County | "all"; stage: Stage | "all"; available: boolean };
export const NO_MENTOR_FILTERS: MentorFilters = { need: "all", county: "all", stage: "all", available: false };

/** Mentors who match, those taking new founders first, then by name. Pure, for tests. */
export function filterMentors(list: readonly Mentor[], f: MentorFilters): Mentor[] {
  return list
    .filter((m) => f.need === "all" || m.needs.includes(f.need))
    .filter((m) => f.county === "all" || m.county === f.county)
    .filter((m) => f.stage === "all" || m.stages.includes(f.stage))
    .filter((m) => !f.available || m.takingNew)
    .sort((a, b) => Number(b.takingNew) - Number(a.takingNew) || a.displayName.localeCompare(b.displayName));
}

export type PodFilters = { need: HelpNeed | "all"; where: County | "online" | "all"; stage: Stage | "all"; openOnly: boolean };
export const NO_POD_FILTERS: PodFilters = { need: "all", where: "all", stage: "all", openOnly: false };

/** Pods that match; open ones first, then by start date. Online pods match every county. Pure, for tests. */
export function filterPods(list: readonly Pod[], f: PodFilters, today: string): Pod[] {
  const rank = (p: Pod) => (podStatus(p, today) === "full" ? 1 : 0);
  return list
    .filter((p) => f.need === "all" || p.need === f.need)
    .filter((p) => f.where === "all" || p.where === f.where || (f.where !== "online" && p.where === "online"))
    .filter((p) => f.stage === "all" || p.stage === f.stage)
    .filter((p) => !f.openOnly || p.seatsOpen > 0)
    .sort((a, b) => rank(a) - rank(b) || a.startDate.localeCompare(b.startDate));
}

// ---- what she has asked for (on this phone only) ----
export type IntroRequest = { mentorId: string; need: HelpNeed; at: string };
export type PodRequest = { podId: string; at: string };
export type VillageState = { intros: IntroRequest[]; pods: PodRequest[] };

const isoDay = /^\d{4}-\d{2}-\d{2}$/;
export function parseVillage(raw: unknown): VillageState {
  const out: VillageState = { intros: [], pods: [] };
  if (typeof raw !== "object" || raw === null) return out;
  const r = raw as Record<string, unknown>;
  if (Array.isArray(r["intros"])) {
    for (const x of r["intros"]) {
      const o = x as Record<string, unknown>;
      if (o && typeof o["mentorId"] === "string" && MENTORS.some((m) => m.id === o["mentorId"]) && HELP_NEEDS.includes(o["need"] as HelpNeed) && typeof o["at"] === "string" && isoDay.test(o["at"])) {
        out.intros.push({ mentorId: o["mentorId"], need: o["need"] as HelpNeed, at: o["at"] });
      }
    }
  }
  if (Array.isArray(r["pods"])) {
    for (const x of r["pods"]) {
      const o = x as Record<string, unknown>;
      if (o && typeof o["podId"] === "string" && PODS.some((p) => p.id === o["podId"]) && typeof o["at"] === "string" && isoDay.test(o["at"])) {
        out.pods.push({ podId: o["podId"], at: o["at"] });
      }
    }
  }
  return out;
}

/** Free includes one intro request per calendar month. */
export const FREE_INTROS_PER_MONTH = 1;
export function introsLeftThisMonth(state: VillageState, today: string): number {
  const month = today.slice(0, 7);
  const used = state.intros.filter((i) => i.at.slice(0, 7) === month).length;
  return Math.max(0, FREE_INTROS_PER_MONTH - used);
}
/** First day of next month, YYYY-MM-DD. */
export function nextMonthStart(today: string): string {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
}

/** Asks may not carry links, emails, phone numbers or selling words: help, not pitches. Returns a reason key or null. */
export function askProblem(text: string): string | null {
  const s = text.trim();
  if (s.length < 10) return "village.ask.error.short";
  if (s.length > 280) return "village.ask.error.long";
  if (/[\w.+-]+@[\w-]+\.\w+/.test(s) || /\d{3}[\s.-]?\d{3}[\s.-]?\d{4}/.test(s)) return "village.ask.error.contact";
  if (/https?:\/\/|www\.|\b[\w.-]+\.(com|net|org|co|io|biz)\b/i.test(s)) return "village.ask.error.link";
  if (/\b(invest(ors?|ing|ment)?|buy|purchase|sell(ing)? you|my offer|discount|promo)\b/i.test(s)) return "village.ask.error.pitch";
  return null;
}

// ---- funding clinics: the third Wednesday of every month ----
/** The third Wednesday of a month (YYYY-MM). */
export function thirdWednesday(year: number, month1: number): string {
  const first = new Date(Date.UTC(year, month1 - 1, 1)).getUTCDay(); // 0 Sun .. 6 Sat
  const day = 1 + ((3 - first + 7) % 7) + 14;
  return `${year}-${String(month1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
/** The next clinic on or after today. */
export function nextClinic(today: string): string {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  const thisMonth = thirdWednesday(y, m);
  if (thisMonth >= today) return thisMonth;
  return m === 12 ? thirdWednesday(y + 1, 1) : thirdWednesday(y, m + 1);
}
