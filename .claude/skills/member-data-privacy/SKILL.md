---
name: member-data-privacy
description: "Design member data storage and its lifecycle: schema and migrations, row-level access rules (private by default), backups, export and deletion requests, retention for sensitive founder data, privacy policy inputs. Use when touching member data."
when_to_use: "Led by software-architect; shared with security-expert, compliance-guardian, trust-and-safety, payments-membership-engineer. Roster skill S29."
---

# Member data, privacy and data lifecycle

## Classify data
| Class | Examples | Rules |
|---|---|---|
| Sensitive | Revenue, funding packages, Scorecard answers, messages, reports | Owner and authorized staff only; encrypted at rest; shortest retention |
| Personal | Name, email, county, business name | Owner; shown to others only on opt-in |
| Public-by-choice | Directory fields she enables | Shown to vetted members |
| Operational | Logs, audit, job state | Staff only; no sensitive content in logs |

## Access rules (private by default)
- Every table has row-level rules: a member reads and writes only her own rows. Shared objects (Ask & Give posts, pod membership) have explicit visibility rules.
- Admin and moderator access goes through server-side functions that record an audit entry.
- Never trust the client for `member_id`. Derive it from the session.

## Schema and migrations
- Versioned migrations in the repo; forward-only, with a tested rollback script.
- Store revenue as a band where an exact figure isn't needed (it matches the Scorecard bands).

## Lifecycle
- **Retention** (proposal; confirm with compliance-guardian):
  - Funding packages: 24 months after last activity.
  - Messages: until either party deletes them, or 24 months.
  - Leads who never joined: 12 months.
  - Logs: 90 days.
- **Export:** a member can download her data as JSON.
- **Deletion:** a member can delete her account. Hard-delete her personal and sensitive data within 30 days; keep only what law or payments require (invoices).
- **Backups:** daily, encrypted, restore tested quarterly. Deleted data ages out of backups within the backup retention window.

## Privacy policy inputs (to compliance-guardian and writer)
What we collect and why, who sees it, the processors (email, payments, Claude API, hosting), retention, her rights (export, delete), and contact details.

## AI and data
Send Claude only the minimum fields needed for a request. Never send other members' data. Don't use member data to build eval sets without consent; anonymize it.
