// Content-policy lint for FANM copy, prompts and listings.
// Flags phrases that break FANM guardrails (docs/01 §6) and FTC guidance (see ../docs).
// It is a first pass for humans, not a substitute for compliance review or a lawyer.
export type Finding = { rule: string; match: string; why: string };

const RULES: { rule: string; re: RegExp; why: string }[] = [
  { rule: "no-guarantee", re: /\bguarantee(d|s)?\b(?![^.]*\bif\b)/i, why: "FTC: honest businesses never guarantee a grant or loan. The 90-day guarantee needs its condition (\"if…\") in the same sentence." },
  { rule: "no-superlative-claim", re: /\b(the )?(first|only|#1|number one|best)\b[^.]{0,40}\b(platform|app|hub|community|place)\b/i, why: "PRD: no \"first\" or \"only\" claims (unsubstantiated)." },
  { rule: "no-promised-funding", re: /\b(you('| a)re (approved|selected|pre-?qualified)|you will (get|receive|win)|get funded (fast|now|today)|qualify for sure)\b/i, why: "No promised funding (PRD guardrail 2; FTC grant scams)." },
  { rule: "never-pay-to-apply", re: /\b(application|processing|filing|release) fee\b/i, why: "Never pay to apply (FTC; Grants.gov). Listings with fees are excluded." },
  { rule: "not-tax-deductible", re: /\b(tax[- ]deductible|donation|donate|charitable gift)\b/i, why: "Fanm Fund seats are a purchase, not tax-deductible, and never a 'donation'." },
  { rule: "race-not-criteria", re: /\b(must|only|exclusively)\b[^.]{0,40}\b(black|african[- ]american)\b[^.]{0,30}\b(to (apply|qualify|be eligible)|eligible|applicants?)\b/i, why: "Money and scarce benefits use business criteria, never race (11th Cir. Fearless Fund, § 1981). Escalate to a lawyer." },
  { rule: "sba-startup-grant", re: /\bSBA\b[^.]{0,40}\bgrants?\b[^.]{0,40}\b(start|starting|launch|new business)/i, why: "The SBA doesn't give grants to start or expand a business. Likely a scam or an error." },
];

export function lint(text: string): Finding[] {
  const out: Finding[] = [];
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    for (const r of RULES) {
      const m = sentence.match(r.re);
      if (m) out.push({ rule: r.rule, match: m[0], why: r.why });
    }
  }
  return out;
}

/** Sample-label check: any mention of a sample persona must carry "Sample". */
export function missingSampleLabel(text: string, personas = ["Nadi"]): string[] {
  return personas.filter((p) => new RegExp(`\\b${p}\\b`).test(text) && !/\bsample\b/i.test(text));
}

// CLI: node policy-lint.mts file.md [...]
if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFileSync } = await import("node:fs");
  let bad = 0;
  for (const f of process.argv.slice(2)) {
    const t = readFileSync(f, "utf8");
    for (const x of lint(t)) { bad++; console.log(`${f}: [${x.rule}] "${x.match}": ${x.why}`); }
    for (const p of missingSampleLabel(t)) { bad++; console.log(`${f}: [sample-label] "${p}" appears without a Sample label`); }
  }
  process.exit(bad ? 1 : 0);
}
