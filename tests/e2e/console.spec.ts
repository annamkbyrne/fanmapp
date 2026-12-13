// Journey 8: the Agent Console (demo). /api/console/* is served by the real handler in-process; no Claude or GitHub.
import type { Page } from "@playwright/test";
import { handleConsole } from "../../netlify/functions/_lib/console-handler.ts";
import { test, expect, seed, mockListings, BROWARD_PROFILE } from "./fixtures";

async function serveConsole(page: Page) {
  const calls: string[] = [];
  await page.route("**/api/console/**", async (route) => {
    const req = route.request();
    calls.push(new URL(req.url()).pathname);
    const res = await handleConsole(
      new Request(req.url(), { method: req.method(), headers: { ...req.headers(), "sec-fetch-site": "same-origin" }, body: req.method() === "POST" ? req.postData() ?? "" : undefined }),
      { getEnv: () => ({ disabled: undefined, allowedOrigins: [] }), delayMs: 0 },
    );
    await route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
  });
  return calls;
}

test.beforeEach(async ({ page }) => {
  await seed(page, { profile: BROWARD_PROFILE });
  await mockListings(page);
});

test.describe("8. Agent Console (demo)", () => {
  test("the Agents tab lists the whole team with the demo notice", async ({ page }) => {
    await page.goto("/#/home");
    await page.getByTestId("tab-agents").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Agents");
    await expect(page.getByTestId("tab-agents")).toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("console-demo")).toContainText("Replies are samples, not AI.");
    await expect(page.locator(".agent-card")).toHaveCount(19);
    await expect(page.locator(".agent-card").first()).toContainText("Juno");
    await expect(page.locator(".agent-card").first()).toContainText("Start here");
  });

  test("/console sends you to the Agents tab", async ({ page }) => {
    await page.goto("/console/");
    await expect(page).toHaveURL(/#\/agents$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Agents");
  });

  test("chat streams a labeled sample reply; Back keeps the chat", async ({ page }) => {
    const calls = await serveConsole(page);
    await page.goto("/#/agents");
    await page.getByTestId("agent-writer").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lena");
    await expect(page).toHaveTitle(/^Lena · Agents · The FANM Collective/);

    await page.getByTestId("chat-send").click();
    await expect(page.locator("#chat-err")).toHaveText("Write a message to send.");

    await page.getByTestId("chat-input").fill("How would you start?");
    await page.getByTestId("chat-send").click();
    const log = page.getByTestId("chat-log");
    await expect(log.locator(".chat__turn--agent")).toContainText("Sample reply. Demo mode, not AI.");
    await expect(log.locator(".chat__turn--agent")).toContainText("Hi, I'm Lena");
    await expect(log).toHaveAttribute("aria-busy", "false");
    await expect(page.getByTestId("proposal")).toHaveCount(0);
    expect(calls).toEqual(["/api/console/chat"]);

    await page.getByRole("link", { name: "Back to Agents" }).click();
    await page.getByTestId("agent-writer").click();
    await expect(page.getByTestId("chat-log").locator(".chat__turn")).toHaveCount(2);
  });

  test("an allowed proposal shows its diff; Approve is a dry run that changes nothing", async ({ page, axe }) => {
    const calls = await serveConsole(page);
    await page.goto("/#/agents/writer");
    await page.getByTestId("suggest-change").click();
    const proposal = page.getByTestId("proposal");
    await expect(proposal).toContainText("Sample proposal");
    await expect(proposal).toContainText("content/microcopy.json");
    await expect(proposal).toContainText("Allowed");
    await expect(proposal.locator(".diff__line--add")).toHaveCount(1);
    expect((await axe()).violations.map((v) => v.id)).toEqual([]);

    await page.getByTestId("proposal-approve").click();
    await expect(proposal.locator(".proposal__status")).toHaveText("Demo approval. Nothing was committed, and the app did not change.");
    await expect(page.getByTestId("proposal-approve")).toBeHidden();
    expect(calls).toEqual(["/api/console/chat", "/api/console/approve"]);
  });

  test("a proposal that touches a denied path is blocked and can't be approved", async ({ page }) => {
    const calls = await serveConsole(page);
    await page.goto("/#/agents/netlify-engineer");
    await page.getByTestId("chat-input").fill("Please change the font caching");
    await page.getByTestId("chat-send").click();
    const proposal = page.getByTestId("proposal");
    await expect(proposal).toContainText("netlify.toml");
    await expect(proposal).toContainText("Blocked");
    await expect(proposal).toContainText("platform settings are off limits");
    await expect(page.getByTestId("proposal-approve")).toHaveAttribute("aria-disabled", "true");
    await page.getByTestId("proposal-approve").click({ force: true }); // aria-disabled: Playwright treats it as disabled
    await expect(proposal.locator(".proposal__status")).toHaveText("This change touches files agents may not edit, so Approve is turned off.");
    expect(calls).toEqual(["/api/console/chat"]);
  });

  test("a busy server shows a plain error", async ({ page, guard }) => {
    guard.allowConsole(/429/); // the busy answer is on purpose
    await page.route("**/api/console/chat", (r) => r.fulfill({ status: 429, contentType: "application/json", body: "{}" }));
    await page.goto("/#/agents/qa-engineer");
    await page.getByTestId("chat-input").fill("hi");
    await page.getByTestId("chat-send").click();
    await expect(page.locator("#chat-err")).toHaveText("That's a lot of messages. Wait a minute and try again.");
    await expect(page.getByTestId("chat-log").locator(".chat__turn")).toHaveCount(1);
  });
});
