# Web platform features behind our glass (MDN)

Sources (retrieved 2026-12-12):
- https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter
- https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-transparency
- https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast
- https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors
- https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/color-mix

| Feature | What it does | Our use |
|---|---|---|
| `backdrop-filter` | Applies filters (blur, saturate) to the area *behind* an element. The element needs a partly transparent background for the effect to show. Safari needed the `-webkit-` prefix for years, so ship both. | The glass blur on chrome |
| `@supports not (backdrop-filter: blur(1px))` | Feature query for browsers without it | Solid surface fallback |
| `prefers-reduced-transparency: reduce` | The user asked the OS for less transparency. Support varies by browser, so treat it as progressive enhancement. | Solid surface |
| `prefers-contrast: more` | The user asked for more contrast | Solid surface with stronger borders |
| `forced-colors: active` | Windows High Contrast and similar modes. The browser replaces colors. | Use system colors (`Canvas`, `CanvasText`, `ButtonText`) and drop shadows and blur |
| `prefers-reduced-motion: reduce` | Less motion | Turn off highlight shimmer and spring animations |
| `color-mix(in oklab, …)` | Mixes colors in a perceptual space | Translucent tints from brand tokens |

**Performance:** each blurred layer costs GPU time on low-end Android. Use at most 2 glass layers per screen, and check that scrolling stays smooth on a mid-range device.
