# Security expert: worked examples

| File | Shows | Run |
|---|---|---|
| `password-hash.mts` + test | Console password hashing with Node's built-in scrypt at OWASP's minimum (N=2^17, r=8, p=1, with `maxmem` raised), a self-describing hash string, and a constant-time verify. Includes the one-off command that prints a hash for `CONSOLE_PASSWORD_HASH`. | `npm test` |
| `session-and-csrf.mts` + test | A `__Host-` session cookie signed with HMAC (`CONSOLE_SESSION_SECRET`), idle and absolute expiry, and the CSRF gate (`Sec-Fetch-Site`, `Origin`, custom header). | `npm test` |
| `threat-model-approve.md` | A STRIDE threat model for the Approve → commit → redeploy flow, in the format reviews should use. | read |

Generate a real hash locally (it's never committed, and you never paste the password into chat):
```bash
node knowledge/security-expert/examples/password-hash.mts --print-hash
```
