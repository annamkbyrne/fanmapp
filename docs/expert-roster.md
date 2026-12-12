# Expert roster: the agent team for The FANM Collective

> **Decision on record:** The FANM Collective is a PWA on Netlify, made of a static front end plus Netlify Functions for the Claude and GitHub calls. **There are no other servers.** Outside services (member database and auth, email, payments) are called only from Netlify Functions.
>
> This roster lists every expert (agent) needed to **design, build, test and deploy** the app, and to **run its Agent Console**. Each entry becomes a file in `.claude/agents/<name>.md`. See [07-agent-team.md](07-agent-team.md) for the file template; the Agent Console reads `name`, `model` and `description` from those files.

## A note on "OpenAI"

**No OpenAI model or API is used anywhere in this design.** All AI calls go to the **Claude API** (Anthropic Messages API), made from Netlify Functions with `@anthropic-ai/sdk`. The other APIs are GitHub REST plus the member-data, email and payment services. So the required "API integration expert" covers **Claude and every other external API**, not OpenAI.

---

> **Built:** every agent below is a project subagent in [`.claude/agents/`](../.claude/agents/), and every skill is a project skill in [`.claude/skills/`](../.claude/skills/) (the skill folder for each S-number is listed in [`CLAUDE.md`](../CLAUDE.md)). Agents preload their skills with the `skills:` field.

## 1. The roster

**Required (11)**

| # | Agent file | Name | Model | One-line job |
|---|---|---|---|---|
| 1 | `orchestrator` | **Juno** | opus | Runs the team: breaks work into tasks, assigns them to the right expert, sequences handoffs, enforces review gates, and reports status to the project lead. |
| 2 | `meta-agent` | **Tobi** | opus | Builds, tunes and retires the agents themselves: writes and revises `.claude/agents/*.md`, measures each agent's output, and fixes prompts, tools and models. |
| 3 | `software-architect` | **Ines** | opus | Owns the system design (static site + Functions + Blobs + external services), data model, API contracts and architecture decision records (ADRs). Also owns the member database: who can see which rows (private by default), migrations, backups and data deletion. |
| 4 | `api-integration-expert` | **Ravi** | sonnet | Integrates every external API from Functions: Claude (Messages, tools, streaming, models), GitHub REST, auth/DB and email, with typed clients, retries and error mapping. Also owns email deliverability (SPF, DKIM, DMARC) for the Monday email and magic links. |
| 5 | `mobile-pwa-expert` | **Kai** | sonnet | Makes the app installable and offline-capable on iPhone and Android: manifest, service worker, iOS install helper, Web Push, Badging, and the Capacitor readiness call. |
| 6 | `security-expert` | **Vera** | opus | Threat-models and reviews everything that touches secrets, auth, the GitHub token, the path allow-list, CSP and rate limits; signs off on every change under `netlify/**`. |
| 7 | `agent-console-engineer` | **Theo** | opus | Builds and runs the Agent Console: agent manifest, streaming chat, background job worker, proposal diffs, and the Approve → GitHub commit → redeploy flow. |
| 8 | `ui-designer-apple-liquid-glass` | **Sable** | sonnet | Creates the visual system in an Apple Liquid Glass style (translucent layered surfaces, depth, motion, typography, icons) adapted for the web, with accessible fallbacks. |
| 9 | `ux-designer-apple-hig` | **Wren** | sonnet | Designs flows and interaction by Apple's Human Interface Guidelines: navigation, onboarding, Scorecard, Feed, Shortlist, Ask & Give, the install helper, and the console's review UX. |
| 10 | `qa-engineer` | **Quinn** | sonnet | Owns the test strategy and suites (Vitest, Playwright on iPhone/Android emulation, axe, Lighthouse), the release checklist and real-device checks. |
| 11 | `netlify-engineer` | **Nell** | sonnet | Owns the Netlify platform: `netlify.toml`, builds, Functions config and limits, background and scheduled functions, Blobs, env vars, rate-limit rules, Deploy Previews, rollbacks. Also owns production monitoring, alerts, AI spend tracking and incident response. |

**Added because the PRD names them or the app needs them (8)**

