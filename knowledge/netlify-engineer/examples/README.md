# Netlify engineer: worked examples

| File | Shows | Run |
|---|---|---|
| `netlify.toml` + `netlify-toml.test.mts` | A correct FANM `netlify.toml`: build, functions, security headers, SW and console caching, and **no secrets**. The test parses it and checks those rules. | `npm test` in `knowledge/` |
| `health.mts` + `health.test.mts` | A Netlify Function in the documented shape (web `Request` → `Response`, `config.path`, `rateLimit`) that sets its **own** headers, because `_headers` and `[[headers]]` don't apply to function responses. | `npm test` |
| `enqueue-job.mts` + `enqueue-job.test.mts` | The sync "enqueue" half of a long job: validate input, write a `queued` record, call the background worker with only the job ID, and return `202` with the job ID. Blobs and `fetch` are injected so the test runs offline. | `npm test` |
