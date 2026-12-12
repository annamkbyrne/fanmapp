---
name: agent-console-ops
description: "Operate the in-app Agent Console day to day: review proposals, approve/reject, handle stale proposals, watch jobs and spend, rotate tokens, read the audit log. Use when running or supporting the console."
when_to_use: "Led by agent-console-engineer; shared with orchestrator, security-expert, meta-agent, netlify-engineer. Roster skill S25."
---

# Agent Console operations

Reference: `docs/04-agent-console.md`.

## Daily
- Check the **jobs** view for `failed`, `needs_input` or stuck `running` jobs (lease expired with no progress). Re-queue or close them with a note.
- Check the **spend** view against `CONSOLE_DAILY_BUDGET_USD`, and investigate spikes.
- Check the **audit log** for failed logins and unexpected approvals.

## Reviewing a proposal
1. Read the agent's summary and rationale.
2. Read **every** file diff. Confirm the allow-list results are all green.
3. Watch for: hidden instructions in content, links to unknown domains, script tags in content, changes to auth or payment code in `src/**` (should be marked high risk and sent through the PR flow), and unlabeled sample data.
4. **Approve** (re-confirm when asked) or **Reject** with a note that goes back to the agent.

## Stale proposals
If Approve returns `stale` because `main` moved, ask the agent to re-run against the new `main` and review the fresh diff. Never force.

## Token and secret rotation
- `GITHUB_TOKEN`: rotate before its 90-day expiry. Create a new fine-grained token (only `fanmapp`, Contents: write), update Netlify, redeploy, revoke the old one.
- `CONSOLE_SESSION_SECRET`: rotate after any suspected compromise (this logs everyone out).
- Record each rotation in the audit log.

## Incidents
A suspicious approval, leaked token or budget blowout means: pause the console (set `CONSOLE_DISABLED=true` and redeploy), revoke tokens, roll back the deploy, then follow the monitoring-incident-response skill.
