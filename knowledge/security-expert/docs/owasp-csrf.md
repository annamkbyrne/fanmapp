# OWASP: CSRF prevention (console and member APIs)

Source: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html (retrieved 2026-12-12)

## Options in the cheat sheet
- **Fetch Metadata headers.** If your software targets only modern browsers, you may rely on these. `Sec-Fetch-Site` (`same-origin`, `same-site`, `cross-site`, `none`) is "the primary signal". **Reject non-safe methods (POST/PUT/PATCH/DELETE) when `Sec-Fetch-Site: cross-site`.** It's supported in all modern browsers, including Safari 16.4+ and iOS/Android webviews. Fall back to Origin verification when the header is missing.
- **Custom request headers** suit API-driven sites that don't use `<form>`. A cross-origin request can't add a custom header without a CORS preflight, and we never allow CORS.
- **Token patterns:** a synchronizer token, or a *signed* (HMAC) double-submit cookie. The naive double-submit cookie is *discouraged*.
- `SameSite` cookies are defense in depth, not the only control.

## FANM decision (defense in depth on every state-changing request)
1. `Sec-Fetch-Site` must be `same-origin` when present.
2. Otherwise, `Origin` must equal `process.env.URL`.
3. The header `X-Console-Request: 1` is required on console calls.
4. Session cookie `SameSite=Strict`.
5. No CORS headers on `/api/*`.

See `examples/session-and-csrf.mts`.
