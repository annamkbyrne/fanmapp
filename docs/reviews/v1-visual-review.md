# v1 visual design review (Sable)

Reviewer: Sable (`ui-designer-apple-liquid-glass`). Method: code review only (no browser, no shell). Reviewed `src/styles/tokens.css`, `src/styles/glass.css`, `src/styles/app.css`, `public/index.html`, `src/app/{components,tabbar,chrome,sheet}.ts`, the class names used in `view-*.ts` and `assistant.ts`, `docs/v1-flows.md`, and every file in `knowledge/ui-designer-apple-liquid-glass/`. Contrast figures below are the ones in the `tokens.css` header. I could not re-run `contrast.test.mts`, so Quinn should confirm them (see HANDOFF).

## Summary

The front end uses the system well. There are no hard-coded colors, no raw hex or rgb, no `style=` attributes anywhere in `src/app`, and no raw `ms` durations except one shimmer. Glass sits only on the tab bar, the sheets and the toasts. Feed cards are opaque `.card`. Dark mode, `prefers-contrast` and `prefers-reduced-transparency` are carried by tokens and `glass.css`, and `app.css` does not override them. The problems are all small. There are no blockers.

Counts: High 0 · Medium 6 · Low 9.

## Findings by severity

### Medium

**M1. Up to 3 blurred layers on screen (budget is 2).**
- Where: `src/app/chrome.ts:31` and `:44` (both toasts are `glass glass--card`), `public/index.html:24` (tab bar, `glass--bar`). The tab bar, the "new version" toast and a normal toast can all show at once.
- Fix (owner: frontend-builder): make the persistent update toast solid. Add to `app.css` after the `.toast` rules:
  ```css
  #update-region .toast { background: var(--color-surface); -webkit-backdrop-filter: none; backdrop-filter: none; }
  ```
  A solid surface passes in every mode (reduced transparency, more contrast, forced colors). A modal sheet sits in the top layer, so the tab bar and any toast are hidden behind it. That case is fine.
- Follow-up (owner: Sable, `glass.css`): add a `.glass--flat` modifier (solid surface, no blur, same border and radius) so JS can opt a surface out without a selector like the one above. Described only; not edited in this pass.

**M2. Focus ring is clipped on the first and last tab at narrow widths.**
- Where: `app.css:324-330` and `:48-51`. At 320px the four tabs fill the width, so tab 1 starts at x=0. The global 3px ring with 2px offset draws outside the tab and is cut by the screen edge.
- Fix (frontend-builder), add after `.tab`:
  ```css
  .tab:focus-visible { outline-offset: calc(-1 * var(--focus-ring-width)); }
  ```
  An inset ring stays inside the tab on every width and still uses `--color-focus`.

**M3. Stage pill looks like a static label, not a control.**
- Where: `app.css:142-149` (`.stage-select` has `appearance: none` and no arrow), used in `view-listing.ts:81-91` and `view-me.ts:163-173`.
- Text label is always present, and the mapping uses the right tokens (`saved` bg-muted/text, `applying` warning-soft/warning, `submitted` accent-soft/accent, `funded` success-soft/success, `declined` danger-soft/danger; all pass 5.7:1 or better per the token header). The gap is the missing "you can change this" cue.
- Fix (frontend-builder): append `icon("chevron-down")` after the select in both views, then:
  ```css
  .stage-pill > .icon:last-child { width: var(--icon-size-sm); height: var(--icon-size-sm); pointer-events: none; margin-inline-start: calc(-1 * var(--space-1)); }
  ```
  `chevron-down` needs adding to the icon set. Until `--icon-size-sm` exists (see tokens list), use `1.125rem`.
- Related (same pill): the select's 3px ring sits inside a 44px pill and crosses its border. Move the ring to the pill:
  ```css
  .stage-select:focus-visible { outline: none; }
  .stage-pill:has(.stage-select:focus-visible) { outline: var(--focus-ring-width) solid var(--color-focus); outline-offset: var(--focus-ring-offset); }
  ```

**M4. Extra gap between a label and its hint or error (spacing rhythm).**
- Where: `app.css:38`. The rule `main :where(* + p, ...)` adds a 16px top margin to every `p` that follows a sibling. Inside `.field` (grid, gap 8px) that makes a label-to-hint gap of 24px, seen at `view-me.ts:108` (label, hint `p`, input, error `p`). `.disclosure__body` and `.sheet__discard` have the same issue.
- Fix (frontend-builder): add
  ```css
  .field > *, .disclosure__body > *, .stage-row > *, .shortlist-block > * { margin: 0; }
  ```
  (`.assistant`, `.answer`, `.state` and `.sheet__body` already do this.)

