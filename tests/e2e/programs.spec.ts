// The All programs directory (#/funding/all): tags, filters, sample labels, the For you switch and the Learn path.
import { test, expect, seed, mockListings, sampleListings, BROWARD_PROFILE } from "./fixtures";

const h1 = (page: import("@playwright/test").Page) => page.getByRole("heading", { level: 1 });

function listings() {
  const base = sampleListings();
  return [
    ...base,
    { ...base[3], id: "sample-advice", name: "Sample Advice Desk (Sample)", kind: "advising", counties: ["miami-dade"], costText: "Free", reach: "florida", providerWords: "We offer free, confidential one-on-one advice to small businesses in our area." },
    { ...base[0], id: "sample-demo-grant", name: "Sample: Demo Grant", kind: "grant", sample: true, sourceUrl: "https://fanmco.netlify.app/", deadline: "rolling" },
  ];
}

test.beforeEach(async ({ page }) => {
  await mockListings(page, listings());
});

test("lists every open program with type, cost, amount and checked date, and filters by county and type", async ({ page }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await page.goto("/#/funding/all");
  await expect(h1(page)).toHaveText("Verified programs for South Florida founders");
  await expect(page.getByTestId("tab-funding")).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("switch-programs")).toHaveAttribute("aria-current", "page");
  const cards = page.getByTestId("program-card");
  await expect(cards).toHaveCount(6);
  await expect(page.getByRole("status").filter({ hasText: "Showing" })).toHaveText("Showing 6 programs");

  const advice = cards.filter({ hasText: "Sample Advice Desk" });
  await expect(advice).toContainText("Free advising");
  await expect(advice).toContainText("Run by");
  await expect(advice).toContainText("Across Florida");
  await expect(advice).toContainText("We didn't see an application fee");
  await expect(advice.getByTestId("program-site")).toHaveAttribute("target", "_blank");
  const more = advice.getByRole("button", { name: "Show the full text" });
  await more.click();
  await expect(advice.getByRole("button", { name: "Show less" })).toHaveAttribute("aria-expanded", "true");

  // A sample listing is labeled and never links out.
  const demo = cards.filter({ hasText: "Sample: Demo Grant" });
  await expect(demo.locator(".ptag--sample")).toHaveText("Sample");
  await expect(demo.getByTestId("program-site")).toHaveCount(0);
  await expect(demo).toContainText("isn't a real program");

  await page.getByLabel("County").selectOption("miami-dade");
  await expect(cards).toHaveCount(1);
  await page.getByLabel("County").selectOption("all");
  await page.getByLabel("Type").selectOption("grant");
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText("Grant");
});

test("works without a profile, and the switch goes back to For you", async ({ page }) => {
  await page.goto("/#/funding/all");
  await expect(h1(page)).toHaveText("Verified programs for South Florida founders");
  await expect(page.getByTestId("program-card").first()).toBeVisible();
  await seed(page, { profile: BROWARD_PROFILE });
  await page.goto("/#/funding/all");
  await page.getByTestId("switch-funding").click();
  await expect(h1(page)).toHaveText("Funding");
  await expect(page.getByTestId("switch-funding")).toHaveAttribute("aria-current", "page");
});

test("Details and save opens the listing with Back to All programs", async ({ page }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await page.goto("/#/funding/all");
  await page.getByTestId("program-card").filter({ hasText: "Sample: Demo Grant" }).getByRole("link", { name: "Details and save" }).click();
  await expect(h1(page)).toHaveText("Sample: Demo Grant");
  await expect(page.getByText("Sample listing for the class demo. It isn't a real program.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the official page" })).toHaveCount(0);
  await page.getByRole("link", { name: "Back to All programs" }).click();
  await expect(h1(page)).toHaveText("Verified programs for South Florida founders");
});

test("Learn links to the funding directory", async ({ page }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await page.goto("/#/learn");
  await expect(h1(page)).toHaveText("Learn");
  await page.getByTestId("learn-funding-path").click();
  await expect(h1(page)).toHaveText("Verified programs for South Florida founders");
});
