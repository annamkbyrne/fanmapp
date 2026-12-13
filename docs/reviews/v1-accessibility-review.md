# FANM v1 accessibility and UX review

**Reviewer:** Wren (ux-designer-apple-hig) · **Date:** 2026-12-13 · **Standard:** WCAG 2.2 AA, Apple HIG, `docs/v1-flows.md`

**Verdict: PASS WITH FIXES.** There are no blockers. The flows, focus handling, live regions, sheets and reorder controls match the spec closely. There are 11 should-fix items and 14 notes. The most important should-fix items are lost focus after saving the profile sheet (S1), lost focus after "Keep editing" (S2), error text that stays in the accessible description after the error is gone (S3), and a toast that can cover the focused control (S4). None of them stops a founder finishing a task, and each has a small fix.

## How this was checked, and what I could not do
- **Code review only.** I had no shell or browser. I did not run axe, a screen reader or a keyboard pass, and I did not run the Playwright suite. Quinn's `tests/e2e/a11y.spec.ts` covers axe on every route, tab order, skip link, 44 px targets and 320 px reflow, and I read it so I would not duplicate it.
- **Read:** `docs/v1-flows.md`, `docs/v1-plan.md`, all of `knowledge/ux-designer-apple-hig/`, `public/index.html`, every file in `src/app/` except `data.ts`, `config.ts`, `sse.ts` and `assistant-client.ts`, `src/styles/app.css`, `tokens.css`, `glass.css`, `src/pwa/install.ts`, `content/microcopy.json`, `docs/reviews/v1-compliance-review.md`.
- **From memory, not from the knowledge folder.** Two findings rest on browser or spec behaviour I know but the notes don't cover:
  - S3 uses the rule in the W3C accessible name and description computation: an element that is hidden but directly referenced by `aria-describedby` still contributes its text.
  - N3 uses Chromium's close-watcher behaviour for a second Escape press.
  Quinn should confirm both in a browser, and I say so in each finding.
- **Contrast:** I did not recompute ratios. Sable's table in `tokens.css` lists the pairs, and those values look right for the colors used. I found no pair in `app.css` that falls outside it.

## Felix's four decisions

| # | Decision | Verdict | Reason and condition |
|---|---|---|---|
| 1 | The match card's name comes from visible text (badge, name, funder, deadline) instead of the section 1.7 format. | **Accept** | It satisfies 2.5.3 Label in Name by construction, because the name is the visible text in visible order. My 1.7 format ("name, funder. fit. deadline") put the name first, but that is not visible order, and it only helped screen reader scanning. The cost is that every card name starts with "Looks like a fit", which is repetitive when scanning 12 links. Heading navigation still lands on the `<h3>` name alone, so that is acceptable for v1. Conditions: keep the `sr-only` punctuation (`components.ts:57,59,61`) and keep `.match-card__deadline` as a flex or grid container (`app.css:117`), so the spans don't run together in the name. I will update 1.7. |
| 2 | Funding filters persist across opening a listing and reset on other tabs. | **Accept** | It is what makes Back work. Back restores scroll and focus to the card by key (`main.ts:82-91`), and that card only exists if the same filters are still on. The state is not hidden: the button reads "Filter, 2 on" and "Clear filters" shows (`view-funding.ts:33-37`). The reset rule is correct (`main.ts:132`). I will update spec 4.1. |
| 3 | "Get help" goes to `#/me` and focuses the Help heading. | **Accept** | This is what section 1.1 specified, so it isn't a deviation. It works from every screen, and on Me it moves focus without a route change (`main.ts:171-183`). The footer order is identical everywhere, which meets 3.2.6. There is one low-risk bug (N10). OQ3, where a founder can reach a human, is still open for Marisol. |
| 4 | Guide pages use `#/learn/<slug>`. | **Accept** | D6 and OQ7 are closed. `parseHash` and `routeHash` round-trip slugs safely (`router.ts:35-37,47-48`), the tab stays on Learn (`router.ts:107`), and Back restores focus to the guide row (`view-learn.ts:27`). |

