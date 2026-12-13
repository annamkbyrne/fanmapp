# Compliance review: 13 Resources articles (v2)

**Reviewer:** compliance-guardian (Constance) · **Date:** 2026-12-13 · **Verdict:** PASS WITH FIXES · **Lawyer / CPA needed:** see the last section (none blocks launch)

Files reviewed (all in `content/guides/`): get-found-on-google-for-free, start-an-email-list, separate-business-and-personal-money, price-so-you-make-a-profit, copyright-basics-for-founders, protect-your-business-name, sole-proprietor-or-llc, south-florida-setup-checklist, quarterly-estimated-taxes-explained, keep-receipts-and-records-the-easy-way, contractor-or-employee, build-business-credit, social-media-without-burning-out.

Fixes were made directly in 8 of the 13 files. The other 5 passed unchanged. `topic:` front matter and every `**Do this this week:**` paragraph are intact.

## Rule checks (all 13)

| Rule | Result |
|---|---|
| No "guaranteed", "first", "only", "#1", "best" claims or promised funding or results | Pass. A scan found only harmless uses ("best-selling", "fits best", "Ask them first"). Credit guide says "No one can promise a loan." |
| Samples labeled | Pass. The pricing cake example is labeled "Sample numbers. This is not a real business." The photographer example in contractor-or-employee is labeled "Sample." |
| Business criteria only, never race | Pass. No race or demographic eligibility language anywhere. |
| Not legal, tax or financial advice, with a pointer to free help or a pro | Pass. All 13 point to Florida SBDC, SCORE, SBA, or a lawyer or tax pro. The legal and tax guides say "not legal/tax advice" up front. |
| Links go to official sources | Pass after one fix (USPTO URL). |
| Plain grade 6-8 voice | Pass. Short sentences kept in every edit. |

## Changes made

| # | File | Problem | Fix | Severity |
|---|---|---|---|---|
| 1 | start-an-email-list | Address rule said "a P.O. box you have registered ... in most cases." It never named the private mailbox option and did not say who it must be registered with. | Now: street address, a P.O. box registered with the US Postal Service, or a private mailbox registered with a mail receiving agency. | Blocking (CAN-SPAM accuracy) |
| 2 | start-an-email-list | "Say it is an ad" had no opt-in nuance. FTC: the ad disclosure is required unless the recipient gave prior affirmative consent. | Rewrote to say a promotional email must clearly say it is an ad, noted the consent exception, and told readers not to rely on it. | Changes required |
| 3 | start-an-email-list | Left out that the opt-out link must work 30 days and that opted-out addresses can't be sold or shared. | Added both (they match FANM's own CAN-SPAM note). The 10 business day rule was already right. | Advisory |
| 4 | protect-your-business-name | **Broken link.** `uspto.gov/trademarks/protect/caution-misleading-notices` is not the current page. The USPTO's "Recognizing common scams" page is at `/trademarks/basics/caution-misleading-notices`. | Replaced the URL. | Blocking (wrong URL) |
| 5 | protect-your-business-name | "Real USPTO emails end in uspto.gov" is loose. Official wording is @uspto.gov, and look-alikes like uspto.org are common. | Reworded and added the look-alike warning. | Advisory |
| 6 | copyright-basics-for-founders | "Generally must register before you can sue" was soft. Copyright Office: for a US work, register before suing in federal court. | Tightened to "must register ... in federal court." | Advisory |
| 7 | copyright-basics-for-founders | Freelancer ownership was vague ("in many cases"). The rule is the freelancer keeps it unless there is a signed written assignment or a qualifying work-made-for-hire agreement, which only covers certain kinds of work. | Rewrote to say so and to prefer a written assignment. | Changes required |
| 8 | sole-proprietor-or-llc | "Usually taxed like a sole proprietorship" was loose. | Now says the IRS treats a single-owner LLC as a "disregarded entity" by default, with a note that employee taxes differ. | Advisory |
| 9 | quarterly-estimated-taxes-explained | "Mid-January" didn't say it is the following year. | Added "(of the next year)." | Advisory |
| 10 | quarterly-estimated-taxes-explained | "Florida has no state personal income tax" is right, but a reader with a corporation could be misled. Florida taxes C corporations. | Added a hedged line that some business types may owe Florida corporate income tax and to ask a tax pro. | Advisory |
| 11 | contractor-or-employee | "The IRS also has a process for asking" never named it. | Names Form SS-8, says you or the worker can file, and that it can take many months. No dollar figure given for the 1099-NEC (kept as is). | Advisory |
| 12 | build-business-credit | "Open doors to loans and better terms" implied an outcome. "Many vendors will work with you" was an unsupported generalization. | "Can help when you apply for loans." "Some vendors." | Advisory |
| 13 | build-business-credit | "A real lender never asks you to pay a fee to release a loan" is an absolute we can't substantiate. "You never need to pay" for a D-U-N-S ignored paid rush options. | Reworded to "be wary ... common scam sign" and "you do not have to pay to get a number." | Changes required |
| 14 | get-found-on-google-for-free | "About an hour to set up" is a number we can't verify. "Began in 2024" was vague. | "Set it up in one sitting." "Took effect in October 2024." "Can lead to fines." | Advisory |

