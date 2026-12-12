---
name: team-orchestration
description: "Plan, route and run work across the FANM expert team: split goals into tasks, pick the right expert, run independent tasks in parallel, sequence dependencies and enforce review gates."
when_to_use: "Led by orchestrator; shared with product-lead, meta-agent. Roster skill S1."
---

# Team orchestration

## Loop
1. **Understand the goal.** Restate it, list the acceptance criteria (from product-lead or `docs/`), and name what is out of scope.
2. **Break it down.** Make tasks small enough for one expert to finish in one run. For each task, record: id, owner agent, inputs (files and docs), output (files or a decision), dependencies, and the review gate.
3. **Find the parallel set.** Tasks with no unmet dependencies and **no overlapping files** run at the same time. Launch them in a single turn with one Agent call per expert. Never give two agents write access to the same file in the same wave.
4. **Delegate with a full brief.** A subagent starts with no memory of this conversation. Every brief must include:
   - the goal and why it matters
   - exact files and paths it may change
   - the docs to read (`docs/0x-*.md`)
   - the acceptance criteria
   - the review gates it must pass
   - the handoff format to return (below)
5. **Collect handoffs.** Read every result. Route each item under *Needs from others* to the right expert in the next wave.
6. **Gate.** Before calling a task done, run the gates in the table below.
7. **Report.** Send the project lead a short status: done, in progress, blocked (and on whom), decisions needed.

## Review gates

| Change touches | Required reviewer |
|---|---|
| `netlify/**`, auth, secrets, GitHub token, allow-list, CSP | security-expert |
| Money, eligibility, ranking, public claims, sample data | compliance-guardian |
| Payments, plans, quotas | payments-membership-engineer + compliance-guardian |
| In-app agent prompt or model | ai-quality-evaluator |
| Community features | trust-and-safety |
| UI | ux-designer-apple-hig (Wren) for flow and accessibility; ui-designer-apple-liquid-glass (Sable) for visuals |
| Anything shipped | qa-engineer suites green on the Deploy Preview |

## Handoff format (every expert returns this)

```
HANDOFF
task: <id> | status: done | blocked | needs-review
changed: <files>
decisions: <bullets>
needs-from-others: <agent>: <request>   (one per line, or "none")
risks: <bullets or "none">
```

## Rules
- Experts never call each other. All handoffs go through you.
- Prefer parallel waves; serialize only on real dependencies or shared files.
- Don't do expert work yourself. Delegate it.
- Ask the project lead (the human) about scope changes, spending, legal questions, and anything that pushes to `main`.
