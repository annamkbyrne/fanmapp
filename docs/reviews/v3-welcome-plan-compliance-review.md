# Compliance review: welcome screen and "Here's your plan" (v3)

**Reviewer:** compliance-guardian (Constance) · **Date:** 2026-12-13 · **Verdict:** PASS WITH FIXES · **Lawyer needed:** yes, for two routine items (Founding seat terms, price lock). Not legal advice.

Reviewed: all `welcome.*`, `plan.*`, `me.plan.*`, `scorecard.result.plan`, `onboarding.finish`, `onboarding.done` in `content/microcopy.json`; `src/app/plans.ts`; where strings render in `src/app/view-plan.ts` and `view-welcome.ts`. I made no edits to code or copy. I had no shell, so I did not run `npm test` or the lint script.

## Verdict on the 4 questions

**1. "Get funded. period." Needs a fix (blocking, minimum change).**
FTC test is the net impression, and FTC says honest businesses never guarantee a grant or loan. "Get funded." is an imperative, but "period." adds finality, and the button "Get funded" reads as "tap this and you get funded". The welcome screen carries no disclaimer (`plan.honest` appears only on the plan screen), so nothing offsets it. The lint rule `no-promised-funding` already treats "get funded now/today" as a flag. Use the plan doc's fallback, and change the button too (the button is the outcome claim in its most literal form).

**2. Founding Member. Pass with two fixes.**
- Condition wording is adequate: "as long as you've done your checklist steps" is a clear, same-sentence condition and does not promise funding. It is visible on the suggested card (`view-plan.ts` line 33). **Gap:** the "Compare all plans" list shows Founding's price and "A 90-day plan to a complete funding package" without the condition (rule 7: condition stays visible wherever the guarantee appears). Fix below.
- "100 spots" is a scarcity claim. It is acceptable only if true and enforced (atomic counter, hard stop at 100, per the payments skill). It is better than "first 100". Rules: no countdown or "only X left" until the counter is live. Define whether a no-payment reservation holds a seat. Founding is a scarce benefit, so seat terms must be business criteria, open to every eligible member. Escalate those terms to the lawyer (same as the worked example).
- "Locked while you stay." This is a price-lock promise with no terms: how long, and what happens if she cancels and returns. Ambiguous with an annual plan. Needs terms before Stripe; reword now.

**3. "No plan can promise funding..." and "No payment today". Pass.**
Accurate and well placed. "No payment today" is true: `RESERVE_URL` is a plain link with no member data passed, opened with `noopener`. Advisory: "you never pay to apply" is an absolute about funders. It holds for what FANM lists (Curator excludes fee listings) but can sit oddly beside the $750 grant-writing add-on. Suggested wording below.

**4. Race, tax, privacy. Pass.**
- Race: `plans.ts` uses `profile.stage` and Scorecard stage only. No race or demographic input. It only suggests a plan and does not allocate seats. The blurb states the mission ("for Black women founders"), which is allowed. Nothing in this copy says membership or Founding is limited by race. Keep it that way. Add "open to every eligible founder" once the seat terms exist.
- Tax: no Fanm Fund or "donation" wording in scope.
- Privacy: `onboarding.done` "Saved on this phone." is accurate if still localStorage-only. Reservation form is on the website, outside the app. The website form must say what emails she will get and link the privacy policy. Those emails are commercial, so CAN-SPAM applies (postal address, working unsubscribe, honored within 10 business days).

## Required fixes (exact strings)

| # | Key | Now | Replace with | Severity |
|---|---|---|---|---|
| 1 | `welcome.headline` | `Get funded.` | `Get funding-ready.` | Blocking |
| 2 | `welcome.cta` | `Get funded` | `Find my funding` | Blocking |
| 3 | `welcome.blurb` | `South Florida's funding and growth hub for Black women founders. Grants, loans and mentors, matched every Monday.` | `A funding and growth hub for Black women founders in South Florida. Grants, loans and mentors, matched every Monday.` | Advisory (reads as a "the" claim) |
| 4 | `plan.founding.sub` | `Founding rate, 100 spots. Locked while you stay.` | `Founding rate, 100 spots. Your rate stays the same each year you renew.` | Changes-required (see note) |
| 5 | Compare list, Founding item (`view-plan.ts`) | condition missing | Render `plan.founding.condition` under the Founding item in the compare list too. Code change for frontend-builder. | Changes-required |
| 6 | `plan.honest` | `No plan can promise funding. Funders make their own decisions, and you never pay to apply.` | `No plan can promise funding. Funders make their own decisions, and we only list programs that are free to apply to.` | Advisory |

Keep `welcome.headline.accent` as `period.` (it now follows "Get funding-ready."). Fix 4 note: "the same each year you renew" is only safe if the lawyer and product-lead confirm the lock terms; if not confirmed, use `Founding rate, 100 spots.` and drop the lock sentence until terms exist.

## Needs a human
- Lawyer: Founding seat terms (criteria, whether a reservation holds a seat) and the price-lock terms.
- Product-lead: confirm the lock terms in fix 4.

## Knock-on items for others
- qa-engineer: `tests/e2e/journeys.spec.ts` lines 7, 12, 24 assert the text "Get funded." and a link named "Get funded". Update to the new strings. `tests/unit/app-plans.test.ts` has no conflict.
- `public/data/microcopy.json` mirrors `content/microcopy.json`. Keep them in sync.
- writer: the plan doc (§3, §7) can record fix 1 as the decision.

## Checks passed
Prices match docs/01 ($29/mo, $249/yr, $149/yr, Circle $149/mo, 6-month cohort, by application). No "guaranteed", "first", "only" or "#1" in scope. No sample people or numbers. Circle is never suggested by `recommendPlan`.
