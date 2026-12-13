# v1 listings research (Esmé, content-curator)

Date checked: **2026-12-13**.

## How this was checked
- My own WebFetch was blocked (DNS errors on miamidade.gov, broward.org, discover.pbc.gov, floridasbdc.org). The main session then read the official pages with a scraping tool and gave me the text. Where a read failed, I say so.
- **5 listings ship.** All have `verified: false`; staff must re-check them. Nothing was invented.
- **"Not stated" fees.** The schema requires `applicationFee: 0` to be listed. It cannot say "unknown". For SBA, Palm Beach and Broward MSD, the pages do not mention a fee, so `0` means "none stated", and each listing's `notes` says so. Staff should confirm with the program. Likewise "rolling" for Palm Beach and Broward MSD means no deadline was stated.

## Wording changes after compliance review (S9)
- **FIU:** the evidence is an excerpt only, so the name no longer says "free" and the text says "listed as no cost. Workshops may cost money". Plain "free" can return once staff confirm the page.
- **FAU:** the name and amount text now say "consulting" (the page's own word) and note that some workshops may charge a fee.
- **Broward MSD:** "low-interest" is attributed ("The lender calls them low-interest"). The page uses that wording but gives no rate. The summary now also says the page is from 2023 and to call to confirm. Kept listed with `verified: false`; the project lead decides whether to hold it until staff call.
- Not done: the FAU request form's race, ethnicity and sex questions. I have not confirmed whether they are optional, so the optional-questions sentence was not added.

## Listings published
| id | Evidence | URL | Date |
|---|---|---|---|
| `florida-sbdc-fiu-miami-dade` | **Search excerpt only.** The full page read failed (connection closed). Excerpt: confidential, no-cost, one-on-one consulting; loan packaging; help finding funding. | https://business.fiu.edu/centers/sbdc/ | 2026-12-13 |
| `florida-sbdc-fau-broward-palm-beach` | **Full page read.** "Serving Broward and Palm Beach Counties"; personalized, confidential, no-cost consulting from pre-venture to established; Access to Capital and Loan Proposal Development. The request form asks race, ethnicity and sex for SBA reporting; service is open to all legal residents and citizens, so eligibility is not race-based. | https://www.fau.edu/sbdc/consulting/ | 2026-12-13 |
| `sba-microloan-florida-intermediaries` | **Full page read** (page modified 2026-12-01). Up to $50,000, average about $13,000; operating for-profit US business that is small under SBA size rules; through approved intermediary lenders who make all credit decisions; max 7 years, interest generally 8%-13%; not for old debts or real estate. No fee mentioned. | https://www.sba.gov/funding-programs/loans/microloans | 2026-12-13 |
| `palm-beach-county-business-loan-program` | **Full page read** of the county page. Loan funds for new and existing Palm Beach businesses; typically a 10% cash or equity contribution; in general only private for-profit businesses with 2 or more years of operations. Uses: real estate, construction, machinery and equipment, working capital, lines of credit. No amounts on the page (brochure PDF linked, not read). No fee stated. Stage set to "growing" only. | https://discover.pbc.gov/HED/Pages/Palm-Beach-County-Business-Loan-Program.aspx | 2026-12-13 |
| `broward-msd-revolving-loan-fund` | **Full page read** of the administrator's page, **last modified 2023-03-21, so it may be stale.** Micro-loans $3,000-$10,000, start-up loans $10,000-$50,000, capital access loans $50,000-$150,000; for operations with 1-100 employees in the Broward County Municipal Service District (unincorporated Broward; check the address with the property appraiser). Free training and coaching. Phone (833) 381-1942. No fee stated. | https://growamerica.org/broward-district-revolving-loan-program/ | 2026-12-13 |

## Programs dropped, and why
| Program | Reason |
|---|---|
| **Every Miami-Dade Mom & Pop district grant (2026)** | **Every 2026 window is closed.** Seen: D4 Mar 2-13, D5 Jun 23-Jul 10, D6 Jul 6-10; D8, D10 and D11 also closed earlier in the year. No 2027 dates are posted. Re-add per district (`districts: [n]`) when a cycle opens. |
| **Broward Small Business Micro-Grant** (up to $5,000, first come first served) | **Waitlist only.** The county says applicants on the waiting list are contacted if more funding becomes available. Not open to new applicants. Evidence was a search excerpt. |
| **SFCDFI (South Florida Regional Council)** | Targets "disadvantaged small businesses and start-ups" and its housing lending names "minority owned businesses". Criteria are mixed, and the application is a 2019 PDF. Not listed in v1. If listed later, quote its terms and send it to compliance-guardian. |
| Broward Small Dollar Loan Fund ($2,000-$9,999) | Eligibility seen only on a city page; no application page found. Unconfirmed. |
| "Small Business Edge Program" (Palm Beach, up to $10,000) | Seen **only on an aggregator** (grantedai.com), possibly outdated. |
| Miami Bayside Foundation loans | Sources conflict on geography, and some mention minority-ownership requirements. Not confirmed on MBF's own site. |
| LISC Miami Entrepreneurs of Color Fund | **Eligibility is based on race.** Dropped under our business-criteria-only rule. |
| Florida Small Business Emergency Bridge Loan | Opens only when the state activates it after a disaster. Not a standing program. |
| Ascendus, Thrive305, Miami Foundation, SBA SBIR | Not confirmed for these counties. SBIR is federal R&D, not general startup funding. |

## Scam flags noticed
- **Aggregator pages** (grantedai.com, fundsforngos.org, gusto.com) repeat old amounts and dates. Used as leads only, never as sources.
- **"SBA grant to start a business"** is a red flag. SBA does not give startup grants. Only SBA **microloans** are listed, labeled as loans.
- **Fees:** FAU says some workshops may carry a nominal fee. The listing covers consulting only. Three listings have "no fee stated" rather than "no fee confirmed", so staff should ask.
- Nothing guaranteed funding, asked for bank details or contacted only through social media.
- Reminder for members: never pay to apply, and no real program guarantees an award.

## For staff to do
1. Re-check the FIU listing on its own page (the read failed).
2. Call or check the Broward MSD program (page from 2023) and ask all three "no fee stated" programs about fees.
3. Re-check Mom & Pop district pages when 2027 cycles open, and the Broward micro-grant if it reopens.