## What matches the spec (verified in code)
- **Shell:** one `<h1>` per screen with `tabindex="-1"`, focused on every route and onboarding step (`main.ts:78-81`). Titles are set per route (`title.*` plus the app name). `lang="en"` is set. The skip link comes first and doesn't change the hash. The tab bar has four always-present links, `aria-current`, a visible label and a badge that changes the accessible name correctly (`tabbar.ts:34`). It is hidden only on onboarding. No `window.confirm`, no `style=`, no push or notification prompts anywhere.
- **Onboarding:** step order, Back, `<progress>` with a label, privacy line on every step, no auto-advance, errors tied by `aria-describedby` with `aria-invalid`, focus to the first option on error, answers kept in memory across steps, and a profile redirect so she is never asked twice. **It asks nothing about identity.** The fields are county, district, stage, for-profit and needs. `parseProfile` drops anything else (`store.ts:19-38`), and microcopy and `src/app` have no identity wording.
- **Sheets:** native `<dialog>` with `showModal()`, a decorative grabber, Cancel and Done or Save, Escape routed through the dirty check, an inline "Discard changes?" row with focus on Keep editing, and focus return to the opener. The delete confirmation puts focus on Cancel, and Escape cancels. All three sheets trap focus and make the page inert.
- **Assistant:** `aria-busy` on the answer region, the token stream is rendered with `textContent` and is never in a live region, and there is a single polite `#status` announcement per outcome. Focus goes to Stop, then back to Ask, or to the limit heading at quota. Ask uses `aria-disabled`, so it stays in the tab order. The question is kept after errors, the counter is `aria-hidden`, and the disclaimer shows whenever answer text is on screen. The limit state has no payment language. The AI note (`assistant.staticNote`) renders before the field.
- **Reorder:** there is no drag and no gesture. Move up and Move down are 44 px icon buttons with names that include the item, and the end buttons use `aria-disabled`. Focus stays on the pressed button, or moves to the other Move button when the item reaches an end (`view-me.ts:205-218`). One announcement per move uses "{name} moved to position X of Y" through `#status`.
- **Motion and modes:** reduced motion removes the view, push and sheet animations, and the skeleton shimmer only runs under `no-preference` (`app.css:313-315,386-389`). The tokens and glass files handle reduced transparency, more contrast and forced colors, with solid fallbacks. There is no `maximum-scale` in the viewport meta, so zoom works.
- **Compliance copy changes:** the longer `privacy.savedOnPhone` wraps without trouble (the footer and step line are flowing text). The new `assistant.staticNote`, `learn.guide.disclaimer` and `listing.unverified.next` are all rendered. `listing.source.label` starts with the visible "Open the official page", so 2.5.3 passes. My spec's own `listing.source.label` example did not, so that was my mistake.

## Findings

### Blockers
None.

### Should-fix

**S1. After saving the Edit profile sheet, focus is lost (owner: frontend-builder)**
- Where: `src/app/sheet.ts:21-24` and `src/app/view-me.ts:67-68,131-133`.
- Criterion: 2.4.3 Focus Order. Spec 8.1: focus returns to Edit profile.
- Problem: `submit()` calls `renderProfile()`, which creates a new Edit button and removes the opener. The close handler then sees `opener.isConnected === false` and does nothing, so focus drops to `<body>`. A keyboard or screen reader user restarts from the top of Me after every save.
- Fix: in `view-me.ts`, create the Edit button once outside `renderProfile` and re-append it each time. Or let `openSheet` take a `restoreFocus: () => HTMLElement | null`, and pass `() => document.querySelector('[data-testid="profile-edit"]')`.

**S2. "Keep editing" drops focus (owner: frontend-builder)**
- Where: `src/app/sheet.ts:48-50`.
- Criterion: 2.4.3.
- Problem: pressing Keep editing sets `discardRow.hidden = true`. The focused button disappears, so focus falls to the dialog or body and the next Tab starts at the sheet's first control.
- Fix: in `requestClose` save `const before = document.activeElement as HTMLElement | null` the first time the row opens, and in the Keep handler call `before?.focus()` (fall back to the Cancel button).

