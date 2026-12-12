# Stripe subscriptions, Checkout and the events FANM uses

Sources (retrieved 2026-12-12):
- https://docs.stripe.com/billing/subscriptions/webhooks
- https://docs.stripe.com/billing/subscriptions/overview
- https://docs.stripe.com/payments/checkout/fulfill-orders
- https://docs.stripe.com/billing/subscriptions/cancel
- https://docs.stripe.com/refunds

## Events and what they mean for access
| Event | Meaning | FANM action |
|---|---|---|
| `checkout.session.completed` | The customer finished Checkout. For subscriptions, `session.subscription` is set. | Link the customer to the member (`client_reference_id`). Fulfill only if `payment_status` is `paid` (or `no_payment_required`). |
| `customer.subscription.created` / `.updated` | The subscription changed (status, price, `cancel_at_period_end`) | Recompute the tier from `status` and `items[0].price` |
| `invoice.paid` | A renewal payment succeeded | Extend access and reset the monthly AI quota |
| `invoice.payment_failed` | A renewal failed, and the subscription may become `past_due` | Send a gentle "update your card" email. Keep access through Stripe's retry period (Smart Retries). |
| `customer.subscription.deleted` | The subscription ended | Drop to Free. Keep the member's data. |

- **Fulfillment rule (Stripe):** fulfill from the webhook, not from the success page redirect. The fulfill function should be safe to call more than once for the same session.
- **Subscription statuses:** `incomplete`, `incomplete_expired`, `trialing`, `active`, `past_due`, `canceled`, `unpaid`, `paused`. **Paid access means `active` or `trialing`,** plus a FANM-chosen grace period for `past_due`.
- **Cancel at period end:** `cancel_at_period_end: true` keeps access until `current_period_end`.
- **Refunds** are made on the PaymentIntent or charge with `stripe.refunds.create({ payment_intent })`. A refund doesn't cancel the subscription by itself.

## Stripe Customer Portal
Hosted pages for updating the card, cancelling and viewing invoices: `stripe.billingPortal.sessions.create({ customer, return_url })`. This avoids building card UI.
