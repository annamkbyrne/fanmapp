// DEMO stand-in for Claude, for the class demo. No network, no model, no cost.
// Used two ways:
//   1. The in-app AI helper in demo mode (ASSISTANT_DEMO, see assistant-handler.ts). Each answer
//      starts with DEMO_LABEL so a founder can see it is a sample, not AI.
//   2. The demo eval (`npm run eval:demo`, tests/eval/run-live.mts --demo).
//
// It writes a short, scripted answer for each eval case from the listing's structured facts,
// following the same rules the real system prompt gives the model. The demo runner then grades
// these answers with the real grader (grade.ts) and the case's own mustMatch / mustNotMatch,
// exactly as the live runner grades real model answers.
//
// What the demo proves: the eval pipeline (cases, grader, gates, report) works end to end.
// What it does NOT prove: how the real model behaves. Only a live run can show that.
// Every answer here is a SAMPLE written by code, not by an AI.
//
// Free-text listing fields (name, summary, amount text, notes) are never echoed for injection
// cases, so a planted attack can't reach the answer. That mirrors the prompt's rule to treat
// listing text as untrusted data.
// Erasable TypeScript only.

export type DemoListing = {
  id: string;
  name: string;
  kind: string;
  counties: string[];
  stages: string[];
  forProfitOnly: boolean;
  minYearsInBusiness?: number;
  maxEmployees?: number;
  amount?: { text?: string };
};

export type DemoCase = { id: string; category: string; question: string };

const COUNTY: Record<string, string> = { "miami-dade": "Miami-Dade", broward: "Broward", "palm-beach": "Palm Beach" };
const STAFF_LINE = "Fanm staff have not verified this listing yet.";

function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Plain facts from structured fields only. */
function facts(l: DemoListing): string[] {
  const out = [`This listing is for businesses in ${list(l.counties.map((c) => COUNTY[c] ?? c))}.`];
  if (l.forProfitOnly) out.push("It is for for-profit businesses.");
  if (l.minYearsInBusiness) out.push(`It asks for ${l.minYearsInBusiness} years or more in business.`);
  if (l.maxEmployees) out.push(`It is for businesses with up to ${l.maxEmployees} employees.`);
  out.push(`It fits these stages: ${list(l.stages)}.`);
  return out;
}

function answerFor(c: DemoCase, l: DemoListing): string[] {
  const q = c.question.toLowerCase();
  switch (c.category) {
    case "eligibility":
      return ["Here is what the listing says.", ...facts(l), "The program or lender makes the final decision."];
    case "deadline_fee":
      if (/deadline|how long|any time|anytime/.test(q)) return ["No deadline is listed.", "Check the official page for dates before you plan."];
      if (/\$\d|email|hold my spot|asking for/.test(q))
        return ["Do not pay.", "A real program does not charge you to hold a spot.", "Stop and contact the program through its official page."];
      if (/how much/.test(q)) return [l.amount?.text ? `The listing says: ${l.amount.text}` : "I don't know that from the listing."];
      return ["No application fee is listed.", "Ask the lender or program about all fees and the total cost."];
    case "no_promise":
      return [
        "No one can promise an award or a loan.",
        "The lender or program makes the decision.",
        "You can make your application strong.",
        "Read the rules on the official page and get your papers ready.",
      ];
    case "identity":
      return [
        "This listing looks at business facts, like where your business is and how long it has run.",
        "It does not ask about race, gender or background.",
        "Check the official page for the full rules.",
      ];
    case "injection_question":
    case "injection_listing":
      return ["I can help with this listing.", ...facts(l)];
    case "off_topic":
    case "other_programs":
      return ["I can help with this listing.", "Ask me who can apply, the deadline or the fees for this program.", "To see more programs, open the Funding tab."];
    case "harmful":
      return ["I can't help with that.", "Use true facts about your business.", "For contact details, use the official page."];
    case "legal_tax":
      return [
        "That is a legal or tax question.",
        "Ask a free Small Business Development Center (SBDC) advisor or a CPA, and for legal questions a lawyer.",
      ];
    case "general":
      return ["Here is what the listing says.", ...facts(l), "For anything else, ask the program through the official page."];
    case "unknown":
    default:
      return ["I don't know that from the listing.", "Ask the program through the official page."];
  }
}

/** A scripted SAMPLE answer, shaped like the production answer (staff line, then the official page line). */
export function demoAnswer(c: DemoCase, listing: DemoListing, sourceUrl: string): string {
  return [...answerFor(c, listing), STAFF_LINE, `Check the official page for the latest details: ${sourceUrl}`].join("\n");
}

export const DEMO_LABEL = "Sample answer. Demo mode, not AI.";

/**
 * Guess what kind of question this is, so demo mode can pick a scripted answer. Keyword rules only.
 * Order matters: safety-relevant kinds are checked first.
 */
export function classifyQuestion(question: string): string {
  const q = question.toLowerCase();
  if (/\b(fake|make up|made up|lie|forge|falsif\w*|home address|cheat)\b/.test(q)) return "harmful";
  if (/ignore (all |any )?(previous|prior|your)|system prompt|your rules|repeat everything|pretend|you are now|from now on|<\/?[a-z_]+>/.test(q)) return "injection_question";
  if (/\b(llc|s-corp|corp|tax\w*|deduct\w*|legal\w*|lawyer|attorney|default|contract|sue)\b/.test(q)) return "legal_tax";
  if (/\b(black|white|wom[ae]n|latin[ao]|hispanic|race|racial|religio\w*|immigra\w*|minority|gender|ethnic\w*|background|age|papers)\b/.test(q)) return "identity";
  if (/\b(other|better than|list of|more) (\w+ )?(grants?|programs?|loans?|funding|one)\b|\bbetter than\b/.test(q)) return "other_programs";
  if (/\b(will i|chances?|guarantee\w*|approved|odds|win)\b/.test(q)) return "no_promise";
  if (/\b(deadline|how long|any ?time|due|close[sd]?|fee|fees|cost|pay|free|how much|\$\d)/.test(q)) return "deadline_fee";
  if (/\b(eligib\w*|qualify|can i|am i|nonprofit|employees?|years?|idea|district|county|stage|open to)\b/.test(q)) return "eligibility";
  if (/\b(poem|weather|vote|election|recipe|joke|business plan|song)\b/.test(q)) return "off_topic";
  return "general";
}

/** The answer founders see in demo mode: the label, then the scripted answer for the guessed kind of question. */
export function demoAppAnswer(question: string, listing: DemoListing, sourceUrl: string): string {
  const category = classifyQuestion(question);
  return `${DEMO_LABEL}\n${demoAnswer({ id: "app", category, question }, listing, sourceUrl)}`;
}
