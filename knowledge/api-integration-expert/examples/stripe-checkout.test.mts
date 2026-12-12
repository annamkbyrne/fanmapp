import { test } from "node:test";
import assert from "node:assert/strict";
import { makeStripe, createCheckout } from "./stripe-checkout.mts";

test("creates a subscription session with an idempotency key; returns only the url", async () => {
  const seen: { url: string; headers: Headers; body: string }[] = [];
  const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    seen.push({ url: req.url, headers: req.headers, body: await req.text() });
    return new Response(JSON.stringify({ id: "cs_test_1", object: "checkout.session", url: "https://checkout.stripe.com/c/pay/cs_test_1" }), {
      status: 200, headers: { "content-type": "application/json", "request-id": "req_x" },
    });
  }) as typeof fetch;

  const stripe = makeStripe("sk_test_not_real", fakeFetch);
  const out = await createCheckout(stripe, { memberId: "m_1", priceId: "price_founding", baseUrl: "https://fanm.example", today: "2026-12-12" });

  assert.deepEqual(out, { url: "https://checkout.stripe.com/c/pay/cs_test_1" });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, "https://api.stripe.com/v1/checkout/sessions");
  assert.equal(seen[0].headers.get("idempotency-key"), "checkout:m_1:price_founding:2026-12-12");
  const form = new URLSearchParams(seen[0].body);
  assert.equal(form.get("mode"), "subscription");
  assert.equal(form.get("line_items[0][price]"), "price_founding");
  assert.equal(form.get("client_reference_id"), "m_1");
  assert.equal(form.get("subscription_data[metadata][memberId]"), "m_1");
  assert.equal(form.get("success_url"), "https://fanm.example/welcome?session_id={CHECKOUT_SESSION_ID}");
});
