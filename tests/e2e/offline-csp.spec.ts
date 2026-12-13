// Journey 7 (offline and the service worker) and journey 8 (the CSP is enforced and matches netlify.toml).
import { readFileSync } from "node:fs";
import { parse } from "smol-toml";
import { test, expect, seed, BROWARD_PROFILE } from "./fixtures";

test.describe("7. Offline", () => {
  // Opt in to the real service worker for this describe block only.
  test.use({ serviceWorkers: "allow" });

  async function waitForControl(page: import("@playwright/test").Page) {
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 10_000 }).toBe(true);
    await expect
      .poll(() => page.evaluate(async () => (await caches.keys()).some((k) => k.startsWith("fanm-shell-"))), { timeout: 10_000 })
      .toBe(true);
  }

  test.beforeEach(async ({ page, guard }) => {
    // Going offline makes the browser log failed requests. Those are expected here.
    guard.allowConsole(/ERR_INTERNET_DISCONNECTED|Failed to load resource/);
    await seed(page, { profile: BROWARD_PROFILE });
  });

  test("a first online visit, then offline: the shell loads from the service worker and the offline banner shows", async ({ page, context }) => {
    await page.goto("/#/home");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This week");
    await expect(page.getByTestId("match-card").first()).toBeVisible();
    await waitForControl(page);

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This week");
    await expect(page.getByRole("status").filter({ hasText: "You're offline. Showing what was saved earlier." })).toBeVisible();
    // The shell and the saved data both work: the nav is there, and the matches come from the cache.
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveCount(5);
    await expect(page.getByTestId("match-card").first()).toBeVisible();

    // Another tab works offline too, and coming back online hides the banner.
    await page.getByTestId("topbar-funded").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Verified programs for South Florida founders");
    await expect(page.getByTestId("program-card").first()).toBeVisible();
    await context.setOffline(false);
    await expect(page.getByText("You're offline. Showing what was saved earlier.")).toBeHidden();
  });

  test("after one more online visit, a guide that was opened works offline", async ({ page, context }) => {
    await page.goto("/#/learn");
    await waitForControl(page);
    await page.reload(); // now controlled, so /data/* is cached by the worker
    await page.getByRole("link", { name: /How to spot a funding scam/ }).click();
    await expect(page.locator(".callout")).toContainText("Do this this week");
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("How to spot a funding scam");
    await expect(page.locator(".callout")).toContainText("Do this this week");
    await expect(page.getByText("You're offline. Showing what was saved earlier.")).toBeVisible();
  });

  test("the assistant says she is offline and keeps her question (no request is made)", async ({ page, context }) => {
    await page.goto("/#/home");
    await waitForControl(page);
    await page.reload();
    await page.getByTestId("match-card").first().click();
    await context.setOffline(true);
    await page.getByLabel("Your question").fill("Who can apply?");
    await page.getByRole("button", { name: "Ask" }).click();
    await expect(page.getByText("You're offline. Your question is still here. Reconnect and ask again.")).toBeVisible();
    await expect(page.getByLabel("Your question")).toHaveValue("Who can apply?");
  });

  test("the service worker never intercepts or caches /api, /console or /sw.js", async ({ page }) => {
    await page.goto("/#/home");
    await waitForControl(page);
    await page.reload();

    // The e2e server answers /api/* with a JSON 404 marker. If the worker had answered, we would not see it.
    const results = await page.evaluate(async () => {
      const out: { url: string; status: number; code: string | null }[] = [];
      for (const [url, init] of [
        ["/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }],
        ["/api/feed", {}],
        ["/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }],
      ] as const) {
        const res = await fetch(url, init);
        let code: string | null = null;
        try {
          code = (await res.json()).code ?? null;
        } catch {
          code = null;
        }
        out.push({ url, status: res.status, code });
      }
      return out;
    });
    for (const r of results) {
      expect(r.status, r.url).toBe(404);
      expect(r.code, r.url).toBe("not_mocked");
    }

    const cached = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const name of await caches.keys()) for (const req of await (await caches.open(name)).keys()) urls.push(new URL(req.url).pathname);
      return urls;
    });
    expect(cached.length).toBeGreaterThan(0);
    expect(cached.filter((p) => /^\/(api|console)(\/|$)/.test(p) || p === "/sw.js")).toEqual([]);
    // Shell and data are what it does cache.
    expect(cached).toContain("/index.html");
  });

  test("the worker script is served no-cache and registered at the root scope", async ({ page, request }) => {
    const res = await request.get("/sw.js");
    expect(res.headers()["cache-control"]).toBe("no-cache");
    await page.goto("/#/home");
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    expect(new URL(scope).pathname).toBe("/");
  });
});

test.describe("8. CSP", () => {
  const toml = parse(readFileSync(new URL("../../netlify.toml", import.meta.url), "utf8")) as { headers: { for: string; values: Record<string, string> }[] };
  const global = toml.headers.find((h) => h.for === "/*")!.values;

  test("every response carries the netlify.toml security headers, so the CSP is enforced here as in production", async ({ page, request }) => {
    for (const path of ["/", "/index.html", "/app/main.js", "/app/app.css", "/data/listings.json", "/manifest.webmanifest", "/sw.js"]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      for (const [name, value] of Object.entries(global)) expect(res.headers()[name.toLowerCase()], `${name} on ${path}`).toBe(value);
    }
    expect((await request.get("/manifest.webmanifest")).headers()["content-type"]).toBe("application/manifest+json");
    expect((await request.get("/app/main.js")).headers()["content-type"]).toMatch(/javascript/);
    expect((await request.get("/app/app.css")).headers()["content-type"]).toMatch(/text\/css/);
    expect((await request.get("/data/listings.json")).headers()["content-type"]).toMatch(/application\/json/);
    expect((await request.get("/icons/icon-192.png")).headers()["content-type"]).toBe("image/png");
    void page;
  });

  test("the policy is strict: no inline script, no inline style, no remote origins", async () => {
    const csp = global["Content-Security-Policy"]!;
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|https?:\/\/|\*/);
  });

  test("the browser really blocks an inline script (a violation event fires)", async ({ page, guard }) => {
    guard.allowConsole(/Executing inline script violates/); // this one is on purpose
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const ran = await page.evaluate(async () => {
      const w = window as unknown as { __csp: string[]; __ran?: boolean };
      const s = document.createElement("script");
      s.textContent = "window.__ran = true";
      document.head.append(s);
      await new Promise((r) => setTimeout(r, 100));
      const violations = [...w.__csp];
      w.__csp = []; // this one is on purpose, so the guard that follows every test stays clean
      return { ran: !!w.__ran, violations };
    });
    expect(ran.ran).toBe(false);
    expect(ran.violations.join(" ")).toMatch(/script-src/);
  });

  test("a third-party request is blocked by connect-src", async ({ page, guard }) => {
    guard.allowConsole(/Connecting to 'https:\/\/example\.com\/' violates|Fetch API cannot load https:\/\/example\.com/); // on purpose
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const out = await page.evaluate(async () => {
      const w = window as unknown as { __csp: string[] };
      const failed = await fetch("https://example.com/").then(() => false, () => true);
      await new Promise((r) => setTimeout(r, 100));
      const violations = [...w.__csp];
      w.__csp = [];
      return { failed, violations };
    });
    expect(out.failed).toBe(true);
    expect(out.violations.join(" ")).toMatch(/connect-src/);
  });
});
