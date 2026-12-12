# OWASP: session management (console sessions)

Source: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html (retrieved 2026-12-12)

## Cookie
- The recommended form for session IDs is the `__Host-` prefix: `Set-Cookie: __Host-SessionID=<value>; Secure; HttpOnly; SameSite=Strict; Path=/`.
- `__Host-` requires `Secure`, no `Domain` attribute, and `Path=/`. That blocks subdomain forgery and HTTPS-downgrade attacks.
- `HttpOnly` keeps scripts from reading the cookie.
- `SameSite=Strict` excludes all cross-site requests. `Lax` allows top-level safe-method navigations.
- **Never store session IDs, tokens or JWTs in `localStorage` or `sessionStorage`.** A single XSS bug would expose them.

## Session ID
- Session IDs need at least **64 bits of entropy** from a cryptographically secure random generator.
- **Regenerate the session ID after any privilege change, above all at login.** This prevents session fixation.

## Timeouts
- "Common idle timeouts ranges are **2-5 minutes for high-value applications and 15-30 minutes for low risk applications**."
- Set an absolute timeout as well. Document the chosen values and the reason for them (ASVS 5.0 V7.1).
- Enforce timeouts **on the server**, and invalidate the session on logout.

## FANM decision
The Agent Console can commit to `main`, which makes it high-value.
- Idle timeout: **15 min**, plus re-confirmation of the password or TOTP at Approve if the last confirmation is older than 10 min. This compensates for the idle timeout being longer than OWASP's 2–5 minute range for high-value apps.
- Absolute timeout: **8 h**.
- Cookie: `__Host-fanm_console`.
- Server-side record in Blobs (strong consistency), deleted on logout.
