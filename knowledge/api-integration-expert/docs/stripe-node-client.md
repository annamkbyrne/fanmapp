# Stripe Node client: setup, idempotency and Checkout

Sources (retrieved 2026-12-12):
- https://docs.stripe.com/api/idempotent_requests
- https://docs.stripe.com/api/checkout/sessions/create
- https://github.com/stripe/stripe-node (README: "Configuration", "Network retries", custom HTTP client)
- https://docs.stripe.com/webhooks (signature verification)

## Key facts
- Create one client per function instance: `new Stripe(process.env.STRIPE_SECRET_KEY)`. Pin `apiVersion` in production so upgrades are deliberate.
- **Idempotency:** send an `Idempotency-Key` on POSTs (in Node, `{ idempotencyKey }` as the request option). Stripe saves the result of the first request with that key and returns it for retries. Keys can be pruned after **at least 24 hours**. Use a V4 UUID or a key derived from your own record ID. A retry with the same key but **different parameters** returns an error.
- **Retries:** stripe-node can retry network errors automatically (`maxNetworkRetries`). It adds idempotency keys to retried POSTs itself.
- **Custom HTTP client:** `Stripe.createFetchHttpClient(fetchFn)` lets you inject `fetch`, which is how the example tests run offline.
- **Checkout Session (subscription):** `mode: "subscription"`, `line_items: [{ price, quantity: 1 }]`, `success_url` (may include `{CHECKOUT_SESSION_ID}`), `cancel_url`, and `client_reference_id` (our member ID). Set `metadata` on the session, or `subscription_data.metadata` to put it on the subscription.
- **Never trust the redirect** to `success_url` as proof of payment. Grant access only from verified webhooks (see payments-membership-engineer's knowledge).

## FANM rules
- Secret keys live only in Netlify env with the Functions scope. The browser receives only the Checkout `url` to redirect to.
- The idempotency key is `checkout:<memberId>:<priceId>:<yyyy-mm-dd>`, so a double tap doesn't create two sessions.