**M5. Progress bar can vanish in forced-colors mode.**
- Where: `app.css:259-265` plus the forced-colors block at `:391-396`. Custom `progress` backgrounds are replaced with system colors, so track and fill can both become Canvas. The "Step n of m" text (`.progress__text`) is still there, so nothing is lost, but the bar disappears.
- Fix (frontend-builder), inside `@media (forced-colors: active)`:
  ```css
  progress { border: 1px solid CanvasText; }
  progress::-webkit-progress-value { background: Highlight; }
  progress::-moz-progress-bar { background: Highlight; }
  .btn { border-color: ButtonText; }
  ```
  The last line gives primary buttons (`border: 2px solid transparent`, `:157`) a visible edge once their fill is replaced.

**M6. Long forms sit on glass in the edit-profile sheet.**
- Where: `sheet.ts:36` with the body built in `view-me.ts:82-112` (county, district, three fieldsets, two number inputs). Glass is meant for short forms; this one is long. Inputs and choice rows are opaque and the tint is 94% light / 95% dark, so contrast passes on the worst backdrop, but "never glass behind forms" is the rule.
- Fix (frontend-builder): make the sheet body an opaque panel and leave the glass for the header strip and grabber:
  ```css
  dialog.sheet .sheet__body { background: var(--color-surface); border-radius: var(--radius-md); padding-inline: var(--space-3); }
  ```
  Sable's own option (in `glass.css`): raise `--glass-tint-sheet` to 98% in `tokens.css`. I prefer the opaque body, because the contrast numbers then no longer depend on the tint.

### Low

**L1. Hard-coded sizes and durations that should be tokens (owner: frontend-builder to consume, Sable to add the tokens).** Tokens Sable will add to `tokens.css` are in the next section.

| app.css line | Raw value | Use this token |
|---|---|---|
| 45, 247 | `1.5rem` icon, checkbox | `--icon-size` |
| 119, 132, 271 | `1.125rem` small icon | `--icon-size-sm` |
| 65, 157, 198, 234, 245, 302, 373 | `2px` strong border | `--border-width-strong` |
| 108 | `min-height: 64px` | `--target-row-tall` |
| 162, 168 | `min-height: 48px` | `--target-comfort` |
| 241 | `min-height: 56px` | `--target-row` |
| 146 | `calc(var(--target-min) - 2px)` | `calc(var(--target-min) - 2 * var(--border-width))` |
| 232 | `6rem` textarea | `--textarea-min` |
| 260 | `0.5rem` progress height | `--progress-height` |
| 290 | `65ch` reading measure | `--measure` |
| 309-312 | `0.875rem`, `1.25rem`, `1rem`, `6rem` skeleton sizes | `--skeleton-line`, `--skeleton-title`, `--skeleton-card` |
| 314 | `1.8s linear` | `--dur-shimmer`, `--ease-linear` |
| 325 | `max-width: 10rem; min-width: 4rem` tab | `--tab-max`, `--tab-min` |
| 333 | `width: 2rem; height: 3px` tab indicator | `--indicator-w`, `--indicator-h` |
| 337-341 | `0.5rem`, `1.25rem` x3 (badge size and line-height) | `--badge-size` |
| 359 | `92dvh` | `--sheet-max-h` |
| 366 | `2.5rem`, `5px` grabber | `--grabber-w`, `--grabber-h` |
| 383 | `10vh` | `--sheet-top` |
| 170 | `opacity: 0.55` | `--opacity-disabled` |
| 61 | `calc(-1 * var(--space-12) * 2)` (uses a spacing token as an off-screen offset) | `inset-block-start: -100%` |

