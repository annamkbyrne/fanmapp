// The in-app top bar: wordmark, Funding, Mentors and the Menu sheet. Hidden on welcome and onboarding.
import { test, expect, seed, mockListings, BROWARD_PROFILE } from "./fixtures";

const h1 = (page: import("@playwright/test").Page) => page.getByRole("heading", { level: 1 });

test.beforeEach(async ({ page }) => {
  await mockListings(page);
});

test("is hidden on the welcome screen and onboarding", async ({ page }) => {
  await page.goto("/#/welcome");
  await expect(page.locator("#topbar")).toBeHidden();
  await page.goto("/#/onboarding");
  await expect(page.locator("#topbar")).toBeHidden();
});

test("Funding opens All programs and the wordmark goes Home", async ({ page }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await page.goto("/#/me");
  await expect(page.locator("#topbar")).toBeVisible();
  await page.getByTestId("topbar-funded").click();
  await expect(h1(page)).toHaveText("Verified programs for South Florida founders");
  await expect(page.getByTestId("topbar-funded")).toHaveAttribute("aria-current", "page");
  await page.getByTestId("topbar-home").click();
  await expect(h1(page)).toHaveText("This week");
});

test("Mentors opens the Village and is marked current there", async ({ page }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await page.goto("/#/home");
  const mentors = page.getByTestId("topbar-mentors");
  await expect(page.getByTestId("topbar-funded")).toHaveText("Funding");
  await expect(mentors).toHaveText("Mentors");
  await expect(mentors).toBeVisible();
  await mentors.click();
  await expect(h1(page)).toHaveText("Village");
  await expect(mentors).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("topbar-funded")).not.toHaveAttribute("aria-current", "page");
  // The four top-bar items stay on one row (no wrapping) on a phone.
  const box = await page.locator(".topbar__inner").boundingBox();
  expect(box!.height).toBeLessThanOrEqual(60);
  await page.getByTestId("topbar-funded").click();
  await expect(mentors).not.toHaveAttribute("aria-current", "page");
});

test("Menu opens a sheet with Scorecard, Learn, How it works, Pricing and FAQ, and closes with Escape", async ({ page }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await page.goto("/#/home");
  const open = page.getByTestId("menu-open");
  await open.click();
  const sheet = page.getByTestId("menu-sheet");
  await expect(sheet).toBeVisible();
  await expect(open).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByTestId("menu-close")).toBeFocused();
  for (const name of ["Scorecard", "Learn", "Pricing", "FAQ"]) await expect(sheet.getByRole("link", { name, exact: true })).toBeVisible();
  await expect(sheet.getByRole("link", { name: "How it works (opens in a new tab)" })).toHaveAttribute("href", "https://fanmco.netlify.app/#how");
  // Pricing and FAQ stay in the app.
  await expect(sheet.getByRole("link", { name: "Pricing", exact: true })).toHaveAttribute("href", "#/pricing");
  await expect(sheet.getByRole("link", { name: "FAQ", exact: true })).toHaveAttribute("href", "#/faq");
  await expect(sheet.getByRole("link", { name: /Village/ })).toHaveAttribute("href", "#/village");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(open).toBeFocused();

  await open.click();
  await sheet.getByRole("link", { name: "Scorecard", exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(h1(page)).toHaveText("Funding-Ready Scorecard");
  await open.click();
  await sheet.getByRole("link", { name: "Pricing", exact: true }).click();
  await expect(h1(page)).toHaveText("Start free. Grow into the room.");
  await expect(page.locator("#topbar")).toBeVisible();
});
