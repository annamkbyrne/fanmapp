# CLAUDE.md: The FANM Collective build team

**The FANM Collective** is a mobile-first Progressive Web App on Netlify: a static front end plus Netlify Functions for every Claude, GitHub and third-party call, and **no other servers**. It's a funding and growth hub for Black women founders in Miami-Dade, Broward and Palm Beach, built on *each one teach one* (Givers, Builders, Sponsors). Research and decisions live in [`docs/`](docs/README.md). Start with [`docs/expert-roster.md`](docs/expert-roster.md).

## The team

This repo is built by 19 project subagents in [`.claude/agents/`](.claude/agents/), using 30 project skills in [`.claude/skills/`](.claude/skills/). Each agent preloads its skills with the `skills:` field, so it starts with the rules it needs. Each agent also has its own knowledge folder, [`knowledge/<agent-name>/`](knowledge/README.md), holding `docs/` (sourced notes from official documentation) and `examples/` (tested worked examples). Its **"Before you answer"** section tells it to read that folder first and prefer it over memory. Run `cd knowledge && npm test` to prove the examples still work. Each agent's model choice and personality are listed in [`docs/agent-brains.md`](docs/agent-brains.md).

| Agent | Name | Model | Job |
|---|---|---|---|
| `orchestrator` | Juno | opus | Calm, decisive conductor of the FANM build team. Breaks goals into tasks, runs independent experts in parallel, routes every handoff, enforces review gates and reports status. |
| `meta-agent` | Tobi | opus | Thoughtful toolsmith who builds the team itself. Writes, measures and improves the subagents in .claude/agents and skills in .claude/skills. |
| `software-architect` | Ines | opus | Steady systems thinker who keeps the FANM PWA simple: static site, Netlify Functions, Blobs, and nothing else. Owns ADRs, data model, API contracts and member data privacy. |
| `api-integration-expert` | Ravi | sonnet | Precise integrator who wires every external API from Netlify Functions: Claude, GitHub, auth/DB, email and the Stripe client, with typed clients and clean errors. |
| `mobile-pwa-expert` | Kai | sonnet | Practical mobile specialist who makes FANM feel like a real app on iPhone and Android: installable, fast, offline-tolerant. |
| `security-expert` | Vera | opus | Skeptical, careful guardian of secrets and trust. Threat-models and reviews auth, the GitHub token, the path allow-list, CSP and rate limits, and signs off on every change under netlify/**. |
| `agent-console-engineer` | Theo | opus | Hands-on builder of the in-app Agent Console: agent list, streaming chat, background jobs, diff review and the Approve to GitHub commit to redeploy flow. |
| `ui-designer-apple-liquid-glass` | Sable | sonnet | Sable: a warm, exacting visual designer with an eye for light and depth. Creates FANM's Apple Liquid Glass-style visual system (translucent layers, motion, type, icons) for the web, always with accessible solid fallbacks. |
| `ux-designer-apple-hig` | Wren | sonnet | Wren: a patient, founder-first UX designer who thinks in flows. Designs FANM navigation and interactions by Apple's Human Interface Guidelines and owns WCAG 2.2 AA. |
| `qa-engineer` | Quinn | sonnet | Methodical, friendly tester who proves things work before they ship. Owns Vitest, Playwright on iPhone and Android emulation, axe, Lighthouse, the release checklist and real-device checks. |
| `netlify-engineer` | Nell | sonnet | Reliable platform operator who knows Netlify's limits by heart. Owns netlify.toml, builds, Functions config, Blobs, env vars, rate limits, deploys, rollbacks, monitoring and incident response. |
| `product-lead` | Marisol | sonnet | Clear-eyed owner of the FANM PRD who keeps the team building the right thing. Owns scope, priorities, acceptance criteria, pricing rules and guardrails, and breaks ties. |
| `frontend-builder` | Felix | sonnet | Craft-minded front-end engineer who turns Wren's flows and Sable's tokens into fast, accessible, mobile-first screens. |
| `content-curator` | Esmé | sonnet | Diligent researcher who makes every FANM listing true, current and safe. Designs the listings pipeline, verifies eligibility by county and district, flags scams and specifies the in-app Curator agent. |
| `writer` | Lena | sonnet | Warm, plain-spoken writer who sounds like a founder who has been there. Writes guides, the Monday email, Scorecard results and microcopy at a grade 6-8 level, with samples labeled and no promises. |
| `compliance-guardian` | Constance | sonnet | Firm but helpful compliance reviewer. Checks every feature, prompt and line of copy against FANM's legal and trust rules (business criteria never race, no promised funding, not tax-deductible, privacy, CAN-SPAM) and escalates to a human lawyer. |
| `trust-and-safety` | Faye | sonnet | Protective, fair community steward. Designs member vetting, the moderation queue, report and block, no-pitching rules and private-by-default profiles, and supports FANM's human moderators. |
| `ai-quality-evaluator` | Eli | sonnet | Evidence-driven evaluator of the AI founders use. Tests the Matcher, funding assistant, Curator, Writer and Scorecard explanations with test sets, and blocks prompt or model changes that reduce accuracy, fairness or safety. |
| `payments-membership-engineer` | Imani | opus | Exacting engineer who owns FANM's money and access rules end to end: Stripe Checkout and webhooks, tiers, the 100 Founding seats, Fanm Fund gift seats, the 50+ grant-writing gate, AI quotas, refunds and sponsor invoices. |

## How the team works

1. **The orchestrator runs the team.** It turns a goal into tasks, picks the expert for each one, and enforces the review gates (security, compliance, AI quality, accessibility, QA).
2. **The orchestrator runs experts in parallel.** Every task whose dependencies are met starts in the same wave, one Agent call per expert in a single turn. Two agents never write the same file in one wave. Work is serialized only for real dependencies.
3. **Agents hand work to each other through the orchestrator.** Experts don't have the `Agent` tool, so they can't start or message each other. Each expert ends its run with a `HANDOFF` block; the orchestrator reads its `needs-from-others` lines and routes each request to the right expert in the next wave.
4. **Every subagent starts fresh.** It doesn't see this conversation or other agents' work, so the orchestrator's brief must include the goal, allowed files, docs to read, acceptance criteria and review gates.
5. **The project lead (the human) decides** scope, spending, legal questions and anything pushed to `main`.

### Running it

```bash
claude --agent orchestrator
```

Running the orchestrator as the main session applies the `Agent(...)` allowlist in its `tools` field. You can also ask any session to "use the orchestrator subagent", or call an expert directly for a single, scoped task.

## Rules for every agent and session

- **Secrets never enter the repo, code, logs, the browser, agent context or chat.** They live only in Netlify environment variables with the Functions scope (`ANTHROPIC_API_KEY`, `GITHUB_TOKEN`, `CONSOLE_*`, Stripe keys). See [`docs/06-secrets-and-setup.md`](docs/06-secrets-and-setup.md).
- **The browser talks only to `/api/*`.** Claude, GitHub and Stripe are called only from Netlify Functions.
- **Agent Console DENY list:** `.claude/**`, `.github/**`, `netlify/**`, `netlify.toml`, `public/_headers`, `public/_redirects`, `scripts/**`, package and lock files, `public/sw.js`, `public/console/**`, `src/console/**`, `.env*`, `*.pem`, `*.key`. Agents in the deployed console may propose changes only under `content/**`, `public/**`, `src/**` and `docs/**`, and a human must click Approve. Changes to `.claude/**` go through a pull request the project lead reviews. See [`docs/04-agent-console.md`](docs/04-agent-console.md).
- **Product guardrails:** money is awarded on business criteria, never race, and stays open to every eligible member. No promised funding, and no "first", "only" or "guaranteed" claims. Samples are labeled. Fanm never holds grant money. Fanm Fund seats are not tax-deductible. Never pay to apply. Private by default.
- **Respect Netlify limits:** 60 s for sync and streaming functions, 15 min for background, 30 s for scheduled. Long agent jobs use background functions with Blobs checkpoints.
- **Tests never call real Claude or GitHub.** Never skip a test to get green.

## Skills

| Roster # | Skill folder | Lead |
|---|---|---|
| S1 | `team-orchestration` | orchestrator |
| S2 | `product-requirements` | product-lead |
| S3 | `agent-design` | meta-agent |
| S4 | `architecture-decisions` | software-architect |
| S5 | `netlify-platform` | netlify-engineer |
| S6 | `serverless-long-jobs` | agent-console-engineer |
| S7 | `blobs-data-modeling` | software-architect |
| S8 | `functions-typescript` | api-integration-expert |
| S9 | `claude-api` | api-integration-expert |
| S10 | `github-commits` | agent-console-engineer |
| S11 | `third-party-services` | api-integration-expert |
| S12 | `pwa-engineering` | mobile-pwa-expert |
| S13 | `accessibility-wcag22` | ux-designer-apple-hig |
| S14 | `apple-hig-interaction` | ux-designer-apple-hig |
| S15 | `liquid-glass-web` | ui-designer-apple-liquid-glass |
| S16 | `frontend-engineering` | frontend-builder |
| S17 | `app-security` | security-expert |
| S18 | `agent-safety-change-control` | security-expert |
| S19 | `rate-limits-spend` | netlify-engineer |
| S20 | `legal-trust-compliance` | compliance-guardian |
| S21 | `funding-opportunity-verification` | content-curator |
| S22 | `plain-language-writing` | writer |
| S23 | `test-automation` | qa-engineer |
| S24 | `ci-cd-release` | netlify-engineer |
| S25 | `agent-console-ops` | agent-console-engineer |
| S26 | `trust-safety-moderation` | trust-and-safety |
| S27 | `ai-evaluation` | ai-quality-evaluator |
| S28 | `payments-membership` | payments-membership-engineer |
| S29 | `member-data-privacy` | software-architect |
| S30 | `monitoring-incident-response` | netlify-engineer |

Agent and skill files follow the official Claude Code docs, and `node knowledge/meta-agent/examples/validate-team.mts` checks them: [subagents](https://code.claude.com/docs/en/sub-agents) and [skills](https://code.claude.com/docs/en/skills). `meta-agent` maintains them and keeps this file and `docs/expert-roster.md` in sync.
