# FANM v1 flows and screen spec

Owner: Wren (UX). Reader: Felix (frontend-builder) implements this directly. Lena (writer) writes `content/microcopy.json` from the key list in section 14.

Basis: `docs/v1-plan.md` (routes, data, scope), `docs/01-use-case-fanm-collective.md`, `docs/05-testing-accessibility.md`, Apple HIG (tab bars, sheets, onboarding, accessibility) and WCAG 2.2 AA.

Design target: a tired founder at 11 pm, one bar of signal, one thumb. One clear action per screen, a way back, an honest empty state.

---

## 0. Decisions that differ from the knowledge notes or the plan (read first)

| # | Decision | Why |
|---|---|---|
| D1 | Tabs are **Home, Funding, Learn, Me** (per the brief and plan routes). The older knowledge note says "Home, Funding, People, Me". "People" is community, which is out of scope for v1. | Plan has `#/learn`; no community in v1. |
| D2 | Onboarding does **not** auto-advance when she taps an option. Tapping selects, and a **Continue** button advances. | Auto-advance on selection is an unexpected change on input (WCAG 3.2.2) and a mis-tap can't be fixed. |
| D3 | No sign-in prompt on first Save. v1 has no accounts. | Plan: device-only data. |
| D4 | No "Turn on the Monday email" or push offers. | Out of scope for v1. Do not add placeholders. |
| D5 | The install helper is a **non-modal card on Home**, not a modal sheet. It shows after she has saved at least one listing. | HIG: avoid modal interruptions; the install card is not urgent. |
| D6 | Guide pages use the route `#/learn/<slug>`. This extends the plan's route list. | Guides need a pushed screen with Back. Flagged in open questions. |
| D7 | Step 3 of onboarding holds two small questions (stage, then for-profit) under one heading, as the brief asks. | Keeps onboarding to 3 steps (4 for Miami-Dade). |

No screen asks about race, ethnicity or any identity trait. The Profile type has no such field and none may be added.

---

## 1. Global shell

### 1.1 Layout
- One `<html lang="en">`. One `<main id="main" tabindex="-1">` per screen. One `<h1>` per screen.
- First focusable element on every page: a **Skip to content** link (`common.skipToContent`) that targets `#main`.
- **Tab bar:** `<nav aria-label="Main">` (`nav.tabs.label`), fixed to the bottom, containing four `<a>` links in this order: Home, Funding, Learn, Me. Each link is an icon (24 px, `aria-hidden`) above a text label. The current tab has `aria-current="page"`. Never hide or disable a tab.
- The tab bar is **visible** on Home, Funding, Learn, Me, the listing detail and guide pages. It is **hidden** on `#/onboarding` and behind modal `<dialog>`s (the browser makes the page inert).
- **Top bar:** not sticky. On pushed screens (listing detail, guide) the first element is a Back control, then the `<h1>`. Because nothing is sticky at the top, only the tab bar can obscure focus.
- **Footer** (end of content on every screen, above the tab bar), in this order: `footer.help` link ("Get help", goes to `#/me`, focus lands on the Help heading), then the privacy line `privacy.savedOnPhone`. Same place and order everywhere (WCAG 3.2.6).
- **Offline banner** (when `navigator.onLine` is false or a data fetch fails with a network error): a `role="status"` strip directly under the page `<h1>` area, text `state.offline.banner`. Never a toast that disappears.
- **Update toast** (service worker waiting): `role="status"` with a **Refresh** button (`shell.update.message`, `shell.update.action`). Sits above the tab bar, never covers it, and stays until used or dismissed (Close button).

### 1.2 Target sizes and spacing
- Every tappable control is **at least 44 x 44 CSS px**, with at least 8 px between neighbours. Radio and checkbox rows are full-width 44 px+ rows where the whole row is the label.
- Tab bar links: at least 56 px tall plus `env(safe-area-inset-bottom)`; each link is at least 64 px wide at 320 px.
- Inline links inside paragraphs (guide text) are exempt from 2.5.8 by the inline exception, but give guide body `line-height` at least 1.5 and `a` padding-block so touch is comfortable.

### 1.3 Safe areas and focus not obscured (2.4.11)
- Body gets `padding-bottom: calc(<tab bar height> + env(safe-area-inset-bottom))`.
- On `html`: `scroll-padding-bottom` equal to the tab bar height plus 16 px. Any focused control scrolls fully above the bar.
- Dialogs sit above the tab bar; the bar is covered by the dialog backdrop, so focus can't land under it.
- Test at 320 px wide and 200% zoom: no horizontal page scroll, no focused element hidden.

### 1.4 Routing and focus rules
| Event | Behavior |
|---|---|
| Any route change (tab, push, redirect) | Set `document.title` from `title.*` keys. Scroll to top. Move focus to the new screen's `<h1>` (give it `tabindex="-1"`). |
| Back (button or system back) | Return to the previous screen. Restore scroll. Move focus to the control that opened this screen if it still exists (the card link, the guide row), else the `<h1>`. |
| Switching tabs | Focus moves to the new `<h1>`. Each tab opens at its top. |
| Unknown hash | Redirect to `#/home` (or `#/onboarding` if there is no profile). |
| No profile (`fanm.profile.v1` missing) | `#/home` and `#/funding` redirect to `#/onboarding`. `#/learn`, `#/learn/<slug>`, `#/me` and `#/listing/<id>` still work (see each screen). |
| Profile exists | `#/onboarding` redirects to `#/home` (never re-ask, WCAG 3.3.7). Editing happens in Me. |

### 1.5 Motion (all screens)
- Pushed screens: 250 ms slide-and-fade from the right, Back reverses. Tab switch: 150 ms cross-fade. Onboarding step change: 200 ms fade.
- Sheets (`<dialog>`): 250 ms rise from the bottom.
- Skeleton lists: a slow shimmer.
- Under `prefers-reduced-motion: reduce`: **all** of the above become instant (no slide, no shimmer, no rise). Streaming text appears without animation in every case.
- Nothing flashes. No parallax.

### 1.6 Gestures
No custom gestures ship in v1. The browser's own edge-swipe back works and is not overridden. There is no pull-to-refresh and no swipe-to-save, drag-to-reorder or swipe-to-dismiss. Every action is a visible button. This satisfies 2.5.1 and 2.5.7 by construction.

### 1.7 Shared patterns
- **Fit badge:** a pill with an icon plus text. "Looks like a fit" (check-circle icon, `fit.eligible`) or "Check the details" (info icon, `fit.check`). Colour is never the only signal. Contrast 4.5:1 for text and 3:1 for the icon and border.
- **Stage pill:** icon plus text for Saved, Applying, Submitted, Funded, Declined (`stage.*`).
- **Deadline text:** always words, never colour alone: "Deadline: Jan 15" plus, when it closes within 7 days, "Closes in 3 days" with a clock icon.
- **Match card** (Home and Funding): one `<li>` containing one link that wraps the whole card, so the card is one 44+ px target. Link accessible name: `"{name}, {funder}. {fit label}. {deadline text}"`, built from the visible text so it matches (2.5.3). Inside the card, in order: fit badge, name (`<h3>`), funder, deadline text. No second button inside the card.
- **Confirmations of changes** use a polite `role="status"` region that exists in the DOM from page load (one per screen, visually shown as a small toast or inline line). Never move focus to announce a success.
- **Errors** say what happened and how to fix it, with no blame and no codes. Inline field errors sit under the field, linked by `aria-describedby`, with `aria-invalid="true"`, and are also announced by the status region.
- **Sheets:** `<dialog>` with `showModal()`, a decorative grabber (`aria-hidden`), Cancel and Done/Save buttons in the header, Escape closes, focus returns to the opener. If dirty, dismissing shows an **inline** "Discard changes?" row inside the sheet (`common.discard.*`) with **Keep editing** (default focus) and **Discard**. Do not use `window.confirm`.

