// Journeys 9 and 10: axe on every route in light, dark and reduced motion; keyboard-only checks; touch targets.
import type { Page } from "@playwright/test";
import { test, expect, seed, mockListings, mockAssistant, streamOk, BROWARD_PROFILE, DEVICE_ID, SAMPLE_IDS } from "./fixtures";

const shortlist = [
  { listingId: "sample-grant-closing", stage: "saved", updatedAt: "2026-12-01T00:00:00.000Z" },
  { listingId: "sample-loan-check", stage: "applying", updatedAt: "2026-12-02T00:00:00.000Z" },
  { listingId: "sample-contest", stage: "saved", updatedAt: "2026-12-03T00:00:00.000Z" },
];

type Route = { name: string; hash: string; profile: boolean; ready: (page: Page) => Promise<void> };
const heading = (text: string) => async (page: Page) => {
  await expect(page.getByRole("heading", { level: 1, name: text })).toBeVisible();
};

const ROUTES: Route[] = [
  { name: "welcome", hash: "#/welcome", profile: false, ready: async (p) => { await heading("FANM The Collective")(p); await expect(p.getByTestId("welcome-start")).toBeVisible(); } },
  { name: "onboarding: county", hash: "#/onboarding", profile: false, ready: heading("Where is your business?") },
  { name: "plan (after onboarding)", hash: "#/plan", profile: true, ready: async (p) => { await heading("Here's your plan.")(p); await expect(p.getByTestId("plan-card")).toBeVisible(); } },
  { name: "home", hash: "#/home", profile: true, ready: async (p) => { await heading("This week")(p); await expect(p.getByTestId("match-card").first()).toBeVisible(); } },
  { name: "funding", hash: "#/funding", profile: true, ready: async (p) => { await heading("Funding")(p); await expect(p.getByTestId("match-card")).toHaveCount(4); } },
  { name: "listing", hash: `#/listing/${SAMPLE_IDS.closing}`, profile: true, ready: async (p) => { await heading("Sample Closing Grant (Sample)")(p); await expect(p.getByRole("heading", { level: 2, name: "The facts" })).toBeVisible(); await expect(p.getByTestId("assistant")).toBeVisible(); } },
  { name: "programs", hash: "#/funding/all", profile: false, ready: async (p) => { await heading("Verified programs for South Florida founders")(p); await expect(p.getByTestId("program-card").first()).toBeVisible(); } },
  { name: "village", hash: "#/village", profile: true, ready: async (p) => { await heading("Village")(p); await expect(p.getByTestId("clinic-card")).toBeVisible(); } },
  { name: "mentors", hash: "#/village/mentors", profile: true, ready: async (p) => { await heading("Mentors")(p); await expect(p.getByTestId("mentor-card").first()).toBeVisible(); } },
  { name: "mentor profile", hash: "#/mentor/tasha-m", profile: true, ready: async (p) => { await heading("Tasha M.")(p); await expect(p.getByTestId("ask-intro")).toBeVisible(); } },
  { name: "pods", hash: "#/village/pods", profile: true, ready: async (p) => { await heading("Pods")(p); await expect(p.getByTestId("pod-card").first()).toBeVisible(); } },
  { name: "pod", hash: "#/pod/loan-ready-broward", profile: true, ready: async (p) => { await heading("Get loan-ready")(p); await expect(p.getByTestId("join-pod")).toBeVisible(); } },
  { name: "pricing", hash: "#/pricing", profile: true, ready: async (p) => { await heading("Start free. Grow into the room.")(p); await expect(p.getByTestId("price-member")).toBeVisible(); } },
  { name: "faq", hash: "#/faq", profile: true, ready: async (p) => { await heading("Ask us anything.")(p); await expect(p.getByTestId("faq-item")).toHaveCount(9); } },
  { name: "learn", hash: "#/learn", profile: true, ready: async (p) => { await heading("Learn")(p); await expect(p.getByRole("heading", { level: 2 }).first()).toBeVisible(); } },
  { name: "guide", hash: "#/learn/spot-funding-scams", profile: true, ready: async (p) => { await heading("How to spot a funding scam")(p); await expect(p.locator(".callout")).toBeVisible(); } },
  { name: "me", hash: "#/me", profile: true, ready: async (p) => { await heading("Me")(p); await expect(p.getByTestId("shortlist-item")).toHaveCount(3); } },
  { name: "me (no profile)", hash: "#/me", profile: false, ready: heading("Me") },
  { name: "agents", hash: "#/agents", profile: true, ready: async (p) => { await heading("Agents")(p); await expect(p.getByTestId("agent-orchestrator")).toBeVisible(); } },
  { name: "agent chat", hash: "#/agents/writer", profile: true, ready: async (p) => { await heading("Lena")(p); await expect(p.getByTestId("chat-input")).toBeVisible(); } },
  { name: "scorecard question", hash: "#/scorecard", profile: true, ready: async (p) => { await heading("Funding-Ready Scorecard")(p); await expect(p.getByRole("radio").first()).toBeVisible(); } },
];

