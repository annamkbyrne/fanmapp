# Listing verification workflow (FANM decision, built on the sources above)

Sources: this folder's notes, plus `docs/01-use-case-fanm-collective.md` ("Verified means a human checked it").

1. **Source first:** every listing has a primary `sourceUrl` on the program's own site (.gov, the funder or the CDFI), not an aggregator.
2. **Eligibility parsed** into fields: county, district (Miami-Dade), for-profit, stage, revenue band, employees, years in operation.
3. **Scam screen** (above). Any "exclude" signal means the listing isn't published.
4. **Business criteria only:** if a third-party program uses race-based eligibility, show its terms quoted with a "from the program's own rules" note, and flag it for compliance.
5. **AI may draft; only staff set `verified: true`.** `lastVerified` is a date set by a human.
6. **Auto-expire** at the deadline, or 30 days after `lastVerified` without re-check, whichever comes first.
