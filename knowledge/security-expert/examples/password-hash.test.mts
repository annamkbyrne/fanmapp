import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "./password-hash.mts";

test("hash is self-describing at OWASP minimum params and verifies", async () => {
  const h = await hashPassword("correct horse battery staple");
  assert.match(h, /^scrypt\$131072\$8\$1\$[A-Za-z0-9+/=]{24}\$[A-Za-z0-9+/=]{44}$/);
  assert.equal(await verifyPassword("correct horse battery staple", h), true);
  assert.equal(await verifyPassword("wrong password", h), false);
});

test("two hashes of the same password differ (unique salt)", async () => {
  assert.notEqual(await hashPassword("same"), await hashPassword("same"));
});

test("hashes weaker than policy are refused", async () => {
  assert.equal(await verifyPassword("x", "scrypt$16384$8$1$AAAA$AAAA"), false);
  assert.equal(await verifyPassword("x", "md5$abc"), false);
});