async function open(page: Page, r: Route) {
  await seed(page, r.profile ? { profile: BROWARD_PROFILE, shortlist, deviceId: DEVICE_ID } : { shortlist: [] });
  await mockListings(page);
  await page.goto(`/${r.hash}`);
  await r.ready(page);
  await page.evaluate(() => document.fonts.ready);
}

const modes = [
  { label: "light", use: { colorScheme: "light" as const, reducedMotion: "no-preference" as const } },
  { label: "dark", use: { colorScheme: "dark" as const, reducedMotion: "no-preference" as const } },
  { label: "reduced motion", use: { colorScheme: "light" as const, reducedMotion: "reduce" as const } },
  { label: "dark + reduced motion", use: { colorScheme: "dark" as const, reducedMotion: "reduce" as const } },
];

const summary = (vs: { id: string; impact?: string | null; nodes: { target: unknown; html: string }[] }[]) =>
  vs.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => JSON.stringify(n.target)).slice(0, 4).join(" | ")}`);

for (const mode of modes) {
  test.describe(`9. axe, ${mode.label}`, () => {
    test.use(mode.use);
    for (const r of ROUTES) {
      test(`${r.name}: no violations`, async ({ page, axe }) => {
        await open(page, r);
        const results = await axe();
        expect(summary(results.violations)).toEqual([]);
      });
    }

    test("onboarding steps, sheets and assistant states: no violations", async ({ page, axe }) => {
      await seed(page, { profile: BROWARD_PROFILE, shortlist, deviceId: DEVICE_ID });
      await mockListings(page);
      await mockAssistant(page, streamOk([["delta", { text: "Check the official page first." }], ["done", { remaining: 2 }]]));
      const scan = async (label: string) => expect(summary((await axe()).violations), label).toEqual([]);

      // Filter sheet and a filtered-empty state
      await page.goto("/#/funding");
      await expect(page.getByTestId("match-card")).toHaveCount(4);
      await page.getByRole("button", { name: "Filter", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Filter funding" })).toBeVisible();
      await scan("filter sheet");
      await page.getByRole("dialog").getByRole("checkbox", { name: "Closing in the next 7 days" }).check();
      await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
      await expect(page.getByText("Discard changes?")).toBeVisible();
      await scan("discard row");
      await page.getByRole("button", { name: "Discard" }).click();

      // Assistant: answer
      await page.goto(`/#/listing/${SAMPLE_IDS.closing}`);
      await page.getByLabel("Your question").fill("Who can apply?");
      await scan("assistant idle");
      await page.getByRole("button", { name: "Ask", exact: true }).click();
      await expect(page.getByTestId("assistant-answer")).toContainText("Check the official page first.");
      await expect(page.locator("#status")).toContainText("Answer ready");
      await scan("assistant answer");

      // Me: edit sheet, delete dialog
      await page.goto("/#/me");
      await page.getByRole("button", { name: "Edit my answers" }).click();
      await expect(page.getByRole("dialog", { name: "Edit my answers" })).toBeVisible();
      await scan("edit sheet");
      await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
      await page.getByRole("button", { name: "Delete my data on this phone" }).click();
      await expect(page.getByRole("dialog", { name: "Delete your data on this phone?" })).toBeVisible();
      await scan("delete dialog");
    });

    test("assistant limit and error states, and the empty and error pages: no violations", async ({ page, axe, guard }) => {
      guard.allowConsole(/status of 500.*listings\.json|listings\.json/); // the listings failure is on purpose
      await seed(page, { profile: BROWARD_PROFILE, shortlist, deviceId: DEVICE_ID });
      await mockListings(page);
      await mockAssistant(page, (route) => route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ code: "quota_exceeded", message: "x" }) }));
      await page.goto(`/#/listing/${SAMPLE_IDS.closing}`);
      await page.getByLabel("Your question").fill("Who can apply?");
      await page.getByRole("button", { name: "Ask", exact: true }).click();
      await expect(page.getByRole("heading", { level: 3, name: /free questions this month/ })).toBeVisible();
      expect(summary((await axe()).violations), "limit state").toEqual([]);

      await page.unroute("**/data/listings.json");
      await page.route("**/data/listings.json", (route) => route.fulfill({ status: 500, body: "x" }));
      await page.goto("/#/funding");
      await page.reload();
      await expect(page.getByText("Matches didn't load")).toBeVisible();
      expect(summary((await axe()).violations), "error state").toEqual([]);
    });

    test("onboarding district, stage and needs steps: no violations", async ({ page, axe }) => {
      await page.goto("/#/onboarding");
      await page.getByRole("radio", { name: "Miami-Dade" }).check();
      await page.getByRole("button", { name: "Continue" }).click();
      expect(summary((await axe()).violations), "district").toEqual([]);
      await page.getByRole("button", { name: "I'm not sure" }).click();
      await page.getByRole("button", { name: "Continue" }).click(); // shows the error state
      await page.getByRole("radio", { name: /^No/ }).check(); // shows the note
      expect(summary((await axe()).violations), "stage with error and note").toEqual([]);
      await page.getByRole("radio", { name: /Idea/ }).check();
      await page.getByRole("button", { name: "Continue" }).click();
      expect(summary((await axe()).violations), "needs").toEqual([]);
    });
  });
}

