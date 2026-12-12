# Playwright: best practices

Source: https://playwright.dev/docs/best-practices (retrieved 2026-12-12)

- **Test user-visible behavior**, not implementation details such as CSS classes or function names.
- **Isolate tests.** Each has its own storage, cookies and data. Use `beforeEach` or setup projects for shared state, such as a logged-in `storageState`.
- **Avoid testing third-party dependencies.** Mock them with the Network API.
- **Use locators** with auto-waiting and retries. Prefer user-facing attributes: `page.getByRole('button', { name: 'Save to Shortlist' })`, `getByLabel`, `getByText`. Chain and filter (`.filter({ hasText })`) instead of long CSS or XPath.
- **Use web-first assertions** (`await expect(locator).toBeVisible()`), which wait. Don't use `expect(await locator.isVisible()).toBe(true)`.
- Generate locators with `npx playwright codegen`. Debug with the UI mode, `--debug`, and the trace viewer (`--trace on` only when debugging).
- **Run in CI on every commit**, sharded and in parallel. In CI, install only the browsers you need.
- Lint with `@typescript-eslint/no-floating-promises` so a missing `await` is caught.
- Soft assertions (`expect.soft`) keep checking after a failure.

## FANM settings
Pass `--trace off` by default (traces cost CPU), and turn traces on to debug a failure. Use role-based locators only. One journey per test file.
