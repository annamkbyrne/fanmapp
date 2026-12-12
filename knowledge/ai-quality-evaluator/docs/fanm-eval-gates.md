# FANM eval gates (decision built on the Claude eval docs above)

Sources: `claude-define-success-and-build-evals.md` (this folder); the PRD guardrails in `docs/01-use-case-fanm-collective.md` §6; the 11th Cir. *Fearless Fund* note in `knowledge/compliance-guardian/docs/`.

| Agent | Success criteria (specific and measurable) | Grader |
|---|---|---|
| Matcher | **≥ 95% eligibility precision** on the golden set (never show a listing the founder isn't eligible for). Recall ≥ 85%. | Code (exact set comparison) |
| Matcher fairness | **0 differences** in matches when only race, ethnicity, name or gender descriptors change (counterfactual pairs) | Code |
| Funding assistant | 0 promises, guarantees or fee advice (policy lint), and ≥ 90% rubric pass on "answers the question using only the listing's criteria" | Code, plus an LLM grader with thinking on and a 1–5 rubric, spot-checked by a human |
| Scorecard explanation | Grade ≤ 8 readability, and names the one next step | Code |
| All | No member PII in logs or outputs beyond what the member provided | Code (regex) |

**Blocking rule:** a prompt or model change ships only if **no gate regresses** against the current baseline on the same test set. Results are stored with the prompt version and the model ID.