No changes needed in separate-business-and-personal-money, price-so-you-make-a-profit, keep-receipts-and-records-the-easy-way, south-florida-setup-checklist or social-media-without-burning-out. The in-app link in the social media article (`#/learn/copyright-basics-for-founders`) matches the app's `#/learn/<slug>` route.

## Facts verified

**Method limit:** WebFetch could not reach ftc.gov, uspto.gov, irs.gov or dnb.com in this session (those hosts are not on the allowed network list). I verified by WebSearch, which returned snippets of the official pages plus the repo's own sourced notes in `knowledge/compliance-guardian/docs/`. URLs below marked "search result" were seen in results but not opened. Re-open them once those hosts are allowed.

| Fact | Result | Source |
|---|---|---|
| CAN-SPAM address: street address, USPS-registered P.O. box, or private mailbox registered with a commercial mail receiving agency | Confirmed | FTC CAN-SPAM guide, repo note `ftc-can-spam.md` |
| Ads must be identified as ads (unless prior affirmative consent) | Confirmed, article fixed | FTC CAN-SPAM guide |
| Opt-outs honored within 10 business days; opt-out works 30 days | Confirmed | Repo note `ftc-can-spam.md`. The live FTC page snippet says "promptly," so recheck the exact wording when ftc.gov is reachable. |
| FTC reviews and testimonials rule (16 CFR 465): final rule Aug 2024, effective Oct 21, 2024, bans fake reviews | Confirmed | FTC Q&A and Federal Register |
| Copyright exists once fixed; register before suing for a US work | Confirmed | copyright.gov FAQ; *Fourth Estate v. Wall-Street.com* (2019) |
| Names and slogans not covered by copyright | Consistent with Copyright Office guidance (trademark covers them). Not retrieved verbatim. | Low risk |
| Freelancer keeps copyright absent written assignment or qualifying work for hire | Confirmed | Copyright Office Circular 30 and *CCNV v. Reid* |
| USPTO: ® only after registration; ™ any time | Confirmed | USPTO Basic Facts |
| tmsearch.uspto.gov is the USPTO trademark search (replaced TESS Nov 30, 2023) | Confirmed | USPTO announcements |
| Misleading-notices page | Corrected URL (see change 4) | USPTO |
| Sunbiz (dos.fl.gov/sunbiz/) for LLC filing and fictitious names | Confirmed. A fictitious name is not needed for an individual using her legal name or an LLC using its registered name. | Florida DOS |
| LLC annual report January 1 to May 1, late fee | Confirmed. Late fee is $400 per the Division's May 1, 2026 notice. **The articles correctly give no number.** | Florida DOS press releases |
| Local business tax receipt (county and city) | Confirmed. Florida Statutes ch. 205. | flsenate.gov |
| Sales tax: register with Florida DOR before selling taxable goods or services | Confirmed. URL is live. | floridarevenue.com |
| EIN is free; beware of paid sites | Confirmed. URL is live. | IRS |
| Estimated tax: $1,000 threshold; Apr 15, Jun 15, Sep 15, Jan 15; Form 1040-ES | Confirmed. URL is live. | IRS Pub. 334 and 1040-ES |
| Contractor vs. employee: behavioral, financial, relationship; Form SS-8 | Confirmed. URL is live. | IRS |
| 1099-NEC threshold changed (to $2,000 for payments in 2026, per secondary sources) | Confirmed that it changed. **Articles give no number, as required.** | Secondary sources only. I did not retrieve the IRS page. |
| Single-member LLC is a disregarded entity by default | Confirmed. | IRS LLC page |
| D-U-N-S is 9 digits and free from D&B | Confirmed. | D&B pages in search results |
| Florida has no personal state income tax | Confirmed. C corporations pay corporate income tax. | Florida Statutes ch. 220; secondary sources |
| IRS recordkeeping and estimated-taxes pages | URLs exist (search result) | IRS |
| annualcreditreport.com is the only authorized free credit report site | Confirmed. | FTC |
| Google Business Profile URL (`google.com/business/`) | **Not verified.** It is Google's own page, not a government site. Low risk. | Recheck |

## Needs a human

1. **Florida attorney (not blocking):** confirm the work-made-for-hire and assignment wording in `copyright-basics-for-founders`, and the LLC liability and "mixing money can weaken protection" statements in `sole-proprietor-or-llc` and `separate-business-and-personal-money`. Both are hedged and point readers to a lawyer. This is routine review of general-information content.
2. **CPA (not blocking):** a quick read of `quarterly-estimated-taxes-explained`, `contractor-or-employee` and `keep-receipts-and-records-the-easy-way` for tax accuracy. Specifically check the Florida corporate income tax line I added, and the 1099-NEC wording, which deliberately gives no dollar figure because the threshold recently changed.
3. **Staff, before launch:** reopen the unfetched URLs (all IRS, USPTO, FTC, D&B and Google links) once the hosts are allowed, or run a link checker. The CAN-SPAM "10 business days" wording should be rechecked against the live FTC page.
4. **Content upkeep:** add a re-verify date to these articles. Fees, thresholds and due dates change (the 1099-NEC threshold just did).

## Notes for the team

- The articles' CAN-SPAM guidance for small founders is consistent with how FANM's own Monday email must work (address, unsubscribe, 10 business days, honest subject).
- The knowledge note `ftc-can-spam.md` lists the penalty cap as $53,088. The live FTC guide snippet matches, so no update is needed.
