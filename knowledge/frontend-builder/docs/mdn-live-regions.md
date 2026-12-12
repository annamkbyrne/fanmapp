# MDN: ARIA live regions

Source: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions (retrieved 2026-12-12)

- `aria-live` takes `off`, `polite` or `assertive`. **Normally only `polite` is used.** It's for updates that matter but aren't so rapid as to be annoying, and the screen reader waits until the user pauses.
- `assertive` is only for time-sensitive or critical notices. It interrupts other announcements.
- **Assistive tech announces *dynamic* changes only. Put the live region in the page first, empty, then update it.** A region inserted already filled is often not read.
- Roles with built-in live behavior (MDN advises adding a redundant `aria-live="polite"` for compatibility):
  - `log` (chat, error or game logs);
  - `status` (status areas; screen readers have a command to read the current status);
  - `alert` (errors and warnings, assertive).
- `aria-atomic="true"` reads the whole region when any part of it changes.

## FANM use (streaming AI answers)
- **Don't** announce every token, because it floods the screen reader.
- The visible answer streams into the transcript as normal. A separate **empty-at-load `role="status"` region** receives **sentence-sized** updates (at most one every ~1.5 s), and then "Answer complete".
- Errors go to `role="alert"`.
- See `examples/stream-announcer.mts`.