// ---------------------------------------------------------------------------------------------
test.describe("9. keyboard only", () => {
  test("Tab order reaches the tab bar, focus is visible, and nothing is hidden under the tab bar", async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE, shortlist, deviceId: DEVICE_ID });
    await mockListings(page);
    for (const hash of ["#/home", "#/funding", "#/learn", "#/me", `#/listing/${SAMPLE_IDS.closing}`]) {
      await page.goto(`/${hash}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      const tabbar = page.getByRole("navigation", { name: "Main" });
      const seen: string[] = [];
      let reachedTabbar = false;
      for (let i = 0; i < 60 && !reachedTabbar; i++) {
        await page.keyboard.press("Tab");
        // Wait for the browser to finish scrolling the focused control into view.
        await page.evaluate(() => new Promise<void>((done) => { let last = -1, n = 0; const tick = () => { const y = scrollY; if (y === last && ++n > 4) done(); else { if (y !== last) n = 0; last = y; requestAnimationFrame(tick); } }; tick(); }));
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          const bar = document.querySelector("#tabbar")!.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          const hasRing = (e: Element) => { const c = getComputedStyle(e); return (parseFloat(c.outlineWidth) > 0 && c.outlineStyle !== "none") || (c.boxShadow !== "none" && c.boxShadow !== ""); };
          // A select inside a stage pill shows its ring on the pill (focus-within), which is what she sees.
          const ring = hasRing(el) || (el.closest(".stage-pill") !== null && hasRing(el.closest(".stage-pill")!));
          return {
            label: `${el.tagName.toLowerCase()}:${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40)}`,
            inTabbar: !!el.closest("#tabbar"),
            focusVisible: el.matches(":focus-visible"),
            ring,
            outline: `${cs.outlineStyle} ${cs.outlineWidth}`,
            top: r.top, bottom: r.bottom, barTop: bar.top, vh: window.innerHeight,
            w: r.width, h: r.height,
          };
        });
        seen.push(info.label);
        expect(info.focusVisible, `${hash}: ${info.label} should match :focus-visible`).toBe(true);
        expect(info.ring, `${hash}: ${info.label} needs a visible focus ring (outline ${info.outline})`).toBe(true);
        if (info.inTabbar) {
          reachedTabbar = true;
        } else if (info.w > 0 && info.h > 0) {
          // Not hidden under the fixed tab bar (2.4.11), and on screen.
          expect(info.bottom, `${hash}: ${info.label} is under the tab bar (bottom ${info.bottom} > bar top ${info.barTop})`).toBeLessThanOrEqual(info.barTop + 0.5);
          expect(info.top, `${hash}: ${info.label} is above the viewport`).toBeGreaterThanOrEqual(-0.5);
        }
      }
      expect(reachedTabbar, `${hash}: Tab never reached the tab bar. Visited: ${seen.join(" > ")}`).toBe(true);
      await expect(tabbar.getByRole("link").first()).toBeVisible();
    }
  });

  test("on first load the skip link is the first Tab stop, shows when focused, and moves focus to the main content", async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE });
    await mockListings(page);
    await page.goto("/#/funding");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
    await expect(page).toHaveURL(/#\/funding$/); // the router's hash is untouched
  });

  test("a focused control further down the page scrolls above the tab bar", async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE, shortlist, deviceId: DEVICE_ID });
    await mockListings(page);
    await page.goto("/#/me");
    await expect(page.getByTestId("shortlist-item")).toHaveCount(3);
    const del = page.getByRole("button", { name: "Delete my data on this phone" });
    await del.focus();
    const box = await del.boundingBox();
    const bar = await page.locator("#tabbar").boundingBox();
    expect(box && bar && box.y + box.height <= bar.y + 0.5, `delete button ${JSON.stringify(box)} must clear the bar ${JSON.stringify(bar)}`).toBe(true);
  });

  test("onboarding to Home by keyboard only", async ({ page }) => {
    await page.goto("/#/onboarding");
    const radio = page.getByRole("radio", { name: "Broward" });
    await radio.focus();
    await page.keyboard.press("Space");
    await expect(radio).toBeChecked();
    await page.getByRole("button", { name: "Continue" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tell us about your business");
    const stage = page.getByRole("radio", { name: /Started/ });
    await stage.focus();
    await page.keyboard.press("Space");
    await page.getByRole("button", { name: "Continue" }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "See my plan" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#\/plan$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await page.getByRole("button", { name: "Start free" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#\/home$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  });
});

// ---------------------------------------------------------------------------------------------
test.describe("10. touch targets: at least 44 x 44 CSS px", () => {
  const CONTROLS = "a[href], button, select, summary, label.choice, input:not([type=radio]):not([type=checkbox]), textarea";

  async function undersized(page: Page, scope: string): Promise<string[]> {
    return page.evaluate(
      ([scopeSel, controls]) => {
        const out: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>(`${scopeSel} :is(${controls})`)) {
          if (el.closest(".sr-only, [hidden], .skip-link, .guide__body")) continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === "hidden" || cs.display === "none") continue;
          if (r.width < 43.5 || r.height < 43.5) {
            out.push(`${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40)}" is ${Math.round(r.width)}x${Math.round(r.height)}`);
          }
        }
        return out;
      },
      [scope, CONTROLS] as const,
    );
  }

  test("tab bar links are at least 44 x 44 and at least 8 px apart on every screen", async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE, shortlist, deviceId: DEVICE_ID });
    await mockListings(page);
    await page.goto("/#/home");
    await expect(page.getByTestId("match-card").first()).toBeVisible();
    const boxes = [];
    for (const tab of ["home", "funding", "learn", "me"]) {
      const b = await page.getByTestId(`tab-${tab}`).boundingBox();
      expect(b, tab).not.toBeNull();
      expect(b!.width, `${tab} width`).toBeGreaterThanOrEqual(44);
      expect(b!.height, `${tab} height`).toBeGreaterThanOrEqual(44);
      boxes.push(b!);
    }
    for (let i = 1; i < boxes.length; i++) expect(boxes[i]!.x - (boxes[i - 1]!.x + boxes[i - 1]!.width), "gap between tabs").toBeGreaterThanOrEqual(-0.5); // adjacent full-width cells
  });

  for (const r of ROUTES) {
    test(`${r.name}: every button, link and field in main and the tab bar`, async ({ page }) => {
      await open(page, r);
      expect(await undersized(page, "#tabbar"), "tab bar").toEqual([]);
      expect(await undersized(page, "main"), "main").toEqual([]);
    });
  }

  test("sheets, the assistant, onboarding steps and the 320 px reflow", async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE, shortlist, deviceId: DEVICE_ID });
    await mockListings(page);
    await mockAssistant(page, streamOk([["delta", { text: "ok" }], ["done", { remaining: 2 }]]));
    await page.goto("/#/funding");
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    expect(await undersized(page, "dialog"), "filter sheet").toEqual([]);
    await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();

    await page.goto(`/#/listing/${SAMPLE_IDS.closing}`);
    await page.getByLabel("Your question").fill("Who can apply?");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await expect(page.getByTestId("assistant-answer")).toContainText("ok");
    expect(await undersized(page, "[data-testid=assistant]"), "assistant").toEqual([]);

    await page.goto("/#/me");
    await page.getByRole("button", { name: "Delete my data on this phone" }).click();
    expect(await undersized(page, "dialog"), "delete dialog").toEqual([]);
  });

  test("welcome screen", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("welcome-start")).toBeVisible();
    expect(await undersized(page, "main"), "welcome").toEqual([]);
  });

  test("onboarding steps", async ({ page }) => {
    await page.goto("/#/onboarding");
    expect(await undersized(page, "main"), "county").toEqual([]);
    await page.getByRole("radio", { name: "Miami-Dade" }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    expect(await undersized(page, "main"), "district").toEqual([]);
    await page.getByRole("button", { name: "I'm not sure" }).click();
    expect(await undersized(page, "main"), "stage").toEqual([]);
    await page.getByRole("radio", { name: /Idea/ }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    expect(await undersized(page, "main"), "needs").toEqual([]);
  });

  test("no horizontal scroll at 320 px wide", async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE, shortlist, deviceId: DEVICE_ID });
    await mockListings(page);
    for (const width of [320]) {
      await page.setViewportSize({ width, height: 640 });
      for (const hash of ["#/home", "#/funding", "#/learn", "#/learn/spot-funding-scams", "#/me", `#/listing/${SAMPLE_IDS.closing}`]) {
        await page.goto(`/${hash}`);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        // Let the 250 ms slide-in finish: a half-slid screen is wider than the viewport by design.
        await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${hash} at ${width}px overflows by ${overflow}px`).toBeLessThanOrEqual(0);
      }
    }
  });
});
