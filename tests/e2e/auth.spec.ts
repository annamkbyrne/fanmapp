// Accounts (ADR 0003): "Create your account" with Google on the plan screen, the return from Google, and Me.
// /api/auth/* is always mocked: no test reaches Supabase or Google.
import { test, expect, seed, mockListings, mockAuth, BROWARD_PROFILE, SIGNED_IN, SIGNED_OUT } from "./fixtures";

const IDEA = { ...BROWARD_PROFILE, stage: "idea" as const }; // Free is the suggested plan
type Page = import("@playwright/test").Page;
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

test("Start free offers Create your account, and Continue with Google goes to sign-in for the Free plan", async ({ page, axe }) => {
  await seed(page, { profile: IDEA });
  const seen = await mockAuth(page, SIGNED_OUT);
  await open(page, "#/plan");
  await page.getByTestId("plan-free").click();
  const sheet = page.getByTestId("signin-sheet");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(page.getByTestId("signin-google")).toBeFocused();
  expect((await axe()).violations).toEqual([]);
  await page.getByTestId("signin-google").click();
  await expect.poll(() => seen.signIns.length).toBe(1);
  const url = new URL(seen.signIns[0]!);
  expect(url.pathname).toBe("/api/auth/google");
  expect(url.searchParams.get("next")).toBe("plan");
  expect(url.searchParams.get("plan")).toBe("free");
});

test("Not now keeps going without an account", async ({ page }) => {
  await seed(page, { profile: IDEA });
  await mockAuth(page, SIGNED_OUT);
  await open(page, "#/plan");
  await page.getByTestId("plan-free").click();
  await page.getByTestId("signin-later").click();
  await expect(page.getByTestId("signin-sheet")).toHaveCount(0);
  await expect(page).toHaveURL(/#\/home$/);
});

test("Save my spot asks first; after Not now it opens the form", async ({ page, context }) => {
  await seed(page, { profile: BROWARD_PROFILE }); // Member is suggested
  const seen = await mockAuth(page, SIGNED_OUT);
  await context.route("https://fanmco.netlify.app/**", (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<p>form</p>" }));
  await open(page, "#/me"); // Me asks who is signed in; the plan screen reuses the answer
  await page.getByTestId("me-plan-link").click();
  await expect(page.getByTestId("plan-card")).toHaveAttribute("data-plan", "member");
  await page.getByTestId("plan-reserve").click();
  await expect(page.getByTestId("signin-sheet")).toBeVisible();
  await expect(page.getByTestId("signin-google")).toHaveAttribute("href", "/api/auth/google?next=plan&plan=member");
  await page.getByTestId("signin-later").click();
  await expect(page.getByTestId("plan-reserve")).toBeFocused();
  const popup = context.waitForEvent("page");
  await page.getByTestId("plan-reserve").click();
  expect((await popup).url()).toBe("https://fanmco.netlify.app/#join");
  expect(seen.signIns).toEqual([]);
});

test("signed in already, or accounts off: no sheet", async ({ page }) => {
  await seed(page, { profile: IDEA });
  await mockAuth(page, SIGNED_IN);
  await open(page, "#/plan");
  await page.getByTestId("plan-free").click();
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.getByTestId("signin-sheet")).toHaveCount(0);
});

test("accounts off (the default): Start free goes straight home", async ({ page }) => {
  await seed(page, { profile: IDEA });
  await open(page, "#/plan");
  await page.getByTestId("plan-free").click();
  await expect(page).toHaveURL(/#\/home$/);
});

test("back from Google on Free: she lands on Home", async ({ page }) => {
  await seed(page, { profile: IDEA });
  await mockAuth(page, SIGNED_IN);
  await page.goto("/#/plan?auth=ok&plan=free");
  await expect(page).toHaveURL(/#\/home$/);
});

test("back from Google on a paid plan: the plan screen says save your spot next", async ({ page }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await mockAuth(page, SIGNED_IN);
  await page.goto("/#/plan?auth=ok&plan=member");
  await expect(page).toHaveURL(/#\/plan$/);
  await expect(page.locator(".plan__status")).toHaveText("You're signed in. Save your spot next. No payment today.");
});

test("sign-in failed: a kind note, and the buttons work without asking again", async ({ page }) => {
  await seed(page, { profile: IDEA });
  await mockAuth(page, SIGNED_OUT);
  await open(page, "#/plan?auth=failed&plan=free");
  await expect(page).toHaveURL(/#\/plan$/);
  await expect(page.locator(".plan__status")).toContainText("We couldn't sign you in.");
  await page.getByTestId("plan-free").click();
  await expect(page).toHaveURL(/#\/home$/);
});

test("Me: accounts off hides the section", async ({ page }) => {
  await seed(page, { profile: IDEA });
  await open(page, "#/me");
  await expect(page.getByTestId("me-account")).toBeHidden();
});

test("Me: signed out shows Continue with Google back to Me", async ({ page }) => {
  await seed(page, { profile: IDEA });
  await mockAuth(page, SIGNED_OUT);
  await page.goto("/#/me");
  await expect(page.getByTestId("me-signin")).toHaveAttribute("href", "/api/auth/google?next=me");
});

test("Me: signed in shows her email, and Sign out signs her out", async ({ page, axe }) => {
  await seed(page, { profile: IDEA });
  const seen = await mockAuth(page, SIGNED_IN);
  await page.goto("/#/me?auth=ok");
  await expect(page).toHaveURL(/#\/me$/);
  await expect(page.getByTestId("me-account-who")).toHaveText("Signed in as founder@example.com");
  expect((await axe()).violations).toEqual([]);
  await page.getByTestId("me-signout").click();
  await expect(page.getByTestId("me-signin")).toBeVisible();
  await expect(page.getByTestId("me-account-note")).toContainText("You're signed out.");
  expect(seen.logouts).toBe(1);
  // Signing out keeps her answers on this phone.
  await expect(page.getByTestId("me-plan")).toBeVisible();
});
