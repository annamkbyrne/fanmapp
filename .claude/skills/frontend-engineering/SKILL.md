---
name: frontend-engineering
description: "Build the mobile-first FANM front end: semantic HTML, responsive CSS from design tokens, small JS bundles, accessible components, forms, and the streaming chat UI. Use when implementing UI features."
when_to_use: "Led by frontend-builder; shared with agent-console-engineer, mobile-pwa-expert, ui-designer-apple-liquid-glass. Roster skill S16."
---

# Front-end engineering (mobile-first)

## Stack principles
- A static build that deploys to `public/`. Keep JS small: the app shell under 150 KB gzipped. A light framework or vanilla web components is fine; choose by ADR.
- **Semantic HTML first:** `button`, `a`, `nav`, `main`, `form`, `label`, `fieldset`, `dialog`. Add ARIA only when HTML can't express it.
- Design the 360 px width first, then scale up. Use CSS from Sable's tokens only, with no hard-coded colors or sizes.
- The browser talks **only to `/api/*`**, never directly to Claude, GitHub or Stripe. The CSP's `connect-src 'self'` enforces this.

## Components to build
Tab bar · top bar · feed card (who qualifies, deadline, Fanm Verified, last verified, next step) · filter chips · stage menu · Scorecard stepper · results card · sheet/dialog · toast · streaming answer panel · empty and error states · install helper (iOS and Android) · console diff viewer.

## Streaming chat UI
- Read SSE with `fetch` plus a `ReadableStream` reader. Append text into a container with `aria-busy="true"`.
- When it finishes, set `aria-busy="false"` and announce "Answer ready" through a polite status region.
- Include a Stop button that aborts with `AbortController`.

## Forms
- Visible labels, `inputmode` and `autocomplete` attributes, inline errors linked with `aria-describedby`, and no placeholder-only labels.
- Keep Scorecard answers in memory and session storage until submitted, so a refresh doesn't lose them.

## Performance
Lazy-load non-critical routes, use responsive images (`srcset`, AVIF/WebP), preload the main font only if it isn't a system font, and avoid layout shift (reserve image space).

## Definition of done
Matches Wren's flow and Sable's tokens · keyboard and screen-reader checked · axe-clean · unit tests for logic · works offline per the service-worker plan.
