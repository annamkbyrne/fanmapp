# FANM membership rules: the source of truth for entitlements

Source: `docs/01-use-case-fanm-collective.md` in this repo (sections "Pricing to enforce server-side", the AI feature table and "Guardrails"), quoted as of 2026-12-12. **If this note and `docs/` ever disagree, `docs/` wins.** Tell product-lead about the difference.

## Prices (enforced server-side; Stripe Prices must match)
| Product | Price |
|---|---|
| Free | $0 |
| Member | $29/month or $249/year |
| Circle | $149/month for a 6-month cohort |
| Founding Member | $149/year, **first 100 members only** |
| Grant writing add-on | $750 / $1,500, **never a percentage of the award**. **Requires a readiness score of 50+.** |
| Fanm Fund gifted seat | $249. It's a purchase and **not** tax-deductible, and the copy must say so. |
| Sponsor tiers | $7,500 / $15,000 / $25,000 (invoiced) |

## Access rules
| Rule | Exact behavior |
|---|---|
| Funding assistant quota | **Free: 3 per month. Member: unlimited.** Enforced server-side. |
| Founding seats | **Hard cap of 100.** A seat is taken only from the verified webhook, and the check and increment are atomic. When the seats are gone, the Founding offer is hidden and Member pricing is offered. |
| Grant writing gate | The member's **readiness score (Scorecard) must be ≥ 50** to buy or start. Below 50, show the checklist steps that raise the score. |
| Scarce benefits | Fanm Fund seats, micro-grants, Cohort + Match and Founding seats are allocated on **business criteria, never race**, and stay open to every eligible member. |
| Money | **Fanm never holds grant money.** Stripe handles only memberships, seats, add-ons and sponsor invoices. |
| 90-day guarantee | "Funding-ready in 90 days" is **conditional** on finishing the checklist steps. The condition stays visible wherever the guarantee appears. Refunds go through Stripe. |
| No promises | Nothing says or implies an award, and there are no "first", "only" or "guaranteed" claims. |
