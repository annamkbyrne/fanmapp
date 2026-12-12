# ADR 3: Netlify Blobs for console state, a Postgres database with RLS for member data

**Status:** Proposed (worked example, 2026-12-12). The project lead hasn't yet chosen between Option A (Netlify Identity + Netlify Database) and Option B (Supabase) in `docs/03-architecture-netlify.md`. This draft argues for Option B. · Supersedes: none · Related: ADR 1 (static site + Functions only)

## Context
- We run only a static site and Netlify Functions (ADR 1). There are no other servers.
- We need two kinds of state:
  - **Agent Console state** (jobs, proposals, leases, counters). It's written by Functions, read by Functions, and never by members directly.
  - **Member data** (profiles, Shortlist, tiers). It's private by default and readable per user.
- Netlify Blobs is zero-config and supports conditional writes (`onlyIfNew`, `onlyIfMatch`) and strong consistency, but **it has no per-user access rules**.
- Postgres row-level security gives per-user rules enforced by the database itself, even if a Function has a bug.
- `docs/03` lists two options. **Option A** (Netlify-native) means fewer vendors. **Option B** (Supabase) has mature RLS for "private by default".

## Decision
We will store Agent Console state, rate counters and caches in **Netlify Blobs**, using strong consistency where agreement matters and ETag compare-and-set for leases and counters. We will store **all member data in a managed Postgres database with RLS enabled on every table** (Supabase), accessed with the member's JWT for member reads and with the service key only in admin Functions.

## Consequences
- **Good:** member privacy is enforced in two layers (Function checks and RLS). Console state needs no extra service.
- **Good:** `examples/rls.test.mts` proves the policies in CI with no network.
- **Bad:** this adds one external service (the database) with its own keys, backups and outage risk. The security-expert reviews the key handling.
- **Neutral:** Blobs edge caches can be up to 60 s stale with eventual reads. Any store where staleness matters must use `consistency: "strong"`.
- **Rejected for now:** Option A has fewer vendors, but its per-user access rules are less proven for our private-by-default needs. Revisit if it ships RLS-equivalent rules.
- Follow-up: ADR 4 covers backups and the export and deletion flow.
