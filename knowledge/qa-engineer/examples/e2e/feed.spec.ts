import { test, expect, seriousOrWorse } from "./fixtures";

const LISTINGS = [
  { title: "Broward Small Business Micro-Grant (Sample)", whoQualifies: "Broward for-profit businesses, 1+ year operating", deadline: "2027-01-15", verified: true },
  { title: "Community Lender Microloan (Sample)", whoQualifies: "Revenue under $250K, any South Florida county", deadline: "Rolling", verified: false },
];

test("feed loads mocked listings and is accessible", async ({ page, makeAxeBuilder }) => {
  await page.route("**/api/feed?**", async (route) => {
    expect(new URL(route.request().url()).searchParams.get("county")).toBe("Broward");
    await route.fulfill({ json: LISTINGS });
  });
  await page.goto("/");
  await page.getByLabel("County").selectOption("Broward");
  await page.getByRole("button", { name: "Show matches" }).click();

  await expect(page.getByRole("status")).toHaveText("2 matches loaded");
  const cards = page.getByRole("list", { name: "Funding opportunities" }).getByRole("listitem");
  await expect(cards).toHaveCount(2);
  await expect(cards.first().getByText("Fanm Verified")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save to Shortlist: Community Lender Microloan (Sample)" })).toBeVisible();

  const results = await makeAxeBuilder().analyze();
  expect(seriousOrWorse(results.violations)).toEqual([]);
});

test("429 from the feed shows a friendly status, not an error code", async ({ page }) => {
  await page.route("**/api/feed?**", (route) => route.fulfill({ status: 429, json: { error: { code: "rate_limited" } } }));
  await page.goto("/");
  await page.getByRole("button", { name: "Show matches" }).click();
  await expect(page.getByRole("status")).toHaveText("The feed is busy. Try again in a minute.");
  await expect(page.getByText("rate_limited")).toHaveCount(0);
});
