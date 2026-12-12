-- FANM member profiles: private by default, owner-only writes.
-- Supabase provides the roles and auth.uid(); here we define equivalents so PGlite can run it.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

create table profiles (
  id uuid primary key,                       -- = auth.users.id in Supabase
  display_name text not null,
  county text not null check (county in ('miami-dade','broward','palm-beach')),
  visibility text not null default 'private' check (visibility in ('private','members'))
);
alter table profiles enable row level security; -- no policy = no access (default deny)
grant select, insert, update on profiles to anon, authenticated;

-- (select auth.uid()) is wrapped so Postgres evaluates it once per statement (Supabase performance advice).
create policy "own or member-visible profiles" on profiles for select to authenticated
  using ( id = (select auth.uid()) or visibility = 'members' );
create policy "insert own profile" on profiles for insert to authenticated
  with check ( id = (select auth.uid()) );
create policy "update own profile" on profiles for update to authenticated
  using ( id = (select auth.uid()) ) with check ( id = (select auth.uid()) );
-- No policy for anon: anonymous visitors read nothing. Never add "or auth.uid() is null".
