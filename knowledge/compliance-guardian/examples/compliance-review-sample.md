# Compliance review: "Founding Member" pricing page, draft 2 (worked example)

**Reviewer:** compliance-guardian · **Date:** 2026-12-12 · **Verdict:** ❌ Changes required (3 blocking, 1 advisory) · **Lawyer needed:** yes, for item 3

| # | Draft text | Rule | Why | Fix (proposed) | Severity |
|---|---|---|---|---|---|
| 1 | "Join the **only** funding hub built for South Florida's Black women founders." | No "first" or "only" claims (PRD §6.2; FTC substantiation) | Unsubstantiated superlative | "A funding and growth hub built for Black women founders in South Florida." | Blocking |
| 2 | "Founding Members **get funded faster**." | No promised funding (FTC grant-scam guidance) | Implies an outcome we can't promise | "Founding Members get unlimited funding-assistant help and early access to new listings." | Blocking |
| 3 | "Founding seats reserved for Black women-owned businesses." | Business criteria, never race (11th Cir. *Fearless Fund*, § 1981) | Race used as an eligibility gate for a scarce benefit | "Founding seats: the first 100 members to join, open to every eligible member." **Escalate:** the lawyer confirms the seat terms. | Blocking |
| 4 | "Testimonial: 'I found $20K in a week!' (Nadi)" | Labeled samples (PRD §6.1; FTC 16 CFR 465) | Nadi is a sample persona, so an unlabeled quote is a fake testimonial | Add a visible **Sample** label, or replace it with a real, consented, typical quote | Advisory → blocking at launch |

**Checks passed:** price matches docs/01 ($149/yr, first 100); no "donation" wording; the refund path is described; the 90-day guarantee shows its condition.

**Automated pass:** `node compliance-guardian/examples/policy-lint.mts draft.md` flagged items 1–4. A human reviewed each finding (the lint is a first pass, not the decision).
