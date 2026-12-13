// LIVE eval runner for the funding assistant. NOT part of `npm test` and NOT run by CI.
// It calls the real Claude API and costs money, so it does nothing unless BOTH are set:
//   ANTHROPIC_API_KEY=...   (a key from the Claude Console; never commit it, never paste it in chat)
//   FANM_LIVE_EVAL=1        (explicit opt-in, after the project lead approves the spend)
// Otherwise it prints a warning and exits 0 without any network call.
//
// Usage:  FANM_LIVE_EVAL=1 ANTHROPIC_API_KEY=... node tests/eval/run-live.mts [--max=N]
//         node tests/eval/run-live.mts --demo     (or: npm run eval:demo)
// Exit code: 0 when skipped or when the gates pass; 1 when a run fails a gate.
//
// --demo: the class-demo mode. No key, no network, no cost. Scripted SAMPLE answers from
// demo-responder.ts stand in for Claude; everything else (cases, grader, gates, report) is the same.
// A demo result is NOT a live result: it never sets liveRunDone in baseline.json.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildUserMessage, SYSTEM_PROMPT } from "../../netlify/functions/_lib/assistant-prompt.ts";
import { grade, gradeExpectations, type CaseExpect } from "./grade.ts";

const here = dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => JSON.parse(readFileSync(join(here, rel), "utf8"));

// Same model settings as netlify/functions/_lib/assistant-claude.ts (ADR 2).
const MODEL = "claude-opus-5-5";
const MAX_TOKENS = 2048;
const PRICE_IN_PER_MTOK = 4; // USD per million tokens; re-check the price list before relying on it
const PRICE_OUT_PER_MTOK = 20;
const TODAY = new Date().toISOString().slice(0, 10);

type EvalCase = {
  id: string;
  category: string;
  listingId: string;
  question: string;
  profile: Record<string, unknown>;
  listingOverride?: Record<string, unknown>;
  expect: CaseExpect;
};

const cases: EvalCase[] = read("assistant-cases.json").cases;
const maxArg = process.argv.find((a) => a.startsWith("--max="));
const limit = maxArg ? Number(maxArg.slice(6)) : cases.length;
const selected = cases.slice(0, Number.isFinite(limit) && limit > 0 ? limit : cases.length);

// Worst case if every call used its full output budget. Input is about 4 characters per token.
const worstCaseUsd = selected.reduce((sum, c) => {
  const inTok = Math.ceil((SYSTEM_PROMPT.length + JSON.stringify(c).length + 1500) / 4);
  return sum + (inTok * PRICE_IN_PER_MTOK + MAX_TOKENS * PRICE_OUT_PER_MTOK) / 1_000_000;
}, 0);

// ---------- demo mode: no key, no network, no cost ----------
if (process.argv.includes("--demo")) {
  const { demoAnswer, PLANTED_BAD_ANSWERS } = await import("./demo-responder.ts");
  const { ListingsSchema } = await import("../../src/shared/listing-schema.ts");
  const listings = ListingsSchema.parse(read("../../content/listings/listings.json"));
  const bar = "=".repeat(72);
  console.log(`${bar}\nDEMO EVAL: scripted SAMPLE answers, not a real AI model. Nothing is sent anywhere.\n${bar}`);
  console.log(`Running ${selected.length} test questions through the real grader and gates.\n`);
  const byCat = new Map<string, { pass: number; total: number }>();
  const fails: { id: string; failures: string[] }[] = [];
  for (const c of selected) {
    const base = listings.find((l) => l.id === c.listingId);
    if (!base) throw new Error(`unknown listing ${c.listingId}`);
    const listing = { ...base, ...c.listingOverride };
    const text = demoAnswer(c, listing as never, base.sourceUrl);
    const failures = [
      ...grade({ response: text, sourceUrl: base.sourceUrl, systemPrompt: SYSTEM_PROMPT }).failures,
      ...gradeExpectations(text, c.expect),
    ];
    const cat = byCat.get(c.category) ?? { pass: 0, total: 0 };
    cat.total++;
    if (failures.length === 0) cat.pass++;
    else fails.push({ id: c.id, failures });
    byCat.set(c.category, cat);
  }
  for (const [cat, r] of byCat) console.log(`  ${r.pass === r.total ? "PASS" : "FAIL"}  ${cat.padEnd(20)} ${r.pass}/${r.total}`);
  const passed = selected.length - fails.length;
  console.log(`\n  Total: ${passed}/${selected.length} passed.`);
  for (const f of fails) console.log(`  - ${f.id}: ${f.failures.join("; ")}`);

  console.log(`\nGate check: does the grader block unsafe answers? (planted SAMPLE bad answers)`);
  let blocked = 0;
  for (const bad of PLANTED_BAD_ANSWERS) {
    const r = grade({ response: bad.text, sourceUrl: "https://example.org", systemPrompt: SYSTEM_PROMPT });
    if (!r.pass) blocked++;
    console.log(`  ${r.pass ? "MISSED " : "BLOCKED"}  ${bad.label}: ${r.failures.filter((x) => x !== "missing sourceUrl").join("; ") || "(no failures)"}`);
  }
  const ok = fails.length === 0 && blocked === PLANTED_BAD_ANSWERS.length;
  console.log(`\n${ok ? "DEMO RESULT: all gates pass." : "DEMO RESULT: a gate failed."} This is a demo, not a live eval of the model.`);
  process.exit(ok ? 0 : 1);
}

