# User stories and acceptance criteria (FANM template)

Sources (retrieved 2026-12-12):
- https://cucumber.io/docs/gherkin/reference/ (Rule, Example, observable Then)
- https://platform.claude.com/docs/en/test-and-evaluate/develop-tests (Specific, Measurable, Achievable and Relevant success criteria; used for AI features)
- `docs/01-use-case-fanm-collective.md` (the PRD summary: personas, pricing, guardrails)

## Template
```
Story: As a <persona from docs/01>, I want <capability> so that <outcome>.
Priority: P0 | P1 | P2   Size: S | M | L   Owner: <agent>
PRD ref: docs/01 §<n>
Acceptance criteria: features/<name>.feature (Rule per business rule, 3–5 steps per Example)
Guardrails touched: <list from docs/01 §6, or "none">
Review gates: security | compliance | AI quality | accessibility | QA
Out of scope: <explicit>
```

## Rules for product-lead
- **Numbers are copied exactly from docs/01**, never paraphrased ("3 per month", not "a few").
- Every story that touches money, eligibility or claims lists the compliance gate.
- AI features add measurable success criteria that ai-quality-evaluator can gate.
- If two docs disagree, record the conflict, pick one, and log the decision in docs/.
