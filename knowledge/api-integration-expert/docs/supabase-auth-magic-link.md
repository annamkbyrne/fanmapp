# Supabase Auth: magic links from a server

Sources (retrieved 2026-12-12):
- https://supabase.com/docs/guides/auth/auth-email-passwordless
- https://supabase.com/docs/reference/javascript/auth-signinwithotp
- https://supabase.com/docs/guides/database/postgres/row-level-security

## Key facts
- `supabase.auth.signInWithOtp({ email, options: { emailRedirectTo, shouldCreateUser } })` sends a magic link, or an OTP if the template uses `{{ .Token }}`.
- `emailRedirectTo` must be in the project's **Redirect URLs allow list**.
- **Rate limits apply to email sends.** The built-in SMTP is for testing only and limited, so configure a custom SMTP provider for production.
- The magic link uses PKCE for server-side flows: the redirect carries a `code` that the server exchanges with `exchangeCodeForSession(code)`.
- The **anon/publishable** key is safe in browsers **only with RLS on every table**. The **service_role/secret** key bypasses RLS and lives only in Functions env.
- RLS policies should use `(select auth.uid())` (wrapped, for performance), and never add an `or auth.uid() is null` branch.

## FANM rules (apply if Supabase, Option B in docs/03-architecture-netlify.md, is chosen; the decision is pending)
- Sign-in is a magic link only (this satisfies WCAG 3.3.8: no memory test).
- Functions use the service key only for admin jobs. Member-facing reads go through the member's JWT so RLS applies.