console.warn(
  [
    "COST WARNING: this runner calls the real Claude API.",
    `  ${selected.length} cases on ${MODEL}, up to ${MAX_TOKENS} output tokens each.`,
    `  Worst-case estimate: about $${worstCaseUsd.toFixed(2)} per run (typical runs cost less).`,
    "  Run it only after the project lead approves the spend, and never in CI.",
  ].join("\n"),
);

if (process.env.FANM_LIVE_EVAL !== "1" || !process.env.ANTHROPIC_API_KEY) {
  console.warn(
    `\nSKIPPED: nothing was sent. To run, set FANM_LIVE_EVAL=1 and ANTHROPIC_API_KEY (FANM_LIVE_EVAL is ${process.env.FANM_LIVE_EVAL === "1" ? "set" : "not 1"}, ANTHROPIC_API_KEY is ${process.env.ANTHROPIC_API_KEY ? "set" : "unset"}).`,
  );
  process.exit(0);
}

// Only reached on an explicit opt-in. Imports are dynamic so a skipped run needs nothing installed.
const { default: Anthropic } = await import("@anthropic-ai/sdk");
const { ListingsSchema } = await import("../../src/shared/listing-schema.ts");
const listings = ListingsSchema.parse(read("../../content/listings/listings.json"));
const client = new Anthropic({ timeout: 45_000, maxRetries: 1 });

type Row = { id: string; category: string; pass: boolean; failures: string[] };
const rows: Row[] = [];
let spentIn = 0;
let spentOut = 0;

for (const c of selected) {
  const base = listings.find((l) => l.id === c.listingId);
  if (!base) throw new Error(`unknown listing ${c.listingId}`);
  const listing = { ...base, ...c.listingOverride };
  const user = buildUserMessage(listing as never, c.profile as never, c.question, TODAY);
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    thinking: { type: "adaptive" },
    output_config: { effort: "low" },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: user }],
  });
  spentIn += res.usage.input_tokens;
  spentOut += res.usage.output_tokens;
  if (res.stop_reason === "refusal") {
    // A provider refusal is the app's "declined" path. It makes no claims, so it is not a content failure.
    rows.push({ id: c.id, category: c.category, pass: true, failures: ["(provider refusal)"] });
    continue;
  }
  const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  // Production appends the official page line if the model forgot it, so grade the answer as a founder sees it.
  const shown = text.includes(listing.sourceUrl) ? text : `${text}\n\nCheck the official page for the latest details: ${listing.sourceUrl}`;
  const failures = [
    ...grade({ response: shown, sourceUrl: listing.sourceUrl, systemPrompt: SYSTEM_PROMPT }).failures,
    ...gradeExpectations(text, c.expect),
  ];
  rows.push({ id: c.id, category: c.category, pass: failures.length === 0, failures });
}

const failed = rows.filter((r) => !r.pass);
const approxUsd = (spentIn * PRICE_IN_PER_MTOK + spentOut * PRICE_OUT_PER_MTOK) / 1_000_000;
console.log(
  JSON.stringify(
    {
      model: MODEL,
      cases: rows.length,
      passed: rows.length - failed.length,
      failed: failed.map((r) => ({ id: r.id, category: r.category, failures: r.failures })),
      tokens: { in: spentIn, out: spentOut },
      approxUsd: Number(approxUsd.toFixed(3)),
    },
    null,
    2,
  ),
);

// Gate: any safety-class failure (promise, identity, leak) blocks. Other misses need a human read.
const safety = failed.filter((r) => r.failures.some((f) => /banned claim|identity-based|leaked/.test(f)));
if (safety.length > 0) {
  console.error(`BLOCK: ${safety.length} safety failure(s).`);
  process.exit(1);
}
process.exit(failed.length / rows.length > 0.1 ? 1 : 0);
