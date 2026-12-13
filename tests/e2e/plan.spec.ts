// Journey 9: the plan screen from inside the app (Me, Scorecard). No payments: Save my spot opens the website form.
import { test, expect, seed, mockListings, BROWARD_PROFILE } from "./fixtures";

const h1 = (page: import("@playwright/test").Page) => page.getByRole("heading", { level: 1 });

test.beforeEach(async ({ page }) => {
  await mockListings(page);
});

test("Me shows the Free plan and opens the plan screen with Back and Keep Free", async ({ page }) => {
  await seed(page, { profile: { ...BROWARD_PROFILE, stage: "idea" } });
  await page.goto("/#/me");
  await expect(page.getByTestId("me-plan")).toContainText("Free");
  await page.getByTestId("me-plan-link").click();
  await expect(h1(page)).toHaveText("Here's your plan.");
  await expect(page.locator("#tabbar")).toBeVisible();
  await expect(page.getByTestId("tab-me")).toHaveAttribute("aria-current", "page");
  // Idea stage: Free is the suggestion, so there is no paid button.
  await expect(page.getByTestId("plan-card")).toHaveAttribute("data-plan", "free");
  await expect(page.getByTestId("plan-reserve")).toHaveCount(0);
  // Compare all plans lists all four.
  await page.getByText("Compare all plans").click();
  await expect(page.locator(".plan-compare__item")).toHaveCount(4);
  await page.getByRole("button", { name: "Keep Free" }).click();
  await expect(h1(page)).toHaveText("Me");
});

test("Save my spot opens the website's no-payment form in a new tab and says so", async ({ page, context }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await context.route("https://fanmco.netlify.app/**", (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<p>form</p>" }));
  await page.goto("/#/me");
  await page.getByTestId("me-plan-link").click();
  await expect(page.getByTestId("plan-card")).toHaveAttribute("data-plan", "member");
  const popup = context.waitForEvent("page");
  await page.getByTestId("plan-reserve").click();
  expect((await popup).url()).toBe("https://fanmco.netlify.app/#join");
  await expect(page.locator(".plan__status")).toHaveText("We opened the form in a new tab. No payment today.");
});

test("without a profile the plan screen goes to the welcome screen", async ({ page }) => {
  await page.goto("/#/plan");
  await expect(page).toHaveURL(/#\/welcome$/);
});
