import { test } from "node:test";
import assert from "node:assert/strict";
import { listHeaders, handleUnsubscribe, readUnsubscribeToken, unsubscribeToken, checkDmarc } from "./email-headers.mts";

const secret = "test-secret-not-real";
const base = "https://fanm.example";

test("one-click headers are RFC 8058 shaped", () => {
  const h = listHeaders({ baseUrl: base, memberId: "m_1", list: "monday", secret, mailto: "unsub@mail.fanm.example" });
  assert.equal(h["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
  assert.match(h["List-Unsubscribe"], /^<https:\/\/fanm\.example\/api\/unsubscribe\?t=[\w-]+\.[\w-]+>, <mailto:/);
  assert.throws(() => listHeaders({ baseUrl: "http://x", memberId: "m", list: "l", secret }));
});

test("token round-trips and rejects tampering", () => {
  const t = unsubscribeToken("m_1", "monday", secret);
  assert.deepEqual(readUnsubscribeToken(t, secret), { memberId: "m_1", list: "monday" });
  const forged = unsubscribeToken("m_2", "monday", "other-secret");
  assert.equal(readUnsubscribeToken(forged, secret), null);
  assert.equal(readUnsubscribeToken(t.split(".")[0] + ".AAAA", secret), null);
});

test("POST one-click unsubscribes; GET never does", async () => {
  const out: string[] = [];
  const optOut = async (m: string, l: string) => { out.push(`${m}:${l}`); };
  const url = `${base}/api/unsubscribe?t=${unsubscribeToken("m_1", "monday", secret)}`;
  const get = await handleUnsubscribe(new Request(url), secret, optOut);
  assert.equal(get.status, 200);
  assert.deepEqual(out, []);
  const post = await handleUnsubscribe(new Request(url, { method: "POST", body: "List-Unsubscribe=One-Click" }), secret, optOut);
  assert.equal(post.status, 204);
  assert.deepEqual(out, ["m_1:monday"]);
});

test("DMARC checker", () => {
  assert.deepEqual(checkDmarc("v=DMARC1; p=none; rua=mailto:dmarc@fanm.example"), { ok: true, problems: [], policy: "none" });
  const bad = checkDmarc("v=DMARC1; p=maybe");
  assert.equal(bad.ok, false);
  assert.equal(bad.problems.length, 2);
});
