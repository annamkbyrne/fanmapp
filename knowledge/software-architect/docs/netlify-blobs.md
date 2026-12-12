# Netlify Blobs

Source: https://docs.netlify.com/build/data-and-storage/netlify-blobs/ (retrieved 2026-12-12)

## Model
- Blobs is a key/value store of **unstructured data** that can serve as a basic database. Each blob belongs to **one site**. A site has named **stores** (namespaces), and the same key can exist in different stores.
- `getStore(name, { region?, siteID?, token? })` gives a site-wide store. `getDeployStore(name)` gives a store scoped to one deploy. Inside Functions, `siteID` and `token` are set automatically.
- **When several writes go to the same key, the last write wins.**

## Writes
- `store.set(key, value, { metadata, onlyIfMatch, onlyIfNew })` and `store.setJSON(key, value, …)`.
  - `onlyIfNew`: succeeds only if the key doesn't exist (use it for create-once records and locks).
  - `onlyIfMatch: etag`: succeeds only if the entry exists **and** its ETag matches. This gives **atomic, conditional (compare-and-set) writes**.
  - The result includes the new `etag` when a write happened.
- `metadata` is a JSON object stored with the entry. `getWithMetadata(key, { consistency, etag, type })` reads both.

## Reads and consistency
- `store.get(key, { consistency, type })`, where type is `text` (the default), `json`, `arrayBuffer`, `blob` or `stream`.
- **Eventual consistency is the default.** Data is stored in one region and cached at the edge. New blobs are available immediately. **Updates and deletes propagate to all edge locations within 60 seconds.**
- **Opt in to `strong` consistency** per store or per read when every reader must see updates immediately. The cost is slower reads. The Netlify CLI always uses strong consistency.

## FANM decisions
| Store | Keys | Consistency | Why |
|---|---|---|---|
| `console-jobs` | `job/<jobId>` (status, checkpoint, lease) | **strong** | Workers and the poller must agree. Leases use `onlyIfMatch`. |
| `console-proposals` | `proposal/<id>` | **strong** | Approve must see the latest state |
| `rate-counters` | `ai/<memberId>/<yyyy-mm>` | strong plus CAS | Quota counters must not lose increments |
| `cache-listings` | `feed/<county>/<district|all>` | eventual | A cache, so up to 60 s stale is fine |

**Member data (profiles, Shortlist, payments) goes in the database with RLS, not in Blobs.** Blobs has no per-user access rules.
