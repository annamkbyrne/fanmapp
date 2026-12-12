# 05 — Testing and accessibility

> Target standard: **WCAG 2.2 Level AA**. Test stack: Vitest (unit), Playwright (end-to-end, mobile emulation), axe-core (automated accessibility), Lighthouse (PWA and performance), plus manual screen-reader passes. Researched 2026-12-12.

## 1. Who we're designing for

Builders are busy founders, mostly on phones, often on older Android devices or older iPhones, on mobile data, sometimes reading in a second language. Accessibility here isn't a checkbox. It decides whether Nadi (a labeled sample persona) finishes the Scorecard.

## 2. Accessibility requirements (WCAG 2.2 AA, applied)

| Area | Requirement | Where it bites in this app |
|---|---|---|
| Color contrast | Text 4.5:1, large text 3:1, UI components and focus rings 3:1 (WCAG 1.4.3, 1.4.11) | Fanm Verified badge, deadline chips, stage progress bar |
| Don't rely on color | Status needs text or an icon too (1.4.1) | Shortlist stages (Saved / Applying / Submitted / Funded / Declined), deadline urgency |
| Text resize and reflow | Usable at 200% zoom and 320 CSS px width with no horizontal scroll (1.4.4, 1.4.10) | Feed cards, the diff viewer in the Agent Console (allow its code blocks to scroll *inside* themselves) |
| Target size | At least 24×24 CSS px (2.5.8, new in 2.2). Aim for 44×44 on touch | Shortlist stage buttons, filter chips, Approve/Reject |
| Keyboard | Everything operable by keyboard, no traps, visible focus (2.1.1, 2.1.2, 2.4.7). **Focus not obscured** by sticky headers or bottom nav (2.4.11, new in 2.2) | Bottom tab bar in standalone PWA mode, install sheet, modals |
| Forms | Labels, instructions, errors identified in text and suggestions offered (3.3.1–3.3.3). **Redundant entry:** don't ask again for what she already gave (3.3.7, new in 2.2). **Accessible authentication:** no cognitive tests at login (3.3.8, new in 2.2) | Scorecard answers carry into onboarding (the PRD requires this, and it also satisfies 3.3.7). Magic-link login satisfies 3.3.8. The console password field must allow paste and password managers |
| Dragging | A single-pointer alternative to any drag (2.5.7, new in 2.2) | If the Shortlist uses a kanban drag, also provide a "Move to…" menu |
| Status messages | Announced without moving focus (4.1.3) | Streaming AI answers (`aria-live="polite"` on a summary line, not on every token), "Saved to Shortlist", job progress in the console |
| Motion | Respect `prefers-reduced-motion` | Stage-complete celebrations |
| Language | `lang` on `<html>`, and `lang` on passages in Spanish or Haitian Creole (3.1.1, 3.1.2) | Future translations |
| Consistent help | Help appears in the same place on every page (3.2.6, new in 2.2) | A "Get help" / funding assistant entry point |
| Time limits | Warn and allow extension (2.2.1) | Console session timeout (warn at 2 minutes left) |

**Plain language is a product requirement.** The PRD asks the funding assistant to explain in plain English. Aim for about a grade 6–8 reading level in UI copy and guides, with short sentences and one action per screen. The Writer agent should check this.

**Streaming AI output:**

- Render it into a container with `aria-busy="true"` while streaming.
- When done, set `aria-busy="false"` and announce "Answer ready" through a polite live region.
- Don't put the token stream itself in a live region; screen readers would re-announce constantly.
- Provide a "Stop generating" button that is reachable by keyboard.

## 3. Test pyramid

### 3.1 Unit tests (Vitest), with the most coverage on security-critical code

- **`allowlist.ts`** (from [04](04-agent-console.md) §3.3), table-driven:
  - Allowed: `content/guides/x.md`.
  - Denied: `netlify/functions/console-approve.mts`, `.claude/agents/builder.md`, `.github/workflows/ci.yml`, `package.json`, `public/sw.js`, `public/console/index.html`, `.env`, `content/.env.local`.
  - Traversal: `content/../netlify.toml`, `./content/x`, `content//x`, `/etc/passwd`, `C:\x`, `content\..\x`, a NUL byte.
  - Limits: oversize file, too many files.
  - Secret scan: content containing `sk-ant-`, `github_pat_`, `-----BEGIN PRIVATE KEY-----`.
- **`auth.ts`:** correct and wrong password, timing-safe compare is used, cookie flags (`HttpOnly`, `Secure`, `SameSite=Strict`), session expiry (idle and absolute), lockout after N failures, CSRF rejection (wrong `Origin`, missing custom header).
- **`github.ts`** (mock `fetch`): stale base SHA → returns `{stale: true}` and makes **no** write calls; it always sends `force:false`; the commit message includes the proposal ID.
- **Scorecard rubric:** deterministic scoring for fixed answer sets; the score maps to the right Fanm Path stage and plan; the 50+ threshold for grant writing.
- **Quota logic:** Free members get their 4th assistant question in a month refused; the count resets monthly; Members are unlimited.
- **Agent manifest builder:** parses frontmatter, handles a missing `model` (→ `inherit`), rejects malformed files without breaking the build.

### 3.2 Function / integration tests

