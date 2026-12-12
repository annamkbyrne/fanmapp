import { test, expect } from "./fixtures";

const sse = (events: [string, unknown][]) => events.map(([e, d]) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`).join("");

test("streamed answer: aria-busy while streaming, then a polite 'Answer ready'", async ({ page }) => {
  await page.route("**/api/assistant", (route) => route.fulfill({
    headers: { "content-type": "text/event-stream" },
    body: sse([["delta", { text: "Start with " }], ["delta", { text: "12 months of bank statements." }], ["done", { stop_reason: "end_turn" }]]),
  }));
  await page.goto("/");
  await page.getByRole("button", { name: "Ask: Am I loan-ready?" }).click();
  await expect(page.locator("#answer")).toHaveText("Start with 12 months of bank statements.");
  await expect(page.locator("#answer")).toHaveAttribute("aria-busy", "false");
  await expect(page.getByRole("status")).toHaveText("Answer ready");
});

test("service worker serves the app shell offline", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "SW offline check runs on Chromium here");
  await page.goto("/");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); // now controlled by the service worker
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your funding feed" })).toBeVisible();
  await context.setOffline(false);
});
