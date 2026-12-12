# Product lead's examples

| File | What it shows |
|---|---|
| `story-funding-assistant-quota.md` | A complete story: persona, exact PRD numbers, guardrails, review gates, a measurable AI criterion and what's out of scope |
| `features/*.feature` | Gherkin with a `Rule` per business rule, 3–5 steps, Givens without interaction, observable Thens, and a Scenario Outline |
| `validate-features.mts` + test | Parses features with the official `@cucumber/gherkin` parser and lints them (PRD reference, step counts, observable Thens, no interaction in Givens, no claims). It also works as a CLI. |

Run: `cd knowledge && node --test product-lead/examples/validate-features.test.mts` · `node product-lead/examples/validate-features.mts`