Not tokenizable, so leave as is: `1px` hairlines, `40rem` in `@media` (custom properties don't work in media queries; add a comment tying it to `--content-max`), `0` and `%` values.
Raw hex or rgb in `app.css`: none. Raw `ms`: none. Raw `px` radii: none. Font sizes: all tokens.

**L2. Double focus ring on choice rows.** `app.css:246` rings the whole row and the global rule (`:48`) also rings the input inside it. Fix: `.choice input:focus-visible { outline: none; }`.

**L3. Edit-sheet bottom edge is missing at 40rem and wider.** `glass.css:69` zeroes the bottom border for a bottom-docked sheet, and `app.css:383` then floats the sheet and rounds all corners. Fix in `app.css:383`: add `border-block-end-width: var(--border-width); box-shadow: var(--shadow-lg);` and hide the grabber (`dialog.sheet .sheet__grabber { display: none; }`) at that width.

**L4. `--safe-top` is unused.** Fine for now (no `black-translucent` status bar). If that ever changes, `main` needs `padding-block-start: calc(var(--space-4) + var(--safe-top))` (`app.css:33`). Safe-area use elsewhere is right: tab bar `:322`, `body` `:24`, `main` `:33`, sheet `:360`, toasts `:346`, scroll padding `:13`.

**L5. Single `theme-color`.** `public/index.html:8` is `#5b2a6e` for both schemes. Add `<meta name="theme-color" content="#121014" media="(prefers-color-scheme: dark)">` and a matching light one with `#faf7f2`. Owner: frontend-builder (Kai can confirm with the manifest).

**L6. `.sheet__header` columns can squeeze the title at 320px** (`app.css:367`, `1fr auto 1fr`). Use `minmax(0, 1fr) auto minmax(0, 1fr)` and let the title wrap.

**L7. Tab labels can break mid-word at large text sizes** because `body` has `overflow-wrap: anywhere` (`:25`). Add `.tab__label { overflow-wrap: normal; text-align: center; }`.

**L8. `.guide__summary` is italic** (`:291`). Italic slows reading for a two-line summary. Drop `font-style: italic` and keep the secondary color.

**L9. Accent use is slightly wider than the token note allows.** `.badge--check`, selected `.choice`, progress and the active tab all use accent. This is consistent and always paired with text or shape, so I accept it, and I'll widen the rule in `tokens.css` to say "primary action, links, focus, selected state and the Fanm Verified mark".

## Items for Sable (tokens.css and glass.css)

Described only. Not edited in this pass, per the brief.

1. Add tokens: `--icon-size: 1.5rem`, `--icon-size-sm: 1.125rem`, `--border-width: 1px`, `--border-width-strong: 2px`, `--target-comfort: 3rem`, `--target-row: 3.5rem`, `--target-row-tall: 4rem`, `--textarea-min`, `--progress-height`, `--measure: 65ch`, skeleton sizes, `--tab-min`, `--tab-max`, `--indicator-w`, `--indicator-h`, `--badge-size`, `--sheet-max-h`, `--sheet-top`, `--grabber-w`, `--grabber-h`, `--opacity-disabled`, `--dur-shimmer: 1800ms`, `--ease-linear: linear`. Zero `--dur-shimmer` under reduced motion like the other durations.
2. Add `.glass--flat` to `glass.css` (see M1).
3. Update the accent note in the `tokens.css` header (L9) and list the new tokens in the TOKEN INDEX.
4. Contrast: the header marks the dark success, warning and danger figures as approximate. Add `tokens.css` pairs to `knowledge/ui-designer-apple-liquid-glass/examples/contrast.test.mts` so they are tested, not asserted.

## Checks that passed

- **Glass placement.** `.glass` is used on: the tab bar (`index.html:24`, `glass--bar glass--bottom`), sheets (`sheet.ts:36`, `:78`, `glass--sheet`) and toasts (`chrome.ts:31`, `:44`, `glass--card`). Feed cards, guide rows, install card, week card, empty and error states, the assistant answer and the shortlist items are all opaque `.card`. There is no glass header in v1, so normal screens show 1 blurred layer (2 with a toast).
- **Text on glass.** Only `--color-text`, `--color-text-secondary` (tab labels, verified 5.1 light and 5.4 dark on the worst-case bar), `--color-accent` (7.4 and 5.8) and `--color-on-accent` on the accent badge are used on glass. Nothing puts secondary text on a lower-opacity tint. Toasts carry primary text and accent buttons only.
- **Focus ring.** `:focus-visible` (`app.css:48`) and `.choice:has(...)` (`:246`) use `--focus-ring-width`, `--focus-ring-offset` and `--color-focus`. Forced colors maps `--color-focus` to `Highlight`, and `prefers-contrast: more` makes the ring 4px. Neither is overridden. Skip link, back link and card links keep a visible ring.
- **Fallbacks not overridden.** `app.css` never sets `background`, `backdrop-filter` or `border-color` on `.tabbar`, `.toast` or `dialog.sheet` (only layout, padding and `color`). The sheet's `color: var(--color-text)` (`:361`) out-ranks the forced-colors `CanvasText` in `glass.css`, but the browser forces text color in that mode anyway, so there is no effect. Dark mode is token-only; `app.css` has no `prefers-color-scheme` rules.
- **Motion.** Every transition and keyframe duration uses `--dur-*` and `--ease-*` (`:84-87`, `:364`), all at or under 300ms. Reduced motion zeroes the tokens and `:387-389` also sets `animation: none`. The shimmer runs only under `prefers-reduced-motion: no-preference` (`:313`).
- **Type.** Sizes are all `--text-*` tokens in rem, body 17px, nothing under 13px (tab labels and the tab badge sit exactly on the floor). Weights are 400, 600 and 700 only.
- **Layout at 320px.** Four tabs at `min-width: 4rem` fit in 256px. `main` reflows in one column. `overflow-wrap: anywhere` stops long words from forcing a horizontal scroll. Buttons stack (`.btn--block` is full width below 40rem). The guide table is `table-layout: fixed`. Targets are 44px or larger (`--target-min`) with 48px for primary buttons and 56px for choice rows.
- **Deadline urgency and badges** carry a clock icon plus words, never color alone (`components.ts:35-45`). Fit badges carry an icon plus text.

## Verdict

**Approve with changes.** No High findings and nothing blocks QA. Felix should fix M1 to M6 before release, since M1 breaks the 2-layer budget and M2 to M5 are keyboard and forced-colors polish. The L-items can ride along. Sable's token and `.glass--flat` additions are described above and can land in a follow-up so the L1 table can be applied in one pass.
