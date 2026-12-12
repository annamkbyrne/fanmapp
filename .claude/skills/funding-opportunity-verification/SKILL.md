---
name: funding-opportunity-verification
description: "Find, verify and maintain funding listings for Miami-Dade (by commission district), Broward and Palm Beach: eligibility, deadline, source, last-verified date, auto-expiry, scam flags. Use when adding or checking any grant, loan or program."
when_to_use: "Led by content-curator; shared with compliance-guardian, writer. Roster skill S21."
---

# Funding-opportunity research and verification

## Listing record
```
id, title, provider, type (grant | loan | mentor | training | crowdfunding),
counties[], miami_dade_districts[] (if district-limited), stages[], revenue_min, revenue_max,
business_types[], for_profit_ok (must be true), amount_min, amount_max,
deadline (date | rolling), application_fee (number, default 0), who_qualifies (plain text),
next_step (one action), source_url, last_verified_at, verified_by (staff id | null), status (draft | verified | expired | flagged)
```

## Verification steps
1. Open the **official** source (county, city, CDFI, bank or program site). Never rely on an aggregator alone.
2. Confirm eligibility in the program's own words: county, **commission district** (Miami-Dade's Mom and Pop grants are per district), stage, revenue, industry, and for-profit status.
3. Confirm the deadline and amount. Write a one-sentence "who qualifies" and one next step.
4. **Flag a scam** for: an application fee, guaranteed awards, contact only through social media or text, requests for passwords or payment by wire, gift card or crypto.
5. Record `source_url` and `last_verified_at`. The status stays `draft` until **staff** set it to `verified`. Agents never set "Fanm Verified".
6. **Never use race** as an eligibility field we create. If a program itself has demographic criteria, quote them verbatim in `who_qualifies` and route the listing to compliance-guardian before it's published.

## Maintenance
- Auto-expire the day after the deadline. Re-verify rolling programs every 30 days.
- The Curator sweep runs as chunked background jobs (see the serverless-long-jobs skill).
- Free members see new listings 7 days after Members.

## Starting sources (verify each one)
Miami-Dade Mom & Pop (per district) · Thrive305 access to capital · Broward Small Business Micro-Grant · Miami Bayside Foundation (CDFI) · Ascendus · LISC Miami · Miami Foundation programs · FIU business support · SBA resources.
