---
name: monitoring-incident-response
description: "Watch the live FANM app and respond to incidents: function errors and logs, deploy health, Claude/Netlify spend, alerts, the incident runbook (rollback, revoke tokens, pause the Agent Console) and post-incident notes. Use for production health or any outage."
when_to_use: "Led by netlify-engineer; shared with security-expert, agent-console-engineer, api-integration-expert, orchestrator. Roster skill S30."
---

# Production monitoring and incident response

## Watch
- **Functions:** error rate, duration near limits (sync >45 s, background >12 min), cold starts. Use Netlify function logs and Observability / Function Metrics, depending on the plan.
- **Deploys:** failed builds, rate-limit rule validation in the deploy log, and smoke tests after each deploy.
- **Spend:** the Claude `usage` totals (budget store), the Netlify credit or bandwidth trend, and AI Gateway usage if it's on.
- **Security signals:** failed-login spikes, `429` spikes, unexpected console approvals, webhook signature failures.
- **Email:** bounce and complaint rates.

## Alerts (minimum)
Error rate >2% for 5 min · daily AI budget at 80% and 100% · any console approval outside working hours · 10+ failed console logins per hour · deploy failure on `main` · webhook failures.

## Severity
- **SEV1:** the site is down, data is exposed, or a token has leaked.
- **SEV2:** a core flow is broken (login, Feed, payments).
- **SEV3:** a degraded or non-core flow.

## Runbook
1. **Stabilize:** publish the last good deploy in Netlify (instant rollback).
2. **Contain:**
   - Leaked secret: revoke and rotate it (`GITHUB_TOKEN`, `ANTHROPIC_API_KEY`, Stripe keys, console secrets), update Netlify, redeploy.
   - Agent Console misuse: set `CONSOLE_DISABLED=true` and redeploy.
   - Runaway spend: lower `CONSOLE_DAILY_BUDGET_USD` to 0.
3. **Communicate:** tell the project lead immediately for SEV1 or SEV2. If member data may be exposed, compliance-guardian assesses notification duties.
4. **Fix forward:** a PR with a test that reproduces the bug, through the normal gates.
5. **Post-incident note** (`docs/incidents/YYYY-MM-DD-title.md`): timeline, cause, impact, what went well or badly, and follow-ups with owners.
