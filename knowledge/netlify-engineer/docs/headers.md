# Netlify custom headers

Source: https://docs.netlify.com/manage/routing/headers/ (retrieved 2026-12-12)

## Two ways to set them
1. A `_headers` file in the publish directory: a path line, then indented `Name: value` lines. `#` starts a comment.
2. `[[headers]]` tables in `netlify.toml`, each with `for = "/path"` and `[headers.values]`. This form adds features such as headers for proxy redirects.

```toml
[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
```

## Limitations that matter
- **Custom headers apply only to files Netlify serves from its own store.** They are **not applied to responses from Functions**, Edge Functions or proxies. *Every FANM function must set its own security and cache headers* (`Cache-Control: no-store`, `Content-Type`, and so on).
- Headers are global across deploy contexts, so they can't be scoped to a branch.
- These headers are ignored if set: `Accept-Ranges`, `Age`, `Allow`, `Alt-Svc`, `Connection`, `Content-Encoding`, `Content-Length`, `Content-Range`, `Date`, `Location` (use redirects), `Server`, `Set-Cookie` (may be overridden), `Trailer`, `Transfer-Encoding`, `Upgrade`.

## Paths
- Wildcards (`*`) can appear anywhere in a segment. Placeholders (`:name`) only at the start of one. The two can't share a segment.
- **Multi-value headers:** repeat the same header name and Netlify joins the values (RFC 7230).

## FANM header set (static files)
HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and the CSP (`default-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`). Also `Cache-Control: no-cache` on `/sw.js` and `noindex` on `/console/*`. See `examples/netlify.toml`.