**S3. Error text stays in the accessible description after the error is gone (owner: frontend-builder)**
- Where:
  - `src/app/assistant.ts:54,113-115,155`: `error.hidden = true` does not clear the text, and the textarea's `aria-describedby` always includes the error id.
  - `src/app/view-onboarding.ts:94,107,137,156`: same pattern on the county, district and stage groups.
  - `src/app/view-me.ts:103-106`: the "Enter a whole number from 0 to 100" text exists from the start, is only hidden, and is always in the field's `aria-describedby`.
- Criterion: 1.3.1, 3.3.1, 3.3.3. An element hidden with `hidden` but directly referenced by `aria-describedby` is still read (W3C accname spec; please confirm with a screen reader).
- Problem: a screen reader reads a stale error, such as "Pick a county to continue", after she has fixed it. In the Edit sheet it reads the number error on both fields before she has typed anything.
- Fix: whenever you set `hidden = true` on an error element, also set `textContent = ""`. For the Me number fields, create `err` empty and set its text only in `submit()` on failure. Alternatively add `errId` to `aria-describedby` only while the field is invalid.

**S4. A toast can cover the focused control (owner: frontend-builder)**
- Where: `src/styles/app.css:13,24,344-349`.
- Criterion: 2.4.11 Focus Not Obscured.
- Problem: `scroll-padding-bottom` clears only the tab bar plus 16 px. The toast sits 8 px above the bar and is about 60 px tall or more when it wraps, so a focused 44 px control scrolled to the padding edge can be entirely behind it. The update toast stays until she acts, so this can last on every screen.
- Fix: add a clearance token and use it only while a toast shows, for example in `app.css`:
  `html:has(.toast) { scroll-padding-bottom: calc(var(--tabbar-height) + var(--safe-bottom) + var(--space-4) + 6rem); }` and the same extra padding on `body:has(.toast)`. Quinn should add a case with the update toast showing.

**S5. "Try again" removes the focused button (owner: frontend-builder)**
- Where: `src/app/components.ts:104-112`, with the retry paths in `view-home.ts:63-91`, `view-funding.ts:103-118`, `view-learn.ts:18-36`, `view-me.ts:247-255`, `view-listing.ts:135-154`.
- Criterion: 2.4.3.
- Problem: retry replaces the error card with a skeleton, so the focused button is removed and focus falls to `<body>`. Nothing says "Loading".
- Fix: in `errorState`'s retry handler, move focus to the screen's `<h1>` (it already has `tabindex="-1"`) before calling `onRetry`, and call `announce(t("state.loading"))`.

**S6. Listing and guide screens: focus lands on "Loading" and the title can stay "Loading" (owner: frontend-builder)**
- Where: `src/app/view-listing.ts:25-30,149-153` and `src/app/view-learn.ts:70-74,103-107`.
- Criterion: 2.4.2 Page Titled, 2.4.6, and the focus rule in spec 1.4.
- Problem:
  - `ctx.ready(h1)` runs while the heading still reads "Loading", and renaming a focused heading isn't announced. A screen reader user hears "Loading, heading level 1" and then nothing.
  - On a load failure the heading changes, but `document.title` stays "Loading · The FANM Collective" (`view-listing.ts:149-153` and `view-learn.ts:103-107` never call `setTitle`).
- Fix: call `ctx.setTitle(...)` in both error paths. After real content renders, if `document.activeElement === h1`, call `h1.blur(); h1.focus({ preventScroll: true })` so the new name is read.

**S7. Some targets are under 44 px (owner: frontend-builder)**
- Where:
  - the Shortlist item name link, `view-me.ts:180,185` (an `<a>` in an `<h3 class="card__title">`, about 20 px tall);
  - the "Read a guide" link, `view-home.ts:58` (a plain `<a>` in `p.week__guide`, about 25 px).
- Criterion: spec 1.2 (44 px). These pass WCAG 2.5.8 (24 px, or spacing), so this is a spec and touch-comfort issue. Quinn's check in `a11y.spec.ts:223-244` will flag both.
- Fix in `app.css`:
  `.shortlist__item .card__title a, .week__guide a { display: inline-flex; align-items: center; min-height: var(--target-min); }`

**S8. Funding jumps from `<h1>` to `<h3>` (owner: frontend-builder)**
- Where: `src/app/components.ts:58` used by `view-funding.ts:56`.
- Criterion: 1.3.1 and 2.4.6, an advisory failure that axe reports as `heading-order`.
- Problem: Home has an `<h2>` above its cards, but Funding has none.
- Fix: give `matchCard` a `level` argument (default 3) and pass 2 on Funding. No new copy is needed.

