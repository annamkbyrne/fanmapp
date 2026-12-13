# FANM v1 release checklist

Owner: qa-engineer (Quinn). Run this before every production deploy. The automated suite (`npm run test:e2e`, `npx vitest run`, `cd knowledge && npm test`) runs on Chromium only: the "iphone-like" project is the iPhone 14 viewport on Chromium, **not Safari**. Everything marked **REAL DEVICE** can only be proven on a phone.

## 0. Gates (all required)
- [ ] `npm ci`, `npm run typecheck` (`tsc --noEmit -p .`) clean
- [ ] `npx vitest run` green
- [ ] `cd knowledge && npm test` green
- [ ] `npm run test:e2e` green on `iphone-like`, `pixel-7` and `desktop-chromium` (no skipped or quarantined tests)
- [ ] Zero axe violations (wcag2a, wcag2aa, wcag21aa, wcag22aa) in light, dark and reduced motion
- [ ] Zero CSP violations and zero console errors across the journeys
- [ ] security-expert sign-off if `netlify/**`, auth, secrets or webhooks changed
- [ ] compliance-guardian sign-off if copy about money, eligibility or claims changed
- [ ] ai-quality-evaluator pass if the assistant prompt or model changed
- [ ] Env vars set for the production context (`ANTHROPIC_API_KEY`, `ASSISTANT_DAILY_BUDGET_USD`, `ASSISTANT_DISABLED` unset) and the site redeployed after any change
- [ ] Rate-limit rule on `/api/assistant` accepted in the deploy log
- [ ] Previous deploy ID written down as the rollback target: `__________`
- [ ] Content check: every listing shows "Not yet verified by Fanm staff.", no "guaranteed", "first" or "only" claims, samples labeled, no race criterion anywhere

## 1. REAL DEVICE: iPhone, Safari (iOS 16.4 or later)
Use a real iPhone on cellular, not Wi-Fi, for at least the first run. Record iOS version and model: `__________`
- [ ] Open the production URL in Safari. The app loads, onboarding appears, no layout break at the notch or home bar (safe areas)
- [ ] Complete onboarding (Miami-Dade, with the district step). Matches show on Home
- [ ] Tap Share, then Add to Home Screen. The icon is the FANM icon (not a page screenshot) and the name reads "FANM"
- [ ] Launch from the home screen. It opens standalone (no Safari bar), the status bar and theme color look right, and the profile is still there. **Note:** iOS keeps home-screen storage separate from Safari, so she may need to answer onboarding again. Confirm this is understood, not a bug
- [ ] Me, "Add Fanm to your home screen": the iPhone steps show when in Safari; "Fanm is on your home screen." shows when launched standalone
- [ ] Save a listing, change its stage, reorder two items with Move up and Move down
- [ ] Open a listing's official page link: it opens in a new tab and Back returns to the app
- [ ] Ask the assistant one question: text streams in, Stop works, the "remaining" count shows, and the answer reads as plain text
- [ ] VoiceOver on: tab bar reads "Home, Funding, Learn, Me" and the current tab; the filter sheet and delete dialog trap focus and read their titles; the answer is not read word by word while streaming
- [ ] Dynamic Type at the largest setting: no clipped text, no horizontal scroll
- [ ] Airplane mode, then relaunch from the home screen: the shell loads and the offline banner shows (see section 4)
- [ ] No notification, badge or push permission prompt appears anywhere (v1 has none)
- [ ] Delete my data on this phone: lands on onboarding

