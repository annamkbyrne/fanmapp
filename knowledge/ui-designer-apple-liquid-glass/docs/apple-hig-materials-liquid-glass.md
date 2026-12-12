# Apple HIG: materials and Liquid Glass

Source: https://developer.apple.com/design/human-interface-guidelines/materials (retrieved 2026-12-12)

## Liquid Glass guidance
- **"Don't use Liquid Glass in the content layer."** It works best as a clear distinction between interactive elements (controls, navigation) and content. Putting it in the content layer adds unnecessary complexity.
- **"Use Liquid Glass effects sparingly."** Standard system components pick it up automatically. On custom controls, apply it sparingly.
- **"Only use clear Liquid Glass for components that appear over visually rich backgrounds."** There are two variants, `regular` and `clear`. Regular is the default for most uses.

## Standard materials
- **Choose materials by semantic meaning and recommended usage,** not by the color they seem to give. System settings can change their appearance.
- **Use vibrant colors on top of materials** to keep text legible.
- **Consider contrast and visual separation** when combining a material with blur and vibrancy.

## Translating to the web (our rules, not Apple's)
- Apple's materials are native APIs. On the web we *evoke* them with `backdrop-filter: blur() saturate()`, translucent `color-mix()` fills, a hairline highlight border and a soft shadow.
- **We don't use Apple's assets, SF fonts or SF Symbols, and we never imply Apple affiliation.**
- Glass goes on **chrome only** (tab bar, top bar, sheets, floating buttons). Feed cards, forms, guides and diffs stay **opaque**, in line with "don't use Liquid Glass in the content layer."
- Every glass surface has a solid fallback for `prefers-reduced-transparency: reduce`, `prefers-contrast: more`, `forced-colors: active`, and browsers without `backdrop-filter`. See `examples/tokens.css`.
