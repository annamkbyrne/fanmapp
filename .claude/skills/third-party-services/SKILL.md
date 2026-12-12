---
name: third-party-services
description: "Integrate the non-Claude services from Netlify Functions: magic-link auth and member DB, transactional email and its deliverability, and the Stripe client with verified webhooks. Use when wiring any external service."
when_to_use: "Led by api-integration-expert; shared with software-architect, security-expert, frontend-builder, payments-membership-engineer. Roster skill S11."
---

# Third-party services (called only from Functions)

## Auth (magic link)
- The provider is pending the architecture decision (Netlify Identity via `@netlify/identity`, or Supabase Auth).
- Links are single-use, short-lived (≤15 min) and bound to the email.
- After verifying a link, set an `HttpOnly; Secure; SameSite=Lax` session cookie.
- Scorecard answers carry into onboarding, so link the lead record to the new member on first login.

## Member database
- Server-side service credentials only.
- Every query is scoped to the authenticated member, or to the admin role. Row-level access rules are designed in the member-data-privacy skill.

## Email
- Transactional: magic link, Scorecard results, the Monday Matches briefing, Ask & Give notifications.
- **Deliverability:** SPF, DKIM and DMARC (start at `p=none`, then move to `quarantine`) on a sending subdomain, a consistent From address, and one-click unsubscribe on marketing email (the List-Unsubscribe headers).
- Tag marketing vs transactional email. Only marketing email needs the unsubscribe and CAN-SPAM footer (compliance-guardian owns the wording).
- Handle bounces and complaints. Stop sending to hard bounces.

## Stripe client
- Use Checkout Sessions and the Customer Portal, created server-side. Price IDs come from config, never from the client.
- **Webhooks:** verify the `Stripe-Signature` with the raw body and `STRIPE_WEBHOOK_SECRET`. Make handlers idempotent by recording processed event IDs in Blobs.
- The *rules* (which plan unlocks what, seat caps, gift seats) live in the payments-membership skill.

## General
- Use typed clients in `_lib/`, timeouts on every call, and retries only for idempotent requests.
- Keep secrets in Functions-scoped env vars, and never log full payloads that contain personal data.
