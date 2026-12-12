import { test } from "node:test";
import assert from "node:assert/strict";
import { sessionCookie, readSessionId, newSessionId, sessionState, needsReconfirm, csrfCheck, IDLE_MS } from "./session-and-csrf.mts";

const SECRET = "test-secret-not-real-0123456789abcdef";
const SITE = "https://fanm.example";

test("cookie has the OWASP-recommended __Host- form and round-trips", () => {
  const id = newSessionId();
  const c = sessionCookie(id, SECRET);
  assert.match(c, /^__Host-fanm_console=/);
  for (const attr of ["Path=/", "Secure", "HttpOnly", "SameSite=Strict"]) assert.ok(c.includes(attr), attr);
  assert.doesNotMatch(c, /Domain=/);
  const req = new Request(SITE, { headers: { cookie: c.split(";")[0] } });
  assert.equal(readSessionId(req, SECRET), id);
});

test("tampered or foreign-signed cookies are rejected", () => {
  const c = sessionCookie("abc", SECRET).split(";")[0];
  assert.equal(readSessionId(new Request(SITE, { headers: { cookie: c.replace("abc", "abd") } }), SECRET), null);
  assert.equal(readSessionId(new Request(SITE, { headers: { cookie: c } }), "other-secret"), null);
});

test("idle and absolute timeouts, and re-confirm before Approve", () => {
  const t0 = 1_700_000_000_000;
  const s = { id: "x", createdAt: t0, lastSeen: t0, confirmedAt: t0 };
  assert.equal(sessionState(s, t0 + 60_000), "valid");
  assert.equal(sessionState(s, t0 + IDLE_MS + 1), "idle-expired");
  assert.equal(sessionState({ ...s, lastSeen: t0 + 9 * 3_600_000 }, t0 + 9 * 3_600_000), "absolute-expired");
  assert.equal(needsReconfirm(s, t0 + 11 * 60_000), true);
});

test("CSRF gate: same-origin console POST passes; cross-site, wrong origin or missing header fail", () => {
  const post = (h: Record<string, string>) => new Request(SITE + "/api/console/approve", { method: "POST", headers: h });
  assert.equal(csrfCheck(post({ "sec-fetch-site": "same-origin", "x-console-request": "1" }), SITE), null);
  assert.equal(csrfCheck(post({ "sec-fetch-site": "cross-site", "x-console-request": "1" }), SITE), "cross-site request");
  assert.equal(csrfCheck(post({ origin: "https://evil.example", "x-console-request": "1" }), SITE), "origin mismatch");
  assert.equal(csrfCheck(post({ origin: SITE }), SITE), "missing X-Console-Request header");
  assert.equal(csrfCheck(new Request(SITE + "/api/console/agents"), SITE), null);
});
