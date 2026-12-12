# Apple HIG: sheets

Source: https://developer.apple.com/design/human-interface-guidelines/sheets (retrieved 2026-12-12)

## Key guidance
- **Use a sheet for a scoped task** closely related to the current context. Don't use one for complex, multi-level navigation.
- **Show one sheet at a time.** If a sheet must open another view, close the first sheet first, or use a different presentation.
- **Include a Done/Save-type button and a Cancel button** when the sheet collects input. If people try to dismiss a sheet with unsaved changes (for example by swiping down), **confirm** before discarding.
- **Resizable sheets** (medium and large detents): show a **grabber** so people know they can resize. People can swipe down to dismiss, which needs a button alternative.
- **Consider letting people interact with content behind a medium-detent sheet** when that's useful (non-modal).

## Web translation (FANM)
- Use `<dialog>` with `showModal()` for modal sheets. That gives focus trapping, Escape to close and an inert background.
- The grabber is decorative (`aria-hidden`). Swipe-down always has a visible **Cancel** button as its alternative, which also satisfies WCAG 2.5.7 Dragging Movements.
- If the form is dirty, dismissing shows a "Discard changes?" confirmation.
- Return focus to the control that opened the sheet.
