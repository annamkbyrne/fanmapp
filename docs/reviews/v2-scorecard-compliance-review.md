# Compliance review: Funding-Ready Scorecard and "This week" home (v2)

**Reviewer:** compliance-guardian (Constance) · **Date:** 2026-12-13 · **Verdict:** PASS WITH FIXES · **Lawyer needed:** no for this copy. See "Needs a human" for one routine item.

Reviewed: every `scorecard.*`, `home.next.*`, `home.deadline.*`, `home.weekOf`, `home.title`, `me.help.scorecard.*`, `me.help.website` and `me.data.body` key in `content/microcopy.json`, plus the scoring logic in `src/app/scorecard.ts`. I also read `src/app/view-home.ts` to see where the strings appear.

Method limit: I had no shell, so I could not run `npm test` or a JSON parser. Each edit replaced text inside an existing string value only, and I re-read the edited lines. Please run the JSON and unit tests before merge.

## Rule checks

| Rule | Result |
|---|---|
| No promised funding | Pass after fixes. Result explainer says "not a promise of funding". Loan-ready body now says Fanm can't promise a loan. |
| No "guaranteed", "first", "only", "#1" | Pass. None in scope. |
| Business criteria only, never race or a personal trait | Pass. All 8 questions are business facts (selling, state registration, EIN, bank account, books, pricing, description, documents). `scorecard.ts` has no demographic field. |
| Reads like a credit score or lender decision | Pass after fix 2. The result now says it is also "not a lender's decision". |
| "Loan-ready" not misleading | Pass with fixes 1 and 3, plus one code item below. |
| Privacy wording accurate | Pass after fix 8. Scorecard is stored only under `SCORECARD_KEY` in localStorage. There is no Scorecard code in `netlify/` and no `fetch` in the Scorecard, home or me views. |
| Samples labeled | Not applicable. No sample people, numbers or quotes in scope. |
| Never pay to apply / scam signs | Pass. EIN fix tells founders EIN is free. |
| Plain grade 6-8 | Pass. Short sentences kept. SBDC is now spelled out. |

## Changes made (`content/microcopy.json` only)

| # | Key | Problem | Fix | Severity |
|---|---|---|---|---|
| 1 | `scorecard.stage.loanReady.body` | "Your basics are in place" is a flat claim. A founder can reach Loan-ready without an EIN or documents (see code item). "SBDC" not spelled out. | "Your answers show you're close to ready for a lender's questions. A free Small Business Development Center (SBDC) advisor can help you build a loan package. A lender makes its own choice, and Fanm can't promise a loan." | Changes required |
| 2 | `scorecard.result.explainer` | Said "not a credit score" but did not rule out a lender decision. | Now "not a credit score, not a lender's decision and not a promise of funding." | Changes required |
| 3 | `home.next.scored` | On Home, "Loan-ready" showed with no context and no disclaimer, so it could read as a status or approval. | "Your score {score}/100 · Fanm Path: {stage} · Next step". It labels the stage as Fanm's own path and shows the scale. | Changes required |
| 4 | `scorecard.result.funding` | "See funding that fits" asserts a fit. The app's other copy says "may fit" and "Looks like a fit". | "See funding that may fit" | Advisory |
| 5 | `scorecard.q.ein.fix` | "Never pay a website for it" is an absolute. | "You don't need to pay a website for it." | Advisory |
| 6 | `scorecard.q.books.fix` | "Lenders ask for clean books" is an unsupported generalization. | "Lenders often ask..." | Advisory |
| 7 | `scorecard.q.documents.hint` | "Most applications ask for them" is an unsubstantiated count. | "Many applications ask for them." | Advisory |
| 8 | `me.data.body` | "Fanm doesn't save your question or your business answers ... we send them" was ambiguous. A reader could think Scorecard answers go to Anthropic. They don't. | States that Scorecard answers never go to the AI helper, and that the question and business answers go to Anthropic and aren't saved by Fanm. This matches `assistant.privacy`. | Changes required |

Passed unchanged: `home.title`, `home.weekOf`, `home.deadline.*`, `me.help.scorecard.*`, `me.help.website`, all other `scorecard.q.*` text, hints and answers, `scorecard.stage.idea*`, `scorecard.stage.launch*`, `scorecard.intro`, `home.next.take.*`, `home.next.see`, `scorecard.result.website` ("5 Fanm Path stages" matches the PRD).

## Needs a fix outside my files

1. **`src/app/scorecard.ts` (Loan-ready logic).** Stage is Loan-ready when she is selling for a year or more and scores 75+. She can score 80 with "No" to EIN and documents (selling 15 + registered 15 + bank 15 + books 15 + pricing 10 + description 10). That is a "Loan-ready" label with no EIN and no tax documents. I softened the copy, but the logic should also require EIN, bank account and documents to be at least "partly". Owner: product-lead decides, frontend-builder implements, ai-quality-evaluator adds a test.
2. **`me.delete.body`** (not in my scope): lists "your answers, your shortlist and your install reminder" but not the Scorecard. `store.ts` does remove it. Add "your Scorecard" so the privacy copy stays accurate.
3. **"3 things to work on"** (`scorecard.intro`, `home.next.take.body`): a founder with all "Yes" answers gets none (`scorecard.result.noFixes` covers it). Not a compliance risk. Consider "up to 3 things" at the next copy pass.

## Needs a human

- **Name for the stage:** "Loan-ready" is a PRD term (Fanm Path stage 3). With the disclaimers above I see no legal block. If a Florida attorney reviews launch copy anyway, ask them to glance at this label and the "not a lender's decision" line. Routine, not blocking.

## Notes

- Privacy claim checked against code, not just copy: Scorecard answers and date live in localStorage only. The assistant function does not read them.
- The linked articles in `content/guides/` passed review in `docs/reviews/v2-resources-compliance-review.md`.