| # | Agent file | Name | Model | One-line job |
|---|---|---|---|---|
| 12 | `product-lead` | **Marisol** | sonnet | Owns the PRD: scope, priorities, acceptance criteria, pricing rules and the product guardrails. Breaks ties the orchestrator can't. *(Named in the PRD.)* |
| 13 | `frontend-builder` | **Felix** | sonnet | Implements the member-facing features (Scorecard, Monday Matches, Feed, Shortlist, Fanm Path, Library, Ask & Give, pods, directory) from Wren's flows and Sable's system. *(The PRD's "Builder".)* |
| 14 | `content-curator` | **Esmé** | sonnet | Designs and runs the listings pipeline: data model, county/district eligibility, verification workflow, "last verified" dates, auto-expiry and scam flags. Also specifies the in-app Curator agent. *(Named in the PRD.)* |
| 15 | `writer` | **Lena** | sonnet | Writes all copy and guides in plain language: Library guides ending in "do this this week", the Monday email, Scorecard results, microcopy, with samples labeled and no promises. Also specifies the in-app Writer agent, and owns Spanish and Haitian Creole versions once that's decided. *(Named in the PRD.)* |
| 16 | `compliance-guardian` | **Constance** | sonnet | Checks that every feature, prompt and line of copy follows the legal and trust rules: business criteria never race (Eleventh Circuit, *Fearless Fund*), no promised funding (FTC), "not tax-deductible", Fanm never holds grant money, sample labeling, and the FANM name check. Also owns privacy: the privacy policy, how long founders' revenue and funding packages are kept, and CAN-SPAM rules for the Monday email. Escalates to a human lawyer. *(Needed because of findings in [01](01-use-case-fanm-collective.md).)* |
| 17 | `trust-and-safety` | **Faye** | sonnet | Designs and runs community safety: member vetting, moderation queue, report and block, "no pitching without permission", private-by-default profiles, and messages that open only after a Giver accepts. Supports the human moderators named in the PRD. *(The PRD's Safety section had no owner.)* |
| 18 | `ai-quality-evaluator` | **Eli** | sonnet | Tests the in-app agents founders use (Matcher, funding assistant, Curator, Writer, Scorecard explanations) with test sets and scoring, and blocks prompt or model changes that make them less accurate, unfair or promise funding. *(meta-agent tunes the build agents; nobody was checking the product's AI.)* |
| 19 | `payments-membership-engineer` | **Imani** | opus | Owns money and access end to end: Stripe Checkout, subscriptions and webhooks; Free, Member and Circle tiers; Founding Member seats capped at 100; Fanm Fund gift seats and the waiting list; the grant-writing add-on gated at a readiness score of 50+; the conditional 90-day guarantee; the AI quota per tier; refunds, cancellations and sponsor invoices. *(Pricing rules are too intricate to leave split.)* |

**Considered and not added as separate agents**

- *Accessibility specialist:* a shared skill held by Wren, Sable, frontend-builder and qa-engineer (see S13).
- *Database or back-end engineer:* there is no server to run. The member database sits with software-architect (S29) and the service calls with api-integration-expert.
- *DevOps / site reliability:* covered by netlify-engineer, including monitoring and incident response (S30).
- *Data analyst:* not needed until the post-launch results dashboard.
- *Growth, SEO and analytics:* worth adding once the Scorecard is live as the main way people find the app.
- *Lawyer, moderators, sponsor partnerships:* these are people, not agents. Agents prepare the work and the people decide.

**Not team members:** the in-app agents (Matcher, Curator, Writer, Funding assistant, Scorecard scorer) are product features. They are specified by content-curator and writer, built by api-integration-expert and frontend-builder, tested by ai-quality-evaluator, and checked by compliance-guardian.

---

## 2. Skills, and which agents share them

Each skill lists **Leads** (accountable) and **Shares** (uses it regularly or reviews against it).

### Leadership and process

**S1 · Team orchestration and task routing**
Turn goals into small tasks, pick the right agent, sequence dependencies, run review gates, keep a status log.
- **Leads:** orchestrator
- **Shares:** product-lead, meta-agent

**S2 · Product requirements and acceptance criteria**
Turn the PRD into user stories with testable acceptance criteria; keep pricing and quota rules exact (Free 3 AI questions/month, grant writing only at a readiness score of 50+, and so on).
- **Leads:** product-lead
- **Shares:** orchestrator, ux-designer-apple-hig (Wren), qa-engineer, compliance-guardian, payments-membership-engineer, trust-and-safety

**S3 · Agent design and prompt engineering**
Write agent definitions (frontmatter, persona, Always/Never rules, tools, model choice), test them on real tasks, iterate. Also covers the system prompts for the in-app agents and console agents.
- **Leads:** meta-agent
- **Shares:** agent-console-engineer, api-integration-expert, writer, content-curator, ai-quality-evaluator

**S4 · Architecture decisions and documentation**
Write ADRs; define the boundaries between static front end, Functions, Blobs and external services; and keep `docs/` current.
- **Leads:** software-architect
- **Shares:** netlify-engineer, security-expert, agent-console-engineer, api-integration-expert

### Platform and back end (serverless)

**S5 · Netlify platform: builds, Functions, limits, deploys**
Write `netlify.toml` and the function `config`. Design around the limits: 60 s for sync and streaming functions, 15 min for background, 30 s for scheduled, 6 MB / 20 MB / 256 KB payloads. Run Deploy Previews and rollbacks.
- **Leads:** netlify-engineer
- **Shares:** software-architect, agent-console-engineer, api-integration-expert, mobile-pwa-expert

**S6 · Long-running jobs within serverless limits**
Run background functions with checkpoints in Blobs (strong consistency), leases for idempotent retries, chained continuation past 15 minutes, polling or SSE status, and scheduled "kick" functions.
- **Leads:** agent-console-engineer
- **Shares:** netlify-engineer, software-architect, content-curator (Curator sweeps), qa-engineer

**S7 · Netlify Blobs and data modeling**
Design key schemes, choose the consistency mode, decide what lives in Blobs (jobs, proposals, sessions, counters) and what lives in the member database.
- **Leads:** software-architect
- **Shares:** netlify-engineer, agent-console-engineer, content-curator

**S8 · TypeScript and Node.js for Functions**
Write ESM `.mts` handlers using web `Request`/`Response`, streaming bodies, typed clients and shared `_lib` modules.
- **Leads:** api-integration-expert
- **Shares:** agent-console-engineer, netlify-engineer, frontend-builder, qa-engineer

### AI and external APIs

**S9 · Claude API**
Messages API with the official SDK; model map (`claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`); adaptive thinking and `effort`; strict tool schemas (no forced `tool_choice`, no prefill); streaming; refusal handling and `fallbacks`; prompt caching; usage accounting.
- **Leads:** api-integration-expert
- **Shares:** agent-console-engineer, meta-agent, software-architect, security-expert (reviews), ai-quality-evaluator

**S10 · GitHub REST and commits from Functions**
Fine-grained token (only `annamkbyrne/fanmapp`, Contents: write); Contents API; atomic multi-file commits through the Git Database API (blobs → tree → commit → ref, `force:false`); base-SHA stale check; the PR-flow option.
- **Leads:** agent-console-engineer
- **Shares:** api-integration-expert, security-expert, netlify-engineer

**S11 · Third-party services: auth/DB, email, payments**
Magic-link auth, the member database, transactional email (magic link, Monday email) and its deliverability (SPF, DKIM, DMARC), and the Stripe client. All called only from Functions, with webhook signature checks. Payment *rules* are S28.
- **Leads:** api-integration-expert
- **Shares:** software-architect, security-expert, frontend-builder, payments-membership-engineer

### Front end, PWA and design

**S12 · PWA engineering**
Manifest (192/512 icons, `id`, `start_url`, `display`), service worker caching strategies, never caching `/console` or `/api/console`, the update toast, the iOS Add to Home Screen helper, Web Push after install, Badging, and the Capacitor decision.
- **Leads:** mobile-pwa-expert
- **Shares:** frontend-builder, netlify-engineer, ux-designer-apple-hig (Wren), qa-engineer

**S13 · Accessibility (WCAG 2.2 AA)**
Contrast, target size (24 px minimum, aim for 44 px), keyboard and focus not obscured, accessible authentication, redundant entry, live regions for streaming AI, reduced motion and reduced transparency, screen-reader passes.
- **Leads:** ux-designer-apple-hig (Wren)
- **Shares:** ui-designer-apple-liquid-glass (Sable), frontend-builder, qa-engineer, writer (plain language)

**S14 · Apple Human Interface Guidelines: interaction and flows**
Navigation patterns (tab bar, sheets, lists), clarity and deference, onboarding in 5 questions, progressive disclosure, native-feeling gestures with button alternatives, empty and error states.
- **Leads:** ux-designer-apple-hig (Wren)
- **Shares:** ui-designer-apple-liquid-glass (Sable), mobile-pwa-expert, frontend-builder

**S15 · Liquid Glass visual design for the web**
Translucent layered materials (`backdrop-filter`, layered shadows, specular highlights), depth and motion, SF-style type scale with web-safe fonts, icon system, design tokens. Includes **solid fallbacks** for low-power devices, `prefers-reduced-transparency`, `prefers-reduced-motion` and contrast compliance.
- **Leads:** ui-designer-apple-liquid-glass (Sable)
- **Shares:** ux-designer-apple-hig (Wren), frontend-builder

**S16 · Front-end engineering (mobile-first)**
Semantic HTML, responsive CSS, a component library from Sable's tokens, small JS bundles, forms and validation, and the streaming chat UI.
- **Leads:** frontend-builder
- **Shares:** agent-console-engineer (console UI), mobile-pwa-expert, ui-designer-apple-liquid-glass (Sable)

### Security and trust

**S17 · Application security and threat modeling**
Password gate (scrypt hash, signed `HttpOnly; Secure; SameSite=Strict` session), CSRF, brute-force lockout, CSP and security headers, secrets kept only in Functions-scoped env vars, secret scanning, the audit log.
- **Leads:** security-expert
- **Shares:** agent-console-engineer, netlify-engineer, api-integration-expert, software-architect, payments-membership-engineer (webhook signatures)

**S18 · Agent safety and change control**
Path allow-list and DENY list (agents can't edit `netlify/**`, `.claude/**`, `.github/**`, `netlify.toml`, `package*.json`, `scripts/**`, `public/sw.js`, the console UI); re-validation on Approve; prompt-injection defenses; least-privilege tools; human diff review.
- **Leads:** security-expert
- **Shares:** agent-console-engineer, meta-agent, orchestrator, qa-engineer

**S19 · Rate limiting and spend control**
Netlify `config.rateLimit` (2 rules per project on Free, 5 on Pro), app-level budgets in Blobs, `max_tokens` and loop caps, the members' AI quota.
- **Leads:** netlify-engineer
- **Shares:** security-expert, agent-console-engineer, api-integration-expert, payments-membership-engineer (AI quota per tier)

**S20 · Legal and trust compliance**
Business-criteria-only eligibility and ranking (no race field in Matcher inputs), FTC no-guarantee rules, "never pay to apply", "not tax-deductible", sample labeling, privacy by default, the FANM name check, and knowing when to escalate to a lawyer.
- **Leads:** compliance-guardian
- **Shares:** product-lead, writer, content-curator, api-integration-expert (Matcher schema), trust-and-safety, payments-membership-engineer (guarantee and refund terms)

### Content and data

**S21 · Funding-opportunity research and verification**
Find and verify grants, loans and programs in Miami-Dade (by commission district), Broward and Palm Beach; record source URL, eligibility, deadline and "last verified"; auto-expiry; scam flags.
- **Leads:** content-curator
- **Shares:** compliance-guardian, writer

**S22 · Plain-language writing and microcopy**
Grade 6–8 reading level, one action per screen, "do this this week" endings, honest error and empty states, translation-ready strings, and Spanish and Haitian Creole versions once decided.
- **Leads:** writer
- **Shares:** ux-designer-apple-hig (Wren), content-curator, compliance-guardian, ux-designer-apple-hig (Wren) for translated layouts

### Quality and release

**S23 · Test automation**
Vitest unit tests (allow-list, auth, GitHub stale check, quotas, Scorecard rubric); Playwright end-to-end tests on emulated iPhone 14 (WebKit) and Pixel 7 (Chromium); `@axe-core/playwright`; Lighthouse CI; mocked Claude and GitHub (never real calls in CI).
- **Leads:** qa-engineer
- **Shares:** frontend-builder, agent-console-engineer, api-integration-expert, mobile-pwa-expert, ai-quality-evaluator, payments-membership-engineer

**S24 · CI/CD and release management**
GitHub Actions checks, Deploy Preview testing, gating merges, a release checklist, real-device install checks, rollback drills.
- **Leads:** netlify-engineer
- **Shares:** qa-engineer, orchestrator, security-expert

**S25 · Agent Console operations**
Running the console day to day: reviewing proposals, approving or rejecting, watching jobs and spend, rotating tokens, handling stale proposals, reading the audit log.
- **Leads:** agent-console-engineer
- **Shares:** orchestrator, security-expert, meta-agent, netlify-engineer


### Community, AI quality, money, data and operations (added)

**S26 · Trust & safety and community moderation**
Member vetting rules, a moderation queue, report and block flows, enforcement steps, "no pitching without permission", private-by-default profiles, messages that open only after a Giver accepts, moderator tools and playbooks for Ask & Give, pods, Circles and the directory.
- **Leads:** trust-and-safety
- **Shares:** ux-designer-apple-hig (Wren), compliance-guardian, security-expert, frontend-builder, writer

**S27 · AI evaluation of the in-app agents**
Test sets drawn from real (anonymized) founder profiles and listings; scoring for Matcher relevance, assistant accuracy, no-promise and no-race-input checks, and Scorecard fairness; regression runs before any prompt or model change. These runs use mocked or budgeted Claude calls, never production traffic.
- **Leads:** ai-quality-evaluator
- **Shares:** meta-agent, api-integration-expert, qa-engineer, compliance-guardian, content-curator

**S28 · Payments, subscriptions and membership entitlements**
Stripe Checkout and subscription lifecycle; which tier unlocks what (feed timing, AI quota, clinic, pod, Ask board); the Founding Member 100-seat cap; Fanm Fund gift seats and the waiting list; the grant-writing gate at 50+; the conditional 90-day guarantee; refunds, cancellations, sponsor invoices; "not tax-deductible" on gift seats. Fanm never holds grant money.
- **Leads:** payments-membership-engineer
- **Shares:** api-integration-expert, product-lead, security-expert, compliance-guardian, qa-engineer

**S29 · Member data, privacy and data lifecycle**
Database schema and migrations, row-level access rules (private by default), backups, export and deletion requests, retention periods for sensitive founder data (revenue, funding packages), the privacy policy.
- **Leads:** software-architect
- **Shares:** security-expert, compliance-guardian, trust-and-safety, payments-membership-engineer

**S30 · Production monitoring and incident response**
Function logs and error alerts, deploy health, Claude and Netlify spend dashboards, an incident runbook (roll back the deploy, revoke tokens, pause the Agent Console), post-incident notes.
- **Leads:** netlify-engineer
- **Shares:** security-expert, agent-console-engineer, api-integration-expert, orchestrator
---

## 3. Skills by agent (quick index)

| Agent | Leads | Shares |
|---|---|---|
| orchestrator | S1 | S2, S3, S18, S24, S25, S30 |
| meta-agent | S3 | S1, S9, S18, S25, S27 |
| software-architect | S4, S7, S29 | S5, S6, S9, S11, S17 |
| api-integration-expert | S8, S9, S11 | S3, S4, S5, S10, S17, S19, S20, S23, S27, S28, S30 |
| mobile-pwa-expert | S12 | S5, S14, S16, S23 |
| security-expert | S17, S18 | S4, S9, S10, S11, S19, S24, S25, S26, S28, S29, S30 |
| agent-console-engineer | S6, S10, S25 | S3, S4, S5, S7, S8, S9, S16, S17, S18, S19, S23, S30 |
| ui-designer-apple-liquid-glass (Sable) | S15 | S13, S14, S16 |
| ux-designer-apple-hig (Wren) | S13, S14 | S2, S12, S15, S22, S26 |
| qa-engineer | S23 | S2, S6, S8, S12, S13, S18, S24, S27, S28 |
| netlify-engineer | S5, S19, S24, S30 | S4, S6, S7, S8, S10, S12, S17, S25 |
| product-lead | S2 | S1, S20, S28 |
| frontend-builder | S16 | S8, S11, S12, S13, S14, S15, S23, S26 |
| content-curator | S21 | S3, S6, S7, S20, S22, S27 |
| writer | S22 | S3, S13, S20, S21, S26 |
| compliance-guardian | S20 | S2, S21, S22, S26, S27, S28, S29 |
| trust-and-safety | S26 | S2, S20, S29 |
| ai-quality-evaluator | S27 | S3, S9, S23 |
| payments-membership-engineer | S28 | S2, S11, S17, S19, S20, S23, S29 |

---

## 4. How the team works together

1. **Plan.** product-lead writes stories and acceptance criteria. The orchestrator routes them. software-architect writes an ADR for anything structural.
2. **Design.** Wren delivers flows; Sable delivers the visual system and tokens; writer delivers copy. compliance-guardian reviews anything involving money, eligibility or claims. trust-and-safety designs the safety rules for every community feature.
3. **Build.**
   - frontend-builder and mobile-pwa-expert build the app.
   - api-integration-expert, agent-console-engineer and payments-membership-engineer build the Functions.
   - netlify-engineer wires config, env vars and deploys.
4. **Gate.**
   - security-expert signs off on `netlify/**`, auth and anything touching secrets.
   - qa-engineer's suites must pass on the Deploy Preview.
   - ai-quality-evaluator's test sets must pass for any change to an in-app agent's prompt or model.
   - The orchestrator confirms every acceptance criterion is met.
5. **Ship.** The merge or console Approve goes to `main`, and Netlify deploys. netlify-engineer watches the deploy and production alerts; qa-engineer runs real-device checks.
6. **Improve.** meta-agent reviews how each agent performed and revises agent files.

**Agent Console boundary:** `.claude/**` is on the console's DENY list. So **meta-agent changes to agent files go through a normal pull request reviewed by the project lead,** never through the console's Approve button. An agent can't widen its own powers.
