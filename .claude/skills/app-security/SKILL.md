---
name: app-security
description: "Secure the FANM app and Agent Console: password gate, sessions, CSRF, brute-force lockout, CSP and headers, secrets only in Functions env vars, secret scanning, audit log. Use for threat modeling or reviewing auth/secrets code."
when_to_use: "Led by security-expert; shared with agent-console-engineer, netlify-engineer, api-integration-expert, software-architect, payments-membership-engineer. Roster skill S17."
---

# Application security

Reference: `docs/04-agent-console.md` §3 and `docs/06-secrets-and-setup.md`.

## Console password gate
- Store an scrypt or argon2id hash in `CONSOLE_PASSWORD_HASH` (format `scrypt$N$r$p$salt$hash`). Compare with `crypto.timingSafeEqual`.
- Session cookie: `HttpOnly; Secure; SameSite=Strict; Path=/`, HMAC-signed with `CONSOLE_SESSION_SECRET`. The record lives in Blobs, with a 15 min idle and 8 h absolute timeout (OWASP Session Management: 2–5 min idle for high-value apps, 15–30 for low-risk; the Console can commit to GitHub, so we pick the short end of the low-risk range and re-confirm the password before Approve after 10 min). Cookie name `__Host-fanm_console`. See `knowledge/security-expert/docs/owasp-session-management.md`.
- **CSRF** on every state-changing call: SameSite=Strict, `Origin` must equal `process.env.URL`, and the custom header `X-Console-Request: 1` is required.
- **Brute force:** Netlify `rateLimit` (5 per 60 s per IP) plus a Blobs lockout (10 failures → 15 min).
- **Re-confirm** the password or TOTP on Approve if the session is more than 10 minutes old.

## Headers (`netlify.toml`)
HSTS · `X-Content-Type-Options: nosniff` · `Referrer-Policy: strict-origin-when-cross-origin` · Permissions-Policy · **CSP** `default-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'` · `no-store` and `noindex` on `/console/*`.

## Secrets
- Only in Netlify env vars with the Functions scope. Never in `netlify.toml`, code, logs, the browser, agent context or commits.
- No `VITE_` / `NEXT_PUBLIC_` style prefixes on secrets.
- Secret-scan every proposal and CI diff for `sk-ant-`, `ghp_`, `github_pat_`, `-----BEGIN` and `sk_live_`.

## Threat model (STRIDE quick pass for each feature)
Spoofing (auth) · Tampering (input validation, signed cookies, webhook signatures) · Repudiation (audit log) · Information disclosure (no secrets or personal data in responses or logs) · Denial of service (rate limits, budgets) · Elevation of privilege (the allow-list, admin checks on every console API).

## Audit log
Append-only in Blobs: logins (success and failure), proposals, approvals and rejections, commits, and token-rotation events.

## Review gate
security-expert signs off on every change to `netlify/**`, auth, payments webhooks, headers, or anything handling secrets.
