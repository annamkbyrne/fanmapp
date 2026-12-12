import { test } from "node:test";
import assert from "node:assert/strict";
import { makeClient, ask, codeForStatus } from "./claude-client.mts";

const silent = { error() {} } as unknown as Console;
function fakeFetch(status: number, body: unknown, seen: Request[] = []): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    seen.push(new Request(input, init));
    return new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json", "request-id": "req_test123" },
    });
  }) as typeof fetch;
}
const okBody = (stop = "end_turn") => ({
  id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5",
  content: [{ type: "text", text: "Here are two grants." }], stop_reason: stop, stop_sequence: null,
  usage: { input_tokens: 10, output_tokens: 5 },
});
const errBody = (type: string) => ({ type: "error", error: { type, message: "upstream detail that must not leak" }, request_id: "req_test123" });

test("success returns text and the request id; key is sent only in the auth header", async () => {
  const seen: Request[] = [];
  const c = makeClient({ apiKey: "sk-test-not-real", fetch: fakeFetch(200, okBody(), seen) });
  const r = await ask(c, "You are FANM's funding assistant.", "Grants in Broward?", silent);
  assert.deepEqual(r, { ok: true, text: "Here are two grants.", requestId: "req_test123" });
  // @anthropic-ai/sdk 1.x sends the API key as `Authorization: Bearer` (older SDKs used x-api-key; the API accepts both)
  assert.equal(seen[0].headers.get("authorization"), "Bearer sk-test-not-real");
  assert.ok(!(await seen[0].clone().text()).includes("sk-test-not-real"), "key never in the body");
  const sent = await seen[0].json();
  assert.equal(sent.model, "claude-opus-5-5");
  assert.deepEqual(sent.thinking, { type: "adaptive" });
});

test("refusal maps to declined", async () => {
  const c = makeClient({ apiKey: "k", fetch: fakeFetch(200, okBody("refusal")) });
  const r = await ask(c, "s", "q", silent);
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.code, "declined");
});

for (const [status, type, code] of [
  [429, "rate_limit_error", "busy"], [529, "overloaded_error", "busy"],
  [400, "invalid_request_error", "bad_input"], [401, "authentication_error", "unavailable"],
] as const) {
  test(`${status} ${type} -> ${code}, no upstream text leaks`, async () => {
    const lines: string[] = [];
    const log = { error: (s: string) => lines.push(s) } as unknown as Console;
    const c = makeClient({ apiKey: "k", fetch: fakeFetch(status, errBody(type)), maxRetries: 0 });
    const r = await ask(c, "s", "q", log);
    assert.deepEqual(r, { ok: false, code, requestId: "req_test123" });
    assert.ok(!JSON.stringify(r).includes("upstream detail"));
    assert.ok(lines.every((l) => !l.includes("upstream detail") && !l.includes("\"k\"")));
  });
}

test("SDK retries 529 by itself (no custom loop needed)", async () => {
  let calls = 0;
  const flaky = (async () => {
    calls++;
    return calls === 1
      ? new Response(JSON.stringify(errBody("overloaded_error")), { status: 529, headers: { "content-type": "application/json", "retry-after-ms": "1" } })
      : new Response(JSON.stringify(okBody()), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const r = await ask(makeClient({ apiKey: "k", fetch: flaky, maxRetries: 2 }), "s", "q", silent);
  assert.equal(r.ok, true);
  assert.equal(calls, 2);
});

test("codeForStatus covers connection errors (undefined status) as busy", () => {
  assert.equal(codeForStatus(undefined), "busy");
});
