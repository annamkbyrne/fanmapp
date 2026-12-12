---
name: blobs-data-modeling
description: "Design Netlify Blobs stores and keys (jobs, proposals, sessions, counters, caches), choose consistency, and decide what belongs in Blobs vs the member database. Use when storing state from Functions."
when_to_use: "Led by software-architect; shared with netlify-engineer, agent-console-engineer, content-curator. Roster skill S7."
---

# Netlify Blobs and data modeling

## API
```ts
import { getStore, getDeployStore } from "@netlify/blobs";
const jobs = getStore({ name: "agent-jobs", consistency: "strong" });
await jobs.setJSON(key, value); await jobs.get(key, { type: "json" });
await jobs.getWithMetadata(key); await jobs.list({ prefix: "job/" }); await jobs.delete(key);
```
- `getStore` is site-wide and persists across deploys. `getDeployStore` belongs to one deploy.
- **Eventual consistency by default** (updates reach all edges within 60 s). Use `consistency: "strong"` for job status, leases, sessions, counters and anything read right after it's written.
- Limits: store name ≤64 bytes (no `/` or `:`); key ≤600 bytes, not starting with `/`; object ≤5 GB; metadata ≤2 KB. Last write wins.
- Encrypted at rest and in transit. **Never let a request read an arbitrary key.** Build keys from server-generated IDs only.

## Stores
| Store | Key pattern | Consistency |
|---|---|---|
| `agent-jobs` | `job/{uuid}`, `job/{uuid}/messages` | strong |
| `proposals` | `p_{uuid}` | strong |
| `console-sessions` | `s/{sessionId}` | strong |
| `counters` | `budget/{yyyy-mm-dd}`, `quota/{memberId}/{yyyy-mm}`, `login-fail/{ip}` | strong |
| `audit` | `{yyyy-mm-dd}/{uuid}` (append-only) | eventual |
| `cache` | `listings/{hash}` | eventual |

## Blobs or the database?
- **Blobs:** operational state, append-only logs, caches.
- **DB:** members, listings, Shortlist, Ask & Give, pods. Anything relational or queried, or anything needing row-level access rules.

Blobs is "optimized for frequent reads and infrequent writes". Don't build a social graph on it.