**S9. Going offline isn't announced (owner: frontend-builder)**
- Where: `src/app/chrome.ts:60-73` and `src/app/main.ts:186-187`.
- Criterion: 4.1.3 Status Messages.
- Problem: the banner is a `role="status"` element toggled from `hidden`. Unhiding an existing element is not reliably announced, so a founder who loses signal mid-screen may not hear it.
- Fix: in the `offline` listener also call `announce(t("state.offline.banner"))`. Skip it for the initial page load.

**S10. Skip link has no text until JavaScript runs (owner: frontend-builder)**
- Where: `public/index.html:18` and `src/app/main.ts:151-153,197-207`.
- Criterion: 2.4.1, 4.1.2. An empty link is a critical axe `link-name` violation.
- Problem: the link is empty in the HTML, and it stays empty in the "microcopy failed to load" state, where the only content is the boot-error `<p>`.
- Fix: write "Skip to main content" in the HTML as the default. `boot()` can still replace it from `common.skipToContent`.

**S11. Remove and Undo: unreachable Undo for keyboard users, and double speech (owner: frontend-builder, spec change by Wren)**
- Where: `src/app/chrome.ts:22-32`, `public/index.html:20-23`, `view-me.ts:228-240`, `view-listing.ts:112-123`.
- Criterion: 2.4.3 (usability), 4.1.3.
- Problems:
  - the toast container comes after `<main>` in the DOM, so Undo is many Tab stops away from where focus lands (the next item, or the Save button). On Me that is the rest of the page: install, help, data, footer.
  - both `announce()` and the toast's `role="status"` region speak the same message, so the removal is announced twice.
- Fix: render Undo inline, as a small in-flow row. On Me, put it directly after the shortlist hint, above the list. On a listing, put it next to the Save button inside `shortlistBlock`. Make the row the `role="status"` region and drop the separate `announce()` call. Keep the global toast for the update message only. I will amend spec 8.3 to match.

### Notes

**N1. A tab tap can be treated as Back (owner: frontend-builder)**
- Where: `src/app/router.ts:70-77`, `main.ts:82-91`.
- Problem: `nextNav` calls any hash equal to the previous stack entry "back". Funding, then a listing, then the Funding tab is read as Back. That restores the old scroll and focuses the old card, but spec 1.4 says a tab opens at its top with focus on the `<h1>`. It is subtle, and mostly feels like iOS tab memory.
- Fix: in the document click handler, mark clicks on in-app `a[href^="#/"]` as push intent and skip the "back" match when it is set. Only `history.back()` and the system Back should count as back.

**N2. First paint steals the skip link's place (owner: frontend-builder)**
- Where: `main.ts:78-81,192`.
- Problem: focusing the `<h1>` on the very first route render means the first Tab press skips the skip link. Spec 1.1 wants the skip link to be the first stop.
- Fix: on the first render of the session, call `scrollTo(0, 0)` but don't focus. Keep h1 focus for every later route change.

**N3. A second Escape may close a dirty sheet with no confirmation (owner: qa-engineer to verify, frontend-builder to fix if confirmed)**
- Where: `src/app/sheet.ts:63-66`.
- Problem: from memory, Chromium's close watcher only lets a page cancel a close request once per user activation. A second Escape or Android Back with nothing in between may close the dialog and discard her changes. The first Escape is handled correctly.
- Fix if confirmed: tell her once ("Press Escape again to discard", via the discard row copy), or accept it and say so. Quinn: please test dirty Escape twice on Chromium and Android Back.

**N4. Filter sheet: focus on "Clear filters" after an empty result never happens (owner: frontend-builder)**
- Where: `src/app/view-funding.ts:51-53,90-95`.
- Problem: `renderList(true)` calls `reset.focus()` while the dialog is still open, so the page is inert and the call does nothing. Then the dialog closes and focus returns to Filter. She still hears "0 listings", so this is not a failure.
- Fix: do the focus in a `setTimeout` after the close, or leave focus on Filter and drop the spec line. I prefer the second; I'll amend spec 4.

