# The FANM Collective: research docs

Research and design context for the team of expert agents that will build **The FANM Collective**. It's a Progressive Web App (one build for phone and browser) deployed on Netlify: a South Florida funding and growth hub for Black women founders, from idea stage to about $250K a year in revenue.

> *"Nobody handed you the map. We're handing it down."*

Researched 2026-12-12 from the official docs: MDN (PWAs), Netlify (static deploys, Functions, environment variables, Blobs, time limits, background functions, AI Gateway, rate limiting), the Claude API (Messages, models, tool use, streaming) and the GitHub REST API (repository contents, Git database, fine-grained PATs). Each file ends with its sources.

## Index

| # | Topic | Read this if you are… |
|---|---|---|
| [01](01-use-case-fanm-collective.md) | **Use case: The FANM Collective**: users, problem evidence, the Eleventh Circuit *Fearless Fund* ruling, the existing FANM nonprofit name conflict, feature → agent map, guardrails | Everyone. Start here |
| [02](02-pwa-installability.md) | **PWA installability** on iPhone and Android, manifest, service worker plan, when to use Capacitor | Designer, Builder |
| [03](03-architecture-netlify.md) | **Architecture**: static Netlify site plus Functions, limits table, repo layout, `netlify.toml`, Claude API usage rules, deploy flow | Architect, Builder |
| [04](04-agent-console.md) | **Agent Console**: list agents, chat, propose → **Approve** → GitHub commit → redeploy; security (password gate, single-repo token, path allow-list, no browser secrets, rate limits) and long jobs within Netlify limits | Architect, Builder, Security |
| [05](05-testing-accessibility.md) | **Testing and accessibility**: WCAG 2.2 AA, unit/E2E/axe/Lighthouse, CI, content-policy lint | QA, Accessibility, everyone |
| [06](06-secrets-and-setup.md) | **API keys and setup**: is a key needed (yes, or use the AI Gateway), every env var, one-time owner checklist | Human owner, Builder |
| [07](07-agent-team.md) | **Agent team**: the seven PRD build agents plus Security, Accessibility and Compliance; in-app agents; agent file template | Product Lead, whoever writes `.claude/agents` |
| [roster](expert-roster.md) | **Expert roster**: all 19 agents (Juno the orchestrator, Tobi the meta-agent, Sable, Wren, …), one-line jobs, 30 skills and which agents share them. Built as `.claude/agents/` and `.claude/skills/`; see [`CLAUDE.md`](../CLAUDE.md) | Project lead, orchestrator, meta-agent |
| [knowledge](../knowledge/README.md) | **Agent knowledge**: one folder per agent with sourced reference notes from official docs (`docs/`) and tested worked examples (`examples/`); each agent reads its folder before answering | Every agent, meta-agent |
| [brains](agent-brains.md) | **Agent brains**: each agent's first name, model (opus or sonnet) and why, personality, and knowledge folder | Project lead, meta-agent, orchestrator |

## The ten facts most likely to change a design decision

1. **Netlify synchronous and streaming functions stop at 60 s; background functions at 15 min** (with a 256 KB payload and automatic retries); scheduled functions at 30 s. Long agent work = background job + Blobs checkpoints + polling. ([03](03-architecture-netlify.md), [04](04-agent-console.md))
2. **Environment variables in `netlify.toml` are invisible to functions,** and changes need a redeploy. ([06](06-secrets-and-setup.md))
3. **Netlify's AI Gateway can supply `ANTHROPIC_API_KEY` automatically** on credit-based plans. Your own key overrides it. ([06](06-secrets-and-setup.md))
4. **iPhone has no install prompt.** Users install via Share → Add to Home Screen. Web Push works on iOS 16.4+ **only after install** and only after a user tap. ([02](02-pwa-installability.md))
5. **Florida is in the Eleventh Circuit,** where *Fearless Fund* (2024) found a Black-women-only grant contest likely unlawful under § 1981. Every award and ranking must use business criteria only and be open to every eligible member. ([01](01-use-case-fanm-collective.md))
6. **An established Little Haiti nonprofit is called FANM** (originally "Fanm Ayisyen Nan Miyami") and does community economic development. Do a trademark check before launch. ([01](01-use-case-fanm-collective.md))
7. **The GitHub token must be fine-grained, limited to `annamkbyrne/fanmapp`, with Contents: write only.** Leaving out Workflows means it can't change CI. ([04](04-agent-console.md))
8. **Agents may never change the code that limits them.** `netlify/**`, `.claude/**`, `.github/**`, `netlify.toml`, `package*.json`, `scripts/**`, `public/sw.js` and the console UI are on the DENY list, and Approve re-checks it on the server. ([04](04-agent-console.md))
9. **Claude Opus 5.5 rejects disabled thinking, `budget_tokens`, forced `tool_choice` and prefill** (all return a 400). Use adaptive thinking, `effort`, `strict` tools and structured outputs. ([03](03-architecture-netlify.md))
10. **Netlify code-based rate limit rules are capped per project, and the cap varies by plan** (see [`knowledge/netlify-engineer/docs/rate-limiting-and-blobs.md`](../knowledge/netlify-engineer/docs/rate-limiting-and-blobs.md)), so pair them with app-level budgets in Blobs. ([04](04-agent-console.md))

## Research limits

- The sandbox couldn't reach `docs.netlify.com` or `docs.github.com` directly, so those pages were read through a scraping service (Firecrawl) on 2026-12-12. Figures are quoted from the scraped official pages.
- Market statistics in 01 marked **(secondary)** came from news write-ups of the primary reports and should be checked against the primary PDFs before they appear in public copy.
- Nothing here is legal advice. Items in 01 §3.3 and §4 need a Florida attorney.
