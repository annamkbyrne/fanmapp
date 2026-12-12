# Playwright: accessibility testing with axe

Source: https://playwright.dev/docs/accessibility-testing (retrieved 2026-12-12)

- Install `@axe-core/playwright`, then `const results = await new AxeBuilder({ page }).analyze()` and `expect(results.violations).toEqual([])`.
- Scope scans: `.include('#selector')`, `.exclude('#selector')`. Choose rule sets with `.withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa'])`. Turn off a known rule with `.disableRules([...])`.
- Share configuration with a **fixture** (`makeAxeBuilder`) so every test uses the same tags and exclusions.
- Attach results to the report with `testInfo.attach('accessibility-scan-results', { body: JSON.stringify(results, null, 2), contentType: 'application/json' })`.
- To handle known issues without hiding new ones, snapshot a **fingerprint** of the current violations rather than disabling whole rules.
- **Automated scans catch only part of WCAG.** The docs pair them with manual testing (screen readers, keyboard).

## FANM settings
- Tags: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`.
- Fail on `serious` or `critical` impact.
- Scan every journey after the page settles (after the streaming answer completes, and with sheets open).
- Manual passes (VoiceOver, TalkBack, NVDA, keyboard-only) are on the release checklist.
