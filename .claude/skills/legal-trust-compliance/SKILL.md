---
name: legal-trust-compliance
description: "Check features, prompts and copy against FANM's legal and trust rules: business criteria never race (11th Cir. Fearless Fund), FTC no-guarantee rules, not tax-deductible, sample labeling, Fanm never holds grant money, FANM name check. Use before shipping anything about money, eligibility or claims."
when_to_use: "Led by compliance-guardian; shared with product-lead, writer, content-curator, api-integration-expert, trust-and-safety, payments-membership-engineer. Roster skill S20."
---

# Legal and trust compliance

Not legal advice. Escalate open questions to a Florida attorney through the project lead. Reference: `docs/01-use-case-fanm-collective.md` §3.3, §4, §6.

## Rules and how to check them
1. **Business criteria only, never race.** Florida is in the Eleventh Circuit, where *AAER v. Fearless Fund* (2024) found a Black-women-only grant contest likely unlawful under 42 U.S.C. § 1981.
   - Check: no race field in the Matcher's input schema or the ranking features.
   - Check: every award or benefit (Fanm Fund seats, micro-grants, Cohort + Match, Founding seats) has published business criteria and is open to every eligible member.
   - Mission and marketing may center Black women founders; eligibility may not exclude others.
2. **No promised funding** (FTC: honest businesses never guarantee a grant or loan).
   - Ban "guaranteed", "you will get", "first" and "only" in funding claims.
   - The grant-writing add-on never implies an award.
3. **Never pay to apply.** The Curator flags listings with application fees, and the scam checklist links to FTC guidance.
4. **Fanm never holds grant money.** This applies to sponsor terms, UI copy and payment flows.
5. **Fanm Fund seats are purchases, not tax-deductible.** That exact message appears at checkout and on receipts.
6. **No fake proof.** Every sample person, number, quote or logo is labeled "Sample" (including the persona Nadi).
7. **The 90-day guarantee is conditional.** The condition ("if she has completed her checklist steps") stays visible wherever the guarantee appears.
8. **Privacy** (owned with the member-data-privacy skill):
   - A privacy policy in plain language.
   - Retention limits for revenue and funding packages.
   - **CAN-SPAM** for the Monday email and other marketing: identify it as an ad where required, a physical postal address, a working unsubscribe honored within 10 business days, and no deceptive subject lines.
9. **Name check.** Family Action Network Movement (FANM, Little Haiti, formerly "Fanm Ayisyen Nan Miyami") exists. Never imply affiliation. A trademark and Sunbiz check is required before launch.

## Review output
```
COMPLIANCE REVIEW: <feature>
pass | changes-required | escalate-to-lawyer
findings: <rule #> <where> <fix>
```
