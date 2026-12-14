# 01 — Use case: The FANM Collective

> Research brief for the build agents. Sources are linked inline and listed at the end.
> Where a figure came from a secondary write-up and was not checked against the primary report, it is marked **(secondary)**.
> Researched 2026-12-12.

## 1. The product in one paragraph

The FANM Collective is a South Florida funding and growth hub for Black women founders in Miami-Dade, Broward and Palm Beach counties, from idea stage up to about $250K a year in revenue. It ships as one Progressive Web App (PWA) that works in the browser and installs on a phone. It runs on *each one teach one*: established founders (**Givers**) pass down money, knowledge and introductions to newer founders (**Builders**), who become Givers as they grow. AI finds, matches and drafts; people verify listings, review packages and mentor. It is built for **for-profit** businesses.

Tagline: *"Nobody handed you the map. We're handing it down."*

## 2. Users and jobs to be done

| User | Who | What she needs from the app |
|---|---|---|
| **Builder** (persona "Nadi", a labeled sample person) | Idea stage to ~$250K/yr revenue, overwhelmed, working alone, 41 bookmarked grant links, burned by a $2,500 course | One trusted list of opportunities she actually qualifies for, a clear next step, plain-English help with her funding package, peers who share instead of compete |
| **Giver** | 3+ years in business or $250K+ revenue | Low-effort, well-scoped ways to help (office hours, a template, a package review, an intro, a micro-grant), with boundaries and no cold pitching |
| **Sponsor** | Banks, corporations, chambers, economic development groups | A credible, measurable local program to fund (Chapter / Cohort / Cohort + Match), where Fanm never holds grant money |
| **Admin / moderator** (internal) | Fanm staff | Verify listings, approve AI-drafted guides, moderate Ask & Give, run the Agent Console (see [04](04-agent-console.md)) |

## 3. The problem, and the evidence for it

The PRD names four problems. Here is what public sources say about each.

### 3.1 Capital is scarce and has moved local

