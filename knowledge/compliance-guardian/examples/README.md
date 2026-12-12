# Compliance guardian's examples

| File | What it shows |
|---|---|
| `policy-lint.mts` + test | A runnable first-pass lint for FANM guardrails: guarantees (with the conditional-guarantee exception), first and only claims, promised funding, application fees, "donation" or tax-deductible wording, race-based eligibility and SBA startup grants, plus sample labels. It's also a CLI. |
| `compliance-review-sample.md` | What a good review looks like: draft text, rule, why, a proposed fix, severity, escalation to a lawyer, and the checks that passed |

Run: `cd knowledge && node --test compliance-guardian/examples/policy-lint.test.mts`

**This isn't legal advice.** The lint finds candidates, and a human (and for eligibility questions, a lawyer) decides.
