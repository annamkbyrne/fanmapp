---
name: architecture-decisions
description: "Make and record architecture decisions for the FANM PWA: static Netlify site plus Netlify Functions, no other servers. Use when choosing structure, services, data boundaries or API contracts."
when_to_use: "Led by software-architect; shared with netlify-engineer, security-expert, agent-console-engineer, api-integration-expert. Roster skill S4."
---

# Architecture decisions

**Fixed decision:** a static front end on Netlify plus Netlify Functions for all server work, including the Claude and GitHub calls. **No other servers.** External services (member DB/auth, email, Stripe) are called only from Functions. Reference: `docs/03-architecture-netlify.md`.

## ADR format (`docs/adr/NNNN-title.md`)
```
# NNNN. Title
Status: proposed | accepted | superseded by NNNN
Context: forces, constraints, limits (cite docs/)
Decision: what we do
Consequences: good, bad, follow-ups
Alternatives considered: with the reason each was rejected
```

## Boundaries
| Layer | Holds | Never holds |
|---|---|---|
| Static site (`public/`, `src/`) | UI, cached content, the manifest, the service worker | Secrets, business rules that grant access |
| Functions (`netlify/functions/`) | Auth checks, quotas, entitlements, Claude/GitHub/Stripe calls | Long work over 60 s (use background functions) |
| Netlify Blobs | Jobs, proposals, sessions, counters, caches | The relational system of record for members |
| Member DB (pending decision: Netlify DB or Supabase) | Members, listings, Shortlist, Ask & Give | — |

## API contract rules
- Every function has a typed request/response schema (zod) and a fixed `path` under `/api/`.
- Errors come back as `{ error: { code, message } }` with safe messages only.
- Version breaking changes (`/api/v2/...`); don't silently change shapes.

## Checklist for any design
- [ ] Fits within Netlify limits (60 s sync and stream, 15 min background, 30 s scheduled, 6 MB / 20 MB / 256 KB payloads)
- [ ] No secret reaches the browser
- [ ] Clear data owner and retention period
- [ ] A failure mode is defined (retry, idempotency, user message)
- [ ] An ADR is written if it changes a boundary