- **Venture capital is mostly not available to this group.** Crunchbase data reported for 2025 puts total US venture funding to Black founders at about **$942M, roughly 0.32%** of all US venture dollars, down from about $5.2B in 2021 (secondary, [People of Color in Tech](https://peopleofcolorintech.com/general/black-founders-raise-highest-amount-of-quarterly-funding-since-2022-but-theres-a-catch/); [Forbes, Mar 2026](https://www.forbes.com/sites/geristengel/2026/03/23/black-founders-get-04-of-vc-operator-investors-are-changing-that/)). The older ProjectDiane study found Black women received about **0.27%** of venture dollars in 2018–2019 (secondary). *Implication:* the feed should lead with grants, CDFI loans, county and bank programs, and crowdfunding ("Raise from your village"), not VC.
- **The businesses are real and growing.** Wells Fargo's *2024 Impact of Women-Owned Businesses* report counts about **2.1 million** Black women-owned businesses (about 15% of women-owned firms), employing **528,000** people with **$98.3B** in combined revenue, and reports average revenue up about **32.7%** from 2019 to 2023 (some write-ups say 35.3%; check the PDF before quoting) ([Wells Fargo press release](https://newsroom.wf.com/news-releases/news-details/2024/New-Report-Finds-Growth-of-Women-Business-Owners-Outpaces-the-Market/); [report PDF](https://smallbusinessresources.wf.com/wp-content/uploads/2024/04/wells-fargo-2024-impact-of-women-owned-businesses.pdf)). Average revenue is still far below other groups, which matches the PRD's "up to $250K" target band.
- **Local programs exist but are scattered.** Examples found in a single search (verify each before listing; these are examples, not endorsements):
  - Miami-Dade County *Mom and Pop* small business grants, run **per commission district** (eligibility depends on the district the business is in) ([District 5 2025 release](https://www.miamidade.gov/district05/releases/2025-05-15-com-higgins-mom-and-pop-grant.asp); [Thrive305 access to capital](https://www.miamidade.gov/initiative/thrive305/small-business/action5-5.page)).
  - Broward County *Small Business Micro-Grant Pilot* with 2026 outreach sessions ([broward.org](https://www.broward.org/econdev/SmallBusiness/SmallBusinessMicroGrant)).
  - CDFI lenders such as Miami Bayside Foundation (Miami-Dade, Broward, Monroe) and Ascendus (loans up to $250K) (secondary listings).
  - Miami-Dade Economic Advocacy Trust programs and the Miami Foundation's *Miami Open for Business* (secondary).
  - LISC Miami ([lisc.org](https://lisc.org/eocf/impact/miami)) and FIU's business support programs.

  *Implication:* the Curator agent's real job is **eligibility by county and commission district**, deadlines, and a "last verified" date. This is the core data moat.

### 3.2 Expert help is expensive, and the space has scammers

- The PRD cites $1,500–$5,000 per grant proposal and $250–$300/month masterminds. These are PRD figures; no source was checked for them, so label them as such if they appear in marketing.
- The FTC warns: **don't pay for lists of grants or any up-front fees**, and "honest businesses will never guarantee that your business will get a grant or loan" ([FTC: government grant scams](https://consumer.ftc.gov/articles/government-grant-scams)). Grants.gov: applying for a federal grant should never cost you anything ([Grants.gov: grant-related scams](https://www.grants.gov/learn-grants/grant-fraud/grant-related-scams.html)).
  - This backs the Learn Library's scam checklist ("never pay to apply").
  - It also constrains Fanm's own offers: the grant-writing add-on ($750 / $1,500, never a percentage of the award) must **never promise or imply an award**, and copy must say so.

### 3.3 Demographic-only programs are legally exposed in Florida

This is the most important finding for product and legal.

- In *American Alliance for Equal Rights v. Fearless Fund* (June 3, 2024), the **US Court of Appeals for the Eleventh Circuit**, which covers **Florida**, Georgia and Alabama, held that a grant contest open only to Black women-owned businesses was substantially likely to violate **42 U.S.C. § 1981**, and ordered a preliminary injunction. It treated the grant awards as contracts, not gifts ([NPR](https://www.npr.org/2024/06/03/g-s1-2649/fearless-fund-grant-program-appeal-ruling); [Cleary Gottlieb](https://clearygottlieb.com/news-and-insights/publication-listing/us-court-grants-for-black-woman-owned-businesses-likely-violate-1981); [Council on Foundations summary](https://cof.org/content/summary-11th-circuit-ruling-american-alliance-equal-rights-v-fearless-fund)). The case later **settled**, and the fund closed the program ([Council on Foundations settlement update](https://cof.org/page/aaer-v-fearless-foundation-settlement-update)). It was a preliminary ruling, not a final judgment on the merits, but it is the controlling appellate signal in Fanm's region.
- **What this means for the build** (not legal advice; Fanm needs a Florida attorney to review):
  - The PRD rule "Money is awarded on business criteria, never race, and stays open to every eligible member" is the right line. Encode it everywhere money or a scarce benefit changes hands: Fanm Fund seats, micro-grants, Cohort + Match, Founding Member seats.
  - The **Matcher** must not use race as a ranking or eligibility input. Eligibility comes from the opportunity's own published criteria (county, district, stage, revenue, industry, and so on).
  - **Membership and every paid or sponsored benefit must be open to every eligible founder.** Mission and marketing can center Black women founders; eligibility rules cannot exclude others.
  - Sponsor contracts should say the same thing, and that Fanm never holds or disburses grant money (the PRD already says this).

### 3.4 Founders build alone

The Ask & Give board, pods (4–6), the quarterly Circle inside Level Up (Giver-led masterminds of 8–10), and the "a private message opens only after a Giver accepts" rule respond to this. They are also the main **safety** surface (see §6).

## 4. Name check: an existing "FANM" in Little Haiti

**Family Action Network Movement, Inc. (FANM)** is an established Miami nonprofit at 100 NE 84th Street in Little Haiti, founded in 1991 by Marleine Bastien. It was originally **"Fanm Ayisyen Nan Miyami" (Haitian Women of Miami)**, renamed in 2018, EIN 65-0334201. Its work includes **community economic development** ([fanm.org/about](https://www.fanm.org/about); [fanm.org community economic development](https://www.fanm.org/community-economic-development); [GuideStar](https://www.guidestar.org/profile/65-0334201)).

"Fanm" means "woman" in Haitian Creole, so the word itself is generic. Still, **"FANM" plus Miami plus women plus economic empowerment is close enough to cause confusion.** Before launch:

- [ ] Do a trademark search (USPTO) and a Florida fictitious-name and Sunbiz search for "FANM Collective" and close variants.
- [ ] Have counsel assess confusion risk; consider reaching out to FANM directly. A partnership or referral relationship may be better than a conflict.
- [ ] Never imply affiliation with, endorsement by, or the history of FANM (the nonprofit). Per the PRD's own rules: no borrowed logos, no implied proof.

## 5. Feature map to data and agents

| Feature | Core data | Agent(s) | Human check |
|---|---|---|---|
| Funding-Ready Scorecard (8 questions → score/100, stage, top 3 fixes, plan) | Answers, rubric | Scorecard scoring (deterministic rubric first, LLM only for the plain-English explanation) | Rubric reviewed by staff |
| Onboarding (5 questions + magic link) | Business type, stage, county, revenue, top goal | — | — |
| Monday Matches (weekly briefing) | Profile + verified listings + Ask & Give | Matcher (ranks), Writer (summary copy) | Spot-check |
| The Feed | Listings with who qualifies, deadline, Fanm Verified mark, last-verified date, one next step | Curator (checks, auto-expires) | Staff verify before "Fanm Verified" |
| Shortlist tracker | Saved → Applying → Submitted → Funded / Declined | — | — |
| Fanm Path (Idea → Launch → Loan-ready → Funded → Scale) | Checklists, guides | Writer drafts guides | **Staff approve every guide** |
| Funding assistant (Free: 3/month; Member: unlimited) | Her package plus the opportunity criteria | Claude via Netlify Function | Quota enforced server-side |
| Learn Library + scam checklist | Guides ending in "do this this week" | Writer | Staff approve |
| Ask & Give, pods, Circles, directory, events | Community data | — | Named moderators |

**Pricing to enforce server-side:** Free $0; Member $29/mo or $249/yr; Level Up $129/mo or $1,290/yr, ongoing, by application (includes Member; a monthly hands-on intensive and the quarterly Giver-led Circle of 8–10; founding rate $99/mo for 25 spots, locked while active); Level Up intensive drop-in $59 for members; Member includes the Fanm Academy; grant writing $750 / $1,500 (requires a readiness score of 50+); Founding Member $149/yr for the first 100 members; Fanm Fund $249 gifted seat (a purchase, **not** tax-deductible; copy must say so); Sponsor tiers $7,500 / $15,000 / $25,000.

### Level Up selection, founding rates, refunds and caps (project lead, 2026-12-14)

Public in the in-app FAQ. **Counsel must review the eligibility, renewal and refund wording before launch and before any real payment** (state auto-renewal and refund rules differ; Fearless Fund, §3.3).

**Level Up selection: business criteria only, same rubric for everyone.**
- Eligible: Funding-Ready Scorecard 50+; an operating for-profit business in Miami-Dade, Broward or Palm Beach; revenue up to about $250K; a clear 90-day goal (a loan, a grant, a launch, a hire); a commitment to attend at least 9 of 12 monthly intensives a year and the quarterly Circle. Under 50: point her to Member and $59 drop-ins.
- 5 short application questions, scored with a written rubric by two reviewers independently.
- Qualified applicants are accepted in application order; when seats are full, a waitlist in the same order.
- The application never asks about race, gender, age or anything personal, and reviewers never score on it. Marketing may speak to Black women founders; entry depends only on the business.

**Locked founding rate** ($149/yr Founding Member, $99/mo Founding Level Up)
- Never rises while membership stays active with no gap. Cancelled, or lapsed more than 30 days: the rate ends; rejoining is at the regular price.
- Personal: not transferable or giftable. Covers the plan only; add-ons (grant writing, $59 drop-ins) at regular price.
- A Founding Member who upgrades to Level Up may take an open founding Level Up spot; if none is open, she pays $129/mo.

**Level Up refunds and cancellation**
- Monthly ($129 or $99): cancel anytime, effective at the end of the paid month; no partial-month refunds.
- Yearly ($1,290): full refund within 14 days if no intensive or Circle attended; after that, access until the year ends and no renewal.
- $59 drop-in: full refund if cancelled 48+ hours before; after that, a credit toward another intensive.
- Missed sessions: replay available, no refund (the seat was held for her).
- Checkout must show renewal terms next to the payment button.

**Hard caps:** 100 Founding Member spots and 25 founding Level Up spots, enforced atomically server-side. At zero the offer closes for good: show "Founding spots are full" and charge regular prices. Live counters show real numbers after launch (the demo keeps its "sample" label). Later cohorts get new names and prices (for example "Spring 2027 cohort, $119/mo") and never use the word "Founding".

## 6. Guardrails every agent must follow

From the PRD, with the research above added:

1. **No fake proof.** Every sample person, number, quote or logo is labeled as a sample. That includes "Nadi".
2. **No promised funding.** No "first", "only" or "guaranteed" claims (FTC guidance above).
3. **Business criteria only, never race,** for any award, ranking or eligibility decision (Eleventh Circuit, §3.3).
4. **Never pay to apply.** Listings that charge application fees are flagged or excluded by the Curator.
5. **Fanm never holds grant money.**
6. **Verified means a human checked it.** AI may draft; only staff set "Fanm Verified".
7. **Privacy by default.** Vetted members, private profiles, report and block, no pitching without permission, DMs only after a Giver accepts.
8. **The "funding-ready in 90 days" guarantee is conditional** ("if she has completed her checklist steps…"). Copy must keep the condition visible.

## 7. Open questions for the Product Lead

- Which login and data store? Magic-link auth needs an email provider plus a user store. Netlify Blobs is fine for job state and small data, but relational member data probably wants a database (Netlify DB or Supabase). See [03](03-architecture-netlify.md).
- Payment processor for memberships and Fanm Fund seats (for example, Stripe Checkout behind a Netlify Function).
- Spanish and Haitian Creole support at launch? South Florida's audience suggests yes, at least for the Scorecard and the scam checklist.
- Listing data source: manual entry by staff, or Curator-assisted scraping of county and CDFI pages with staff approval?

## Sources

- People of Color in Tech, Black founders 2025 funding (Crunchbase data): https://peopleofcolorintech.com/general/black-founders-raise-highest-amount-of-quarterly-funding-since-2022-but-theres-a-catch/
- Forbes, "Black Founders Get 0.4% Of VC" (Mar 2026): https://www.forbes.com/sites/geristengel/2026/03/23/black-founders-get-04-of-vc-operator-investors-are-changing-that/
- Wells Fargo 2024 Impact of Women-Owned Businesses: https://newsroom.wf.com/news-releases/news-details/2024/New-Report-Finds-Growth-of-Women-Business-Owners-Outpaces-the-Market/ and https://smallbusinessresources.wf.com/wp-content/uploads/2024/04/wells-fargo-2024-impact-of-women-owned-businesses.pdf
- Miami-Dade Thrive305 access to capital: https://www.miamidade.gov/initiative/thrive305/small-business/action5-5.page
- Miami-Dade District 5 Mom & Pop grant (2025): https://www.miamidade.gov/district05/releases/2025-05-15-com-higgins-mom-and-pop-grant.asp
- Broward Small Business Micro-Grant: https://www.broward.org/econdev/SmallBusiness/SmallBusinessMicroGrant
- LISC Miami: https://lisc.org/eocf/impact/miami
- FTC, government grant scams: https://consumer.ftc.gov/articles/government-grant-scams
- Grants.gov, grant-related scams: https://www.grants.gov/learn-grants/grant-fraud/grant-related-scams.html
- NPR on the Fearless Fund ruling: https://www.npr.org/2024/06/03/g-s1-2649/fearless-fund-grant-program-appeal-ruling
- Cleary Gottlieb analysis: https://clearygottlieb.com/news-and-insights/publication-listing/us-court-grants-for-black-woman-owned-businesses-likely-violate-1981
- Council on Foundations summary: https://cof.org/content/summary-11th-circuit-ruling-american-alliance-equal-rights-v-fearless-fund
- Council on Foundations settlement update: https://cof.org/page/aaer-v-fearless-foundation-settlement-update
- FANM (Family Action Network Movement): https://www.fanm.org/about , https://www.fanm.org/community-economic-development , https://www.guidestar.org/profile/65-0334201
