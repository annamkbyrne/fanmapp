// Proves FANM's row-level security policies with a real Postgres (PGlite, in-process, no network).
// Mirrors Supabase: role `authenticated`, auth.uid() from the JWT `sub` claim.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";

async function as(user: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query(`set local role ${user ? "authenticated" : "anon"}`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? ""]);
    return tx.query(sql, params);
  });
}

before(async () => {
  await db.exec(readFileSync(new URL("./rls-schema.sql", import.meta.url), "utf8"));
  await db.query(`insert into profiles (id, display_name, county, visibility) values ($1,'Ana','broward','private'), ($2,'Bea','miami-dade','members')`, [A, B]);
});

test("a member sees her own private profile and others' member-visible ones only", async () => {
  const rows = (await as(A, "select display_name from profiles order by display_name")).rows;
  assert.deepEqual(rows.map((r: any) => r.display_name), ["Ana", "Bea"]);
  const bSees = (await as(B, "select display_name from profiles order by display_name")).rows;
  assert.deepEqual(bSees.map((r: any) => r.display_name), ["Bea"]); // Ana is private by default
});

test("anonymous visitors see no profiles", async () => {
  assert.equal((await as(null, "select * from profiles")).rows.length, 0);
});

test("a member can't edit someone else's profile", async () => {
  const r = await as(B, "update profiles set display_name = 'hacked' where id = $1", [A]);
  assert.equal(r.affectedRows, 0);
  const r2 = await as(A, "update profiles set display_name = 'Ana M.' where id = $1", [A]);
  assert.equal(r2.affectedRows, 1);
});

test("a member can't insert a row for another user (with check)", async () => {
  await assert.rejects(as(A, `insert into profiles (id, display_name, county) values ($1, 'Fake', 'broward')`, ["33333333-3333-3333-3333-333333333333"]), /row-level security/);
});
