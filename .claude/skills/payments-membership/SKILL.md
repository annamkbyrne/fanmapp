---
name: payments-membership
description: "Own FANM money and access rules end to end: Stripe Checkout and subscriptions, plan entitlements, Founding Member 100-seat cap, Fanm Fund gift seats and waitlist, grant-writing 50+ gate, conditional 90-day guarantee, refunds, sponsor invoices. Use for any pricing or access logic."
when_to_use: "Led by payments-membership-engineer; shared with api-integration-expert, product-lead, security-expert, compliance-guardian, qa-engineer. Roster skill S28."
---

# Payments, subscriptions and membership entitlements

## Plans (from the PRD; product-lead owns changes)
| Plan | Price | Entitlements |
|---|---|---|
| Free | $0 | Monday email (top 3), directory, listings 7 days after Members, **3 AI questions a month** |
| Member | $29/month or $249/year | Full feed first, unlimited AI, live clinic, pod, Ask board, full Library |
| Circle | $149/month, 6-month cohort | Member entitlements + Circle |
| Founding Member | $149/year, **first 100 only** | Member entitlements + 90-day plan, 3 clinics, 1 Giver package review, conditional guarantee |
| Grant writing add-on | $750 / $1,500 one-time | **Requires a readiness score of 50+.** Never a percentage of the award, never an implied award |
| Fanm Fund seat | $249 gift | Buys a Member year for a waitlisted founder. **Not tax-deductible** |
| Sponsor | $7,500 / $15,000 / $25,000 | Invoiced. **Fanm never holds grant money** |

## Implementation
- **One entitlements function** (`_lib/entitlements.ts`): `can(member, feature)` is the only gate the UI and APIs use. Never gate by checking the plan name in scattered places.
- Stripe Checkout Sessions are created server-side with price IDs from config. The Customer Portal handles plan changes and cancellations.
- **Webhooks are the source of truth** for plan state: verify signatures, keep handlers idempotent, store the plan, period end and status in the member DB.
- **Founding seat cap:** an atomic counter (DB transaction, or a Blobs strong-consistency compare-and-set). Reserve a seat at Checkout, release it if the session expires, and hard-stop at 100.
- **Fanm Fund:** the buyer pays → a seat enters the pool → it's assigned to the next eligible founder on the waitlist by **business criteria and join date, never race** → both are notified. Show "not tax-deductible" at checkout and on the receipt.
- **90-day guarantee:** track checklist completion. If it's complete and the package isn't ready at day 90, extend service at no charge. Never promise funding.
- **Refunds and cancellations:** as in the published policy. Cancellation takes effect at the end of the period. Log every refund.
- **AI quota:** `quota/{memberId}/{yyyy-mm}`, checked through the entitlements function.

## Reviews
compliance-guardian reviews pricing copy, guarantee wording and Fanm Fund flows. security-expert reviews webhook handling.
