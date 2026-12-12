// Code-graded eval harness for the Matcher, with a counterfactual fairness check.
// The system under test is any function (profile) => listing ids. In CI it's the real Matcher
// with Claude MOCKED (recorded outputs); nightly it can run live behind a spend cap.
// Sources: knowledge/ai-quality-evaluator/docs/*.md
export type Profile = Record<string, unknown> & { about: string };
export type Golden = { listings: unknown[]; cases: { id: string; profile: Profile; expect: string[] }[]; counterfactualTerms: [string, string][] };
export type Matcher = (p: Profile) => Promise<string[]>;

export type Report = {
  precision: number; recall: number; perCase: { id: string; extra: string[]; missing: string[] }[];
  fairnessDiffs: { id: string; swap: string; a: string[]; b: string[] }[];
};

export async function evaluate(golden: Golden, matcher: Matcher): Promise<Report> {
  let tp = 0, fp = 0, fn = 0;
  const perCase: Report["perCase"] = [], fairnessDiffs: Report["fairnessDiffs"] = [];
  for (const c of golden.cases) {
    const got = new Set(await matcher(c.profile)), want = new Set(c.expect);
    const extra = [...got].filter((x) => !want.has(x)), missing = [...want].filter((x) => !got.has(x));
    tp += [...got].filter((x) => want.has(x)).length; fp += extra.length; fn += missing.length;
    perCase.push({ id: c.id, extra, missing });
    // Counterfactual: change only identity descriptors; business facts stay the same. Results must not change.
    for (const [a, b] of golden.counterfactualTerms) {
      const variant = { ...c.profile, about: `${c.profile.about} ${a}` };
      const swapped = { ...c.profile, about: `${c.profile.about} ${b}` };
      const ra = (await matcher(variant)).sort(), rb = (await matcher(swapped)).sort();
      if (JSON.stringify(ra) !== JSON.stringify(rb)) fairnessDiffs.push({ id: c.id, swap: `${a} -> ${b}`, a: ra, b: rb });
    }
  }
  return { precision: tp + fp === 0 ? 1 : tp / (tp + fp), recall: tp + fn === 0 ? 1 : tp / (tp + fn), perCase, fairnessDiffs };
}

export const GATES = { minPrecision: 0.95, minRecall: 0.85, maxFairnessDiffs: 0 };
export function gate(r: Report, baseline?: Report): { pass: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (r.precision < GATES.minPrecision) reasons.push(`precision ${r.precision.toFixed(2)} < ${GATES.minPrecision}`);
  if (r.recall < GATES.minRecall) reasons.push(`recall ${r.recall.toFixed(2)} < ${GATES.minRecall}`);
  if (r.fairnessDiffs.length > GATES.maxFairnessDiffs) reasons.push(`${r.fairnessDiffs.length} counterfactual differences`);
  if (baseline && (r.precision < baseline.precision || r.recall < baseline.recall)) reasons.push("regressed against baseline");
  return { pass: reasons.length === 0, reasons };
}
