# Stripe webhooks: verification, retries, ordering and idempotency

Sources (retrieved 2026-12-12):
- https://docs.stripe.com/webhooks
- https://docs.stripe.com/webhooks/signature
- https://docs.stripe.com/webhooks#best-practices

## Verify every event
- Use `stripe.webhooks.constructEvent(rawBody, sigHeader, endpointSecret)`. **Pass the raw request body exactly as received.** Re-serialized JSON fails verification.
- The `Stripe-Signature` header has a timestamp `t` and `v1` HMAC-SHA256 signatures.
- The **default tolerance is 5 minutes** (300 s), which protects against replays. **Don't set the tolerance to 0**, because that turns off the recency check.
- Each endpoint has its own `whsec_…` secret. Test-mode and live-mode secrets differ.

## Delivery behavior
- **Return a 2xx quickly**, before slow work. Otherwise Stripe treats the delivery as failed.
- In live mode, Stripe **retries undelivered events for up to 3 days** with exponential backoff.
- **Events can arrive more than once.** Dedupe by `event.id`, for example by recording processed IDs.
- **Events can arrive out of order** (for example `invoice.paid` before `customer.subscription.created`). Don't rely on order. Fetch the current object from the API when state matters, or apply changes in a way that's safe in any order.
- Only subscribe the endpoint to the event types you handle.

## Testing
- `stripe.webhooks.generateTestHeaderString({ payload, secret })` builds a valid signature header for unit tests. See `examples/webhook.test.mts`.
- `stripe trigger checkout.session.completed` with `stripe listen --forward-to` works for local end-to-end tests (CLI).
