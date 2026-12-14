# Compliance review: Level Up, Academy, FAQ and welcome copy

**Reviewer:** Constance (compliance-guardian) · **Date:** 2026-12-14 · **Verdict: PASS WITH FIXES.** Six wording fixes are applied in `content/microcopy.json`. Four items need a lawyer or the project lead before a real launch. Not legal advice.

**Not run:** I had no shell in this review, so `npx vitest run tests/content` was NOT run. I checked by hand that no edit adds "first", "only", "guarantee", "approved" or "you will get", and that no placeholders changed. Please run the test before commit.

## Changes made

| # | Key | Rule | Problem | Fix |
|---|---|---|---|---|
| 1 | `faq.a2` | No fake proof; Academy instructors not announced | Said "Industry experts and founders who've been funded: ..." as if real people teach now | "We plan to bring in industry experts... We haven't named the instructors yet. We'll announce them before launch." Level Up live sessions now "will" happen. |
| 2 | `welcome.how.s3.body` | Same | "Academy classes from industry leaders" implies named real instructors; "get you ready" overstated | "Academy classes, your pod, the monthly clinic and a Giver review help you get ready to apply." |
| 3 | `pricing.ninety.note` | Scarcity must not mislead; no promised outcome | "early access to the 25 founding Level Up spots" reads as a held seat, but Level Up is by application | "early access to apply for the 25 founding Level Up spots ($99/mo)." |
| 4 | `faq.a9` | Same | Same problem | "early access to apply for... Level Up is by application, so a spot isn't certain." |
| 5 | `pricing.levelup.b6` | Scarcity terms must be consistent | "locked" with no condition; `pricing.intensives.note` says "locked while active" | "Founding rate: 25 spots at $99/mo, locked while active" |
| 6 | `pricing.intensives.note` | Business criteria, never race (§ 1981) | "Sponsors can fund Level Up seats" gave no allocation rule | Added: "those seats go to eligible founders on business criteria." Wording only; see Lawyer 1. |

## Checked and passed (no change)

- Prices match docs/01: Level Up $129/mo or $1,290/yr (10 months, so "two months free" is correct), $99 founding rate for 25 spots, $59 drop-in, Member $29/$249, Founding $149/yr for 100 spots.
- `faq.a3` states "money is awarded on business criteria, never race" and "every eligible founder is welcome".
- `faq.a4`, `faq.a7`: "Fanm Verified" is shown as earned later; listings stay "not yet verified". The website's "verified" is not carried over.
- `faq.a5`, `pricing.honest`, `plan.honest`: no promised funding. `faq.a11`: flat fees, never a percentage, "Paying for writing doesn't mean a funder will say yes", score 50+ kept.
- `faq.a1`: "We don't lend or grant money ourselves." `faq.a12`: "Fanm never holds grant money."
- `pricing.fund.note` still says "not tax-deductible". `pricing.note` and `plan.note.paid` still say no payment today.
- Founding 90-day wording keeps its condition ("as long as you've done your checklist steps").
- No "first", "only" or "guarantee" in new keys. `pricing.member.badge` ("Most chosen") left unchanged for the project lead.
- `pricing.intensives.d1` ("A finished grant or loan application") promises an application, not an award. Fine.
- `programs.title` ("Verified programs...") is pre-existing. It was accepted for the class demo only (see `programs-directory-compliance-review.md`). Unchanged.

## Needs a lawyer (through the project lead)

1. **Sponsor-funded Level Up seats and Level Up selection.** Level Up is "by application" and sponsors can fund seats. That is a scarce benefit with a selection step. Publish the business criteria used to pick people (stage, revenue band, readiness, county, need, date) and confirm none uses race. Same for the 25 founding spots and Fanm Fund seats. Eleventh Circuit, *Fearless Fund*.
2. **Terms for "locked" pricing.** What does "locked while active" mean if a member pauses, cancels or changes plan? Terms must be published before payment opens.
3. **Level Up refund, cancellation and the annual plan** (billing, drop-in $59 refunds). Needs the published policy.
4. **Founding scarcity counters.** "100 spots" and "25 spots" must be real hard caps, reserved atomically at checkout (payments-membership). If a cap is not enforced, the copy is misleading (FTC).

## Needs the project lead

1. **Academy claims.** `pricing.member.b6` ("all classes") and `plan.member.b2` ("every Fanm Academy class") say the classes exist. Paid plans are not open yet, which limits the risk. If no classes exist at launch, change to "classes as they're added".
2. **Level Up details to confirm.** Application criteria and whether applying is free; the month-by-month intensive schedule (Jan to Jun) is a plan, not a promise. If dates move, change the copy.
3. **"Get funded" button (`welcome.cta`) and the "Giver review" in `faq.a5`.** Pre-existing. "Get funded" can read as an outcome promise. Suggest "Get started". The Giver review is a Founding and Level Up benefit, not a Member or Free one.
4. **Announce instructors before launch**, then update `faq.a2`. Any named instructor or quote needs consent, and a Sample label if it is a demo.
5. **Website sync.** The website still says "guarantee", "first", "only" and "verified". Those should be fixed on the website too, so the two don't disagree.

## Addendum: FAQ q10 to q14 vs the policy (2026-12-14)

Checked `faq.a10`, `a11`, `a13`, `a14` against docs/01 "Level Up selection, founding rates, refunds and caps". **Verdict: PASS WITH FIXES.**

- `a10` and `a11`: match the policy (no-gap lock, 30-day lapse, personal, plan-only, upgrade rule, 100 and 25 hard caps, "Founding spots are full", no later "Founding"). No change.
- `a13`: fixed two things. (1) The 4-part eligibility list was one very long sentence; split into short sentences, numbered "One" to "Four" (not "First", which the test bans). (2) "Founders who qualify are accepted" read as a promise of a seat; now "If you qualify, you're accepted in the order you applied, while seats are open." Same policy. Eligibility is business-only and the copy says the application never asks about race, gender or age.
- `a14`: removed "because your seat was held for you", a reason the policy does not give. All refund terms (monthly, yearly 14 days, $59 at 48 hours, no refund for missed sessions) match.
- No "first", "only" or "guarantee" in these four answers. No funding or acceptance promise. No shell, so `npx vitest run tests/content` was not run; please run it before commit.
- **Lawyer (already required by the project lead, not blocking):** a human lawyer must review the eligibility, renewal and refund terms before launch and before any real payment.

## Lint note

Running `policy-lint.mts` over the new keys was not possible without a shell. A manual read found no hits for its rules (no-guarantee, superlative, promised funding, application fee, tax-deductible, race criteria).