### 1.8 CSP reminder for Felix
The plan's CSP forbids inline styles, so: progress uses a native `<progress value max>`; show and hide with the `hidden` attribute or classes; no `style=""`; no inline handlers. Build the status and live regions in `index.html` so they exist before content changes.

---

## 2. Onboarding (`#/onboarding`)

Outside the tabs. No tab bar. No account, no email. Three questions, four for Miami-Dade, then straight to matches.

**Flow**
1. County
2. District (only if she chose Miami-Dade)
3. Stage and for-profit
4. Needs, then "See my matches" and she lands on Home with her first matches.

Total steps: 4 if Miami-Dade, else 3. Progress text recalculates ("Step 2 of 3"). If she goes Back and changes county from Miami-Dade, the district answer is discarded.

**Shared step layout** (every step, in order)
1. Back button (not on step 1). Visible text `common.back`, accessible name "Back". 44 px.
2. Progress: `<progress>` with `aria-label` from `onboarding.progress` ("Step {current} of {total}"), plus the same text visible.
3. `<h1>` the question.
4. Hint line (optional).
5. The control(s) inside a `<fieldset>` with `<legend>` (or a labelled `<select>`).
6. Inline error (when needed).
7. Primary button (full width, 48 px): **Continue**, or **See my matches** on the last step.
8. Secondary text button where skipping makes sense.
9. Privacy line `privacy.savedOnPhone` ("Saved only on this phone") at the bottom of **every** step, with a lock icon (`aria-hidden`).

**Focus:** on entering the screen and on each step change, focus the step's `<h1>`. On Back, focus the `<h1>` of the previous step with her answer still selected. Android system Back and the on-screen Back both go to the previous step: use `history.pushState` for step changes, keeping the hash `#/onboarding`.

**Redundant entry:** answers are held in memory across steps, so going back and forward never clears them. Nothing is asked twice. If she reaches onboarding with existing data, she is redirected out.

**Validation (no disabled primary button):** pressing Continue with a required question unanswered shows the inline error, moves focus to the first option in the group, and announces the error through the status region.

