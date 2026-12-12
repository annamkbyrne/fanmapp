# Rate limiting and Netlify Blobs

Sources (retrieved 2026-12-12):
- https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
- https://docs.netlify.com/build/data-and-storage/netlify-blobs/

## Code-based rate limits (in a function's `config`)
```ts
export const config: Config = {
  path: "/api/console/login",
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
```
- `windowSize` is in seconds, up to **180**. `aggregateBy` takes `ip`, `domain`, or both.
- By default an over-limit request gets **HTTP 429**. Set `action: "rewrite"` with `to: "/path"` to serve a page instead.
- Code-based rules work on every plan, but **the number of rules per project varies by plan**. The page links a plan table: check it before adding a rule. Earlier research in `docs/03-architecture-netlify.md` recorded 2 for Free and Personal and 5 for Pro; confirm before relying on it. Enterprise with high-performance edge gets 100.
- **Rate limits for functions can't be defined in `netlify.toml`.** Put them in the function's `config`.
- Code-based rules take precedence over UI rules.
- A syntax error can make Netlify silently skip a rule, so check the deploy log's post-processing section to confirm it was applied.
- Once a client crosses the threshold, **it can take up to 10 seconds** before blocking starts. Pair rules with app-level counters for anything tied to money.

## Blobs essentials
- `getStore(name)` is site-wide and persists across deploys. `getDeployStore()` is tied to one deploy.
- **Eventually consistent by default** (changes reach all edges within 60 s). Use `getStore({ name, consistency: "strong" })` for anything read right after it's written: job status, leases, sessions, counters.
- Methods: `set`, `setJSON`, `get(key, { type: "json" | "text" | "arrayBuffer" | "blob" | "stream" })`, `getWithMetadata`, `getMetadata`, `list({ prefix })`, `delete`.
- Limits: object ≤5 GB, key ≤600 bytes (no leading `/`), metadata ≤2 KB, store name ≤64 bytes (no `/` or `:`). Last write wins.
