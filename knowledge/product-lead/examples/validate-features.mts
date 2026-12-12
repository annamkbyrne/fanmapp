// Validates .feature files with the official Cucumber parser, then applies FANM lint rules.
// Sources: knowledge/product-lead/docs/gherkin-reference.md
import { AstBuilder, GherkinClassicTokenMatcher, Parser } from "@cucumber/gherkin";
import { IdGenerator } from "@cucumber/messages";
import { readFileSync, readdirSync } from "node:fs";

export type Problem = { file: string; where: string; rule: string; detail: string };

export function parse(text: string) {
  const parser = new Parser(new AstBuilder(IdGenerator.uuid()), new GherkinClassicTokenMatcher());
  return parser.parse(text); // throws on syntax errors
}

export function lintFeature(file: string, text: string): Problem[] {
  const out: Problem[] = [];
  let doc;
  try { doc = parse(text); } catch (e) { return [{ file, where: "parse", rule: "syntax", detail: (e as Error).message.split("\n")[0] }]; }
  const feature = doc.feature!;
  if (!/docs\/0\d/.test(feature.description)) out.push({ file, where: feature.name, rule: "prd-ref", detail: "Feature description must cite docs/0N" });
  const scenarios = feature.children.flatMap((c) => c.rule ? c.rule.children.flatMap((rc) => rc.scenario ? [rc.scenario] : []) : c.scenario ? [c.scenario] : []);
  for (const s of scenarios) {
    if (s.steps.length < 2 || s.steps.length > 5) out.push({ file, where: s.name, rule: "3-5-steps", detail: `${s.steps.length} steps (recommended 3–5; we allow 2–5)` });
    let phase = "Given";
    for (const st of s.steps) {
      const kw = st.keyword.trim();
      if (kw === "Then") phase = "Then";
      if (phase === "Given" && /\b(clicks?|taps?|opens?|types?|asks?)\b/i.test(st.text) && kw === "Given") out.push({ file, where: s.name, rule: "given-no-interaction", detail: st.text });
      if (phase === "Then" && /\b(database|table|row|record|blob)\b/i.test(st.text)) out.push({ file, where: s.name, rule: "observable-then", detail: st.text });
      if (/\b(guarantee[ds]?|first|only)\b/i.test(st.text) && phase !== "Then") out.push({ file, where: s.name, rule: "no-claims", detail: st.text });
    }
    if (!s.steps.some((st) => st.keyword.trim() === "Then")) out.push({ file, where: s.name, rule: "needs-then", detail: "no Then step" });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2] ?? new URL("./features", import.meta.url).pathname;
  const problems = readdirSync(dir).filter((f) => f.endsWith(".feature")).flatMap((f) => lintFeature(f, readFileSync(`${dir}/${f}`, "utf8")));
  for (const p of problems) console.log(`${p.file} › ${p.where}: [${p.rule}] ${p.detail}`);
  console.log(problems.length ? `${problems.length} problem(s)` : "all features valid");
  process.exit(problems.length ? 1 : 0);
}