**N5. Stage select re-parented on change in the listing view (owner: frontend-builder)**
- Where: `src/app/view-listing.ts:87`.
- Problem: `pill.replaceChildren(stageIcon(stage), select)` moves the select while it is focused. It's refocused on the next line, but some browsers close the native picker or repeat the label.
- Fix: swap only the icon, as `view-me.ts:169` already does.

**N6. Onboarding "I'm not sure" isn't shown when she goes back (owner: frontend-builder)**
- Where: `src/app/view-onboarding.ts:134,150`.
- Problem: the answer is stored as `"unsure"`, but on return the select shows the placeholder. Continue still works, so what she sees disagrees with what is stored.
- Fix: add an option "I'm not sure" with value `unsure` and select it. That also removes the need for the separate skip button, but keep the button, because spec 2 asked for it.

**N7. Learn rows nest an `<h2>` in a `<span>` (owner: frontend-builder)**
- Where: `src/app/view-learn.ts:27`.
- Problem: a `<span>` can only hold phrasing content. Browsers cope, and the reading experience is fine.
- Fix: use `<div class="guide-row__text">`.

**N8. Toasts and the status region sit outside any landmark (owner: frontend-builder)**
- Where: `public/index.html:20-26`.
- Problem: axe's `region` best-practice rule fires when a toast has content. Onboarding also has no "Get help" link, which is fine for 3.2.6 but could strand a stuck founder.
- Fix: put the toasts in an `<aside aria-label>` (needs a microcopy key), or leave it. Wren and Marisol can decide on Get help in onboarding.

**N9. "Read a guide" focus restore can miss (owner: frontend-builder)**
- Where: `src/app/view-home.ts:55-61,85`.
- Problem: the guide link is added after `getGuides()` resolves. If that is later than `getListings()`, `ctx.restore()` runs first and the link isn't there yet, so Back lands on the `<h1>`.
- Fix: call `ctx.restore()` again after the guide link is added, only when `isBack`.

**N10. Ctrl-click on "Get help" leaves a stale focus target (owner: frontend-builder)**
- Where: `src/app/main.ts:171-175`.
- Problem: a modified click (new tab) sets `pendingFocusTarget` but doesn't navigate here. The next visit to Me then focuses Help instead of the `<h1>`.
- Fix: ignore the click when `e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0`.

**N11. Install copy (owner: writer, with mobile-pwa-expert)**
- Where: `content/microcopy.json:264,267`.
- Problem: "Tap the Share button in Safari" and "may not show in other browsers" are safe but out of date. Since iOS 16.4, Add to Home Screen also works in Chrome, Edge and Firefox on iPhone. `install.ts` already has `isIOSSafari`.
- Fix: say "Tap the Share button" in step 1, and show the "Safari only" note only when the browser is not iOS Safari (`isIOSSafariBrowser()` is false), so Safari users don't see a warning that doesn't apply to them.

**N12. External links in guides have no visible cue (owner: frontend-builder)**
- Where: `src/app/view-learn.ts:55-62`.
- Problem: only hidden text says "(opens in a new tab)". Sighted users get no hint.
- Fix: append `icon("external")` as well.

**N13. Onboarding Back-stack: Android Back from Home bounces (owner: frontend-builder). This answers OQ10.**
- Where: `src/app/view-onboarding.ts:50-55` and `main.ts:113-116`.
- Problem: same-hash entries are tolerated on the way in, but after she finishes, up to three leftover `#/onboarding` entries sit under Home. Each Android Back from Home returns to one, the redirect sends her to Home again, and she needs several presses to leave.
- Fix: in `finish`, rewind first: `history.go(-index)`, then `location.replace("#/home")` once the `popstate` arrives. Or keep a counter and call `history.replaceState` for the last step only.

**N14. The assistant marks the textarea invalid for server errors, and its description is long (owner: frontend-builder, compliance-guardian to approve placement)**
- Where: `src/app/assistant.ts:142` and `:54`, with `microcopy.json:180,182`.
- Problems:
  - `aria-invalid="true"` is set for every failure, including "busy" and "offline", which describe the service and not her input (3.3.1).
  - After the compliance rewrite, focus on the textarea reads the hint and a roughly 60-word privacy note.
