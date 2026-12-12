# Apple HIG: color

Source: https://developer.apple.com/design/human-interface-guidelines/color (retrieved 2026-12-12)

## Best practices
- **Avoid using the same color to mean different things.** Keep status and interactivity colors consistent.
- **Consider how artwork and translucency affect nearby colors.**

## Inclusive color
- **Don't rely only on color** to tell objects apart, show interactivity or carry essential information. Add text, shape or an icon.
- **Avoid colors that make content hard to perceive.** Insufficient contrast makes text and icons blend into the background.
- **Consider cultural meaning** (red signals danger in some cultures and good fortune in others).

## System and Liquid Glass color
- **Don't hard-code system color values.** They change between releases. Don't redefine the meaning of dynamic system colors.
- **Apply color sparingly to Liquid Glass** and to symbols or text on it. Reserve it for elements that need emphasis, such as status indicators or the primary action.
- **Avoid similar colors in control labels over a colorful background.** Prefer monochrome controls there, or an accent with enough contrast.
- **Watch where color sits in the content layer,** so that controls and content don't blend.

## Color management
Use sRGB as the baseline. P3 wide color can enrich imagery on capable displays. Provide variants if two colors become hard to tell apart in sRGB.

## FANM translation
Use semantic tokens (`--color-text`, `--color-accent`, `--color-success`, `--color-warning`), each with a light and dark value. Shortlist stages and deadline urgency always pair color with a text label. The accent color is used for the primary action and the Fanm Verified badge only.
