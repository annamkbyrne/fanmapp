import { test } from "node:test";
import assert from "node:assert/strict";
import Stripe from "stripe";
import { makeWebhook } from "./webhook.mts";

const stripe = new Stripe("sk_test_not_real");
const secret = "whsec_test_not_real";
function setup() {
  const ids = new Set<string>(); const applied: string[] = [];
  const handler = makeWebhook({
    stripe, endpointSecret: secret,
    seen: { has: async (id) => ids.has(id), add: async (id) => void ids.add(id) },
    apply: async (e) => void applied.push(e.type),
  });
  return { handler, applied };
}
const payload = JSON.stringify({ id: "evt_1", object: "event", type: "checkout.session.completed", data: { object: { id: "cs_1", client_reference_id: "m_1", payment_status: "paid" } } });
const signed = (body: string, timestamp?: number) =>
  new Request("https://fanm.example/api/stripe-webhook", { method: "POST", body, headers: { "stripe-signature": stripe.webhooks.generateTestHeaderString({ payload: body, secret, timestamp }) } });

test("valid signature is applied once; duplicate delivery is ignored", async () => {
  const { handler, applied } = setup();
  assert.equal((await handler(signed(payload))).status, 200);
  assert.equal((await handler(signed(payload))).status, 200);
  assert.deepEqual(applied, ["checkout.session.completed"]);
});

test("tampered body is rejected", async () => {
  const { handler, applied } = setup();
  const req = signed(payload);
  const tampered = new Request(req.url, { method: "POST", body: payload.replace("m_1", "m_evil"), headers: req.headers });
  assert.equal((await handler(tampered)).status, 400);
  assert.deepEqual(applied, []);
});

test("re-serialized JSON fails (must verify the raw body)", async () => {
  const { handler } = setup();
  const pretty = JSON.stringify(JSON.parse(payload), null, 2);
  const req = new Request("https://fanm.example/api/stripe-webhook", { method: "POST", body: pretty, headers: signed(payload).headers });
  assert.equal((await handler(req)).status, 400);
});

test("a signature older than the 5-minute tolerance is rejected (replay)", async () => {
  const { handler } = setup();
  const old = Math.floor(Date.now() / 1000) - 301;
  assert.equal((await handler(signed(payload, old))).status, 400);
});

test("unhandled event types get 200 without applying", async () => {
  const { handler, applied } = setup();
  const other = JSON.stringify({ id: "evt_2", object: "event", type: "charge.updated", data: { object: {} } });
  assert.equal((await handler(signed(other))).status, 200);
  assert.deepEqual(applied, []);
});