- Run functions locally with the **Netlify CLI** (`netlify dev`, or `netlify functions:serve`). Blobs uses a sandboxed local store in dev (Netlify docs).
- **Never call the real Claude API in CI.** Inject a fake client returning recorded fixtures: text, `tool_use` for `propose_change`, `stop_reason: "refusal"`, `max_tokens`.
- **Never call the real GitHub API in CI.** Use a mock server, or a throwaway sandbox repo with its own token for a manual pre-release check.
- Background job lifecycle: queued → running → checkpoint → simulated crash → retry resumes from the checkpoint with no duplicate proposal → done. Chained continuation after the time threshold (with fake timers).
- Rate limit: the app-level budget blocks after the cap. (Netlify's edge `rateLimit` can only be verified on a deployed preview; check the deploy log's post-processing section, where Netlify reports whether rules were accepted.)

### 3.3 End-to-end tests (Playwright)

Run against `netlify dev` locally and against each **Deploy Preview** URL in CI. Projects: `Pixel 7` (Chromium) and `iPhone 14` (WebKit) device emulation, plus desktop Chromium.

Key journeys:

1. **Scorecard → results → onboarding:** answers carry over (no redundant entry), result email request is queued.
2. **Feed filters:** county, stage, revenue, business type; each card shows who qualifies, the deadline, the Verified mark, the last-verified date and one next step.
3. **Shortlist:** move an item through all five states using **only the keyboard**.
4. **Funding assistant:** the streamed answer appears, the live region announces completion, and the Free-tier 3/month limit shows an upgrade message.
5. **Install flow:**
   - Chromium: the manifest is valid and `beforeinstallprompt` is captured and fires the custom button.
   - WebKit emulation: the iOS "Add to Home Screen" helper appears only when not in standalone mode.
6. **Offline:** visit, go offline (`context.setOffline(true)`), reload: the app shell and cached guides load and the Feed shows the "last updated" banner.
7. **Agent Console:**
   - Unauthenticated `GET /api/console/agents` and `POST .../approve` → 401.
   - Log in, open an agent, send a message (Claude mocked at the function layer in preview builds via an env flag that is **never set in production**).
   - The proposal diff is rendered; a denied-path proposal shows the error and has **no** Approve button.
   - Approve requires re-confirmation.
8. **Service worker never caches** `/api/console/*` or `/console/*` (inspect `caches` in the page context).

Each journey also runs an **axe scan** (`@axe-core/playwright`, tags `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) and fails on serious or critical violations.

### 3.4 PWA and performance checks

- Lighthouse CI on each Deploy Preview: performance budget (for example, LCP < 2.5 s on simulated mobile, JS < 150 KB gzipped for the app shell), plus the manifest and service-worker checks.
- A manifest lint in CI: required members present (`name`/`short_name`, 192 and 512 icons, `start_url`, `display`, `id`) per MDN's installability list ([02](02-pwa-installability.md)).
- **Manual device checks before each release:**
  - A real iPhone: Safari → Share → Add to Home Screen; launches standalone; push permission only after a button tap; badge works.
  - A real Android: Chrome install prompt; WebAPK appears in the app drawer.

### 3.5 Manual accessibility passes (each release)

- **VoiceOver on iOS Safari** (installed PWA and browser tab), **TalkBack on Android Chrome**, **NVDA + Firefox or Chrome** on desktop for the Agent Console.
- 200% zoom and 320 px reflow; Windows high-contrast / forced-colors mode; keyboard-only run of the top five journeys.
- Plain-language review of new guides (the Writer agent drafts, staff approve).

### 3.6 Content and policy tests (automated lint)

Guardrails from [01](01-use-case-fanm-collective.md) §6, enforced in CI over `content/**` and UI strings:

- Fail on the words "guaranteed", "first", "only" or "#1" near funding claims (allow-list exceptions reviewed by a human).
- Every sample person, number, quote or logo carries a "Sample" label (check a `sample: true` frontmatter flag, or the label component).
- The Fanm Fund copy includes "not tax-deductible".
- No listing is published with an application fee unless it's flagged.
- The Matcher's input schema has **no race field** (a schema test).

## 4. CI pipeline (GitHub Actions + Netlify Deploy Previews)

1. `npm ci` → lint → typecheck → **unit tests** → content-policy lint → build (generates `agents.json`).
2. Netlify builds a Deploy Preview for the PR.
3. A workflow waits for the preview URL, then runs **Playwright + axe** and **Lighthouse CI** against it.
4. Required checks gate merge to `main`. (If agent proposals commit straight to `main`, these checks run *after* the deploy; another reason to send `src/**` proposals through PRs, see [04](04-agent-console.md) §6.)

The CI workflow lives in `.github/workflows/`. **Agents can't change it** (DENY list, and the token has no Workflows permission).

## Sources

- W3C, WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C, What's new in WCAG 2.2: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- MDN, ARIA live regions: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
- Playwright, emulation and accessibility testing: https://playwright.dev/docs/emulation , https://playwright.dev/docs/accessibility-testing
- axe-core: https://github.com/dequelabs/axe-core
- Lighthouse CI: https://github.com/GoogleChrome/lighthouse-ci
- Netlify, Blobs local development notes: https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- Netlify, Rate limiting (verify rules in deploy log): https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
