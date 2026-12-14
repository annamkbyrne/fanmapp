// Shared e2e helpers: the CSP and console guard, axe, seeding, sample listings and /api/assistant mocks.
// Nothing here calls real Claude or GitHub. /api/assistant is always mocked with page.route().
import { test as base, expect } from "@playwright/test";
import type { Page, Route } from "@playwright/test";
import type { AxeResults } from "axe-core";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";

export { expect };

// ---- storage keys (src/shared/types.ts) ----
export const KEYS = {
  profile: "fanm.profile.v1",
  shortlist: "fanm.shortlist.v1",
  deviceId: "fanm.deviceId.v1",
  installDismissedAt: "fanm.installDismissedAt.v1",
} as const;

export type SeedProfile = {
  county: "miami-dade" | "broward" | "palm-beach";
  district?: number;
  stage: "idea" | "started" | "growing";
  forProfit: boolean;
  needs: ("money" | "people" | "skills")[];
  yearsInBusiness?: number;
  employees?: number;
};
export type SeedShortlistItem = { listingId: string; stage: string; updatedAt: string };

export const BROWARD_PROFILE: SeedProfile = { county: "broward", stage: "started", forProfit: true, needs: ["money"] };
export const DEVICE_ID = "3f2b8c1e-7a4d-4e6f-9b1a-0c5d2e8f7a61";

// ---- the guard: zero CSP violations and zero console errors in every test ----
type Guard = { allowConsole: (re: RegExp) => void; cspViolations: () => Promise<string[]>; consoleErrors: () => string[] };
type Fixtures = { guard: Guard; axe: () => Promise<AxeResults> };

// Browsers log a "Failed to load resource" console error for any 4xx or 5xx, including the error
// responses we mock on purpose. Those are expected for /api/assistant only. Everything else counts.
const EXPECTED_API_NOISE = /Failed to load resource: the server responded with a status of (4|5)\d\d/;

export const test = base.extend<Fixtures>({
  guard: [
    async ({ page }, use) => {
      const errors: string[] = [];
      const allow: RegExp[] = [];
      await page.addInitScript(() => {
        const w = window as unknown as { __csp: string[] };
        w.__csp = [];
        document.addEventListener("securitypolicyviolation", (e) => {
          w.__csp.push(`${e.violatedDirective} blocked ${e.blockedURI || "inline"} (${e.effectiveDirective})`);
        });
      });
      page.on("console", (msg) => {
        if (msg.type() !== "error") return;
        const text = msg.text();
        const url = msg.location().url;
        if (EXPECTED_API_NOISE.test(text) && url.includes("/api/assistant")) return;
        if (allow.some((re) => re.test(`${text} (${url})`))) return;
        errors.push(`${text} (${url})`);
      });
      page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
      const cspViolations = async () => {
        try {
          return await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []);
        } catch {
          return []; // page closed or navigating
        }
      };
      await use({ allowConsole: (re) => allow.push(re), cspViolations, consoleErrors: () => errors });
      expect(await cspViolations(), "CSP violations (securitypolicyviolation events)").toEqual([]);
      expect(errors, "console errors and page errors").toEqual([]);
    },
    { auto: true },
  ],
  // axe with FANM's tags. It waits for CSS animations to finish first, because a half-faded view
  // gives axe wrong colours (a false color-contrast report), not a real problem.
  axe: async ({ page }, use) => {
    await use(async () => {
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      return new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"] }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    });
  },
});

// ---- seeding (runs once per tab, so a reload or a later navigation keeps what the app wrote) ----
export async function seed(page: Page, data: { profile?: SeedProfile | null; shortlist?: SeedShortlistItem[]; deviceId?: string }): Promise<void> {
  await page.addInitScript(
    ([keys, d]) => {
      if (sessionStorage.getItem("e2e.seeded")) return;
      sessionStorage.setItem("e2e.seeded", "1");
      if (d.profile) localStorage.setItem(keys.profile, JSON.stringify(d.profile));
      if (d.shortlist) localStorage.setItem(keys.shortlist, JSON.stringify(d.shortlist));
      if (d.deviceId) localStorage.setItem(keys.deviceId, JSON.stringify(d.deviceId));
    },
    [KEYS, data] as const,
  );
}

export const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);

