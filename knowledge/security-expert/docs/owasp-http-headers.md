# OWASP: security HTTP headers

Source: https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html (retrieved 2026-12-12)

| Header | OWASP recommendation | FANM value |
|---|---|---|
| Content-Security-Policy | Use a CSP that disables inline JavaScript; `frame-ancestors` replaces X-Frame-Options | `default-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'` |
| Strict-Transport-Security | `max-age=63072000; includeSubDomains; preload` | same |
| X-Content-Type-Options | `nosniff` | same |
| Referrer-Policy | `strict-origin-when-cross-origin` (the modern browser default) | same |
| Content-Type | Set it correctly everywhere, e.g. `text/html; charset=UTF-8` | functions set it explicitly |
| Cache-Control | `no-store` for sensitive responses | all `/api/console/*` and auth responses |
| Access-Control-Allow-Origin | Set specific origins, never `*`; credentials only when required | **not sent at all** |
| Permissions-Policy | Disable features the site doesn't need | camera, microphone, geolocation and payment off |
| X-XSS-Protection | Don't use it (rely on CSP) | not sent |
| Expect-CT, Public-Key-Pins | Don't use them | not sent |
| X-Powered-By, Server details | Remove them, or make them non-informative | — |

**Netlify gotcha:** `_headers` and `[[headers]]` don't apply to function responses (see `knowledge/netlify-engineer/docs/headers.md`). Every function must set its own `Cache-Control`, `Content-Type` and `X-Content-Type-Options`.
