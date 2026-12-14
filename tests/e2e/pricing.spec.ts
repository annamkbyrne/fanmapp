// Pricing and FAQ inside the app (Menu -> Pricing / FAQ), copied from the website so founders stay in the app.
import { test, expect, seed, mockListings, BROWARD_PROFILE } from "./fixtures";

const h1 = (page: import("@playwright/test").Page) => page.getByRole("heading", { level: 1 });
const RESERVE = "https://fanmco.netlify.app/#join";

test.beforeEach(async ({ page }) => {
  await mockListings(page);
});

test("Pricing shows Founding, Free, Member, Level Up and the Fanm Fund, with a Monthly | Annual switch", async ({ page }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await page.goto("/#/pricing");
  await expect(h1(page)).toHaveText("Start free. Grow into the room.");
  await expect(page).toHaveTitle(/^Plans · /);
  await expect(page.getByTestId("tab-plans")).toHaveAttribute("aria-current", "page");
  await expect(page.locator("#topbar")).toBeVisible();

  await expect(page.getByTestId("price-founding")).toContainText("$149 a year.");
  await expect(page.getByTestId("pricing-founding-cta")).toHaveAttribute("href", RESERVE);
  await expect(page.getByTestId("price-free")).toContainText("$0");
  await expect(page.getByTestId("pricing-current")).toHaveText("You're on Free");
  const member = page.getByTestId("price-member");
  await expect(member).toContainText("Most chosen");
  await expect(member).toContainText("$29");
  await expect(page.getByTestId("pricing-member-cta")).toHaveAttribute("href", RESERVE);
  const levelUp = page.getByTestId("price-levelup");
  await expect(levelUp).toContainText("By application");
  await expect(levelUp).toContainText("$129");
  await expect(levelUp).toContainText("Members: try any intensive for $59");
  await expect(page.getByTestId("pricing-levelup-cta")).toHaveAttribute("href", RESERVE);
  // Level Up in detail: six monthly intensives and the quarterly Circle.
  const intensives = page.getByTestId("price-intensives");
  await expect(intensives.locator(".price-intensives__item")).toHaveCount(6);
  await expect(intensives).toContainText("The Circle, once a quarter.");
  await expect(page.getByTestId("pricing-intensives-dropin")).toHaveAttribute("href", RESERVE);
  await expect(page.getByTestId("price-fund")).toContainText("not tax-deductible");
  await expect(page.getByTestId("pricing-note")).toContainText("No payment today");

  const monthly = page.getByTestId("pricing-monthly");
  const annual = page.getByTestId("pricing-annual");
  await expect(monthly).toHaveAttribute("aria-pressed", "true");
  await annual.click();
  await expect(annual).toHaveAttribute("aria-pressed", "true");
  await expect(monthly).toHaveAttribute("aria-pressed", "false");
  await expect(member).toContainText("$249");
  await expect(member).toContainText("/ year");
  await expect(levelUp).toContainText("$1,290");
  await monthly.click();
  await expect(member).toContainText("/ month");

  await page.getByTestId("pricing-faq").click();
  await expect(h1(page)).toHaveText("Ask us anything.");
});

test("FAQ opens and closes each answer, and links back to Pricing", async ({ page }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await page.goto("/#/faq");
  await expect(h1(page)).toHaveText("Ask us anything.");
  const items = page.getByTestId("faq-item");
  await expect(items).toHaveCount(16);
  const q = page.getByText("Can Fanm promise funding?");
  await expect(page.getByText("No one honest can.")).toBeHidden();
  await q.click();
  await expect(page.getByText(/No one honest can\./)).toBeVisible();
  await q.click();
  await expect(page.getByText(/No one honest can\./)).toBeHidden();
  await items.last().locator("summary").click();
  await expect(page.getByTestId("faq-partner")).toHaveAttribute("href", "https://fanmco.netlify.app/#partners");
  await page.getByTestId("faq-pricing").click();
  await expect(h1(page)).toHaveText("Start free. Grow into the room.");
});

test("Pricing and FAQ open without a profile too", async ({ page }) => {
  await page.goto("/#/pricing");
  await expect(h1(page)).toHaveText("Start free. Grow into the room.");
  await expect(page.getByTestId("pricing-current")).toHaveCount(0);
  await page.goto("/#/faq");
  await expect(h1(page)).toHaveText("Ask us anything.");
});
