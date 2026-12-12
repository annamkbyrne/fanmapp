# Member data privacy: what we store, where, and for how long (FANM decision)

Sources: `docs/03-architecture-netlify.md`, `docs/06-secrets-and-setup.md` in this repo; FTC CAN-SPAM (opt-out records) and Stripe docs (payment data stays at Stripe), with notes in the knowledge folders of compliance-guardian and payments-membership-engineer.

| Data | Where | Who can read | Retention |
|---|---|---|---|
| Profile (name, county, district, stage) | Database (RLS) | The member; other members only if she chose "members" visibility | While the account is active, and deleted within 30 days of a deletion request |
| Revenue band and readiness score | Database (RLS) | Owner only, plus Functions for matching | Same as above |
| Funding assistant chats | Not stored by default. Opt-in history is kept in the database. | Owner only | 90 days, then deleted |
| Card and payment details | **Stripe only** | — | Stripe's policy. We keep only the customer ID and tier. |
| Email opt-outs | Database | Functions | **Kept after account deletion** (we must keep honoring the opt-out) |
| Logs | Netlify | Staff | No PII. Request IDs only. |

Export is self-serve (a JSON download). Deletion is self-serve with a 7-day undo, then a hard delete plus Stripe customer deletion.