### Step 1: County
- `<h1>`: `onboarding.county.title` ("Where is your business?")
- Hint: `onboarding.county.hint`
- Radio group, legend = the h1 text (use `aria-labelledby` pointing at the h1 if you prefer, so it isn't read twice). Three 56 px rows: Miami-Dade, Broward, Palm Beach (`onboarding.county.option.*`).
- Error: `onboarding.county.error`
- Primary: Continue (`onboarding.next`)
- Secondary: a disclosure button `onboarding.outside.link` ("Not in South Florida?") that reveals `onboarding.outside.body` (plain explanation that v1 covers three counties) and a link `onboarding.outside.guides` to `#/learn`. The disclosure uses `aria-expanded`, and focus stays on the button.
- No Back (this is the first step). Nothing else leaves the screen except the guides link.
- Skippable: no. County drives matching.

### Step 2: District (Miami-Dade only)
- `<h1>`: `onboarding.district.title` ("Which commission district?")
- Hint: `onboarding.district.hint` (why: some county programs run per district)
- A native `<select>` with a visible `<label>` `onboarding.district.label`. First option is the placeholder `onboarding.district.placeholder`, then "District 1" to "District 13" (`onboarding.district.option`, `{n}`).
- A link `onboarding.district.lookup` ("Find my district") to the official county lookup, opens in a new tab with "(opens in a new tab)" in its accessible name. She comes back to the same step with her place kept.
- Primary: Continue.
- Secondary (skip): **I'm not sure** (`onboarding.district.notSure`). Sets no district and moves on. The matcher then returns "Check the details" for district-limited listings, never a silent exclusion.
- If she presses Continue with the placeholder selected: `onboarding.district.error` (offering "choose I'm not sure").

### Step 3: Stage and for-profit
- `<h1>`: `onboarding.stage.title` ("Tell us about your business")
- Fieldset 1, legend `onboarding.stage.legend` ("What stage are you at?"). Three radio rows with a label and a one-line hint each: Idea, Started, Growing (`onboarding.stage.idea.label` and `.hint`, and so on).
- Fieldset 2, legend `onboarding.forProfit.legend` ("Is your business for profit?"). Two radios: `onboarding.forProfit.yes` (selected by default, as the plan says) and `onboarding.forProfit.no`. If "No" is chosen, show `onboarding.forProfit.no.note` (a plain note that most listings here are for for-profit businesses and she can still look). It is shown in a `role="status"` region.
- Error: `onboarding.stage.error` (stage unanswered; focus goes to the first stage radio).
- Primary: Continue.
- Skippable: no (stage is required in `Profile`).

### Step 4: Needs
- `<h1>`: `onboarding.needs.title` ("What do you need most right now?")
- Hint: `onboarding.needs.hint` ("Choose any, or none.")
- Checkbox group (legend = the h1): Money, People, Skills, each with a one-line hint (`onboarding.needs.money.label`, `.hint`, and so on). 56 px rows.
- Primary: **See my matches** (`onboarding.finish`). Works with zero boxes ticked, which stores `needs: []`. This is the skip, so there is no separate Skip button.
- On finish: write `fanm.profile.v1`, then navigate to `#/home`. Focus lands on the Home `<h1>`. The status region says `onboarding.done` ("Saved on this phone. Here are your matches.").

### Onboarding states
| State | Behavior |
|---|---|
| Loading | None. All steps are local. Writing the profile is instant. |
| Empty | Not applicable. |
| Error | If `localStorage` throws (private mode, full): show `onboarding.error.storage` as an alert-style inline message on step 4 with **Try again**. She keeps her answers in memory and can still continue this session. Tell her matches work now but won't be saved. |
| Offline | Works fully offline. No banner needed here. |

Microcopy keys: `onboarding.progress`, `onboarding.next`, `onboarding.finish`, `onboarding.done`, `onboarding.county.*`, `onboarding.outside.*`, `onboarding.district.*`, `onboarding.stage.*`, `onboarding.forProfit.*`, `onboarding.needs.*`, `onboarding.error.storage`, `privacy.savedOnPhone`, `common.back`, `title.onboarding`.

---

## 3. Home (`#/home`)

Purpose: her best matches and one thing to do this week.

**Elements in order**
1. Skip link, then `<main>`.
2. Offline banner (if offline).
3. `<h1>` `home.title`.
4. Install card (only when all hold: at least one saved listing, not standalone, not dismissed in the last 30 days). See 3.2.
5. `<h2>` `home.matches.title` ("Top matches for you"), then a list of **up to 3** match cards (section 1.7), ordered by "Looks like a fit" first, then soonest deadline.
6. Link `home.matches.seeAll` ("See all matches") to `#/funding`.
7. One line `fit.explainer` ("Fit comes from the facts you gave us. It's not a promise of funding.").
8. `<h2>` `home.week.title` ("Do this this week"), with one task card (3.1).
9. Footer.

**Accessible names:** each card link as in 1.7. The "See all matches" link's name is its text. The list has `aria-label` `home.matches.title`.

**Focus order:** skip link, install card controls (if shown), card 1, 2, 3, See all, task card link, footer help link, tab bar links. On arrival: the `<h1>`.

### 3.1 "Do this this week" (one task, rule-based, no AI)
Pick the first rule that applies:
| Rule | Body key | Link |
|---|---|---|
| Shortlist empty | `home.week.save.body` | `home.week.save.cta` to `#/funding` |
| She has Saved items and none Applying | `home.week.start.body` | `home.week.start.cta` to `#/me` |
| She has an Applying item | `home.week.finish.body` | `home.week.finish.cta` to `#/me` |
| Only Submitted, Funded or Declined | `home.week.wait.body` | `home.week.wait.cta` to `#/funding` |

Below the task, if the guides file loaded, one secondary text link `home.week.guide` ("Read a guide: {title}") to the first guide in `guides.json`. Open question OQ4 covers choosing a guide by her needs.

### 3.2 Install card
A non-modal card with `<h2>` `home.install.title`, body `home.install.body`, a primary **Show me how** (`home.install.cta`, goes to `#/me`, install section) and a text button **Not now** (`home.install.dismiss`, writes `fanm.installDismissedAt.v1`). On Android where `beforeinstallprompt` was captured, the primary button instead calls the prompt directly (label `me.install.android.cta`). After **Not now**, focus moves to the Home `<h1>`; the status says nothing.

### Home states
| State | Behavior |
|---|---|
| Loading | Skeleton: three card-shaped blocks, with `aria-busy="true"` on the list. Never a spinner-only screen. Heading and task card render at once. |
| Empty (no matches) | In place of the list: `<h2>`-less block with `home.empty.title`, `home.empty.body` (honest: nothing open for these answers right now, and the list changes as listings are added), button `home.empty.cta` ("Change my answers", opens the Me profile editor via `#/me`), and a link to Learn. |
| Error (listings file failed) | `matches.error.title`, `matches.error.body` ("Your answers are saved on this phone"), button `common.tryAgain`. The task card still shows. |
| Offline | Show cached matches with the offline banner. If never cached: the error state with the offline wording. |

Microcopy keys: `title.home`, `home.*`, `fit.*`, `matches.error.*`, `state.offline.banner`, `listing.deadline.*`, `common.tryAgain`.

---

## 4. Funding (`#/funding`)

Purpose: every match, filterable, one tap to a listing.

**Elements in order**
1. Offline banner (if offline).
2. `<h1>` `funding.title` ("Funding").
3. A toolbar row: **Filter** button (opens the filter sheet, 4.1) and the result count in a `role="status"` line (`funding.count`, "12 listings"). When filters are on, the button reads `funding.filter.openWithCount` ("Filter, 2 on") and a **Clear filters** text button (`funding.filter.reset`) appears next to it.
4. A note `funding.sort.note` ("Sorted by the closest deadline.") and `fit.explainer`.
5. The list of match cards (`<ul>` with `aria-label` `funding.title`). Listings with no deadline go last.
6. Footer.

**Accessible names:** the Filter button's name is its visible text ("Filter" or "Filter, 2 on"). The count line is a status region, so changing a filter announces the new count without moving focus.

**Focus order:** Filter, Clear filters (if shown), cards top to bottom, footer help, tab bar. On arrival: the `<h1>`. After the filter sheet closes: focus returns to the Filter button.

### 4.1 Filter sheet
A modal `<dialog>` following `knowledge/ux-designer-apple-hig/examples/sheet-filter.html`, with the dirty-confirm done inline (section 1.7).
- Header: **Cancel** (left), `<h2>` `funding.filter.title` ("Filter"), **Done** (right). All 44 px. Decorative grabber above.
- Fieldset "Fit" (`funding.filter.fit.legend`): a segmented control built from three radios styled as segments: All (`funding.filter.fit.all`), Looks like a fit (`fit.eligible`), Check the details (`fit.check`). Default All.
- Fieldset "Type" (`funding.filter.type.legend`): one checkbox per listing type (labels from `listing.type.*`). None ticked means all types.
- One checkbox `funding.filter.closing` ("Closing in the next 7 days").
- A **Clear filters** button inside the sheet (`funding.filter.reset`).
- Done applies and closes. Cancel discards. The status line announces the count after Done.
- Filters live in memory for the session and reset when she leaves Funding (v1 keeps no filter storage).

### Funding states
| State | Behavior |
|---|---|
| Loading | Skeleton of 4 cards, list `aria-busy="true"`. The count line reads `state.loading`. |
| Empty (no matches at all) | `funding.empty.title`, `funding.empty.body`, button `funding.empty.cta` ("Change my answers"), link to Learn. No promise that something will appear. |
| Empty after filters | `funding.emptyFiltered.title`, `funding.emptyFiltered.body`, button `funding.filter.reset`. Focus moves to that button only if she just applied the filter; otherwise stays put. |
| Error | `matches.error.title`, `.body`, `common.tryAgain`. |
| Offline | Cached list with the offline banner. If no cache: error state. |

Microcopy keys: `title.funding`, `funding.*`, `fit.*`, `listing.type.*`, `listing.deadline.*`, `matches.error.*`, `common.discard.*`, `common.cancel`, `common.done`.

---

## 5. Listing detail (`#/listing/<id>`)

A pushed screen with the tab bar still visible. Reached from Home, Funding or Me.

**Elements in order**
1. **Back** control: a link-button with a chevron icon and the previous title (`nav.back.home`, `nav.back.funding`, `nav.back.me`; fallback `nav.back.funding` on a direct link). Accessible name is the visible text. 44 px.
2. `<h1>` the listing name.
3. Funder line.
4. Fit badge (only when she has a profile).
5. **Not-yet-verified note** (`listing.unverified`: "Not yet verified by Fanm staff. Check the official page before you apply."), in a bordered box with an info icon and visible text. Not colour only. Followed by `listing.neverPay` ("You should never have to pay to apply.").
6. If the listing is past its deadline: `listing.closed` in the same style.
7. `<h2>` `listing.why.title` ("Why you're seeing this") with the matcher's `reasons` as a bulleted list (strings come from the matcher, English for v1). Hidden when there is no profile or no reasons.
8. `<h2>` `listing.facts.title` ("The facts"), then a `<dl>`: type, amount, deadline (with the urgency text), who can apply (counties and districts), stage, for-profit, cost to apply, last checked (if the listing has one). Missing facts show `listing.fact.unknown` rather than being omitted.
9. **Source link:** a prominent link/button `listing.source.cta` ("Open the official page") to `sourceUrl`. Opens in a new tab with `rel="noopener noreferrer"`. Accessible name from `listing.source.label` ("Official page for {name}, opens in a new tab").
10. **Shortlist block** (5.1).
11. **Assistant** (section 6).
12. Footer.

**Focus order:** Back, source link, Save (or stage picker), assistant textarea, Ask, footer help, tab bar. On arrival: the `<h1>`. The page leads with the facts and source because the assistant is secondary.

### 5.1 Save to shortlist and the stage picker
- **Not saved:** one primary button `listing.save.cta` ("Save to shortlist"), 48 px.
- On press: add `{ listingId, stage: "saved", updatedAt }` to the **end** of the shortlist array. The button is replaced by the saved block. Because the pressed button disappears, **focus moves to the stage select**. The status region announces `listing.save.done`.
- **Saved block:** a `<label>` `listing.stage.label` ("Stage") with a native `<select>` of the five stages (`stage.*`, in the order Saved, Applying, Submitted, Funded, Declined), plus a text button `listing.save.remove` ("Remove from shortlist").
- Changing the select updates `stage` and `updatedAt` at once and announces `listing.stage.changed` ("Moved to Applying") via the status region. No change of context, no submit button.
- **Remove:** takes it out, announces `listing.removed` with an **Undo** button in the status toast (`me.shortlist.undo`) that stays until she does something else. Focus returns to the Save button.
- A saved listing whose id is missing from the listings file (stale) is handled in Me (section 9.3).

### Listing detail states
| State | Behavior |
|---|---|
| Loading | Skeleton: title bar, three fact rows. `aria-busy="true"` on `<main>`. |
| Not found | `listing.notFound.title`, `.body`, link `listing.notFound.cta` back to Funding. Focus on the `<h1>`. |
| No profile | No fit badge, no reasons. Show a link block `listing.noProfile.body` / `listing.noProfile.cta` ("Answer 3 questions") to `#/onboarding`. Save still works. |
| Error | Same as list error: `matches.error.*`. |
| Offline | Cached listing shows with the offline banner. The source link still works (it is her browser's job). The assistant shows the offline message on use (section 6). |

Microcopy keys: `title.listing`, `nav.back.*`, `listing.*`, `stage.*`, `fit.*`, `matches.error.*`, `common.opensNewTab`.

---

## 6. The assistant (inside the listing detail)

An `<h2>` section titled `assistant.title` ("Ask about this listing"). The entry point sits in the same place on every listing (3.2.6).

Needs her profile and a `deviceId`. If there is no profile: show `assistant.noProfile.body` and `assistant.noProfile.cta` ("Answer 3 questions") instead of the form.

**Elements in order**
1. `<h2>` `assistant.title`.
2. Quota line: before any answer, `assistant.quota.intro` ("You get 3 free questions a month."). After each answer, it is replaced by `assistant.quota.remaining` ("2 free questions left this month") from the `done` event's `remaining`. This line is part of the status announcement (below).
3. `<label for="q">` `assistant.label` ("Your question") and a `<textarea id="q" maxlength="500" rows="3">`, `aria-describedby` pointing at the hint, the privacy note and the error.
4. Hint `assistant.hint` (what to ask, "Up to 500 characters").
5. Character counter `assistant.charCount` ("{count} of 500"), `aria-hidden="true"` (the maxlength and hint already cover it for screen readers).
6. Privacy note `assistant.privacy` (says exactly what is sent: the question, this listing, and her county, stage and needs).
7. Button row: **Ask** (`assistant.ask`, primary, 48 px) and, only while streaming, **Stop** (`assistant.stop`, 48 px).
8. Inline error text (see states below).
9. **Answer container:** `<div id="answer" role="region" aria-labelledby="answer-h" aria-busy="false">` with a visible `<h3 id="answer-h">` `assistant.answer.label` ("Answer"). Hidden until the first question is asked. **It is not a live region.** Render streamed text with `textContent` (never HTML) in paragraphs.
10. Under the answer once finished: `assistant.disclaimer` ("General information, not legal, tax or financial advice. It can be wrong. Check the official page before you apply.") and a repeat of the source link.
11. **Status region** (separate, visually hidden or a small line, `role="status"`, `aria-live="polite"`, present in the DOM from page load). It receives short messages only: `assistant.ready` plus the quota line, `assistant.stopped`, or an error message. **Never the token stream.**

### Interaction sequence
1. She types and presses **Ask**. If empty: `assistant.error.empty` inline, focus back to the textarea.
2. Send `POST /api/assistant` with `{ listingId, question, profile, deviceId }`. Show the answer container, set `aria-busy="true"`, and show visible text `assistant.streaming` ("Writing an answer...") inside it. The textarea becomes `readonly` (not disabled; she can still read it). Ask gets `aria-disabled="true"` (it stays in the tab order). **Focus moves to Stop.**
3. On each `delta`, append text. No animation. No live announcement.
4. On `done` (with `remaining`): set `aria-busy="false"`, remove Stop, make the textarea editable again, update the quota line, announce **once** in the status region: `assistant.ready` followed by the remaining count. **Focus moves back to Ask** (now labelled `assistant.askAnother`). The answer is next in reading order after the buttons, so a screen reader user can continue straight into it.
5. **Stop** (keyboard reachable, Enter or Space): abort the fetch, keep the partial text, `aria-busy="false"`, announce `assistant.stopped`, focus to Ask. The `remaining` count is unknown, so the quota line keeps its last value. Open question OQ6 covers whether stopped questions count.
6. Her question text stays in the textarea after an answer, an error or a stop, so she can edit and ask again (no redundant entry). A new question replaces the answer.

### Error and limit states
Pre-stream errors come back as JSON with a status. In-stream errors arrive as `event: error`. Map them like this. In every case: put the message in the inline error slot (linked with `aria-describedby`), repeat it in the status region, set `aria-busy="false"`, remove Stop, return focus to Ask, and keep her question.

| Source | Code | Message key | Notes |
|---|---|---|---|
| HTTP 400 | `bad_request` | `assistant.error.badRequest` | Says the question must be 1 to 500 characters. |
| HTTP 404 | `unknown_listing` | `assistant.error.unknownListing` | Offers a link back to Funding. |
| HTTP 405 | `method_not_allowed` | `assistant.error.generic` | |
| HTTP 429 | `quota_exceeded` | `assistant.limit.*` | **Limit state**, see below. |
| HTTP 429 | `rate_limited` | `assistant.error.rateLimited` | "Wait a minute and try again." |
| HTTP 503 | `not_configured` | `assistant.error.notConfigured` | Points to the official page. No retry button. |
| Stream | `busy` | `assistant.error.busy` | Retry is just Ask again. |
| Stream | `bad_input` | `assistant.error.badRequest` | |
| Stream | `unavailable` | `assistant.error.unavailable` | |
| Stream | `declined` | `assistant.error.declined` | Suggests asking about who can apply, deadlines or what to prepare. |
| Fetch throws or offline | none | `assistant.error.offline` | "You're offline. Your question is still here." |
| Any other | none | `assistant.error.generic` | |

If an error arrives after some text streamed, keep the partial text and add the line `assistant.error.partial` ("The answer stopped early.") under it.

**Limit state** (`quota_exceeded`, or `remaining` equal to 0 after a `done`): replace the form (textarea, Ask) with a block: `<h3>` `assistant.limit.title` ("You've used your 3 free questions this month"), `assistant.limit.body` (says when the count resets, the first of next month, and where she can still get help: the official page and the Learn guides) and two links: the source link and `#/learn`. **No upgrade or payment button**, because payments are out of scope in v1. Focus moves to the limit `<h3>` (`tabindex="-1"`). After a `done` that leaves 0 remaining, the answer stays visible above the limit block and the status says `assistant.ready` then the quota line, with focus still going to the `<h3>`.

Microcopy keys: `assistant.*` (list in section 14).

---

## 7. Learn (`#/learn`) and guide pages (`#/learn/<slug>`)

### 7.1 Learn list
**Elements in order**
1. Offline banner (if offline and showing cached guides).
2. `<h1>` `learn.title` ("Learn").
3. Intro line `learn.intro`.
4. A `<ul>` of guide rows. Each row is one full-width link (min 64 px tall), showing the guide title (as a `<span>` styled as a heading, or `<h2>` containing the link) and its one-line summary. Accessible name is the title, then the summary. Chevron icon is `aria-hidden`.
5. Footer.

Focus order: guide rows top to bottom, footer help, tab bar. On arrival: the `<h1>`.

**States**
| State | Behavior |
|---|---|
| Loading | Skeleton rows, `aria-busy="true"` on the list. |
| Empty | `learn.empty.title`, `learn.empty.body` (guides are being added; check back). |
| Error | `learn.error.title`, `learn.error.body`, `common.tryAgain`. |
| Offline | Cached guides open (stale-while-revalidate) with the offline banner. If a guide was never cached: `learn.guide.offline`. |

### 7.2 Guide page
A pushed screen; tab bar visible.
1. **Back** (`nav.back.learn`), 44 px.
2. `<h1>` the guide title. The italic summary line follows as a normal paragraph.
3. The guide body from `html`. Demote any heading inside the body to start at `<h2>`. Links in the body open in the same tab unless external; external links get a visually hidden "(opens in a new tab)" text and `rel="noopener noreferrer"`. Images, if any, need `alt`.
4. The final **Do this this week:** paragraph is styled as a callout (border plus icon plus the words, not colour only) and keeps its own text.
5. Footer.

Reading comfort: body text 17 px or larger, line-height at least 1.5, max line length about 65 characters on wide screens, and reflow at 320 px.

**States**
| State | Behavior |
|---|---|
| Loading | Title skeleton plus 6 text-line skeletons. |
| Not found | `learn.guide.notFound.title`, `.body`, link `learn.guide.notFound.cta` to `#/learn`. |
| Error and offline | As in 7.1. |

Microcopy keys: `title.learn`, `title.guide`, `learn.*`, `nav.back.learn`, `state.*`.

---

## 8. Me (`#/me`)

One screen, five sections, each with an `<h2>`. Order matters for consistent help (3.2.6), so keep it exactly as below.

**Elements in order**
1. `<h1>` `me.title` ("Me").
2. **My profile** (8.1)
3. **My shortlist** (8.2, 8.3)
4. **Install the app** (8.4)
5. **Get help** (8.5): the target of the footer's Get help link.
6. **Your data** (8.6)
7. Footer.

The tab bar badge on **Me**: a number for the count of shortlist items in Saved or Applying whose deadline is within 7 days and not past. The tab's accessible name becomes `nav.me.badge` ("Me, 2 deadlines this week"). The badge number is visible text. No badge when zero. The tab label stays "Me".

**Focus order:** top to bottom as above. On arrival: the `<h1>`. The footer help link lands on `#/me` with focus on the Get help `<h2>` (`tabindex="-1"`).

**No profile (empty):** the profile section shows `me.profile.empty.title`, `me.profile.empty.body` and a primary button `me.profile.empty.cta` ("Answer 3 questions") to `#/onboarding`. Shortlist still shows and works. The Delete control is hidden when there is nothing stored.

### 8.1 My profile
- `<h2>` `me.profile.title`.
- A `<dl>`: County, District (only for Miami-Dade), Stage, For-profit, Needs, Years in business, Employees. Unset values show `me.profile.notSet`.
- Button **Edit profile** (`me.profile.edit`, 44 px) opens the edit sheet.

**Edit sheet** (modal `<dialog>`, grabber, Cancel and Save, inline discard row if dirty, focus returns to **Edit profile**):
- `<h2>` `me.edit.title` ("Edit profile").
- County: native `<select>`, label `me.edit.county.label`.
- District: native `<select>` 1 to 13 plus "I'm not sure", label `me.edit.district.label`. Shown only when county is Miami-Dade. Switching county away from Miami-Dade removes the district on Save.
- Stage: radios (same labels as onboarding step 3).
- For-profit: radios.
- Needs: checkboxes.
- Years in business: `<input type="number" inputmode="numeric" min="0" max="100">`, label `me.edit.years.label`, hint `me.edit.years.hint` (optional).
- Employees: same pattern, `me.edit.employees.label` (optional).
- Prefilled from the saved profile (no redundant entry). Nothing identity-related appears.
- Errors under the field: `me.edit.error.number` ("Enter a whole number from 0 to 100."), with `aria-invalid`. Focus goes to the first invalid field on a failed Save.
- Save writes the profile, closes the sheet, and announces `me.edit.saved`. Matches update on next view. No auto-refresh of other screens needed.

### 8.2 My shortlist
- `<h2>` `me.shortlist.title`, with a count in a hint line (`me.shortlist.count`).
- Hint `me.shortlist.reorderHint` ("Use the arrows to change the order.").
- A `<ol>` of items in the stored array order. Each `<li>` contains, in order:
  1. The listing name as a link to `#/listing/<id>` (an `<h3>` containing the link), plus the funder and the deadline text (with urgency words).
  2. Stage pill (icon plus text) is visible via the select below. Don't show a separate pill that duplicates the select; the select's current value text is the pill. Style the select as a pill.
  3. `<label>` (visible, `me.shortlist.stage.label`: "Stage for {name}") and a native `<select>` of the five stages. Change commits at once and announces `me.shortlist.stageChanged` ("{name} moved to {stage}").
  4. **Move up** and **Move down** buttons (icon buttons, 44 x 44, 8 px apart). Accessible names `me.shortlist.moveUp` ("Move {name} up") and `me.shortlist.moveDown`. On the first item, Move up is `aria-disabled="true"`; on the last, Move down is. They stay in the tab order and a press on a disabled one does nothing.
  5. **Remove** (text button, `me.shortlist.remove`, name includes the listing name).

### 8.3 Reorder behavior (dragging alternative, 2.5.7)
- There is **no drag**. Move up and Move down are the only way, and they fully cover reordering.
- A press swaps the item with its neighbour, writes the array, and re-renders. **Focus stays on the button she pressed** (restore it by listing id after re-render). If that button is now disabled because the item reached the end, focus moves to the other Move button of the same item.
- The status region announces `me.shortlist.moved` ("{name} moved to position {position} of {total}").
- Remove: takes the item out, announces `me.shortlist.removed` with an **Undo** button (`me.shortlist.undo`) in a status toast that stays until her next action. Focus goes to the next item's name link, or the previous one if it was last, or the Empty block if none. Undo puts the item back in its old position and moves focus to that item's name link, announcing `me.shortlist.restored`.
- A stale item (listing missing from the file): show `me.shortlist.missing` ("This listing isn't in our list any more.") in place of facts, keep Stage, Move and Remove working.

**Shortlist states**
| State | Behavior |
|---|---|
| Loading | Skeleton rows while the listings file loads (the list order and stages still come from local storage, so names are the only part waiting). |
| Empty | `me.shortlist.empty.title`, `me.shortlist.empty.body` ("Saved listings show up here so you can track each one"), button `me.shortlist.empty.cta` ("Find funding") to `#/funding`. |
| Error | If listing names can't load: show items with `me.shortlist.missing` style fallback, plus `matches.error.*` and Try again. Local data still works. |
| Offline | Works from cached data with the offline banner. |

### 8.4 Install the app
`<h2>` `me.install.title`. Show the block that fits the device, and nothing else:
- **Already installed** (standalone via `matchMedia('(display-mode: standalone)')` or `navigator.standalone`): one line `me.install.installed`.
- **Android or any browser that gave `beforeinstallprompt`:** body `me.install.android.body` and a primary button `me.install.android.cta` ("Install the app"). Pressing it calls the saved prompt. If she dismisses the browser's prompt, the status says nothing and the button stays. If no event was captured: show `me.install.android.fallback` (open the browser menu, then Install app or Add to Home screen).
- **iPhone or iPad (iOS, not standalone):** `<h3>` `me.install.ios.title` ("On iPhone or iPad") and an `<ol>` of 3 steps. Step 1 contains the Share icon as an inline SVG with `role="img"` and `aria-label` `me.install.shareIcon.alt` ("Share"), always paired with the words:
  1. `me.install.ios.step1` ("Tap the Share button.")
  2. `me.install.ios.step2` ("Scroll down and tap Add to Home Screen.")
  3. `me.install.ios.step3` ("Tap Add.")
  Followed by `me.install.ios.note` (works from Safari, and from Chrome, Edge or Firefox on iOS 16.4 or later).
- **Desktop or unknown:** show the Android fallback text only.
No push, notification or badge permission is requested anywhere in v1.

### 8.5 Get help
`<h2>` `me.help.title`. A short list of links, each 44 px: `me.help.scam` (the scam checklist guide in Learn), `me.help.fit` which toggles a disclosure with `me.help.fit.body` (how "fit" is worked out, business facts only, no promises). Contact details are open question OQ3.

### 8.6 Your data
- `<h2>` `me.data.title`, body `me.data.body` ("Your answers and shortlist are saved only on this phone.").
- Destructive button `me.data.delete` ("Delete my data on this phone"): red text **and** a trash icon **and** the words, 48 px, at the very bottom of the page.
- It opens a confirmation `<dialog>`: `<h2>` `me.delete.title`, body `me.delete.body` (says what goes: profile, shortlist, install reminder; and that the monthly question count stays so the free limit keeps working, see OQ5), buttons **Cancel** (`common.cancel`, **default focus**) and **Delete my data** (`me.delete.confirm`, red plus icon). Escape equals Cancel.
- On confirm: remove `fanm.profile.v1`, `fanm.shortlist.v1`, `fanm.installDismissedAt.v1`, then go to `#/onboarding`. Focus lands on the onboarding `<h1>`. The status says `me.delete.done`. Cancel returns focus to the Delete button.

Microcopy keys: `title.me`, `me.*`, `nav.me.badge`, `stage.*`, `common.discard.*`, `privacy.savedOnPhone`.

---

## 9. State matrix (quick reference)

| Screen | Loading | Empty | Error | Offline |
|---|---|---|---|---|
| Onboarding | none | n/a | storage failure message | works fully |
| Home | 3 card skeletons, list `aria-busy` | `home.empty.*` with Change my answers | `matches.error.*` with Try again | cached matches plus banner |
| Funding | 4 card skeletons, count says Loading | `funding.empty.*`, and a separate filtered-empty with Clear filters | `matches.error.*` | cached list plus banner |
| Listing | title and fact skeletons | not found block | `matches.error.*` | cached plus banner, source link works, assistant says offline on use |
| Assistant | `aria-busy`, Writing... text, Stop | no profile block | per the table in section 6 | offline message on Ask, question kept |
| Learn list | skeleton rows | `learn.empty.*` | `learn.error.*` | cached plus banner |
| Guide | skeleton lines | not found | `learn.error.*` | cached plus banner, or `learn.guide.offline` |
| Me | skeleton for names | `me.profile.empty.*`, `me.shortlist.empty.*` | fallback names plus Try again | works from local data |

Every error state has a primary recovery button and keeps what she already entered.

---

## 10. Accessibility checklist for this spec (WCAG 2.2 AA)

| Criterion | How this spec meets it |
|---|---|
| 1.4.1 Use of colour | Fit badges, stage pills, deadline urgency, the unverified note and the delete button all carry text and an icon. |
| 1.4.3 / 1.4.11 Contrast | 4.5:1 text, 3:1 for icons, borders and focus rings, measured on the worst backdrop. Chrome glass has a solid fallback (Sable). Content cards are opaque. |
| 1.4.10 Reflow | Single column. Works at 320 px and 200% zoom. Long listing names wrap. |
| 2.1.1 / 2.1.2 Keyboard | All controls are native buttons, links, selects, radios, checkboxes and `<dialog>`. No traps. Stop is reachable. |
| 2.4.3 / 2.4.7 Focus order and visible | Defined per screen. A 3 px focus ring at 3:1 on all controls. |
| 2.4.11 Focus not obscured | Tab bar is the only fixed element. `scroll-padding-bottom` handles it. Top bar is not sticky. |
| 2.5.1 / 2.5.7 Gestures and dragging | No gestures. Reordering uses Move up and Move down. |
| 2.5.3 Label in name | Card link names start with the visible text. |
| 2.5.8 Target size | 44 px minimum on every control, 8 px spacing. |
| 3.2.2 On input | No change of context on selection. Onboarding uses Continue. Selects only change data. |
| 3.2.6 Consistent help | "Get help" is in the footer of every screen, same order. The assistant entry sits in the same place on every listing. |
| 3.3.1 / 3.3.3 Errors | Text errors, linked to fields, with the fix. |
| 3.3.7 Redundant entry | Answers persist across steps. Existing profile redirects out of onboarding. Edit sheet is prefilled. The assistant question is kept after errors. The assistant reads the profile, never asks again. |
| 3.3.8 Accessible authentication | Not applicable in v1: there is no sign-in. Revisit when accounts arrive (magic link, paste allowed). |
| 4.1.3 Status messages | One persistent `role="status"` region per screen for Saved, Moved, counts and Answer ready. The token stream is never live. |
| Motion and transparency | `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast` and forced-colors are honoured (shared with Sable's tokens). |
| Language | `lang="en"` on `<html>`. When Spanish or Haitian Creole arrive, set `lang` on those passages and re-run layout checks (30% longer text). |

---

## 11. Test hooks for QA (suggested `data-testid` and roles)

Quinn can use roles and names first. Where a hook helps: `tab-home`, `tab-funding`, `tab-learn`, `tab-me`, `onboarding-continue`, `onboarding-finish`, `match-card`, `filter-open`, `listing-save`, `listing-stage`, `assistant-input`, `assistant-ask`, `assistant-stop`, `assistant-answer`, `assistant-status`, `shortlist-item`, `shortlist-up`, `shortlist-down`, `data-delete`. Keyboard-only journeys to cover: onboarding to Home, Funding filter to listing to Save and set Applying, assistant ask and stop, shortlist reorder, delete my data.

---

## 12. Design notes for Felix (components)

1. **TabBar**: anchors with `aria-current`, badge slot on Me, labels always visible.
2. **Screen scaffold**: sets title, scrolls, focuses the `<h1>`, and restores focus on Back.
3. **StatusRegion**: one persistent polite region plus an optional toast with an action button (Undo, Refresh).
4. **MatchCard**: one link around the card, accessible name built from visible text.
5. **FitBadge** and **StagePill**: icon plus text.
6. **Sheet**: `<dialog>` wrapper with Cancel and Save, inline dirty confirm, focus return. Reuse for Filter, Edit profile and Delete confirm.
7. **RadioRow** and **CheckRow**: 44 px or taller rows, the whole row is the label.
8. **Skeleton**: static under reduced motion.
9. **Assistant**: a small state machine: idle, streaming, done, stopped, error, limit. Use an `AbortController` for Stop. Parse the SSE with `fetch` and a stream reader (`EventSource` can't POST). Render with `textContent`.
10. **Install**: capture `beforeinstallprompt` once at startup; iOS detection by user agent and platform plus the standalone check.
11. No `style=""`, no inline scripts. Use `<progress>` and classes.

---

## 13. Out of scope here
Scorecard, accounts, magic links, Fanm Path, Ask & Give, pods, Monday email, push, payments and upgrade buttons, the Agent Console. Do not add placeholder screens or disabled buttons for them.

---

## 14. Microcopy key list for Lena

Write `content/microcopy.json` as a flat `{ "key": "string" }` map. Grade 6 to 8, short sentences, buttons are verbs. No "guaranteed", "first", "only". Never promise funding. Never mention race or identity. Use ICU plurals and named params (`{name}`); don't build sentences by concatenation. Leave about 30% room for longer translations. Notes in the "Params / intent" column are hints, not final text.

### Common and shell
| Key | Params / intent |
|---|---|
| `common.appName` | App name for the header and titles |
| `common.back` | "Back" |
| `common.cancel` | |
| `common.done` | |
| `common.save` | |
| `common.close` | |
| `common.tryAgain` | |
| `common.remove` | |
| `common.skipToContent` | Skip link |
| `common.opensNewTab` | Hidden text "(opens in a new tab)" |
| `common.discard.title` | "Discard changes?" |
| `common.discard.keep` | "Keep editing" |
| `common.discard.confirm` | "Discard" |
| `privacy.savedOnPhone` | Exactly "Saved only on this phone" |
| `footer.help` | "Get help" |
| `shell.update.message` | "New version available" |
| `shell.update.action` | "Refresh" |
| `state.loading` | "Loading" |
| `state.offline.banner` | "You're offline. Showing what we saved earlier." |
| `state.error.generic` | Something went wrong, what to do |

### Navigation and titles
| Key | Params / intent |
|---|---|
| `nav.tabs.label` | "Main" |
| `nav.home`, `nav.funding`, `nav.learn`, `nav.me` | Tab labels, one word each |
| `nav.me.badge` | `{count}` plural: "Me, 2 deadlines this week" (accessible name and visible meaning) |
| `nav.back.home`, `nav.back.funding`, `nav.back.learn`, `nav.back.me` | "Back to Home" and so on |
| `title.home`, `title.funding`, `title.learn`, `title.me`, `title.onboarding` | Document titles |
| `title.listing` | `{name}` |
| `title.guide` | `{title}` |

### Onboarding
| Key | Params / intent |
|---|---|
| `onboarding.progress` | `{current}`, `{total}`: "Step 2 of 3" |
| `onboarding.next` | "Continue" |
| `onboarding.finish` | "See my matches" |
| `onboarding.done` | Status after saving: saved on this phone, here are your matches |
| `onboarding.county.title` | "Where is your business?" |
| `onboarding.county.hint` | Why we ask (matching), three short words |
| `onboarding.county.option.miami-dade`, `onboarding.county.option.broward`, `onboarding.county.option.palm-beach` | County names |
| `onboarding.county.error` | "Pick a county to continue." with the fix |
| `onboarding.outside.link` | "Not in South Florida?" |
| `onboarding.outside.body` | Plain: v1 covers Miami-Dade, Broward and Palm Beach; guides are open to everyone |
| `onboarding.outside.guides` | "Browse guides" |
| `onboarding.district.title` | "Which commission district?" |
| `onboarding.district.hint` | Some county programs depend on district |
| `onboarding.district.label` | Select label |
| `onboarding.district.placeholder` | "Choose a district" |
| `onboarding.district.option` | `{n}`: "District 7" |
| `onboarding.district.lookup` | "Find my district" (link) |
| `onboarding.district.notSure` | "I'm not sure" |
| `onboarding.district.error` | Pick one, or choose "I'm not sure" |
| `onboarding.stage.title` | "Tell us about your business" |
| `onboarding.stage.legend` | "What stage are you at?" |
| `onboarding.stage.idea.label`, `onboarding.stage.idea.hint` | Idea: not selling yet |
| `onboarding.stage.started.label`, `onboarding.stage.started.hint` | Started: first customers |
| `onboarding.stage.growing.label`, `onboarding.stage.growing.hint` | Growing: steady sales |
| `onboarding.stage.error` | Pick a stage to continue |
| `onboarding.forProfit.legend` | "Is your business for profit?" |
| `onboarding.forProfit.yes`, `onboarding.forProfit.no` | |
| `onboarding.forProfit.no.note` | Most listings are for for-profit businesses; you can still look |
| `onboarding.needs.title` | "What do you need most right now?" |
| `onboarding.needs.hint` | "Choose any, or none." |
| `onboarding.needs.money.label`, `.hint` | |
| `onboarding.needs.people.label`, `.hint` | |
| `onboarding.needs.skills.label`, `.hint` | |
| `onboarding.error.storage` | Couldn't save on this phone; matches work for now; try again |

### Home
| Key | Params / intent |
|---|---|
| `home.title` | h1 |
| `home.matches.title` | "Top matches for you" |
| `home.matches.seeAll` | "See all matches" |
| `home.week.title` | "Do this this week" |
| `home.week.save.body`, `home.week.save.cta` | Save one listing |
| `home.week.start.body`, `home.week.start.cta` | Pick one saved listing and open its official page |
| `home.week.finish.body`, `home.week.finish.cta` | Finish the application you started |
| `home.week.wait.body`, `home.week.wait.cta` | Waiting: look for another listing |
| `home.week.guide` | `{title}`: "Read a guide: {title}" |
| `home.empty.title`, `home.empty.body`, `home.empty.cta` | Honest empty state, "Change my answers" |
| `home.install.title`, `home.install.body`, `home.install.cta`, `home.install.dismiss` | "Show me how", "Not now" |
| `matches.error.title`, `matches.error.body` | Shared by Home, Funding, Listing; body says answers are saved on this phone |
| `fit.eligible` | Exactly "Looks like a fit" |
| `fit.check` | Exactly "Check the details" |
| `fit.explainer` | Fit comes from the facts you gave; not a promise of funding |

### Funding
| Key | Params / intent |
|---|---|
| `funding.title` | |
| `funding.count` | `{count}` plural: "12 listings" |
| `funding.sort.note` | Sorted by closest deadline |
| `funding.filter.open` | "Filter" |
| `funding.filter.openWithCount` | `{count}`: "Filter, 2 on" |
| `funding.filter.title` | Sheet heading |
| `funding.filter.fit.legend`, `funding.filter.fit.all` | |
| `funding.filter.type.legend` | |
| `funding.filter.closing` | "Closing in the next 7 days" |
| `funding.filter.reset` | "Clear filters" |
| `funding.empty.title`, `funding.empty.body`, `funding.empty.cta` | |
| `funding.emptyFiltered.title`, `funding.emptyFiltered.body` | |

### Listing detail
| Key | Params / intent |
|---|---|
| `listing.unverified` | Exactly "Not yet verified by Fanm staff." plus: check the official page before you apply |
| `listing.neverPay` | You should never have to pay to apply |
| `listing.closed` | This listing has closed |
| `listing.why.title` | "Why you're seeing this" |
| `listing.facts.title` | "The facts" |
| `listing.fact.type`, `.amount`, `.deadline`, `.counties`, `.stage`, `.forProfit`, `.fee`, `.lastChecked` | `<dt>` labels |
| `listing.fact.unknown` | "Not listed. Check the official page." |
| `listing.fee.none` | "None" |
| `listing.type.<value>` | One key per `type` value in `src/shared/listing-schema.ts` (OQ1) |
| `listing.amount.upTo` | `{amount}` |
| `listing.amount.varies` | |
| `listing.deadline.on` | `{date}`: "Deadline: Jan 15" |
| `listing.deadline.rolling` | No set deadline |
| `listing.deadline.soon` | `{days}` plural: "Closes in 3 days" |
| `listing.deadline.today` | "Closes today" |
| `listing.source.cta` | "Open the official page" |
| `listing.source.label` | `{name}`: accessible name incl. "opens in a new tab" |
| `listing.save.cta` | "Save to shortlist" |
| `listing.save.done` | Status |
| `listing.save.remove` | "Remove from shortlist" |
| `listing.removed` | Status |
| `listing.stage.label` | "Stage" |
| `listing.stage.changed` | `{stage}`: "Moved to Applying" |
| `stage.saved`, `stage.applying`, `stage.submitted`, `stage.funded`, `stage.declined` | Stage names |
| `listing.noProfile.body`, `listing.noProfile.cta` | Answer 3 questions to see fit |
| `listing.notFound.title`, `listing.notFound.body`, `listing.notFound.cta` | |

### Assistant
| Key | Params / intent |
|---|---|
| `assistant.title` | "Ask about this listing" |
| `assistant.quota.intro` | You get 3 free questions a month |
| `assistant.quota.remaining` | `{count}` plural: "2 free questions left this month" |
| `assistant.label` | "Your question" |
| `assistant.hint` | What to ask; up to 500 characters |
| `assistant.charCount` | `{count}`: "120 of 500" |
| `assistant.privacy` | Says what is sent: question, listing, county, stage, needs |
| `assistant.ask`, `assistant.askAnother`, `assistant.stop` | |
| `assistant.answer.label` | "Answer" |
| `assistant.streaming` | "Writing an answer..." |
| `assistant.ready` | "Answer ready" (announced once) |
| `assistant.stopped` | Stopped; here is what we have |
| `assistant.disclaimer` | General info, not legal, tax or financial advice; can be wrong; check the official page |
| `assistant.noProfile.body`, `assistant.noProfile.cta` | |
| `assistant.error.empty` | Type a question first |
| `assistant.error.badRequest` | Question must be 1 to 500 characters |
| `assistant.error.unknownListing` | Listing not found; go back to Funding |
| `assistant.error.rateLimited` | Too many at once; wait a minute |
| `assistant.error.notConfigured` | Assistant isn't available now; the official page has the details |
| `assistant.error.busy` | Busy; try again |
| `assistant.error.unavailable` | Couldn't answer; try again |
| `assistant.error.declined` | Can't help with that; try who can apply, deadlines or what to prepare |
| `assistant.error.offline` | You're offline; your question is still here |
| `assistant.error.generic` | |
| `assistant.error.partial` | The answer stopped early |
| `assistant.limit.title` | "You've used your 3 free questions this month" |
| `assistant.limit.body` | Resets the first of next month; official page and guides still help. **No upgrade or payment language.** |

### Learn
| Key | Params / intent |
|---|---|
| `learn.title`, `learn.intro` | |
| `learn.empty.title`, `learn.empty.body` | |
| `learn.error.title`, `learn.error.body` | |
| `learn.guide.notFound.title`, `.body`, `.cta` | |
| `learn.guide.offline` | This guide isn't saved for offline yet; connect and open it once |

### Me
| Key | Params / intent |
|---|---|
| `me.title` | |
| `me.profile.title`, `me.profile.edit`, `me.profile.notSet` | |
| `me.profile.empty.title`, `me.profile.empty.body`, `me.profile.empty.cta` | |
| `me.profile.row.county`, `.district`, `.stage`, `.forProfit`, `.needs`, `.years`, `.employees` | `<dt>` labels |
| `me.edit.title` | |
| `me.edit.county.label`, `me.edit.district.label` | |
| `me.edit.years.label`, `me.edit.years.hint` | Optional |
| `me.edit.employees.label` | Optional |
| `me.edit.error.number` | Whole number 0 to 100 |
| `me.edit.saved` | Status |
| `me.shortlist.title` | |
| `me.shortlist.count` | `{count}` plural |
| `me.shortlist.reorderHint` | Use the arrows to change the order |
| `me.shortlist.stage.label` | `{name}`: "Stage for {name}" |
| `me.shortlist.stageChanged` | `{name}`, `{stage}` |
| `me.shortlist.moveUp`, `me.shortlist.moveDown` | `{name}`: "Move {name} up" |
| `me.shortlist.moved` | `{name}`, `{position}`, `{total}` |
| `me.shortlist.remove` | `{name}` |
| `me.shortlist.removed` | `{name}` |
| `me.shortlist.undo`, `me.shortlist.restored` | `{name}` for restored |
| `me.shortlist.missing` | Listing isn't in our list any more |
| `me.shortlist.empty.title`, `.body`, `.cta` | "Find funding" |
| `me.install.title` | |
| `me.install.installed` | |
| `me.install.android.body`, `me.install.android.cta`, `me.install.android.fallback` | |
| `me.install.ios.title`, `me.install.ios.step1`, `.step2`, `.step3`, `me.install.ios.note` | |
| `me.install.shareIcon.alt` | "Share" |
| `me.help.title`, `me.help.scam`, `me.help.fit`, `me.help.fit.body` | |
| `me.data.title`, `me.data.body`, `me.data.delete` | `me.data.delete` is exactly "Delete my data on this phone" |
| `me.delete.title`, `me.delete.body`, `me.delete.confirm`, `me.delete.done` | Body lists what is removed and what stays (OQ5) |

---

## 15. Open questions

| # | Question | For |
|---|---|---|
| OQ1 | Confirm listing field names and `type` enum in `listing-schema.ts` (name, funder, amount, deadline, counties, districts, stage, forProfit, fee, lastChecked, sourceUrl). The facts table and `listing.type.*` keys follow whatever it defines. | content-curator, Felix |
| OQ2 | The matcher's `reasons` strings are English text from `src/shared/matcher.ts`. Should they be message keys with params so they can be translated and reviewed by Lena? | software-architect |
| OQ3 | Where does "Get help" lead? v1 has no support inbox or form. Proposal: it opens the Me help section only. Do we want a contact email, and who answers it? | Marisol (product) |
| OQ4 | Which guide does Home link to? Proposal: first guide in `guides.json`. Better: a slug per need (money, people, skills). Needs a mapping decision and a guide for each. | Marisol, Lena |
| OQ5 | "Delete my data on this phone" keeps `fanm.deviceId.v1` so the server-side monthly question count can't be reset by deleting. The server also keeps a hashed device key for the quota. Is that acceptable to say honestly in the delete dialog, and does it fit "private by default"? | compliance-guardian, software-architect |
| OQ6 | Does a stopped or errored assistant stream use one of the 3 questions? The `done` event is the only source of `remaining`. Proposal: errors before any text don't count; the UI never claims either way. | api-integration-expert |
| OQ7 | Guide route `#/learn/<slug>` extends the plan's route list (D6). Please confirm. | orchestrator, Felix |
| OQ8 | Install card re-appears 30 days after "Not now". Is 30 days right? | Marisol |
| OQ9 | `privacy.savedOnPhone` ("Saved only on this phone") is true for the profile and shortlist, but the assistant sends her county, stage, needs and question to our server and the model. The assistant privacy note covers this at the point of use. Compliance to confirm the wording on both so the two messages never contradict each other. | compliance-guardian |
| OQ10 | The Android back button in onboarding uses `history.pushState` per step on the same hash. Confirm the router tolerates same-hash state entries. | Felix |
| OQ11 | The knowledge note `apple-hig-tab-bars.md` says "Home, Funding, People, Me" and `apple-hig-onboarding.md` says to ask for sign-in on first Save. Both conflict with the v1 plan (D1, D3). Flag for meta-agent to update the notes. | meta-agent |
