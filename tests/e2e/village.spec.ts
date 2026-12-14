// Village (demo): mentors, pods and the funding clinic. Every card is a labeled sample and nothing leaves the phone.
import { test, expect, seed, mockListings, BROWARD_PROFILE } from "./fixtures";

const h1 = (page: import("@playwright/test").Page) => page.getByRole("heading", { level: 1 });

test.beforeEach(async ({ page }) => {
  await mockListings(page);
  await seed(page, { profile: BROWARD_PROFILE });
});

test("opens from the Menu and shows both paths, the sample notice and the next funding clinic", async ({ page }) => {
  await page.goto("/#/home");
  await page.getByTestId("menu-open").click();
  await page.getByTestId("menu-sheet").getByRole("link", { name: "Village: mentors and pods" }).click();
  await expect(h1(page)).toHaveText("Village");
  await expect(page.getByTestId("village-sample-notice")).toBeVisible();
  await expect(page.getByTestId("village-mentors")).toBeVisible();
  await expect(page.getByTestId("village-pods")).toBeVisible();
  await expect(page.getByTestId("clinic-card")).toContainText("third Wednesday");
  await expect(page.getByTestId("clinic-member")).toContainText("Live clinics are for the paid plans: Member, Founding and Level Up");
  await expect(page.getByTestId("clinic-card").getByRole("link", { name: /Save my seat/ })).toHaveAttribute("href", "https://fanmco.netlify.app/#join");
  await expect(page.getByTestId("clinic-card").getByRole("link", { name: "See the plans" })).toHaveAttribute("href", "#/plan");
});

test("mentors are labeled samples, pre-filtered to her county, and filter by need", async ({ page }) => {
  await page.goto("/#/village/mentors");
  await expect(h1(page)).toHaveText("Mentors");
  const cards = page.getByTestId("mentor-card");
  await expect(cards.first()).toBeVisible();
  for (const card of await cards.all()) {
    await expect(card.locator(".ptag--sample")).toHaveText("Sample");
    await expect(card).toContainText("Broward");
  }
  await page.getByTestId("village-filter-county").selectOption("all");
  await expect(cards).toHaveCount(12);
  await page.getByTestId("village-filter-need").selectOption("legal");
  for (const card of await cards.all()) await expect(card).toContainText("Legal and contracts");
});

test("a mini profile sends one free intro request a month, saved on the phone only", async ({ page }) => {
  await page.goto("/#/mentor/tasha-m");
  await expect(h1(page)).toHaveText("Tasha M.");
  await expect(page.getByText("What they offer")).toBeVisible();
  await page.getByTestId("ask-intro").click();
  const sheet = page.getByRole("dialog");
  await sheet.getByTestId("ask-input").fill("Check out https://mysite.com please");
  await sheet.getByRole("button", { name: "Send request" }).click();
  await expect(sheet).toContainText("take out the link");
  await sheet.getByTestId("ask-input").fill("Can you look at my loan checklist for 20 minutes?");
  await sheet.getByRole("button", { name: "Send request" }).click();
  await expect(sheet).toContainText("Check the box");
  await sheet.getByLabel("I'm asking for help. I'm not selling anything.").check();
  await sheet.getByRole("button", { name: "Send request" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByText(/You asked on/)).toBeVisible();

  // The monthly free request is used: another mentor shows the limit and a link to plans.
  await page.goto("/#/mentor/nadine-b");
  await expect(page.getByTestId("intro-limit")).toBeVisible();
  await expect(page.getByTestId("ask-intro")).toHaveCount(0);

  await page.goto("/#/village");
  await expect(page.getByTestId("village-mine")).toContainText("Intro request to Tasha M.");
});

test("a full mentor can't be asked, and says why", async ({ page }) => {
  await page.goto("/#/mentor/sophie-d");
  await expect(page.getByTestId("ask-intro")).toHaveCount(0);
  await expect(page.getByText(/isn't taking new founders/)).toBeVisible();
});

test("pods: request a seat with the ground rules, one pod at a time", async ({ page }) => {
  await page.goto("/#/village/pods");
  await expect(h1(page)).toHaveText("Pods");
  await expect(page.getByTestId("pod-card").first()).toContainText("Twice a month · 1 hour");
  await page.goto("/#/pod/loan-ready-broward");
  await page.getByTestId("join-pod").click();
  const sheet = page.getByRole("dialog");
  await sheet.getByTestId("join-why").fill("I want to apply for a loan next spring.");
  await sheet.getByRole("button", { name: "Send request" }).click();
  await expect(sheet).toContainText("agree to the ground rules");
  await sheet.getByLabel("I agree to the ground rules.").check();
  await sheet.getByRole("button", { name: "Send request" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByText(/You asked for a seat/)).toBeVisible();
  await page.goto("/#/pod/first-customers-online");
  await expect(page.getByTestId("pod-one-at-a-time")).toBeVisible();
  await page.goto("/#/pod/legal-basics-miami");
  await expect(page.getByText("This pod is full.")).toBeVisible();
});

test("Delete my data clears Village requests", async ({ page }) => {
  await page.goto("/#/mentor/tasha-m");
  await page.evaluate(() => localStorage.setItem("fanm.village.v1", JSON.stringify({ intros: [{ mentorId: "tasha-m", need: "money", at: "2026-12-01" }], pods: [] })));
  await page.goto("/#/me");
  await page.getByRole("button", { name: "Delete my data on this phone" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Delete/ }).last().click();
  expect(await page.evaluate(() => localStorage.getItem("fanm.village.v1"))).toBeNull();
});
