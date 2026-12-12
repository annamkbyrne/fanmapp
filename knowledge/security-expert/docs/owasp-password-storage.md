# OWASP: password storage (console password gate)

Source: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html (retrieved 2026-12-12)

## Algorithm choice, in order
1. **Argon2id**, minimum: m=19456 (19 MiB), t=2, p=1. Equivalent options: m=47104/t=1, m=12288/t=3, m=9216/t=4, m=7168/t=5. *Don't use Argon2i.*
2. If Argon2id isn't available, **scrypt**, minimum: **N=2^17 (128 MiB), r=8 (1024 bytes), p=1**. Equivalent: N=2^16/p=2, N=2^15/p=3, N=2^14/p=5, N=2^13/p=10.
3. For legacy systems, **bcrypt** with a work factor ≥10 and a 72-byte input limit.
4. For FIPS-140, **PBKDF2-HMAC-SHA-256** with ≥600,000 iterations.

## Other rules
- Use a unique random salt per password. Modern algorithms handle salting themselves.
- A **pepper** adds defense in depth. It's shared across hashes and stored separately from them (for example, in an env var), never next to the hash.
- Compare in constant time.

## FANM decision
Node's built-in `crypto.scrypt` runs on Netlify with no native module. Use **N=2^17, r=8, p=1**, and pass `maxmem` ≥ 256 MiB, because Node's default `maxmem` of 32 MiB rejects these parameters. Store `scrypt$N$r$p$saltB64$hashB64` in `CONSOLE_PASSWORD_HASH`. The 1024 MB function memory covers the 128 MiB cost. See `examples/password-hash.mts`.
