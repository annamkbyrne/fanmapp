---
name: apple-hig-interaction
description: "Design FANM flows and interactions by Apple's Human Interface Guidelines, adapted for a web PWA: navigation, onboarding, sheets, lists, progressive disclosure, gestures with button alternatives, empty/error states. Use when designing any flow."
when_to_use: "Led by ux-designer-apple-hig; shared with ui-designer-apple-liquid-glass, mobile-pwa-expert, frontend-builder. Roster skill S14."
---

# Apple HIG interaction design (for a web PWA)

Principles: **clarity** (content first, legible, purposeful icons), **deference** (the UI frames her content and never competes with it), **depth** (layers and motion explain hierarchy).

## Navigation
- A **tab bar** for 4–5 top-level destinations, for example: Matches · Feed · Path · Village (Ask & Give, pods) · Me. Keep tabs persistent and never hide them during a task.
- Use **push navigation** for drill-down (Feed → listing → apply steps). Show a back affordance with the previous title.
- Use **sheets** for focused, short tasks (save to Shortlist, report, install helper). Use full-screen covers only for multi-step flows like the Scorecard.
- **Respect the safe areas.** Use `env(safe-area-inset-*)` so content clears the notch and home indicator in standalone mode.

## Flows to own
- **Scorecard:** 8 questions, one per screen, with a progress indicator. Back is always available. Results come before asking for an account.
- **Onboarding:** 5 questions, pre-filled from the Scorecard (no redundant entry), then the magic link.
- **Feed card:** who qualifies, deadline, Fanm Verified mark, last-verified date, one next step. One primary action per card.
- **Shortlist:** Saved → Applying → Submitted → Funded / Declined, changed with a menu (drag is optional, never required).
- **Ask & Give:** posting an ask is a short guided form. A Giver's *Claim* → *Accept* opens messaging. Report and block are always one tap away.
- **Agent Console:** the diff review puts Approve last, never pre-selected, with a confirmation that restates what will change.

## Interaction rules
- Every gesture (swipe to save, pull to refresh) has a visible button alternative.
- Use system-like controls: segmented controls for filters, toggles for settings, and native `<select>` / date inputs where possible.
- **Empty states** teach the next step. **Error states** say what happened and how to fix it, with no blame.
- Destructive actions use a confirmation and a red label. Avoid modal interruptions where an undo would do.
- Keep motion short (≤300 ms), meaningful, and disabled under reduced motion.
