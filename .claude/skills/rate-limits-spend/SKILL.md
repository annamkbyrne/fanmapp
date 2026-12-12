---
name: rate-limits-spend
description: "Control abuse and cost: Netlify code-based rateLimit rules, app-level budgets and quotas in Blobs, max_tokens and loop caps, the members' monthly AI quota. Use when exposing any endpoint that costs money or can be abused."
when_to_use: "Led by netlify-engineer; shared with security-expert, agent-console-engineer, api-integration-expert, payments-membership-engineer. Roster skill S19."
---

# Rate limiting and spend control

## Layer 1: Netlify edge rules (in the function `config`)
```ts
export const config: Config = { path: "/api/console/chat",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] } };
```
- `windowSize` is at most 180 s. `action: "rewrite"` with `to` sends over-limit requests to a page instead of returning `429`.
- **Rules per project: 2 on Free/Personal, 5 on Pro.** They can't be defined in `netlify.toml` for functions. Enforcement can lag by up to 10 s.
- Priority order for the rules: console login → console chat → assistant → console jobs → approve.

## Layer 2: app budgets (Blobs, strong consistency)
- `budget/{date}`: running totals of Claude tokens and estimated USD from each response's `usage`. Hard stop at `CONSOLE_DAILY_BUDGET_USD`.
- `quota/{memberId}/{yyyy-mm}`: funding assistant questions. **Free = 3 a month**, Members unlimited (with a soft abuse cap). Check **before** calling Claude.
- Caps on jobs per day and proposals per day.

## Layer 3: per-request caps
`max_tokens` per route · at most 25 tool-loop iterations per job · proposal size limits · `effort: "low"` for chat.

## User messages
- Over quota: explain kindly what happened and show the upgrade path (Member: unlimited questions).
- Over budget: "The assistant is resting for today."
- Never show an error code.

## Monitoring
Alert at 80% of the daily budget, and on any `429` spike (see the monitoring-incident-response skill). The AI Gateway, if used, adds its own team-wide per-minute limit.
