# Sable's examples

| File | What it shows |
|---|---|
| `tokens.css` | Semantic light and dark tokens, the one `.glass` recipe (chrome only) and four solid fallbacks |
| `contrast.mts` + `contrast.test.mts` | A runnable WCAG contrast checker that reads `tokens.css` and fails if any text pair drops below 4.5:1 |
| `glass-tab-bar.html` | A glass tab bar over opaque content, with 44 px targets, labels under icons and `aria-current` |

Run: `cd knowledge && node --test ui-designer-apple-liquid-glass/examples/contrast.test.mts`

**What good looks like**
- Glass appears only on navigation chrome.
- Every color is a token.
- Every text pair is tested in both modes.
- No SF fonts or Apple assets are shipped.
