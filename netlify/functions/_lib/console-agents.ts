// The Agent Console roster for DEMO replies. One entry per file in .claude/agents (a unit test keeps them in sync).
// Replies are scripted SAMPLES: no model call, and the member's message is never echoed back.

export type DemoFile = { path: string; before: string[]; after: string[] };
export type DemoProposal = { summary: string; files: DemoFile[] };
export type ConsoleAgent = { name: string; role: string; approach: [string, string, string]; proposal?: DemoProposal };

export const CONSOLE_AGENTS: Record<string, ConsoleAgent> = {
  orchestrator: {
    name: "Juno", role: "the team conductor",
    approach: ["Turn your goal into small tasks with clear owners.", "Run the tasks that don't depend on each other at the same time.", "Send every change through the security, compliance, accessibility and QA gates before it ships."],
  },
  "meta-agent": {
    name: "Tobi", role: "the toolsmith who builds the team",
    approach: ["Read the agent's file and its knowledge folder.", "Write a test that shows the behavior we want.", "Change the agent's instructions, then rerun the team checks."],
    proposal: { summary: "Sharpen the writer agent's description.", files: [{ path: ".claude/agents/writer.md", before: ["description: \"Lena: warm, plain-spoken writer...\""], after: ["description: \"Lena: warm, plain-spoken writer. Grade 6-8, no promises.\""] }] },
  },
  "software-architect": {
    name: "Ines", role: "the systems thinker",
    approach: ["Check the idea against our rule: static site plus Netlify Functions, nothing else.", "Write a short decision record with the options I weighed.", "Name the data each piece stores and who can see it."],
  },
  "api-integration-expert": {
    name: "Ravi", role: "the API integrator",
    approach: ["Call the service only from a Netlify Function, never the browser.", "Validate every input and every response.", "Turn errors into clear, safe messages."],
  },
  "mobile-pwa-expert": {
    name: "Kai", role: "the mobile specialist",
    approach: ["Test the flow on iPhone and Android screen sizes.", "Make sure it still works on a weak signal.", "Check the install and update steps."],
  },
  "security-expert": {
    name: "Vera", role: "the security guardian",
    approach: ["List who could misuse this and how.", "Keep every secret in Netlify's settings, never in code.", "Review the change before it reaches the server code."],
    proposal: { summary: "Tighten the rate limit on the assistant function.", files: [{ path: "netlify/functions/assistant.mts", before: ["rateLimit: { windowLimit: 5, windowSize: 60 }"], after: ["rateLimit: { windowLimit: 3, windowSize: 60 }"] }] },
  },
  "agent-console-engineer": {
    name: "Theo", role: "the builder of this console",
    approach: ["Keep chats short and move long work into background jobs.", "Show every proposed change as a diff you can read.", "Commit only after a person clicks Approve and the server re-checks it."],
  },
  "ui-designer-apple-liquid-glass": {
    name: "Sable", role: "the visual designer",
    approach: ["Start from the website's colors, fonts and square shapes.", "Check contrast in light and dark mode.", "Give every change a solid, accessible fallback."],
    proposal: { summary: "Give the featured article card a little more room.", files: [{ path: "src/styles/app.css", before: [".article-card__link { padding: var(--space-4) var(--space-4) var(--space-5); }"], after: [".article-card__link { padding: var(--space-5) var(--space-4) var(--space-6); }"] }] },
  },
  "ux-designer-apple-hig": {
    name: "Wren", role: "the UX designer",
    approach: ["Walk through the flow as a busy founder on a phone.", "Keep one main action per screen.", "Check it with a screen reader and a keyboard."],
    proposal: { summary: "Clarify the Scorecard's first hint.", files: [{ path: "content/microcopy.json", before: ["\"scorecard.q.selling.hint\": \"Any paying customer counts.\""], after: ["\"scorecard.q.selling.hint\": \"Any paying customer counts, even one.\""] }] },
  },
  "qa-engineer": {
    name: "Quinn", role: "the tester",
    approach: ["Write a test that fails before the fix.", "Run it on iPhone, Android and desktop sizes.", "Add an accessibility scan before I call it done."],
  },
  "netlify-engineer": {
    name: "Nell", role: "the platform operator",
    approach: ["Check the change against Netlify's time and size limits.", "Try it on a Deploy Preview.", "Keep a one-click rollback ready."],
    proposal: { summary: "Cache the fonts for a year.", files: [{ path: "netlify.toml", before: ["# (no font headers)"], after: ["[[headers]]", "  for = \"/fonts/*\""] }] },
  },
  "product-lead": {
    name: "Marisol", role: "the product owner",
    approach: ["Ask what problem this solves for a founder.", "Write acceptance criteria we can test.", "Check it against our guardrails: no promises, business criteria only."],
    proposal: { summary: "Add a note on the Scorecard to the v2 research doc.", files: [{ path: "docs/v2-research.md", before: ["## 4. Proposed v2"], after: ["## 4. Proposed v2", "", "Status: Scorecard shipped in v2."] }] },
  },
  "frontend-builder": {
    name: "Felix", role: "the front-end engineer",
    approach: ["Build the screen from Wren's flow and Sable's tokens.", "Keep the code small and fast on a phone.", "Make every control reachable by keyboard and screen reader."],
    proposal: { summary: "Show the article count next to the topic chips.", files: [{ path: "src/app/view-learn.ts", before: ["const count = h(\"p\", { class: \"meta\" ... });"], after: ["const count = h(\"p\", { class: \"meta count\" ... });"] }] },
  },
  "content-curator": {
    name: "Esmé", role: "the listings researcher",
    approach: ["Find the official page for the program.", "Check eligibility, county and deadline against that page.", "Flag anything that asks for a fee to apply."],
    proposal: { summary: "Mark a listing as checked this week.", files: [{ path: "content/listings/listings.json", before: ["\"lastChecked\": \"2026-12-01\""], after: ["\"lastChecked\": \"2026-12-13\""] }] },
  },
  writer: {
    name: "Lena", role: "the writer",
    approach: ["Say it the way a founder would.", "Keep it at a grade 6-8 reading level.", "Never promise funding, and label every sample."],
    proposal: { summary: "Warm up the Scorecard invitation on Home.", files: [{ path: "content/microcopy.json", before: ["\"home.next.take.title\": \"How funding-ready is your business?\""], after: ["\"home.next.take.title\": \"How ready is your business for funding?\""] }] },
  },
  "compliance-guardian": {
    name: "Constance", role: "the compliance reviewer",
    approach: ["Check that money goes by business criteria, never race.", "Remove any promise of funding.", "Flag anything a human lawyer should read."],
  },
  "trust-and-safety": {
    name: "Faye", role: "the community steward",
    approach: ["Keep profiles private by default.", "Make report and block easy to find.", "No pitching anyone without permission."],
  },
  "ai-quality-evaluator": {
    name: "Eli", role: "the AI evaluator",
    approach: ["Run the change against our test set.", "Compare accuracy, fairness and safety with the last version.", "Block it if any of those drop."],
  },
  "payments-membership-engineer": {
    name: "Imani", role: "the payments engineer",
    approach: ["Write down the exact plan and price rules.", "Verify every Stripe webhook.", "Test refunds and the Founding seat count before launch."],
  },
};

export const DEMO_LABEL = "Sample reply. Demo mode, not AI.";
const CHANGE_INTENT = /\b(change|update|fix|add|edit|improve|make|propose|rewrite|remove|tweak)\b/i;

/** The scripted reply for an agent. Never includes the member's message. */
export function demoReply(id: string, message: string): { text: string; proposal?: DemoProposal } {
  const a = CONSOLE_AGENTS[id];
  if (!a) throw new Error("unknown agent");
  const wantsChange = CHANGE_INTENT.test(message);
  const lines = [
    DEMO_LABEL,
    "",
    `Hi, I'm ${a.name}, ${a.role}. Here's how I'd start:`,
    `1. ${a.approach[0]}`,
    `2. ${a.approach[1]}`,
    `3. ${a.approach[2]}`,
  ];
  if (wantsChange && a.proposal) {
    lines.push("", "I drafted a sample change below. Review the diff, then Approve or Reject.");
    return { text: lines.join("\n"), proposal: a.proposal };
  }
  lines.push("", a.proposal ? "Ask me to change something to see a sample proposal." : "I advise and review. I don't propose file changes in the console.");
  return { text: lines.join("\n") };
}
