# Wren's examples

| File | What it shows |
|---|---|
| `flow-onboarding.md` | A complete flow spec: one primary action per screen, back and exit paths, empty, error and loading states, and permissions deferred to the moment they're needed |
| `sheet-filter.html` | An HIG sheet on the web: `<dialog>`, Cancel and Done, a decorative grabber, a discard confirmation, and focus returned to the opener |
| `sheet-filter.check.mjs` | A Playwright script that proves the sheet works with keyboard only and has 44 px targets |

Run: `cd knowledge && node ux-designer-apple-hig/examples/sheet-filter.check.mjs`
