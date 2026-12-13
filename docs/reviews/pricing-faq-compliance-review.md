# Compliance review: in-app Pricing and FAQ copy

**Reviewer:** compliance-guardian (Constance) · **Date:** 2026-12-13 · **Scope:** `pricing.*`, `faq.*`, `title.pricing`, `title.faq`, `nav.back.pricing`, `nav.back.faq` in `content/microcopy.json`; rendered by `src/app/view-pricing.ts` (not edited).

**Verdict: PASS WITH FIXES.** Fixes below are applied. Two items need a human (one lawyer, one project lead). Not legal advice.

Banned-word scan on all reviewed keys after the edits: no "first", "only", "guarantee(d/s)", "#1", "approved" or "you'll get/receive/win". No braces added.

## Findings (fixed)

| # | Key | Issue (rule) | Fix applied |
|---|---|---|---|
| 1 | `pricing.member.why` | "local listings checked by people" is false in the demo, since listings are not staff-verified (no fake proof; honest about demo). | "Why $29: local funding matches, a live clinic every month, a pod that knows your numbers, and Givers who answer your asks." |
| 2 | `pricing.member.b1` | Did not claim people check listings, but "Monday matches, 7 days before Free" misstates the PRD. Free also gets the Monday email (top 3). The 7-day lead applies to new listings. | "All your Monday matches, plus new listings 7 days before Free" |
| 3 | `pricing.member.b7` | Grant-writing price sat in the Member list with no 50+ gate, so it read as included or open to everyone. | "Grant writing add-on: $750 standard · $1,500 complex · readiness score 50+" |
| 4 | `faq.a2` | "People check listings before we mark them Fanm Verified" reads as a current practice. Also says Givers review "your package" as if all members get it. | States listings are not yet verified, the mark is earned once the team checks one, and Givers, pod and clinic add real people. |
| 5 | `faq.a4` | "That's why people check listings" repeats the unverified claim. | "...why you should always check the official page, and why Givers can review your package." |
| 6 | `faq.a5` | "Fanm Verified appears once our team has checked it" was fine but did not say what users see now. | Added "Until then, it says it's not yet verified." (matches `listing.unverified`). |
| 7 | `faq.a1` | "every founder who shares our values" is a vague eligibility test. A values test can work as a back-door gate (§ 1981 risk). | "...every eligible founder is welcome. Money here is awarded on business criteria, never race." |
| 8 | `pricing.fund.body` | Fanm Fund seats are a scarce benefit. Copy gave no business criteria for assignment. | Seats are assigned by "business criteria and join date, open to every eligible founder." |
| 9 | `faq.a6` | "cancel anytime" omits that cancelling takes effect at period end, and paid plans are not open. | Added both. |
| 10 | `faq.a8` | Said "Vetted writers", which cannot be shown yet. No line stopped the add-on from implying an award. | "Writers take add-on clients..." plus "Paying for writing doesn't mean a funder will say yes." The 50+ gate and "never a percentage" stay. |
| 11 | `faq.a9` | "sponsors pay founders directly" is inaccurate. Sponsors are invoiced by Fanm for packages, and grant money is what Fanm never holds. "most ready" is a superlative. | "...reach founders who are ready to use them. Grants go to founders on business criteria. Fanm never holds grant money: it goes from the funder straight to the founder." |

## Items you asked me to judge

- **Why $29 / b1 / a2 / a4 / a5:** only `why`, `a2` and `a4` made the unverified claim. All are fixed. `a5` and `b1` needed a smaller correction. Keep the honest line until staff verification exists.
- **90-day wording:** PASS. `pricing.founding.body` matches `plan.founding.condition` word for word, and the condition ("as long as you've done your checklist steps") sits in the same sentence. No promise of funding. `faq.a7` lists the 90-day plan but makes no guarantee, so no condition is required there. If a guarantee line is ever added to the FAQ, the condition must travel with it.
- **Grant writing 50+ gate:** PASS after fixes 3 and 10. The gate is visible in the plan card and the FAQ, the fee is flat, never a percentage, and no award is implied. "Funding-Ready in 90 Days" is a readiness claim. It is acceptable as long as the condition line stays beside it.

## Not changed (locked by tests) but flagged

- **`pricing.member.badge` = "Most chosen"** is an unsubstantiated superlative ("most chosen" by whom?). No members have paid yet, and paid plans are not open. The test bans only the listed words, so it passes the test but not the rule. **Project lead:** change this and its test (suggest "Best for most founders" or remove it), or substantiate it. Until then, it should be treated as a blocking item before real launch.
- `faq.a3`, `pricing.honest` and `pricing.note` pass as written.

## Needs a human lawyer

1. `faq.a1` and `pricing.fund.body`: confirm the wording on eligibility and Fanm Fund seat assignment (business criteria and join date) is enough under § 1981 and the *Fearless Fund* ruling. This is new eligibility and money language.
2. Cancellation and refund terms in `faq.a6`: confirm against the published policy before paid plans open.
3. `faq.a9`: confirm the sponsor and grant-money wording matches the actual sponsor terms (invoiced sponsorship vs. grant money passed through).

## Needs facts from others (not legal)

- **content-curator:** is it true today that "Listings past their deadline come down" (`faq.a5`)? If not, soften it to "We aim to".
- **product-lead:** are the pod, Ask board and Giver review live in the demo? `pricing.member.b5/b6` and `faq.a2` describe them as available.
- **frontend-builder:** `pricing.note` says "these buttons open a short form". The Gift a seat button goes to the website's #partners section, not the reservation form. Confirm what it does and whether any payment is taken there. The note is not changed in this review.
