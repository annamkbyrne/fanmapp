// The welcome slides (first visit): Welcome, How it works, What you get, the Fanm Path.
// The dots, Get funded and the note stay put on every slide.
import { test, expect, seed, mockListings, BROWARD_PROFILE } from "./fixtures";

test("four slides: dots and swiping move between them, and Get funded stays on screen", async ({ page }) => {
  await page.goto("/#/welcome");
  const slides = page.getByTestId("welcome-slide");
  await expect(slides).toHaveCount(4);
  await expect(page.getByTestId("welcome-dot-1")).toHaveAttribute("aria-current", "true");
  await expect(slides.nth(0)).toHaveAttribute("aria-label", "1 of 4");

  await page.getByTestId("welcome-dot-2").click();
  await expect(page.getByTestId("welcome-dot-2")).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("heading", { level: 2, name: "Three steps. Zero guesswork." })).toBeInViewport();
  await expect(page.getByTestId("welcome-start")).toBeInViewport();

  await page.getByTestId("welcome-dot-3").click();
  await expect(page.getByRole("heading", { level: 2, name: "Funding and growth. One membership." })).toBeInViewport();
  await expect(slides.nth(2)).toContainText("Monday Matches");
  await expect(slides.nth(2)).toContainText("Pods & Level Up");

  // A swipe is a horizontal scroll of the track; the dots follow it.
  await page.getByTestId("welcome-track").evaluate((el) => el.scrollTo({ left: el.clientWidth * 3, behavior: "auto" }));
  await expect(page.getByTestId("welcome-dot-4")).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("heading", { level: 2, name: "Idea to funded, step by step." })).toBeInViewport();
  await expect(page.getByTestId("welcome-start")).toBeInViewport();
  await expect(page.getByTestId("welcome-dot-1")).not.toHaveAttribute("aria-current", "true");

  await page.getByTestId("welcome-start").click();
  await expect(page).toHaveURL(/#\/onboarding$/);
});

test("the Fanm Path: tapping a stage shows its title and steps", async ({ page }) => {
  await page.goto("/#/welcome");
  await page.getByTestId("welcome-dot-4").click();
  const panel = page.getByTestId("path-panel");
  await expect(page.getByTestId("path-stage-3")).toHaveAttribute("aria-pressed", "true");
  await expect(panel).toContainText("Stage III of V");
  await expect(panel).toContainText("Get your house in order");
  await page.getByTestId("path-stage-1").click();
  await expect(page.getByTestId("path-stage-1")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("path-stage-3")).toHaveAttribute("aria-pressed", "false");
  await expect(panel).toContainText("Stage I of V");
  await expect(panel).toContainText("Shape the idea");
  await expect(panel.locator("li")).toHaveCount(3);
  await page.getByTestId("path-stage-4").click();
  await expect(panel).toContainText("Go get it");
  await expect(panel.locator("li")).toHaveCount(4);
});

test("Get the app opens the install steps, and Close returns focus to the link", async ({ page, axe }) => {
  await page.goto("/#/welcome");
  const link = page.getByTestId("welcome-get-app");
  await link.click();
  const sheet = page.getByTestId("install-sheet");
  await expect(sheet.getByRole("heading", { name: "Get the app" })).toBeVisible();
  await expect(sheet).toContainText("Add Fanm to your home screen, then sign in there.");
  expect((await axe()).violations).toEqual([]);
  await page.getByTestId("install-done").click();
  await expect(sheet).toHaveCount(0);
  await expect(link).toBeFocused();
});

test("Menu > Get the app opens Me at Add Fanm to your home screen", async ({ page }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await mockListings(page);
  await page.goto("/#/home");
  await page.getByTestId("menu-open").click();
  await page.getByRole("link", { name: "Get the app" }).click();
  await expect(page).toHaveURL(/#\/me$/);
  await expect(page.locator("#install-h")).toBeFocused();
});
