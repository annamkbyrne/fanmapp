# Payments and membership examples

| File | What it shows |
|---|---|
| `entitlements.mts` + test | Pure `can()` rules: Free gets 3 assistant questions a month and Member is unlimited, a 7-day `past_due` grace period, the grant-writing gate at **readiness ≥ 50** (not tier), and a Founding seat cap of 100 that holds under 130 concurrent claims |
| `webhook.mts` + test | Stripe webhook verification on the **raw** body. Tampered, re-serialized and replayed (>300 s) requests are rejected, duplicates are ignored, and unhandled types get 200. Uses `generateTestHeaderString`, with no network. |

Run: `cd knowledge && node --test "payments-membership-engineer/examples/*.test.mts"`

**Lesson:** the PRD's "50+" gate is a **readiness score**, not a member count. Always re-read `docs/01` for numbers.
