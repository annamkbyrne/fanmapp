# API integration expert's examples

| File | What it shows |
|---|---|
| `claude-client.mts` + test | A typed Claude wrapper: one model, a 50 s timeout, SDK retries (no custom loop), four app error codes, refusal handling, and request-ID logging with no leaks. Uses a mocked `fetch`, so the tests never call Claude. |
| `email-headers.mts` + test | RFC 8058 one-click unsubscribe headers, an HMAC token, a POST-only handler (GET never unsubscribes) and a DMARC record check |
| `stripe-checkout.mts` + test | A subscription Checkout Session with an idempotency key, using `Stripe.createFetchHttpClient` with a fake fetch. Only `url` goes back to the browser. |

Run: `cd knowledge && node --test "api-integration-expert/examples/*.test.mts"`

**Lesson found while testing:** `@anthropic-ai/sdk` 1.x sends the API key as `Authorization: Bearer`, not `x-api-key`. Test the header your SDK version really sends.
