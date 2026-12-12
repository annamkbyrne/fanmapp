# WCAG 2.2 AA: what front-end code must do

Sources (retrieved 2026-12-12):
- https://www.w3.org/TR/WCAG22/
- https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/

| SC | Code requirement |
|---|---|
| 1.4.3 Contrast (Minimum) | 4.5:1 for text (3:1 for large text), using tokens checked by `ui-designer-apple-liquid-glass/examples/contrast.test.mts` |
| 1.4.10 Reflow | Works at a 320 CSS px width with no horizontal scroll (except data tables) |
| 1.4.12 Text Spacing | No clipping when line height is 1.5, paragraph spacing 2x, letter spacing 0.12em and word spacing 0.16em. Avoid fixed heights on text containers. |
| 2.1.1 Keyboard | Everything works by keyboard. Use native `<button>`, `<a href>` and `<dialog>`. |
| 2.4.7 / 2.4.11 Focus Visible / Not Obscured | Visible `:focus-visible` rings. Sticky bars use `scroll-padding`. |
| 2.5.3 Label in Name | The accessible name **contains the visible label** (an axe failure we hit: see `qa-engineer/examples/README.md`) |
| 2.5.7 Dragging | Every drag has a button alternative |
| 2.5.8 Target Size (Minimum) | ≥ 24x24 CSS px (we use 44) |
| 3.3.1 / 3.3.3 Errors | Errors in text, next to the field, with `aria-describedby` and `aria-invalid` |
| 3.3.7 Redundant Entry | Prefill from the profile, and don't clear forms on error |
| 3.3.8 Accessible Authentication | Allow paste and autofill: `autocomplete="email"`, never `onpaste` blocking |
| 4.1.3 Status Messages | Status changes go through `role="status"`, `log` or `alert` without moving focus |
