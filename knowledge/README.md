# Agent knowledge

Each agent in [`.claude/agents/`](../.claude/agents/) has its own folder here. Every agent's **"Before you answer"** section tells it to read its whole folder first and **prefer it over memory**.

- **`docs/`**: reference notes taken from official documentation. Each note starts with `Source: <url> (retrieved <date>)`, followed by the key facts and "What this means for FANM".
- **`examples/`**: two or three small, correct worked examples that show what good looks like. Code examples come with tests that run offline. **Tests never call real Claude, GitHub or Stripe** (they use mocked `fetch`, the Stripe test signature helper and in-process Postgres).

| Agent | Main sources | Examples (all run) |
|---|---|---|
| [orchestrator](orchestrator/) | Anthropic "Building effective agents"; Claude Code subagents | Parallel-wave planner with file-conflict rule; brief and HANDOFF |
| [meta-agent](meta-agent/) | Claude Code subagents and skills; Claude prompt engineering | **Team validator run against the real `.claude/`**; agent template |
| [software-architect](software-architect/) | Nygard ADRs; Netlify Blobs; Supabase RLS | ADR; RLS policies tested on real Postgres (PGlite); Blobs CAS lease |
| [api-integration-expert](api-integration-expert/) | Claude API errors; GitHub REST; Stripe Node; Gmail sender rules and RFC 8058; Supabase Auth | Typed Claude client; one-click unsubscribe and DMARC; Stripe Checkout with idempotency |
| [mobile-pwa-expert](mobile-pwa-expert/) | MDN installability; web.dev install and service workers; WebKit iOS web apps | Manifest; SW strategy; install helper |
| [security-expert](security-expert/) | OWASP (passwords, sessions, CSRF, headers, LLM01); GitHub fine-grained PATs | scrypt hashing; sessions and CSRF; STRIDE threat model |
| [agent-console-engineer](agent-console-engineer/) | Claude Messages, models, streaming and tool use; GitHub Contents and Git Database APIs | Streaming chat; atomic commit with stale-base check; propose-change tool and allow-list |
| [ui-designer-apple-liquid-glass](ui-designer-apple-liquid-glass/) | Apple HIG materials, color and typography; MDN CSS features | Tokens with solid fallbacks; **WCAG contrast test**; glass tab bar |
| [ux-designer-apple-hig](ux-designer-apple-hig/) | Apple HIG tab bars, sheets, onboarding and accessibility; WCAG 2.2 | Onboarding flow spec; `<dialog>` sheet **checked in Chromium** |
| [qa-engineer](qa-engineer/) | Playwright emulation, accessibility, mocking and best practices | Playwright and axe on Pixel 7 and desktop (iPhone needs WebKit installed) |
| [netlify-engineer](netlify-engineer/) | Netlify functions, env vars, headers, rate limits, Blobs | netlify.toml checks; health function; background-job enqueue |
| [product-lead](product-lead/) | Cucumber Gherkin reference | Story; `.feature` files checked by the official parser |
| [frontend-builder](frontend-builder/) | MDN streams and live regions; WHATWG SSE; WCAG 2.2 | Spec-correct SSE parser; polite stream announcer |
| [content-curator](content-curator/) | Miami-Dade Mom & Pop; SBA; FTC and Grants.gov scams | Listing schema, scam screen and expiry |
| [writer](writer/) | digital.gov plain language; Apple HIG writing | Microcopy; Flesch-Kincaid grade check |
| [compliance-guardian](compliance-guardian/) | FTC CAN-SPAM, grant scams and reviews rule; 11th Cir. *Fearless Fund*; § 1981 | Policy lint; sample compliance review |
| [trust-and-safety](trust-and-safety/) | Santa Clara Principles 2.0; TSPA | DM gate and moderation state machine |
| [ai-quality-evaluator](ai-quality-evaluator/) | Claude "Define success criteria and build evaluations" | Eval harness with **counterfactual fairness check** and gates |
| [payments-membership-engineer](payments-membership-engineer/) | Stripe webhooks and subscriptions; FANM pricing in docs/01 | Entitlements (100-seat cap, readiness ≥ 50 gate); verified webhook |

## Run everything
```bash
cd knowledge && npm ci
npm test                 # 113 offline unit tests (node --test)
npm run test:browser     # sheet pattern in headless Chromium
npm run validate:team    # .claude/ + knowledge/ conventions
npm run test:e2e -- --project=pixel-7 --project=desktop-chromium
```
Last run (2026-12-12): 113/113 unit tests pass; browser check passes; team definition is valid; 8/8 Playwright tests pass (Pixel 7 and desktop Chromium). The `iphone-14` project needs WebKit (`npx playwright install webkit`) and wasn't run here.

## Keeping it current
- Notes carry their retrieval date. **Re-check a note before relying on any number in it that may change** (prices, limits, grant amounts).
- If an agent finds a stale note, it flags it to `meta-agent` in its HANDOFF. meta-agent updates the note, re-runs the tests and opens a PR.
- For FANM product decisions, `docs/` wins over notes here.
