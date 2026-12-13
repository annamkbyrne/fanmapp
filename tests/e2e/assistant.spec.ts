// Journey 4: the assistant on a listing page. /api/assistant is always mocked; real Claude is never called.
import type { Page } from "@playwright/test";
import { test, expect, seed, mockListings, mockAssistant, streamOk, jsonError, stored, KEYS, BROWARD_PROFILE, DEVICE_ID, SAMPLE_IDS } from "./fixtures";

const LISTING = `/#/listing/${SAMPLE_IDS.closing}`;
const input = (page: Page) => page.getByLabel("Your question");
const ask = (page: Page) => page.getByRole("button", { name: /^Ask( another question)?$/ });
const section = (page: Page) => page.getByTestId("assistant");

test.beforeEach(async ({ page }) => {
  await seed(page, { profile: { ...BROWARD_PROFILE, yearsInBusiness: 2, employees: 1 }, deviceId: DEVICE_ID });
  await mockListings(page);
});

test.describe("4a. Answer", () => {
  test("streams the deltas as plain text, announces the remaining count once, and shows the disclaimers", async ({ page }) => {
    await mockAssistant(
      page,
      streamOk([
        ["delta", { text: "Start with the " }],
        ["delta", { text: "official page.\n\n" }],
        ["delta", { text: "<img src=x onerror=alert(1)><b>bold</b> stays literal." }],
        ["done", { remaining: 2 }],
      ]),
    );
    await page.goto(LISTING);

    // Before asking: the quota intro, the static AI note, and no answer region content.
    await expect(page.getByText("You get 3 free questions a month.")).toBeVisible();
    await expect(page.getByText("AI helper. Answers can be wrong.")).toBeVisible();
    await expect(page.getByRole("region", { name: "Answer" })).toBeHidden();

    await input(page).fill("Who can apply?");
    await expect(page.getByText("14 of 500")).toBeVisible();
    await ask(page).click();

    const answer = page.getByTestId("assistant-answer");
    await expect(answer).toContainText("Start with the official page.");
    await expect(answer).toHaveAttribute("aria-busy", "false");
    // The HTML-looking string is text, not markup.
    await expect(answer.locator("p", { hasText: "<img src=x onerror=alert(1)><b>bold</b> stays literal." })).toHaveCount(1);
    await expect(answer.locator("img, b")).toHaveCount(0);
    expect(await answer.locator("p.answer__p").count()).toBe(2);

    // Not a live region: the token stream is never announced.
    await expect(answer).not.toHaveAttribute("aria-live", /.+/);
    expect(await answer.evaluate((el) => !!el.closest("[aria-live], [role=status], [role=alert]"))).toBe(false);

    // One announcement with the remaining count, in the status region.
    await expect(page.locator("#status")).toHaveText("Answer ready. 2 free questions left this month");
    await expect(page.getByText("2 free questions left this month").first()).toBeVisible();

    // The AI disclaimer under the answer, and the official page link.
    await expect(answer.getByText(/This answer is written by AI and can be wrong\. Fanm staff don't review it\./)).toBeVisible();
    await expect(answer.getByText(/not legal, tax or financial advice/)).toBeVisible();
    await expect(answer.getByRole("link", { name: /Open the official page for/ })).toHaveAttribute("rel", /noopener/);

    // Focus returns to Ask, now "Ask another question", and her question is still there.
    await expect(ask(page)).toHaveText("Ask another question");
    await expect(ask(page)).toBeFocused();
    await expect(input(page)).toHaveValue("Who can apply?");
    await expect(input(page)).toBeEditable();
  });

  test("while streaming: aria-busy, Writing an answer, Stop is focused, Ask is aria-disabled; Stop keeps the partial text", async ({ page }) => {
    // A request that never completes stands in for a slow stream.
    await mockAssistant(page, () => new Promise(() => {}));
    await page.goto(LISTING);
    await input(page).fill("What should I prepare?");
    await ask(page).click();

    const answer = page.getByTestId("assistant-answer");
    await expect(answer).toHaveAttribute("aria-busy", "true");
    await expect(answer.getByText("Writing an answer...")).toBeVisible();
    const stop = page.getByRole("button", { name: "Stop" });
    await expect(stop).toBeFocused();
    await expect(ask(page)).toHaveAttribute("aria-disabled", "true");
    await expect(input(page)).toHaveAttribute("readonly", "");

    // Keyboard: Space presses Stop.
    await page.keyboard.press("Space");
    await expect(answer).toHaveAttribute("aria-busy", "false");
    await expect(stop).toBeHidden();
    await expect(page.locator("#status")).toHaveText("Stopped. Here is what was written.");
    await expect(ask(page)).toBeFocused();
    await expect(input(page)).toHaveValue("What should I prepare?");
    await expect(input(page)).toBeEditable();
  });

  test("an empty question is an inline error and moves focus to the question", async ({ page }) => {
    const calls = await mockAssistant(page, streamOk([["done", { remaining: 2 }]]));
    await page.goto(LISTING);
    await ask(page).click();
    await expect(page.getByText("Type a question, then tap Ask.")).toBeVisible();
    await expect(input(page)).toBeFocused();
    await expect(input(page)).toHaveAttribute("aria-invalid", "true");
    expect(calls).toHaveLength(0);
  });

  test("without a profile there is no form, only the way to the questions", async ({ page }) => {
    await page.goto(LISTING);
    await expect(input(page)).toBeVisible();
    await page.evaluate(() => localStorage.clear()); // the seed already ran for this tab, so a reload stays empty
    await page.reload();
    await expect(page.getByText("Answer 3 quick questions so the answer can fit your business.")).toBeVisible();
    await expect(page.getByLabel("Your question")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Answer the questions" }).first()).toHaveAttribute("href", "#/onboarding");
  });
});

test.describe("4b. Errors", () => {
  const askOnce = async (page: Page) => {
    await page.goto(LISTING);
    await input(page).fill("Can I apply this month?");
    await ask(page).click();
  };

  test("quota_exceeded shows the limit state with no payment or upgrade words", async ({ page }) => {
    await mockAssistant(page, jsonError(429, "quota_exceeded", "You've used your 3 free questions this month."));
    await askOnce(page);

    const limit = page.getByRole("heading", { level: 3, name: "You've used your 3 free questions this month" });
    await expect(limit).toBeVisible();
    await expect(limit).toBeFocused();
    await expect(section(page)).toContainText("Your questions come back at the start of next month.");
    // The form is replaced.
    await expect(input(page)).toBeHidden();
    await expect(page.getByRole("button", { name: /^Ask/ })).toBeHidden();
    // Still helpful: the official page and the guides.
    await expect(section(page).getByRole("link", { name: "Resources" })).toHaveAttribute("href", "#/learn");
    await expect(section(page).getByRole("link", { name: "Open the official page" }).first()).toBeVisible();
    // No money words anywhere in the assistant's visible text, and no upgrade or buy controls on the page.
    const visible = await section(page).innerText();
    expect(visible).not.toMatch(/upgrade|subscribe|subscription|payment|purchase|checkout|buy |pricing|price|\$\d|member(ship)?\b|premium|billing/i);
    await expect(page.getByRole("button", { name: /upgrade|subscribe|pay|buy|purchase|join/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /upgrade|subscribe|pay\b|buy|purchase|pricing|join/i })).toHaveCount(0);
    await expect(page.locator("#status")).toHaveText("You've used your 3 free questions this month");
  });

  test("remaining 0 after an answer keeps the answer and shows the limit state", async ({ page }) => {
    await mockAssistant(page, streamOk([["delta", { text: "Here is your last answer." }], ["done", { remaining: 0 }]]));
    await askOnce(page);
    await expect(page.getByTestId("assistant-answer")).toContainText("Here is your last answer.");
    await expect(page.getByRole("heading", { level: 3, name: "You've used your 3 free questions this month" })).toBeFocused();
    await expect(page.getByTestId("assistant-answer").getByText(/written by AI/)).toBeVisible();
    await expect(page.locator("#status")).toHaveText("Answer ready. 0 free questions left this month");
  });

  test("a busy stream error says so, keeps the question, and Ask works again", async ({ page }) => {
    let n = 0;
    await mockAssistant(page, (route, call) => {
      n++;
      void call;
      return n === 1
        ? streamOk([["error", { code: "busy", message: "The assistant is busy." }]])(route)
        : streamOk([["delta", { text: "Second try works." }], ["done", { remaining: 1 }]])(route);
    });
    await askOnce(page);
    await expect(section(page).locator(".field-error")).toHaveText(/The assistant is busy\. Try again in a moment\. If no answer showed, it didn't count\./);
    await expect(page.locator("#status")).toContainText("The assistant is busy.");
    await expect(page.getByTestId("assistant-answer")).toBeHidden();
    await expect(input(page)).toHaveValue("Can I apply this month?");
    await expect(ask(page)).toBeFocused();
    await expect(page.getByRole("button", { name: "Stop" })).toBeHidden();

    await ask(page).click();
    await expect(page.getByTestId("assistant-answer")).toContainText("Second try works.");
    await expect(section(page).locator(".field-error")).toBeHidden();
  });

  test("an error after some text keeps the partial answer and says it stopped early", async ({ page }) => {
    await mockAssistant(page, streamOk([["delta", { text: "You may qualify if " }], ["error", { code: "unavailable", message: "x" }]]));
    await askOnce(page);
    const answer = page.getByTestId("assistant-answer");
    await expect(answer).toContainText("You may qualify if");
    await expect(answer).toContainText("The answer stopped early.");
    await expect(answer).toHaveAttribute("aria-busy", "false");
    await expect(answer.getByText(/This answer is written by AI/)).toBeVisible(); // the disclaimer still sits under partial text
    await expect(ask(page)).toBeFocused();
  });

  test("declined suggests what to ask instead", async ({ page }) => {
    await mockAssistant(page, streamOk([["error", { code: "declined", message: "x" }]]));
    await askOnce(page);
    await expect(section(page).locator(".field-error")).toContainText("The assistant can't help with that. Try asking who can apply, deadlines or what to prepare.");
  });

  test("a 403 forbidden shows a plain message with no code, and keeps her question", async ({ page }) => {
    await mockAssistant(page, jsonError(403, "forbidden", "That request was refused."));
    await askOnce(page);
    await expect(section(page).locator(".field-error")).toHaveText("Something went wrong. Try again.");
    await expect(section(page)).not.toContainText(/forbidden|403/i);
    await expect(input(page)).toHaveValue("Can I apply this month?");
    await expect(ask(page)).toBeFocused();
  });

  test("a 503 'resting for today' shows the app's own words, no code, and never the limit state", async ({ page }) => {
    await mockAssistant(page, jsonError(503, "unavailable", "The assistant is resting for today. Try again tomorrow."));
    await askOnce(page);
    const err = section(page).locator(".field-error");
    await expect(err).toBeVisible();
    await expect(err).toHaveText("The assistant couldn't answer. Try again. If no answer showed, it didn't count.");
    await expect(section(page)).not.toContainText(/503|unavailable_|budget/i);
    await expect(page.getByRole("heading", { level: 3, name: /free questions this month/ })).toBeHidden();
    await expect(input(page)).toHaveValue("Can I apply this month?");
  });

  test("503 not_configured points to the official page", async ({ page }) => {
    await mockAssistant(page, jsonError(503, "not_configured", "x"));
    await askOnce(page);
    await expect(section(page).locator(".field-error")).toHaveText("The assistant isn't available right now. The official page has the details.");
  });

  test("a non-JSON 429 (the host's rate limit page) is treated as rate limited", async ({ page }) => {
    await mockAssistant(page, (route) => route.fulfill({ status: 429, contentType: "text/html", body: "<html><body>Too Many Requests</body></html>" }));
    await askOnce(page);
    await expect(section(page).locator(".field-error")).toHaveText("Too many questions at once. Wait a minute and try again.");
    await expect(page.getByRole("heading", { level: 3, name: /free questions this month/ })).toBeHidden();
    await expect(section(page)).not.toContainText("Too Many Requests");
  });

  test("a JSON rate_limited 429, a bad_request 400 and an unknown_listing 404 each have their own words", async ({ page }) => {
    const cases: [number, string, RegExp][] = [
      [429, "rate_limited", /Too many questions at once/],
      [400, "bad_request", /Your question needs 1 to 500 characters/],
      [404, "unknown_listing", /This listing wasn't found/],
    ];
    let i = 0;
    await mockAssistant(page, (route) => jsonError(cases[i]![0], cases[i]![1], "x")(route));
    await page.goto(LISTING);
    await input(page).fill("One question");
    for (; i < cases.length; i++) {
      await ask(page).click();
      await expect(section(page).locator(".field-error")).toHaveText(cases[i]![2]);
    }
    await expect(section(page).getByRole("link", { name: "Back to Funding" })).toBeVisible();
  });

  test("a dropped connection says she is offline and keeps her question", async ({ page, guard }) => {
    guard.allowConsole(/net::ERR_FAILED/); // the aborted request is on purpose
    await mockAssistant(page, (route) => route.abort("failed"));
    await askOnce(page);
    await expect(section(page).locator(".field-error")).toHaveText("You're offline. Your question is still here. Reconnect and ask again.");
    await expect(input(page)).toHaveValue("Can I apply this month?");
  });

  test("a stream that closes without done or error is an error, not a silent finish", async ({ page }) => {
    await mockAssistant(page, streamOk([["delta", { text: "Half an ans" }]]));
    await askOnce(page);
    await expect(page.getByTestId("assistant-answer")).toContainText("The answer stopped early.");
    await expect(page.getByTestId("assistant-answer")).toHaveAttribute("aria-busy", "false");
  });
});

test.describe("4c. Request", () => {
  test("sends exactly the allowed keys as application/json and nothing about identity", async ({ page }) => {
    const calls = await mockAssistant(page, streamOk([["delta", { text: "ok" }], ["done", { remaining: 2 }]]));
    await page.goto(LISTING);
    await input(page).fill("Who can apply?");
    await ask(page).click();
    await expect(page.getByTestId("assistant-answer")).toContainText("ok");

    expect(calls).toHaveLength(1);
    const call = calls[0]!;
    expect(call.method).toBe("POST");
    expect(call.headers["content-type"]).toMatch(/^application\/json(;|$)/);
    const body = call.body as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(["deviceId", "listingId", "profile", "question"]);
    expect(body["listingId"]).toBe(SAMPLE_IDS.closing);
    expect(body["question"]).toBe("Who can apply?");
    expect(body["deviceId"]).toBe(DEVICE_ID);
    expect(body["deviceId"]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);

    const allowed = ["county", "district", "stage", "forProfit", "needs", "yearsInBusiness", "employees"];
    const profile = body["profile"] as Record<string, unknown>;
    for (const k of Object.keys(profile)) expect(allowed, `unexpected profile key ${k}`).toContain(k);
    expect(profile).toEqual({ county: "broward", stage: "started", forProfit: true, needs: ["money"], yearsInBusiness: 2, employees: 1 });
    expect(JSON.stringify(body)).not.toMatch(/race|ethnic|gender|nationality|"age"|name"?:|email/i);
  });

  test("a hand-edited profile with extra fields never reaches the request", async ({ page }) => {
    // Corrupt storage: an identity-like field and a bad value sit next to the real answers.
    await page.addInitScript((key) => {
      localStorage.setItem(key, JSON.stringify({ county: "broward", stage: "started", forProfit: true, needs: ["money", "bogus"], race: "x", email: "a@b.c", district: 4 }));
    }, KEYS.profile);
    const calls = await mockAssistant(page, streamOk([["done", { remaining: 2 }]]));
    await page.goto(LISTING);
    await input(page).fill("Who can apply?");
    await ask(page).click();
    await expect(page.locator("#status")).toContainText("Answer ready");
    expect((calls[0]!.body as { profile: unknown }).profile).toEqual({ county: "broward", stage: "started", forProfit: true, needs: ["money"] });
  });

  test("the device id is created once and kept", async ({ page }) => {
    await page.goto(LISTING);
    expect(JSON.parse((await stored(page, KEYS.deviceId)) ?? "null")).toBe(DEVICE_ID);
  });
});
