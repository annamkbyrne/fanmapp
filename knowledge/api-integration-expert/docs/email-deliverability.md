# Email deliverability: Gmail sender rules and one-click unsubscribe

Sources (retrieved 2026-12-12):
- https://support.google.com/a/answer/81126 (Email sender guidelines)
- https://www.rfc-editor.org/rfc/rfc8058 (One-click List-Unsubscribe)
- https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business

## Gmail: all senders
- Set up **SPF or DKIM**.
- Have valid forward and reverse DNS (PTR) for sending IPs, and use TLS.
- Keep the spam rate in Postmaster Tools **below 0.10%**, and never let it reach **0.30%**.
- Format messages per RFC 5322.

## Gmail: bulk senders (5,000+ messages a day to Gmail)
- Use **SPF and DKIM and DMARC**. The DMARC policy can be `p=none`. The From domain must be **aligned** with SPF or DKIM.
- **One-click unsubscribe** (RFC 8058) on marketing and subscribed messages, plus a visible unsubscribe link in the body. Honor it within **2 days**.
- DKIM keys should be at least 1024 bits; **2048 is recommended**.

## RFC 8058 one-click
- Include both headers:
  - `List-Unsubscribe: <https://…>` (it may also include a `mailto:`)
  - `List-Unsubscribe-Post: List-Unsubscribe=One-Click`
- The receiver sends an **HTTPS POST** to the URL with the body `List-Unsubscribe=One-Click`. The URL must identify the recipient by itself (an opaque token, **no cookies or extra steps**). GET must **not** unsubscribe, because link scanners prefetch URLs.
- The message **must have a DKIM signature that covers both headers**.

## CAN-SPAM, in short (compliance-guardian has the details)
Honest headers and subject line, a postal address, a clear opt-out, and opt-outs honored within **10 business days**.

## FANM decision
- The Monday email is sent from a subdomain (for example `mail.` on our domain), with SPF, DKIM (2048-bit) and DMARC `p=none` at first, moving to `quarantine` after 30 clean days.
- The unsubscribe token is HMAC-signed and keyed to the member ID and list.
