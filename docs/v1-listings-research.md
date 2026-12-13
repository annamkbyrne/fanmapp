# v1 listings research (Esmé, content-curator)

Date checked: **2026-12-13**.

## Limits of this run (read first)
- **WebFetch was blocked.** Every official site I tried failed with a DNS error: www.miamidade.gov, www.broward.org, discover.pbc.gov and floridasbdc.org. Following the tool's advice, I stopped trying more sites. If you want direct page checks, those hosts must be allowed in the session's network settings.
- **WebSearch worked.** It returned excerpts that come from the official pages. I used only those excerpts, and I labeled each listing's `notes` to say so.
- So **3 listings ship, not 8-15.** I would rather publish three true listings than a longer list I can't stand behind. No listing, URL, amount or deadline was invented. All three have `verified: false`, and staff must re-check them.

## Listings published
| id | What I checked | URL | Date |
|---|---|---|---|
| `florida-sbdc-fiu-miami-dade` | Search excerpt from the FIU SBDC pages: confidential, no-cost, one-on-one consulting; loan packaging, business plan help, help finding funding; South Florida focus. The page itself was not opened. | https://business.fiu.edu/centers/sbdc/ | 2026-12-13 |
| `florida-sbdc-fau-broward-palm-beach` | Search excerpts from FAU SBDC pages: no-cost consulting for aspiring and existing businesses in Broward and Palm Beach; confidential, virtual or in person; some workshops may have a nominal fee. Page not opened. | https://www.fau.edu/sbdc/consulting/ | 2026-12-13 |
| `sba-microloan-florida-intermediaries` | Search excerpt from sba.gov: loans up to $50,000, average about $13,000, made by approved nonprofit intermediaries who set the terms; max term 7 years; rates about 8%-13%. SBA's Florida lender list includes Partners for Self-Employment (Working Capital Florida) in Miami. Page not opened. The source URL is SBA's standard microloans page; the search showed a malformed variant of it, and the Florida lender list at `.../microloans/list-microlenders?state=FL` was seen exactly. | https://www.sba.gov/funding-programs/loans/microloans | 2026-12-13 |

Open questions on these: (1) SBA microlenders may charge their own closing costs. I could not confirm that none charge an application fee, so `applicationFee: 0` rests on SBA's description. Staff should ask. (2) Which SBA lenders serve Broward and Palm Beach was not confirmed, so the listing says "ask the lender".

## Programs dropped, and why
| Program | Reason |
|---|---|
| Miami-Dade Mom & Pop grants, every district | Every 2026 window I found had already **closed** (D4 about Feb 2026, D5 Jun 23-Jul 10, D8 Mar 9-20, D10 May 4-15, D11 Jul 7-21 and D12 not confirmed). No 2027 dates are posted. I could not open miamidade.gov. Re-add per district when a cycle opens. This program needs a `districts` entry per listing; the schema supports it. |
| Broward Small Business Micro-Grant (up to $2,500, revenue $500,000 or less, per district, first come first served) | The county page says the application portal is **closed** and 2026 terms were "to be posted". Re-add when it reopens. |
| Broward Small Dollar Loan Fund ($2,000-$9,999) | Eligibility (for example, 18 months on Sunbiz) came only from a **city page**, and no application page was found. Unconfirmed. Related: the Broward Municipal Services District revolving loan fund (Grow America) is for a limited area, so it was not included. |
| Palm Beach County Business Loan Program (loans from $10,000, rates from about 3%) | Only an excerpt and aggregator text; I could not confirm eligibility or whether it is open. The newer Small Business Revolving Loan and Grow America Entrepreneur Academy were only seen in a Nov 2025 county commission item, not confirmed live. Candidate for the next run. |
| "Small Business Edge Program" (Palm Beach, up to $10,000) | Seen **only on an aggregator** (grantedai.com), with a warning it may be outdated. |
| Miami Bayside Foundation loans ($5,000-$75,000) | Sources conflict on geography, and some describe **minority-ownership requirements**. If MBF's own rules use ownership criteria, quote them and send the listing to compliance-guardian. Not published. |
| LISC Miami Entrepreneurs of Color Fund | **Eligibility is based on race** by name. Dropped under our business-criteria-only rule. |
| Florida Small Business Emergency Bridge Loan | A disaster-triggered program, open only when the state activates it. Not a standing program. |
| Ascendus, Thrive305, Miami Foundation, SBA SBIR | Not checked beyond a search hit (Ascendus appears on SBA's microlender list, serving Florida). Not confirmed for these counties. SBIR is federal R&D, not general startup funding. |

## Scam flags noticed
- **Aggregator pages** (grantedai.com, fundsforngos.org, gusto.com) repeat county programs with old amounts and dates. They were treated as leads only, never as sources. (They are not scams, but they go stale.)
- **"SBA grant to start a business"** is a red flag under our notes. SBA does not give startup grants. I listed only SBA **microloans**, labeled as loans.
- **Fees:** the FAU page says some workshops may carry a "nominal fee". The listing is about consulting, which is described as no-cost. Noted in `notes`.
- No listing asked for a fee, a guarantee, bank details or contact only through social media.
- Reminder for members: you should never pay to apply, and no real grant guarantees an award.

## For staff to do
1. Re-check the three listings on their own pages; set `verified` only through the staff process.
2. Re-check the Mom & Pop district pages when 2027 cycles open (the schema allows `districts: [n]`).
3. Re-check the Broward micro-grant and Palm Beach loan pages.