- Fix: set `aria-invalid` only for `assistant.error.empty` and `assistant.error.badRequest`. Consider pointing the Ask button's `aria-describedby` at the privacy note, so it is read at the moment she sends, and keeping only the hint and error on the textarea. The note stays visible, and compliance's S1 only needs it visible and linked. Compliance should confirm.

## Not verifiable from code (needs a device or the Playwright run)
- A real VoiceOver and TalkBack pass on: onboarding, the Filter sheet, the assistant stream (Stop focus, "Answer ready" once), and shortlist reordering.
- The focus ring over glass in dark mode and at 200% zoom.
- 320 px reflow of the Edit sheet (seven fields in a dialog capped at 92 dvh) and of the sheet header with the longest titles.
- N3 (second Escape) and S3 (stale description) in a real browser.

## Spec amendments I owe in `docs/v1-flows.md` (a later run, since this task allows only the review file)
- 1.7: match-card name is built from visible text in visible order.
- 4.1: filters persist across listing pages and reset elsewhere. Remove the focus-to-Clear-filters line (N4).
- 8.3 and 5.1: Undo is an in-flow status row, not a global toast (S11).
- 1.1: add "default skip link text lives in the HTML" (S10), and "no focus on the first render" (N2).
- OQ7 closed. OQ10 answered (N13). OQ11 is still open for meta-agent.

## Verdict: PASS WITH FIXES
No blocker. Ship once S1 to S7 are fixed and Quinn's suite is green. S8 to S11 should land in the same pass if time allows, and none of them needs a design change. Notes can follow after launch. I'll re-check S1 to S6 from the diff when Felix is done.

```
HANDOFF
task: v1-accessibility-review | status: done
changed: docs/reviews/v1-accessibility-review.md
decisions:
- Verdict PASS WITH FIXES: no blockers, 11 should-fix, 14 notes.
- Accepted all four of Felix's decisions (visible-text card name, filters persisting across listings, Get help to Me, #/learn/<slug>), each with the conditions in the review.
- Onboarding asks nothing about identity (verified in view-onboarding.ts, store.ts parseProfile and microcopy).
- Assistant live-region design verified: aria-busy on the answer region, no token stream in a live region, a single polite #status.
- Reorder uses buttons only, with one announcement per move; no drag or gesture anywhere.
needs-from-others:
- frontend-builder: fix S1 to S7 before release: focus return after the Edit profile Save (S1), Keep editing focus (S2), clear hidden error text (S3), toast clearance (S4), retry focus (S5), listing and guide title and focus (S6), 44 px name and guide links (S7).
- frontend-builder: S8 to S11 in the same pass if possible (h2 on Funding cards, offline announcement, default skip link text, in-flow Undo row), then notes N1, N2, N4 to N10, N12 to N14.
- qa-engineer: add cases for focus after the profile Save, focus after Keep editing, the update toast over a focused control, a tab tap after visiting a listing, dirty Escape twice and Android Back (N3), and the stale error description (S3); confirm S3 and N3 in a real browser.
- writer: N11, iOS install wording; keep step 1 free of "in Safari" and make the Safari-only note conditional.
- compliance-guardian: N14, confirm moving the privacy note's aria-describedby from the textarea to the Ask button still meets your S1.
- meta-agent: knowledge notes are out of date against v1. apple-hig-tab-bars.md says "Home, Funding, People, Me" (v1 is Home, Funding, Learn, Me). apple-hig-onboarding.md asks for sign-in on first Save (v1 has no accounts). examples/sheet-filter.html uses window.confirm for discard (the v1 spec uses an inline row). Sources: https://developer.apple.com/design/human-interface-guidelines/tab-bars and .../onboarding.
- orchestrator: let Wren update docs/v1-flows.md with the amendments listed in the review once Felix's fixes land.
risks:
- S3 and N3 depend on browser behavior I did not run; both are flagged for QA to confirm.
- No axe, screen reader or device pass was possible in this review. Real VoiceOver and TalkBack checks are still needed before launch.
- Quinn's 44 px test (a11y.spec.ts) will fail on S7 until the CSS fix lands.
```
