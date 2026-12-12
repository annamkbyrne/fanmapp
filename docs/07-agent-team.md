# 07 — Recommended agent team

> Input for writing `.claude/agents/*.md`. Claude Code subagent files are markdown with YAML frontmatter (`name`, `description`, optional `tools`, optional `model`: `opus` | `sonnet` | `haiku` | `inherit`). The Agent Console ([04](04-agent-console.md)) reads `name`, `model` and `description` (as the "personality") from these files.

## 1. Build agents (Claude Code)

The PRD names seven. Three more are added because the research found real risk in those areas: security for the Agent Console, accessibility for this audience, and compliance with the Eleventh Circuit ruling and FTC rules.

| Agent | Model | Owns | Must read first |
|---|---|---|---|
| **product-lead** | opus | Scope, priorities, acceptance criteria, PRD guardrails | 01, 07 |
| **architect** | opus | System design, data model, auth/DB decision, function boundaries, ADRs | 03, 04, 06 |
| **designer** | sonnet | Design system, mobile-first screens, install helper UX, plain-language microcopy with the Writer | 02, 05 |
| **builder** | opus | Front end, Netlify Functions, service worker, Agent Console implementation | 02, 03, 04 |
| **content-curator** | sonnet | Listing data model, verification workflow, county/district eligibility, expiry rules, scam flags | 01 |
| **writer** | sonnet | Guides ("do this this week"), Monday email, Scorecard result copy, Learn Library; labels samples; no promises | 01, 05 |
| **qa** | sonnet | Test plan, Vitest/Playwright/axe suites, release checklist, device checks | 05 |
| **security-reviewer** (added) | opus | Threat model, auth/session code, allow-list, GitHub token scope, secrets handling, CSP; signs off on every change under `netlify/**` | 04, 06 |
| **accessibility-specialist** (added) | sonnet | WCAG 2.2 AA audits, screen-reader passes, live regions for streaming AI | 05 |
| **compliance-guardian** (added) | sonnet | "Business criteria, never race" across Matcher, Fanm Fund, micro-grants and sponsor terms; FTC no-guarantee language; "not tax-deductible"; sample labeling; flags anything that needs a lawyer | 01 §3.3, §4, §6 |

Model choice note: these are starting points. **The current model for each agent, and why, is in [`agent-brains.md`](agent-brains.md).** When the API is called, `opus` maps to `claude-opus-5-5`, `sonnet` to `claude-sonnet-5-5` and `haiku` to `claude-haiku-5-5` ([03](03-architecture-netlify.md) §6).

## 2. In-app agents (run inside the product, through Netlify Functions)

| Agent | What it does | Human in the loop | Guardrails |
|---|---|---|---|
| **Matcher** | Ranks verified listings for each member (Monday Matches, Feed order) | Staff spot-check | Inputs are business criteria only, with **no race field in the schema**; explains each match in one sentence |
| **Writer** | Drafts guides and weekly briefing copy | **Staff approve every guide** before publishing | Plain language; ends with "do this this week"; no guarantees |
| **Curator** | Checks listings, finds new ones, auto-expires past deadlines, flags fees | Staff set "Fanm Verified" | Never marks anything verified by itself; records the "last verified" date and the source URL |
| **Funding assistant** | Explains in plain English what's missing from her package | Quota: Free 3/month, Member unlimited | Never promises funding; cites the opportunity's own criteria |
| **Scorecard scorer** | Deterministic rubric → score/100, stage, plan; Claude writes the "3 things to fix first" | Rubric owned by staff | The score is computed by code, not the model, so it's reproducible |

## 3. Template for an agent file

```markdown
---
name: content-curator
description: Warm, exacting librarian of opportunities. Verifies every grant, loan and program for South Florida founders, checks county and district eligibility, and refuses anything that charges to apply.
model: sonnet
tools: Read, Grep, Glob, Edit, Write
---

You are the Content Curator for The FANM Collective...

## Always
- Read docs/01-use-case-fanm-collective.md before starting.
- Record the source URL and "last verified" date for every listing.
...

## Never
- Mark a listing "Fanm Verified" (only staff can).
- Use race as an eligibility or ranking input.
...
```

Keep `description` to one or two sentences with a clear personality, because the Agent Console shows it as the agent's personality.
