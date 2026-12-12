// POST /api/stripe-webhook. Verify, dedupe, apply, and answer fast.
// Sources: knowledge/payments-membership-engineer/docs/stripe-webhooks.md
import Stripe from "stripe";

export type Deps = {
  stripe: Stripe;
  endpointSecret: string;
  seen: { has(id: string): Promise<boolean>; add(id: string): Promise<void> };
  apply: (event: Stripe.Event) => Promise<void>; // must be safe to run in any order
};
const HANDLED = new Set(["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "invoice.paid", "invoice.payment_failed"]);

export function makeWebhook(d: Deps) {
  return async (req: Request): Promise<Response> => {
    if (req.method !== "POST") return new Response(null, { status: 405 });
    const raw = await req.text(); // RAW body: never JSON.parse then re-stringify before verifying
    let event: Stripe.Event;
    try {
      event = d.stripe.webhooks.constructEvent(raw, req.headers.get("stripe-signature") ?? "", d.endpointSecret); // default 300 s tolerance
    } catch {
      return new Response("bad signature", { status: 400 });
    }
    if (!HANDLED.has(event.type)) return new Response(null, { status: 200 });
    if (await d.seen.has(event.id)) return new Response(null, { status: 200 }); // duplicate delivery
    await d.apply(event);
    await d.seen.add(event.id);
    return new Response(null, { status: 200 });
  };
}
