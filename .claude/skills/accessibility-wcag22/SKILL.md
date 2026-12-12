---
name: accessibility-wcag22
description: "Design, build and test to WCAG 2.2 AA for mobile-first founders: contrast, target size, keyboard/focus, accessible auth, redundant entry, live regions for streaming AI, reduced motion/transparency, screen readers. Use on every UI change."
when_to_use: "Led by ux-designer-apple-hig; shared with ui-designer-apple-liquid-glass, frontend-builder, qa-engineer, writer. Roster skill S13."
---

# Accessibility (WCAG 2.2 AA)

Reference: `docs/05-testing-accessibility.md`.

## Must-pass checklist
- **Contrast:** text 4.5:1 (large text 3:1); UI components and focus rings 3:1. Measure on the **worst case** behind translucent glass, not the average.
- **Color is never the only signal:** Shortlist stages and deadline urgency also use text or an icon.
- **Reflow:** usable at 320 CSS px width and 200% zoom, with no horizontal page scroll.
- **Target size** ≥24×24 CSS px (2.5.8). Aim for 44×44 on touch.
- **Keyboard:** everything operable, no traps, a visible focus ring, and focus **not hidden** behind sticky bars or the tab bar (2.4.11).
- **Forms:** visible labels, instructions, errors described in text with a suggested fix. **Redundant entry (3.3.7):** never re-ask what she already gave (Scorecard → onboarding). **Accessible authentication (3.3.8):** magic links, paste allowed, password managers work.
- **Dragging (2.5.7):** any drag has a single-tap alternative ("Move to…").
- **Consistent help (3.2.6):** the help or assistant entry point sits in the same place on every page.
- **Status messages (4.1.3):** use `role="status"` / `aria-live="polite"` for "Saved", job progress and "Answer ready".
- **Streaming AI:** set `aria-busy="true"` on the answer container while streaming. Announce completion once. **Never put the token stream itself in a live region.** Include a keyboard-reachable "Stop" button.
- **Motion and transparency:** honor `prefers-reduced-motion`, `prefers-reduced-transparency` and `prefers-contrast`, and support forced-colors mode.
- **Language:** set `lang` on `<html>` and on any passage in another language.
- **Timeouts:** warn before the console session expires and allow extending it.

## Testing
- axe scans in Playwright (tags `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`); fail on serious or critical issues.
- Manual passes with VoiceOver (iOS), TalkBack (Android) and NVDA (desktop console).
- A keyboard-only run of the top five journeys every release.
