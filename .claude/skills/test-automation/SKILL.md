---
name: test-automation
description: "Build and run FANM test suites: Vitest unit tests for security-critical libs, Playwright E2E on iPhone/Android emulation, axe accessibility scans, Lighthouse CI, with Claude and GitHub always mocked in CI. Use when writing or running tests."
when_to_use: "Led by qa-engineer; shared with frontend-builder, agent-console-engineer, api-integration-expert, mobile-pwa-expert, ai-quality-evaluator, payments-membership-engineer. Roster skill S23."
---

# Test automation

Reference: `docs/05-testing-accessibility.md`.

## Unit tests (Vitest), required coverage
- `allowlist.ts`: allowed paths; denied paths (`netlify/**`, `.claude/**`, `.github/**`, `package.json`, `public/sw.js`, `public/console/**`, `.env`); traversal (`content/../netlify.toml`, `./x`, `a//b`, `/etc/passwd`, `C:\x`, NUL); size and file-count limits; secret patterns.
- `auth.ts`: password verify, cookie flags, idle and absolute expiry, lockout, CSRF (`Origin` and the custom header).
- `github.ts`: a stale base causes **no** writes; refs always use `force:false`; the message includes the proposal ID.
- Payments and entitlements: plan → features, Founding seat cap at 100, the grant-writing gate at 50+, the Free AI quota of 3 a month, webhook idempotency.
- Scorecard rubric: fixed answers → score, stage and plan.
- Agent manifest builder.

## Integration tests
- `netlify dev` / `netlify functions:serve`. Blobs uses a local sandbox store.
- **Never call real Claude or GitHub in CI.** Inject fakes with recorded fixtures: text, `tool_use` for `propose_change`, `stop_reason: "refusal"`, `max_tokens`.
- Background job: a crash, then a retry that resumes from the checkpoint with no duplicate output. Chained continuation with fake timers.

## E2E (Playwright)
- Projects: `iPhone 14` (WebKit), `Pixel 7` (Chromium), desktop Chromium. Run against `netlify dev` and each Deploy Preview, and pass `--trace off` unless debugging.
- Journeys: Scorecard → onboarding carry-over · Feed filters and card fields · Shortlist by keyboard · streaming assistant and Free quota · install helper (iOS) and prompt (Android) · offline shell · Agent Console (401 when logged out, diff, denied path with no Approve button, re-confirm) · the SW never caches console routes.
- Each journey runs `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) and fails on serious or critical issues.

## Lighthouse CI
On each preview: LCP < 2.5 s (mobile), app-shell JS < 150 KB gzipped, plus the PWA and manifest checks.

## Content-policy lint
Banned claim words near funding, unlabeled samples, Fanm Fund copy missing "not tax-deductible", and no race field in the Matcher schema.
