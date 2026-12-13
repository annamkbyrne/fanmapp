# ADR 1: v1 keeps founder data on her device only

**Status:** Proposed (2026-12-13, software-architect). The project lead accepts. · Supersedes: none · Related: ADR 2 (assistant API and quota), `docs/v1-plan.md` (the shared contract)

## Context
- The members' app needs a Profile (to match listings) and a Shortlist (to track applications). The v1 contract (`docs/v1-plan.md`, "Data" and "Out of scope for v1") has **no accounts and no database**.
- The member database is still undecided. `docs/03-architecture-netlify.md` §7 lists **Option A** (Netlify Identity + Netlify Database) and **Option B** (Supabase with row-level security). Building server-side member storage now would either pick a side early or build it twice.
- FANM is **private by default** (`docs/01-use-case-fanm-collective.md`, guardrail 7). Data we never collect can't leak, be subpoenaed, or need a deletion flow.
- Netlify Blobs has **no per-user access rules** and is not a system of record for member data (`docs/03` §7, the `blobs-data-modeling` skill). It is not a fallback here.
- A first release should be small enough to ship, test and reason about. Device storage needs no auth, no sessions, no backups and no export pipeline.
- Florida law makes demographic-only programs legally exposed (`docs/01` §3.3). Money and eligibility use business criteria only, never race.

## Decision
We will store the founder's data **only in the browser's `localStorage`** in v1, under the versioned keys fixed in `docs/v1-plan.md`:

| Key | Holds | Leaves the device? |
|---|---|---|
| `fanm.profile.v1` | `Profile` | Only inside a single `POST /api/assistant` request she starts. Never stored server-side (ADR 2). |
| `fanm.shortlist.v1` | `ShortlistItem[]` | Never |
| `fanm.deviceId.v1` | A random UUID | Only for the assistant quota, and the server stores only its SHA-256 hash (ADR 2) |
| `fanm.installDismissedAt.v1` | ISO date | Never |

We will build **no accounts, no member database and no server-side profile or shortlist store** in v1, and no placeholder screens that pretend they exist.

**Profile holds business facts only:** county, Miami-Dade district, stage, for-profit, needs, years in business, employees. **It has no identity or demographic fields and none may be added**: no name, email, phone, address, race, ethnicity, gender, age, nationality, immigration status or similar. Any change that adds such a field needs a new ADR, a compliance-guardian review and the project lead's approval. This keeps the Matcher on business criteria by construction and keeps v1 free of personal data.

Reads are defensive: the app validates each stored value against its schema, ignores unknown fields, and treats a missing or corrupt value as "not set" instead of crashing. Breaking shape changes get a new key (`.v2`) and a one-way upgrade from `.v1`.

## Consequences
- **Good: private by default for real.** Fanm holds no profile, shortlist or contact data in v1, so there is nothing to breach, export or delete on our side, and the privacy policy for v1 stays short.
- **Good: simple.** No auth, sessions, row-level rules, migrations or backups. Works offline with the service worker.
- **Good: we don't lock in Option A or B.** The database decision stays open until accounts are in scope.
- **Bad: data is lost when the browser's site data is cleared** (by the founder, a "clear history", a storage-pressure eviction, or a new phone). There are no backups and no recovery.
- **Bad: no cross-device sync.** Her phone and laptop each have their own profile and shortlist.
- **Bad: browser storage limits.** Safari may delete script-written storage for a site that isn't installed and hasn't been used for a while (WebKit's tracking-prevention rules). Installing the PWA to the home screen reduces this; `navigator.storage.persist()` may help where supported. *Not re-verified for this ADR; mobile-pwa-expert to confirm the current rules.*
- **Bad: a shared or borrowed phone shows her data** to anyone using it. The data is low-sensitivity business facts only, which limits the harm.
- **Neutral: the assistant quota is per device, not per person** and can be reset by clearing storage. ADR 2 covers why that is acceptable and how we limit abuse.
- **Follow-up: migration path when accounts arrive.**
  1. After her first sign-in, the app detects `fanm.profile.v1` / `fanm.shortlist.v1` and **asks her** whether to copy them into her new account, showing what will be copied. Nothing is uploaded without that consent, and "No thanks" is a real choice.
  2. The import goes through an authenticated Function that derives `member_id` from the session (never from the client), validates against the server schema, and **drops unknown fields** (so no demographic field can enter through an old device).
  3. After a confirmed import, the app offers to clear the local copy. The device quota (ADR 2) is retired in favour of a per-member quota.
  4. That work gets its own ADR alongside the Option A/B decision.

## Alternatives considered
- **Accounts plus a database in v1 (Option A or B).** Rejected for v1: it forces the pending `docs/03` §7 decision early, adds auth, privacy and deletion work, and holds personal data before we need any.
- **Store profiles in Netlify Blobs keyed by device ID.** Rejected: Blobs has no per-user access rules, anyone holding a device ID could read or overwrite its record, and it would make Fanm a holder of member data with none of the database's protections.
- **IndexedDB instead of localStorage.** Not needed: the data is a few kilobytes of JSON, and localStorage is simpler to read synchronously and test. Same eviction rules apply. Revisit if offline data grows.
- **Ask for name and email up front "for later".** Rejected: collects personal data with no v1 use, against private by default.