// ---- sample listings (synthetic, labeled "(Sample)") with dates relative to today, local time ----
function isoLocal(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const base_ = {
  provider: "Sample Funder (Sample)",
  summary: "A made-up listing used only by the automated tests.",
  stages: ["idea", "started", "growing"],
  forProfitOnly: false,
  applicationFee: 0,
  sourceUrl: "https://example.org/official-page",
  lastCheckedAt: "2026-12-13",
  verified: false,
  needs: ["money"],
};

export function sampleListings() {
  return [
    { ...base_, id: "sample-grant-closing", name: "Sample Closing Grant (Sample)", kind: "grant", amount: { text: "Up to $5,000 (Sample)" }, counties: ["broward"], deadline: isoLocal(3) },
    { ...base_, id: "sample-loan-check", name: "Sample Years Loan (Sample)", kind: "loan", amount: { text: "Up to $20,000 (Sample)" }, counties: ["broward"], deadline: "rolling", minYearsInBusiness: 2 },
    { ...base_, id: "sample-contest", name: "Sample Pitch Contest (Sample)", kind: "competition", amount: { text: "Prize varies (Sample)" }, counties: ["broward", "palm-beach"], deadline: isoLocal(30) },
    { ...base_, id: "sample-program", name: "Sample Coaching Program (Sample)", kind: "program", amount: { text: "No money awarded (Sample)" }, counties: ["broward"], deadline: "rolling" },
  ];
}
export const SAMPLE_IDS = { closing: "sample-grant-closing", loanCheck: "sample-loan-check" };

export async function mockListings(page: Page, listings: unknown[] = sampleListings()): Promise<void> {
  await page.route("**/data/listings.json", (route) => route.fulfill({ json: listings }));
}

export function realListings(): { id: string; name: string; counties: string[] }[] {
  return JSON.parse(readFileSync(new URL("../../public/data/listings.json", import.meta.url), "utf8"));
}

// ---- /api/assistant mocks ----
export type SSEFrame = [event: "delta" | "done" | "error", data: unknown];
export const sse = (frames: SSEFrame[]) => frames.map(([e, d]) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`).join("");

export type AssistantCall = { headers: Record<string, string>; body: unknown; method: string };

/** Fulfills every /api/assistant call with `respond` and records what the app sent. */
export async function mockAssistant(page: Page, respond: (route: Route, call: AssistantCall) => Promise<void> | void): Promise<AssistantCall[]> {
  const calls: AssistantCall[] = [];
  await page.route("**/api/assistant", async (route) => {
    const req = route.request();
    let body: unknown = null;
    try {
      body = req.postDataJSON();
    } catch {
      body = req.postData();
    }
    const call = { headers: req.headers(), body, method: req.method() };
    calls.push(call);
    await respond(route, call);
  });
  return calls;
}

export const streamOk = (frames: SSEFrame[]) => (route: Route) =>
  route.fulfill({ status: 200, headers: { "content-type": "text/event-stream", "cache-control": "no-store" }, body: sse(frames) });

export const jsonError = (status: number, code: string, message: string) => (route: Route) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify({ code, message }) });

/** The routes in the tab bar. */
export const TABS = ["home", "funding", "learn", "agents", "me"] as const;

export async function waitForApp(page: Page): Promise<void> {
  await expect(page.locator("main h1")).toBeVisible();
}

// ---- accounts (/api/auth/*) ----
export type AuthMe = { configured: boolean; signedIn: boolean; user?: { email: string | null; name: string | null } };
export const SIGNED_OUT: AuthMe = { configured: true, signedIn: false };
export const SIGNED_IN: AuthMe = { configured: true, signedIn: true, user: { email: "founder@example.com", name: "Sample Founder" } };

/** Accounts are off by default (tests/e2e/server.mjs). This answers /api/auth/me, and stops the Google redirect so tests never leave the app. Returns the sign-in URLs she was sent to. */
export async function mockAuth(page: Page, me: AuthMe): Promise<{ signIns: string[]; logouts: number }> {
  const seen = { signIns: [] as string[], logouts: 0 };
  let current = me;
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: current, headers: { "cache-control": "no-store" } }));
  await page.route("**/api/auth/google**", (route) => {
    seen.signIns.push(route.request().url());
    return route.fulfill({ status: 200, contentType: "text/plain", body: "google sign-in (mocked)" });
  });
  await page.route("**/api/auth/logout", (route) => {
    seen.logouts++;
    current = SIGNED_OUT;
    return route.fulfill({ json: { signedIn: false } });
  });
  return seen;
}
