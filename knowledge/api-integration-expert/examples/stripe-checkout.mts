// Create a subscription Checkout Session from a Netlify Function.
// Sources: knowledge/api-integration-expert/docs/stripe-node-client.md
import Stripe from "stripe";

export function makeStripe(secretKey: string, fetchFn?: typeof fetch) {
  return new Stripe(secretKey, {
    maxNetworkRetries: 2,
    ...(fetchFn ? { httpClient: Stripe.createFetchHttpClient(fetchFn) } : {}),
  });
}

export async function createCheckout(stripe: Stripe, opts: { memberId: string; priceId: string; baseUrl: string; today: string }) {
  const session = await stripe.checkout.sessions.create(
    {
      mode: "subscription",
      line_items: [{ price: opts.priceId, quantity: 1 }],
      client_reference_id: opts.memberId,
      subscription_data: { metadata: { memberId: opts.memberId } },
      success_url: `${opts.baseUrl}/welcome?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${opts.baseUrl}/pricing`,
    },
    // Same member + price + day => same session on double taps or retries.
    { idempotencyKey: `checkout:${opts.memberId}:${opts.priceId}:${opts.today}` },
  );
  return { url: session.url }; // the only thing the browser gets
}
