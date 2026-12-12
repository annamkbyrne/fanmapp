# GitHub REST API: auth, versions, rate limits and errors

Sources (retrieved 2026-12-12):
- https://docs.github.com/en/rest/authentication/authenticating-to-the-rest-api
- https://docs.github.com/en/rest/about-the-rest-api/api-versions
- https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api

## Request basics
- Send `Authorization: Bearer <token>` (fine-grained PAT, server-side only), `Accept: application/vnd.github+json`, and `X-GitHub-Api-Version: 2022-11-28`.
- A `User-Agent` header is **required**. Use a generic app name such as `fanm-console`.

## Rate limits
- An authenticated user or PAT gets **5,000 requests per hour** for the primary limit.
- **Secondary rate limits** exist too: no more than **100 concurrent requests**, and limits on points per minute and content creation.
- **Make content-creating requests (POST, PATCH, PUT, DELETE) serially, not concurrently.**
- Response headers: `x-ratelimit-limit`, `x-ratelimit-remaining`, `x-ratelimit-reset` (epoch seconds), `x-ratelimit-used`, `x-ratelimit-resource`.
- When limited, you get 403 or 429. If `retry-after` is present, wait that many seconds. If `x-ratelimit-remaining` is `0`, wait until `x-ratelimit-reset`. Otherwise wait at least one minute and back off exponentially. **Continuing to hit the limit while limited can get the integration banned.**

## Best practices
- Use conditional requests (`ETag` / `If-None-Match`). A 304 doesn't count against the primary limit.
- Follow redirects, and don't parse URLs by hand. Use the URLs in responses.
- Deal with errors such as 409 (conflict, for example a stale sha on update) and 422 (validation).

## FANM rules
- Only the `console-*` functions call GitHub, and only with `GITHUB_TOKEN` from env.
- Writes happen one at a time (they're serial by design in `commitProposal`).
- Log the `x-github-request-id` header, never the token.
