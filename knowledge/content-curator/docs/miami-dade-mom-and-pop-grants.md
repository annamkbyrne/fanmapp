# Miami-Dade County: Mom & Pop Small Business Grant Program

Sources (retrieved 2026-12-12):
- https://www.miamidade.gov/mom-pop-grants/
- District pages and county press releases linked from it (for example https://www.miamidade.gov/district05/releases/2025-05-15-com-higgins-mom-and-pop-grant.asp)

## How it works
- The program is run **per County Commission district**. Each commissioner's office sets its own cycle, amount, dates and extra criteria. **There's no single county-wide application.**
- It's for **for-profit** small businesses located in the district (nonprofits aren't eligible).
- Applications are free. The county never charges a fee.

## Examples seen on 2026-12-12 (cycles change, so re-verify before publishing)
| District | Up to | Notable criteria (as posted) |
|---|---|---|
| 4 | $3,000 | 7 employees or fewer |
| 5 | $1,500 | 2026 cycle; in operation at least 1 year |
| 9 | $5,000 | (see the district page) |

## What this means for the Curator
- Every Mom & Pop listing needs a **district** field. Show it only to members whose business address is in that district (onboarding step 2b).
- Store `amountMax`, `deadline`, `sourceUrl` and `lastVerified`, and set the listing to **expire** at the deadline or at 30 days without re-verification, whichever comes first.
- Members find their district with the county's "Find my district" lookup. Link to it; don't guess from the ZIP code (ZIPs cross districts).
