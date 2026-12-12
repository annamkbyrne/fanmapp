# Supabase: row-level security (RLS)

Source: https://supabase.com/docs/guides/database/postgres/row-level-security (retrieved 2026-12-12)

## Key facts
- **"A table in an exposed schema without RLS is readable and writable by any role with a grant on it."** Enable RLS on **every** table in an exposed schema. With RLS on and no policy, access is denied by default.
- The roles are `anon` (not signed in), `authenticated` (signed in) and `service_role`. **`service_role` has every privilege and bypasses RLS, so keep it server-side.**
- On some projects, new `public` tables start with all privileges granted to these roles. Grant each role only what it needs.
- Policies: `using (…)` checks **existing** rows (select, update, delete). `with check (…)` checks the **resulting** row (insert, update).
- Write `(select auth.uid()) = user_id`. Wrapping it in `select` lets Postgres evaluate it once per statement instead of once per row.
- **Views bypass RLS by default** (they're created as `security definer` by `postgres`). Treat a view like a table, and follow "Expose a view safely".
- **Index every column your policies filter on.** A column only counts as indexed when it's the leading column of a btree index.

## FANM rules (if Option B, Supabase, is chosen in docs/03; the rules carry over to any Postgres with RLS)
- Private by default: `visibility` defaults to `'private'`.
- No policy may contain `or auth.uid() is null`.
- Functions use the member's JWT for member reads, and the service key only for admin jobs.
- Proven by `examples/rls.test.mts`, which runs real Postgres through PGlite.
