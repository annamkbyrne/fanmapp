# Apple HIG: typography

Source: https://developer.apple.com/design/human-interface-guidelines/typography (retrieved 2026-12-12)

## Legibility
- **Use font sizes most people can read easily.** iOS and iPadOS: **default 17 pt, minimum 11 pt.**
- **In general, avoid light font weights.** Prefer Regular, Medium, Semibold or Bold over Ultralight, Thin or Light.
- Test legibility in different contexts.

## Hierarchy
- Adjust weight, size and color to show hierarchy, and **keep it intact when text size changes**.
- **Minimize the number of typefaces.**
- When text grows, prioritize the important content.

## Dynamic Type
- **Layouts must adapt to every text size.** Check with the largest accessibility sizes.
- Scale meaningful icons along with the text.
- **Keep truncation to a minimum** at large sizes, and consider stacking inline items vertically.
- Custom fonts must support accessibility features (Bold Text, size changes) themselves.

## System fonts
SF (Pro, Compact, Mono and others) and New York are Apple's system families. **On the web we don't ship SF.** We use the system stack: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. Apple devices render it in SF; others use their own native font.

## FANM translation
- Body is 17 px on mobile; nothing is smaller than 13 px, and never use 11 px for body copy.
- Sizes are set in `rem` so browser text-size settings scale them.
- Type scale: 34 / 28 / 22 / 17 / 15 / 13.
- Weights: 400, 600 and 700 only.