## 2. REAL DEVICE: Android, Chrome
Record device, Android and Chrome version: `__________`
- [ ] Open the production URL in Chrome. After a visit or two, the install option appears (Me, "Install the app", or Chrome's own prompt)
- [ ] Install. The app appears in the app drawer with the FANM icon (maskable icon not cropped badly) and opens standalone
- [ ] Complete onboarding, see matches, save a listing
- [ ] System Back goes to the previous onboarding step, and from a pushed screen (listing, guide) back to the list; it never exits the app unexpectedly mid-flow
- [ ] Ask the assistant a question. Streaming works on cellular
- [ ] TalkBack: tab bar, Filter sheet, Move up and Move down, and the stage select are all operable and named
- [ ] Display size and font size at the largest: no clipped text
- [ ] Samsung Internet (if available): installs and opens standalone
- [ ] Offline (see section 4)

## 3. REAL DEVICE: service worker update
Do this with two deploys: the one live now (A) and the candidate (B). The build must stamp `public/sw.js` with a new build ID on each deploy.
- [ ] On an installed app running A, deploy B
- [ ] Open the app (or bring it to the foreground). Within a minute or two, the "New version available" status row appears above the tab bar with **Refresh** and **Close**
- [ ] Tap **Close**: it goes away and the app keeps working on A. It comes back on the next launch
- [ ] Tap **Refresh**: the app reloads once, shows B (check the build ID or a visible change), and her profile and shortlist are untouched
- [ ] No loop of reloads, and no stale shell after Refresh (hard check: relaunch from the home screen and confirm B)
- [ ] Old caches are gone: in desktop Chrome DevTools, Application, Cache Storage shows only the `fanm-shell-<B>` and `fanm-data-<B>` caches
- [ ] `/sw.js` is served with `Cache-Control: no-cache` (`curl -sI https://<site>/sw.js`)

## 4. REAL DEVICE: offline
- [ ] Online first: open Home, Funding, one listing, Learn and one guide, then wait a few seconds
- [ ] Switch to airplane mode and fully close the app, then reopen it
- [ ] The shell loads, the offline banner reads "You're offline. Showing what was saved earlier.", and her matches, shortlist and the opened guide still show
- [ ] A guide never opened shows "This guide isn't saved for offline yet. Connect and open it once."
- [ ] Asking the assistant offline says "You're offline. Your question is still here. Reconnect and ask again." and keeps the question
- [ ] Turn the network back on: the banner goes away without a reload
- [ ] The service worker never answers `/api/*`: with a bad connection the assistant fails with its own message, not a stale cached answer

## 5. Deploy smoke tests (production, right after deploy, and on every Deploy Preview)
Run in a clean browser profile. `SITE=https://<site>`.
- [ ] `curl -sI $SITE/` returns 200 with these headers exactly as in `netlify.toml`: `Content-Security-Policy` (default-src 'self', script-src 'self', no unsafe-inline), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`
- [ ] `curl -sI $SITE/manifest.webmanifest` returns `application/manifest+json`
- [ ] `curl -sI $SITE/sw.js` returns `Cache-Control: no-cache`
- [ ] `curl -s $SITE/data/listings.json` is valid JSON, every item has `"verified": false`, `applicationFee` 0 and an https `sourceUrl`
- [ ] `curl -s $SITE/data/guides.json` has 6 guides, each ending with a "Do this this week" paragraph
- [ ] `/api/assistant` with GET returns 405 `method_not_allowed` (JSON `{code, message}`)
- [ ] `/api/assistant` POST with `Content-Type: text/plain` returns 403 `forbidden` and makes no Claude call
- [ ] `/api/assistant` POST with an unknown field returns 400 `bad_request`
- [ ] One real question on one real listing (use a throwaway browser profile): a streamed answer, a `done` with `remaining: 2`, the disclaimer, and the official page link. **Do this once only.** It spends real money. Never run it in CI
- [ ] A fourth question from the same device id returns 429 `quota_exceeded` and the app shows the limit state with no payment words
- [ ] Netlify function logs show request ID, listing ID, outcome and token usage only. No question text, profile or device id
- [ ] No secret appears in the page source, `/app/main.js`, response headers or the function logs (search for `sk-ant`, `ghp_`, `github_pat_`)
- [ ] Lighthouse mobile on Home: LCP under 2.5 s, installable (PWA) checks pass, app-shell JS under 150 KB gzipped
- [ ] Budget alerts: `assistant_budget` 80% and 100% log alerts are wired to a person who will see them

## 6. After release
- [ ] Watch function errors and the daily assistant spend for the first hour
- [ ] If anything above fails and cannot be fixed fast: publish the rollback target from section 0, then `git revert` the change on `main`
- [ ] Note the result and the date here or in the release PR
