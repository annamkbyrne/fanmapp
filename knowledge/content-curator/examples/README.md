# Content curator's examples

| File | What it shows |
|---|---|
| `listing.mts` + test | A zod listing schema (https source; district only for Miami-Dade; "verified" requires a human's `verifiedBy` and `lastVerified`), a scam screen built from FTC, Grants.gov and SBA facts, and auto-expiry at the earlier of the deadline and 30 days after verification. A listing with no dates isn't live. |

Run: `cd knowledge && node --test content-curator/examples/listing.test.mts`

The District 5 example uses the figures posted on 2026-12-12. **Re-verify before publishing.**
