# Compliance review: All programs directory (class demo)

Reviewer: Constance. Not legal advice.

**Verdict: PASS WITH FIXES.** Wording fixes are applied. The page can ship as a class demo. It cannot ship as a real launch until the "Verified" heading is earned (see Advisory 1).

## Required fixes (all applied in content/microcopy.json and content/listings/listings.json)

1. **"Checked ... by the Fanm Collective team" overstated the work.** Rule 6 and the FTC deception standard. Most listings came from search excerpts only, and `verified` is false everywhere. This also contradicted `listing.unverified` ("Not yet verified by Fanm staff") elsewhere in the app.
   - `programs.checked` is now "Last looked at {date}. Not yet verified by Fanm staff."
2. **"No application fee listed on the official site" was not accurate.** Official pages were unreadable for most listings, and the SBA loan pages' fees were not read. Loans carry lender fees.
   - `programs.fee` now says "We didn't see an application fee in the information we read. Check the official site and ask about other fees."
3. **`programs.disclaimer` said "None of them list a fee to apply."** It is now limited to "the pages we read" and says loans can have lender fees.
4. **`programs.how.1-3` and `programs.intro` claimed "We read the official page" and "A short list we've checked."** They now say "page or search results" and "Staff haven't verified these yet." The "we don't list fee programs" line became "We aim to leave out...".
   - `programs.how.title` is now "How we build this list". `programs.stats` now says "listed" and "Latest look" instead of "checked".
5. **`learn.funding.body` said "every open program."** That is a completeness claim. It now says "the open programs we've listed".
6. **Loan cards could read as free money.** The Amount row showed "Up to $50,000" with no repayment cue. Amount text on all 7 loan and microloan listings now says "Loan ... (you repay it)".
   - Kiva `costText` no longer asserts "no fees" as fact. It now says "per search excerpts" and adds "Not every loan request gets funded."
7. **"approved" wording.** SBA 7(a) and the SBA microloan provider lines now say "participating" lenders.
8. **Goldman Sachs 10,000 Small Businesses at MDC listing.** The deadline was "rolling", but the last known deadline (Oct 7, 2026) has passed. The summary now says so and points to MDC for the next class.

Checked, no change needed:
- No race or gender criteria in any listing. The FAU demographic form is for SBA reporting and does not affect eligibility.
- No "first", "only", "guaranteed" or "#1" claims. "Not guaranteed" in Kiva notes is a negation.
- The 3 sample listings are tagged "Sample", have no site link, and say "Free to apply" only as sample data. They are awarded on business plans and need.
- "Never pay to apply" and the FTC link are present. The SBA "no start-up grants" line is accurate.

## Advisory

1. **Heading "Verified programs for South Florida founders."** The project lead chose it, and the SAMPLE tag plus "Class demo heading. Staff verification isn't live yet." sit directly under the h1. That disclosure is adequate for a class demo. Before any real launch, either staff set `verified:true` on listings or the heading changes to something like "Programs for South Florida founders." Also confirm the h1 reaches screen readers with the sample note. Note `title.programs` is plain "All programs", which is good.
2. The sample grants sort first (grants first, then name), so fake listings appear above real ones. They are labeled, but consider sorting samples last (Felix or Marisol).
3. Listings with "rolling" deadlines whose real deadline is "not stated" (Palm Beach, Broward MSD) should be re-verified by staff. The Broward page dates from 2023.
4. Most listings say "Staff should re-check". Create a staff verification task and set the 30-day re-verify date.
5. Listing JSON `notes` are internal. Confirm they are never rendered.
6. I could not run `node scripts/build.mjs`. Edited strings stay within the schema limits (summary 200, amount text 120, costText 160, provider 120). Please run the build.

## For a human lawyer

- Whether a "Verified" heading with an adjacent demo disclaimer is sufficient under FTC and Florida deceptive-practice law if ever shown to the public.
- The wording of "not yet verified" tags when listing real third-party programs (names such as SBA, SCORE, Kiva and Goldman Sachs). Confirm there is no implied endorsement or affiliation.
- Whether the directory needs a general disclaimer or terms page covering reliance on listings.

HANDOFF
task: programs-directory-compliance | status: done
changed: content/microcopy.json, content/listings/listings.json, docs/reviews/programs-directory-compliance-review.md
decisions:
- PASS WITH FIXES. The lead's "Verified" heading is accepted for the class demo only, with the SAMPLE tag and demo line kept adjacent.
- Removed claims of staff and official-site checking that the data doesn't support.
- Loan amounts now say "you repay it". "approved" became "participating".
needs-from-others: qa-engineer: run `node scripts/build.mjs` and the tests. Some tests may assert the old strings, for example "Checked" or "No application fee listed on the official site".
needs-from-others: frontend-builder: consider sorting sample listings last in filterPrograms.
needs-from-others: content-curator: staff verification pass on all 15 real listings. Re-check the Goldman Sachs next-class date and the Broward MSD page.
needs-from-others: project lead: before any public launch, decide whether to drop "Verified" from the heading. Send the lawyer questions above to a Florida attorney.
risks:
- The build was not run. A schema-length violation is unlikely but unconfirmed.
- Tests or snapshots tied to the old microcopy strings may fail.
- Showing "Verified" in the heading, even labeled, is a deception risk if it ever leaves the demo context.
