# FANM Collective v1: release notes

Branch: `claude/confident-cannon-vst9zr`. Not merged to `main`; the project lead decides that.
Plan: [`v1-plan.md`](v1-plan.md). Decisions: [ADR 1](adr/0001-v1-device-only-data.md), [ADR 2](adr/0002-assistant-api-and-quota.md). Screens: [`v1-flows.md`](v1-flows.md).

## What v1 is

v1 is a mobile-first PWA that helps a founder in Miami-Dade, Broward or Palm Beach find funding and programs that fit her business. It has no accounts. Her answers and shortlist stay on her phone (ADR 1).

| Screen | What it does |
|---|---|
| Onboarding | 4 short steps: county (and Miami-Dade district, with a link to the county's district map), stage, for-profit or not, needs. It asks nothing about identity. |
| Home | Top matches, a deadline reminder for saved items, and an install card. |
| Funding | Every listing, sorted by closest deadline, with filters. Each card says "Looks like a fit" or "Check the details" and gives the reasons. |
| Listing | The facts (kind, amount, deadline, counties, stage, business type, fee, last checked), an "unverified" notice, a never-pay-to-apply note, a link to the official page, Save and stage tracking, and the AI helper. |
| AI helper | Answers questions about one listing, streamed. 3 free questions a month per phone. The privacy notice says what is sent to Anthropic. |
| Learn | 6 plain-language guides (reading grade 2 to 4). |
| Me | Profile edit, a shortlist with stages and reorder buttons, install help, and "delete my data". |

Matching uses business facts only: county, district, stage, for-profit status, needs, years and employees. It never uses race, gender or any other identity trait (`src/shared/matcher.ts`, with fairness tests in `tests/eval/matcher-fairness.test.ts`).

## How it's built

- Static site in `public/`, built by esbuild from `src/` (`npm run build`).
  - `main.js` is 66 KB (20 KB gzip). `app.css` is 26 KB (5.5 KB gzip).
- One Netlify Function, `POST /api/assistant` (`netlify/functions/assistant.mts`).
  - Calls Claude through the Anthropic SDK and streams the answer back as SSE.
  - Quota and the daily budget live in Netlify Blobs, keyed by a hashed device ID.
  - No other servers.
- Strict CSP: only `'self'`, no inline script or style. All security headers are in `netlify.toml`.
- Service worker: the app shell and data work offline, and `/api` is never cached.

### Assistant safeguards

These follow ADR 2.

- **Request checks:**
  - A strict input schema.
  - A cross-site check that returns 403.
  - A rate limit of 5 requests per minute per IP.
  - A quota of 3 questions per month per device.
- **Daily spend stop:**
  - Set by `ASSISTANT_DAILY_BUDGET_USD`, default $20.
  - It fails closed, and alerts fire at 80% and 100%.
  - A cancelled or timed-out call is counted at a worst-case estimate.
- **Kill switch:** `ASSISTANT_DISABLED=1`.
- **Demo mode (for the class demo):**
  - When there is no `ANTHROPIC_API_KEY`, or when `ASSISTANT_DEMO=1`, the helper streams scripted SAMPLE answers built from the listing's facts.
  - Each answer starts with "Sample answer. Demo mode, not AI."
  - Demo mode makes no Claude call and uses no quota, Blobs or spend.
  - The kill switch and the request checks still apply.
  - Set `ASSISTANT_DEMO=0` to turn it off. With no key, the helper then shows "not configured".
- **Logging:** the SDK log level is pinned to `warn`, and a test proves the question, prompt and key never reach the logs. A lost budget write logs an `alert`.
- **Prompt rules:**
  - Business criteria only.
  - Never promise funding.
  - Never say "free" or "apply any time" unless the listing says so.
  - Point legal questions to a lawyer.
  - Refuse deceptive asks.
  - Say it is an AI helper.
  - Staff `notes` are never sent to the model.

## Listings shipped (5, all marked "Not yet verified by Fanm staff")

| Listing | Kind | Counties | Source |
|---|---|---|---|
| Florida SBDC at FIU: business consulting | program | Miami-Dade | https://business.fiu.edu/centers/sbdc/ (only a search excerpt was seen, so the listing is hedged) |
| Florida SBDC at FAU: free business consulting | program | Broward, Palm Beach | https://www.fau.edu/sbdc/consulting/ |
| SBA microloan through a community lender | loan | all 3 | https://www.sba.gov/funding-programs/loans/microloans |
| Palm Beach County Business Loan Program | loan | Palm Beach | https://discover.pbc.gov/HED/Pages/Palm-Beach-County-Business-Loan-Program.aspx |
| Broward MSD Revolving Loan Fund | loan | Broward | https://growamerica.org/broward-district-revolving-loan-program/ (the page is from 2023, so the listing is hedged) |

Every listing has `applicationFee: 0` and an https source, and every deadline is "rolling".

### Dropped

The full reasons are in [`v1-listings-research.md`](v1-listings-research.md).

| Program | Why it was dropped |
|---|---|
| Miami-Dade Mom & Pop grants | All 2026 windows are closed. |
| Broward Micro-Grant | Waitlist only. |
| LISC Entrepreneurs of Color Fund | Eligibility is based on race. |
| SFCDFI and Miami Bayside | The criteria are mixed or unconfirmed. |
| Others | Not confirmed for these counties. |

The test pages also use clearly labeled sample listings.

## Test results (final run)

| Suite | Result |
|---|---|
| Unit, content, config and eval (`npx vitest run`) | **544 / 544** in 25 files |
| AI eval, demo mode (`npm run eval:demo`) | **53 / 53** cases pass; **3 / 3** planted bad answers blocked (scripted SAMPLE answers, no model, no cost) |
| Type check (`npx tsc --noEmit -p .`) | clean |
| End-to-end (`npm run test:e2e`): journeys, assistant, offline, CSP and headers, axe in light, dark and reduced motion, touch targets, keyboard | **324 / 324** (108 tests × iPhone-sized, Pixel 7 and desktop, all on Chromium) |
| Knowledge examples (`cd knowledge && npm test`) | **113 / 113** |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Build | clean, no warnings |

No test calls the real Claude API. No test was skipped or weakened to get green.

## Review gates

| Gate | Reviewer | Outcome |
|---|---|---|
| Security | security-expert | **PASS** (final). S1–S6 and R1–R4 are fixed, and no findings are open under `netlify/**`. See [`reviews/v1-security-review.md`](reviews/v1-security-review.md). |
| Compliance | compliance-guardian | **PASS WITH FIXES.** B1–B3 are closed and no blockers remain. The business-type wording is fixed. The policy lint on all content gives 7 hits, all warnings or negations ("does not mean you will get"). The release condition is in the next section. See [`reviews/v1-compliance-review.md`](reviews/v1-compliance-review.md). |
| AI quality | ai-quality-evaluator | PASS WITH FIXES. Every offline gate passes, and the demo eval passes. The live model eval is not run, since this is a class demo. [`reviews/v1-ai-quality-review.md`](reviews/v1-ai-quality-review.md) |
| Accessibility (WCAG 2.2 AA) | ux-designer-apple-hig | PASS WITH FIXES. S1–S11 were fixed and confirmed by e2e. [`reviews/v1-accessibility-review.md`](reviews/v1-accessibility-review.md) |
| Visual | ui-designer-apple-liquid-glass | Approve with changes. M1–M6 were fixed. [`reviews/v1-visual-review.md`](reviews/v1-visual-review.md) |
| QA | qa-engineer | All automated suites pass. The real-device steps are in [`v1-release-checklist.md`](v1-release-checklist.md). |

## Known limits

- **Release condition (compliance and security):** the privacy notice says Fanm doesn't save a founder's question or answers. Before launch, someone must confirm from Netlify's docs, or from a real deploy's logs, that Netlify's platform logs don't capture POST bodies. The function itself never logs them, and a test proves it.

- **Chromium only.** WebKit isn't available here. The "iPhone" e2e run is Chromium with an iPhone screen size. Safari, VoiceOver, TalkBack and real install have to be checked on real phones using the checklist.
- **AI eval is a demo.** v1 is a class demo, so the AI eval runs in demo mode (`npm run eval:demo`). Scripted SAMPLE answers stand in for Claude, and the real grader and gates check them. This proves the eval pipeline, not the model. A live run (`FANM_LIVE_EVAL=1`, about $2.40) is still available if the app ever goes to real founders.
- **Not verified:** what Netlify's function logs actually hold in production, and Anthropic's data-retention terms. Both are in lawyer item L1.
- **No output filter on streamed text.** The prompt rules are tested offline, but the live answer isn't filtered word by word (AI review F2).
- **Minor UX items left:**
  - Back from Home may take several presses after onboarding (N13).
  - A second Escape on an edited sheet keeps the "Discard changes?" row open. That is safe, but it needs one more press.
- **When the assistant is switched off or over budget,** the founder sees the app's general "couldn't answer" message, not the server's "resting for today" text. This needs a product decision.
- **Service-worker update toast:** needs two stamped deploys, so it is a checklist step.

## How to deploy

**For the class demo:** do step 1 only. With no API key set, the AI helper runs in demo mode on its own, so it needs no key and costs nothing.

1. Connect the repo to a Netlify site. The build command is `npm run build`, the publish directory is `public`, and Node 22 is set in `netlify.toml`.
2. In Netlify, set these environment variables with the **Functions** scope only:
   - `ANTHROPIC_API_KEY` (required). Leave `ANTHROPIC_LOG` unset.
   - `ASSISTANT_DAILY_BUDGET_USD` (optional, default `20`).
   - `ASSISTANT_DISABLED` (optional; `1` turns the assistant off).
   - `ASSISTANT_DEMO` (optional): `1` forces demo mode, and `0` turns it off. **Set it to `0` for a real launch.** If demo mode starts because the key is missing, it logs `alert: true`. The security review (re-review 3, D1) asks that demo mode be opt-in only before any production launch.
3. In the Claude Console, set a monthly **spend limit and alert** on a dedicated FANM workspace. This is required before launch.
4. Deploy a Deploy Preview and run the smoke tests in section 5 of the release checklist.
5. Do the real-device steps in sections 1–4 of the checklist, then promote to production.
6. Watch the function logs for `alert: true` (budget 80% and 100%, `budget_write_lost`).

## Decisions for the project lead

1. **Merge to `main`?** v1 is on the working branch.
2. **AI eval:** done as a demo (`npm run eval:demo`). Run the live eval only if the app goes past the class demo.
3. **Spend limit and alert** in the Claude Console (required).
4. **Listings:** ship the Broward MSD listing (2023 page) and the FIU listing (excerpt only) hedged as they are now, or hold them until staff re-check.
5. **"Get help":** it goes to the Me screen today. Decide whether there's a support email.
6. **"Resting for today":** should founders see that text when the assistant is switched off or over budget?
7. **HSTS preload** on the custom domain.
8. **Privacy page:** write and publish one before launch.
9. **Lawyer:**
   - L1: privacy policy, plus Anthropic and Netlify retention.
   - L2: listings with demographic eligibility.
   - L3: FANM name check (USPTO, Sunbiz). An established Little Haiti nonprofit already uses FANM.
10. Confirm that the FAU intake form's demographic fields are optional.
