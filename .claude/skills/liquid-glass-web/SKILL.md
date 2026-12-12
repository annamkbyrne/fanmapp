---
name: liquid-glass-web
description: "Create an Apple Liquid Glass-style visual system for the web: translucent layered materials, depth, motion, type scale, icons and design tokens, with solid accessible fallbacks. Use for any visual design or styling work."
when_to_use: "Led by ui-designer-apple-liquid-glass; shared with ux-designer-apple-hig, frontend-builder. Roster skill S15."
---

# Liquid Glass visual design for the web

Liquid Glass is Apple's translucent, layered material language. On the web, we **evoke** it with CSS. We don't copy Apple assets, SF Pro or SF Symbols, and we never imply Apple affiliation.

## Material recipe (tokens)
```css
:root{
  --glass-bg: color-mix(in oklab, white 62%, transparent);
  --glass-bg-dark: color-mix(in oklab, #1c1c1e 58%, transparent);
  --glass-blur: 20px; --glass-sat: 160%;
  --glass-border: 1px solid color-mix(in oklab, white 55%, transparent);
  --glass-highlight: inset 0 1px 0 color-mix(in oklab, white 70%, transparent);
  --glass-shadow: 0 8px 32px rgb(0 0 0 / .12);
  --radius-card: 22px; --radius-control: 14px;
}
.glass{ background: var(--glass-bg); backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-sat));
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-sat));
  border: var(--glass-border); box-shadow: var(--glass-highlight), var(--glass-shadow); border-radius: var(--radius-card); }
```

## Where glass goes
- **Use it on chrome only:** the tab bar, top bars, sheets, floating buttons.
- **Keep content opaque:** feed cards, forms, guides, diffs. Glass behind long text hurts readability.

## Mandatory fallbacks
- `@supports not (backdrop-filter: blur(1px))` → use a solid surface.
- `@media (prefers-reduced-transparency: reduce)` → use a solid surface.
- `@media (prefers-contrast: more)` → solid surface with a stronger border.
- `@media (forced-colors: active)` → system colors, no effects.
- Low-end Android: limit blur to ≤2 layers per screen and test scroll performance.

## Type, color, icons
- **Type:** `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. Dynamic scale: 34 / 28 / 22 / 17 (body) / 15 / 13. Body ≥17 px on mobile.
- **Color:** a warm, confident brand palette defined as tokens for light and dark. Check every text/background pair at 4.5:1 **on the worst-case backdrop**.
- **Icons:** a consistent open-license outline set (for example, Lucide) at 24 px with a 1.5–2 px stroke. Every icon-only button gets an accessible name.
- **Motion:** spring-like easing, 200–300 ms. Glass highlights may shift subtly with scroll, and stay off under reduced motion.

## Deliverables
`src/styles/tokens.css` · a component sheet (button, chip, card, sheet, tab bar, input, badge "Fanm Verified", stage pill) · light and dark mockups · a contrast report.
