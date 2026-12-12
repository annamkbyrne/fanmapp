---
name: product-requirements
description: "Turn the FANM Collective PRD into user stories with testable acceptance criteria, and keep pricing, quota and guardrail rules exact. Use when scoping features, writing stories or checking that work matches the PRD."
when_to_use: "Led by product-lead; shared with orchestrator, ux-designer-apple-hig, qa-engineer, compliance-guardian, payments-membership-engineer, trust-and-safety. Roster skill S2."
---

# Product requirements and acceptance criteria

Source of truth: `docs/01-use-case-fanm-collective.md` (users, features, pricing, guardrails).

## Story format
```
As a <Builder | Giver | Sponsor | Admin>, I want <capability> so that <outcome>.
Acceptance criteria (Given / When / Then), each one testable by qa-engineer.
Guardrails touched: <list from 01 §6>
Out of scope: <list>
```

## Exact rules that must never drift
- **Free:** $0. Monday email with top 3 matches, directory, new listings **7 days after** members, **3 AI questions a month**.
- **Member:** $29/month or $249/year. Full feed first, unlimited AI, live clinic, a pod, Ask board, full Library.
- **Circle:** $149/month in a 6-month cohort.
- **Grant writing add-on:** $750 standard or $1,500 complex. Never a percentage of the award. Requires a readiness score of **50+**.
- **Founding Member:** $149/year for the **first 100** members, with a 90-day plan, 3 clinics and 1 Giver package review. The guarantee is **conditional on her completing her checklist steps**.
- **Fanm Fund:** a $249 gifted seat. It's a purchase, **not tax-deductible**.
- **Sponsors:** Chapter $7,500; Cohort $15,000; Cohort + Match $25,000 (1:1 village match up to $1,000 per founder). **Fanm never holds grant money.**
- **Scorecard:** 8 questions (~2 minutes), then name, email and county. Results: score/100, Fanm Path stage, 3 fixes, plan. Results carry into onboarding.
- **Onboarding:** 5 questions (business type, stage, county, revenue, top goal) plus a magic link.
- **Fanm Path:** Idea → Launch → Loan-ready → Funded → Scale.
- **Shortlist:** Saved → Applying → Submitted → Funded / Declined.

## Guardrails (in every story that touches them)
No fake proof (samples are labeled); no promised funding; no "first", "only" or "guaranteed" claims; business criteria only, never race; never pay to apply; private by default.

## Prioritization
Launch order: Scorecard → onboarding → Feed + Monday Matches → Shortlist → Fanm Path + Library → funding assistant → Ask & Give + pods → Circles and events. "Coming after launch" items stay out of v1.
