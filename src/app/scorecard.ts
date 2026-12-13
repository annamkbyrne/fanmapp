// Funding-Ready Scorecard: 8 questions about business facts only, scored on the phone.
// Never asks about the owner's race, gender or any other personal trait. DOM-free, so Vitest covers it.

export type Answer = "yes" | "partly" | "no";
export type QuestionId = "registered" | "ein" | "bank" | "books" | "selling" | "pricing" | "description" | "documents";
export type Answers = Partial<Record<QuestionId, Answer>>;
export type PathStage = "idea" | "launch" | "loanReady";

export type Question = { id: QuestionId; weight: number; guide: string };

/** Order is the order she answers them. Weights add up to 100. Each question links to the article that helps fix it. */
export const QUESTIONS: readonly Question[] = [
  { id: "selling", weight: 15, guide: "price-so-you-make-a-profit" },
  { id: "registered", weight: 15, guide: "sole-proprietor-or-llc" },
  { id: "ein", weight: 10, guide: "south-florida-setup-checklist" },
  { id: "bank", weight: 15, guide: "separate-business-and-personal-money" },
  { id: "books", weight: 15, guide: "keep-receipts-and-records-the-easy-way" },
  { id: "pricing", weight: 10, guide: "price-so-you-make-a-profit" },
  { id: "description", weight: 10, guide: "write-your-business-description" },
  { id: "documents", weight: 10, guide: "get-your-documents-ready" },
];

export const ANSWERS: readonly Answer[] = ["yes", "partly", "no"];
const CREDIT: Record<Answer, number> = { yes: 1, partly: 0.5, no: 0 };

export type Result = { score: number; stage: PathStage; fixes: Question[]; complete: boolean };

export function isComplete(a: Answers): boolean {
  return QUESTIONS.every((q) => a[q.id] !== undefined);
}

/**
 * Score 0-100, a Fanm Path stage, and up to 3 things to fix first (the heaviest gaps; "no" before "partly").
 * Stage: not selling yet is Idea. Loan-ready needs 75+, a year or more of sales, and no "No" on EIN, bank account
 * or documents. Everything else is Launch.
 */
export function scoreAnswers(a: Answers): Result {
  let score = 0;
  for (const q of QUESTIONS) score += q.weight * CREDIT[a[q.id] ?? "no"];
  score = Math.round(score);
  const selling = a.selling ?? "no";
  // Loan-ready also needs the basics a lender asks for: an EIN, a business account and documents (at least partly).
  const basics = (["ein", "bank", "documents"] as const).every((id) => (a[id] ?? "no") !== "no");
  const stage: PathStage = selling === "no" ? "idea" : score >= 75 && selling === "yes" && basics ? "loanReady" : "launch";
  const gap = (q: Question) => q.weight * (1 - CREDIT[a[q.id] ?? "no"]);
  const seen = new Set<string>();
  const fixes = QUESTIONS.filter((q) => gap(q) > 0)
    .map((q, i) => ({ q, i }))
    .sort((x, y) => gap(y.q) - gap(x.q) || x.i - y.i)
    .map((x) => x.q)
    .filter((q) => (seen.has(q.guide) ? false : (seen.add(q.guide), true)))
    .slice(0, 3);
  return { score, stage, fixes, complete: isComplete(a) };
}

export type SavedScorecard = { answers: Answers; takenOn: string };

/** Validates stored data; anything odd is dropped, never thrown. */
export function parseScorecard(raw: unknown): SavedScorecard | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r["takenOn"] !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(r["takenOn"])) return null;
  const src = r["answers"];
  if (typeof src !== "object" || src === null) return null;
  const answers: Answers = {};
  for (const q of QUESTIONS) {
    const v = (src as Record<string, unknown>)[q.id];
    if (typeof v === "string" && (ANSWERS as readonly string[]).includes(v)) answers[q.id] = v as Answer;
  }
  return isComplete(answers) ? { answers, takenOn: r["takenOn"] } : null;
}
