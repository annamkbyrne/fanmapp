// Accounts (ADR 0003): Google sign-in is required. "Get funded" on the welcome screen opens
// "Create your account"; "Not now" keeps her on welcome; signed out, every screen is welcome.
// /api/auth/* is always mocked: no test reaches Supabase or Google.
import { test, expect, seed, mockListings, mockAuth, BROWARD_PROFILE, SIGNED_IN, SIGNED_OUT } from "./fixtures";

type Page = import("@playwright/test").Page;
const IDEA = { ...BROWARD_PROFILE, stage: "idea" as const };
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
/** Opens a screen and waits until the app has asked who is signed in. */
async function open(page: Page, hash: string): Promise<void> {
  const asked = page.waitForResponse("**/api/auth/me");
  await page.goto(`/${hash}`);
  await asked;
}

test.beforeEach(async ({ page }) => {
  await mockListings(page);
});

test("Get funded opens Create your account, and Continue with Google signs in, then onboarding", async ({ page, axe }) => {
  const seen = await mockAuth(page, SIGNED_OUT);
  await open(page, "#/welcome");
  await page.getByTestId("welcome-start").click();
  const sheet = page.getByTestId("signin-sheet");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(page.getByTestId("signin-google")).toBeFocused();
  expect((await axe()).violations).toEqual([]);
  await page.getByTestId("signin-google").click();
  await expect.poll(() => seen.signIns.length).toBe(1);
  const url = new URL(seen.signIns[0]!);
  expect(url.pathname).toBe("/api/auth/google");
  expect(url.searchParams.get("next")).toBe("onboarding");
});

test("Not now closes the sheet and she stays on the welcome screen", async ({ page }) => {
  await mockAuth(page, SIGNED_OUT);
  await open(page, "#/welcome");
  await page.getByTestId("welcome-start").click();
  await page.getByTestId("signin-later").click();
  await expect(page.getByTestId("signin-sheet")).toHaveCount(0);
  await expect(page).toHaveURL(/#\/welcome$/);
  await expect(page.getByTestId("welcome-start")).toBeFocused();
});

test("signed out, every screen goes to the welcome screen, even with saved answers", async ({ page }) => {
  await seed(page, { profile: IDEA });
  await mockAuth(page, SIGNED_OUT);
  await open(page, "#/home");
  await expect(page).toHaveURL(/#\/welcome$/);
  // Later hash changes keep the same answer (no reload, so no new check).
  for (const hash of ["#/me", "#/onboarding", "#/pricing", "#/funding/all", "#/village"]) {
    await page.goto(`/${hash}`);
    await expect(page).toHaveURL(/#\/welcome$/);
  }
});

test("signed in: Get funded goes straight to onboarding, no sheet", async ({ page }) => {
  await mockAuth(page, SIGNED_IN);
  await open(page, "#/welcome");
  await page.getByTestId("welcome-start").click();
  await expect(page).toHaveURL(/#\/onboarding$/);
  await expect(page.getByTestId("signin-sheet")).toHaveCount(0);
});

test("accounts not set up on this deploy (the test default): the app stays open", async ({ page }) => {
  await open(page, "#/welcome");
  await page.getByTestId("welcome-start").click();
  await expect(page).toHaveURL(/#\/onboarding$/);
});

test("back from Google signed in: she lands on onboarding (or Home if she has answers)", async ({ page }) => {
  await mockAuth(page, SIGNED_IN);
  await open(page, "#/onboarding?auth=ok");
  await expect(page).toHaveURL(/#\/onboarding$/);
});

test("back from Google signed in with saved answers: Home", async ({ page }) => {
  await seed(page, { profile: IDEA });
  await mockAuth(page, SIGNED_IN);
  await open(page, "#/onboarding?auth=ok");
  await expect(page).toHaveURL(/#\/home$/);
});

test("back from Google without signing in: welcome, with a kind note", async ({ page }) => {
  await mockAuth(page, SIGNED_OUT);
  await open(page, "#/onboarding?auth=failed");
  await expect(page).toHaveURL(/#\/welcome$/);
  await expect(page.getByTestId("welcome-auth-failed")).toHaveText("You're not signed in yet. Tap Get funded to try again.");
});

test("Me: accounts off hides the section", async ({ page }) => {
  await seed(page, { profile: IDEA });
  await open(page, "#/me");
  await expect(h1(page)).toHaveText("Me");
  await expect(page.getByTestId("me-account")).toBeHidden();
});

test("Me: signed in shows her email, and Sign out goes back to the welcome screen", async ({ page, axe }) => {
  await seed(page, { profile: IDEA });
  const seen = await mockAuth(page, SIGNED_IN);
  await open(page, "#/me");
  await expect(page.getByTestId("me-account-who")).toHaveText("Signed in as founder@example.com");
  expect((await axe()).violations).toEqual([]);
  await page.getByTestId("me-signout").click();
  await expect(page).toHaveURL(/#\/welcome$/);
  expect(seen.logouts).toBe(1);
  // Locked now: Home sends her back to welcome.
  await page.goto("/#/home");
  await expect(page).toHaveURL(/#\/welcome$/);
});

for (const [last, lands] of [["in", "This week"], ["out", null]] as const) {
  test(`offline, last answer "${last}": ${lands ? "she still gets in" : "the app stays locked"}`, async ({ page, guard }) => {
    guard.allowConsole(/ERR_INTERNET_DISCONNECTED|Failed to load resource/);
    await seed(page, { profile: IDEA });
    await page.addInitScript((v) => localStorage.setItem("fanm.auth.v1", v), last);
    await page.route("**/api/auth/me", (route) => route.abort("internetdisconnected"));
    await page.goto("/#/home");
    if (lands) await expect(h1(page)).toHaveText(lands);
    else await expect(page).toHaveURL(/#\/welcome$/);
  });
}
