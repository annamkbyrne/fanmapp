// Journeys 1, 2, 3, 5 and 6. Every test also runs the CSP and console guard from fixtures.ts.
import { test, expect, seed, mockListings, stored, KEYS, BROWARD_PROFILE, DEVICE_ID, SAMPLE_IDS, sampleListings, realListings } from "./fixtures";

const h1 = (page: import("@playwright/test").Page) => page.getByRole("heading", { level: 1 });

test.describe("1. First visit and onboarding", () => {
  test("a first visit lands on the welcome screen; Get funded starts onboarding", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/#\/welcome$/);
    await expect(h1(page)).toHaveText("FANM The Collective");
    await expect(page).toHaveTitle(/^Welcome · The FANM Collective/);
    await expect(page.getByText("Get funding-ready.")).toBeVisible();
    await expect(page.getByText("Free to start · No credit card")).toBeVisible();
    await expect(page.locator("#tabbar")).toBeHidden();
    // Everything fits on one phone screen: the button is visible without scrolling.
    await expect(page.getByTestId("welcome-start")).toBeInViewport();
    // First load does not steal focus: the skip link is the first Tab stop.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
    // The welcome screen has one way forward: no "Just looking?" link.
    await expect(page.getByTestId("welcome-browse")).toHaveCount(0);
    await page.getByRole("link", { name: "Get funded" }).click();
    await expect(page).toHaveURL(/#\/onboarding$/);
    await expect(h1(page)).toHaveText("Where is your business?");
    // Back on the first step returns to the welcome screen.
    await page.getByRole("link", { name: "Back" }).click();
    await expect(page).toHaveURL(/#\/welcome$/);
  });

  test("onboarding: Miami-Dade walks through the district step, skip and back, then the plan screen", async ({ page }) => {
    await page.goto("/#/onboarding");
    await expect(h1(page)).toHaveText("Where is your business?");
    await expect(page.locator("#tabbar")).toBeHidden(); // no tab bar during onboarding
    await expect(page.getByText("Saved on this phone, not on our servers")).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "Step 1 of 3" })).toBeVisible();

    // Continue with nothing picked: an error in words, focus on the first option.
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Pick a county to continue.")).toBeVisible();
    await expect(page.getByRole("radio", { name: "Miami-Dade" })).toBeFocused();

    await page.getByRole("radio", { name: "Miami-Dade" }).check();
    await page.getByRole("button", { name: "Continue" }).click();

    // District step exists only for Miami-Dade, and the count of steps becomes 4.
    await expect(h1(page)).toHaveText("Which commission district?");
    await expect(h1(page)).toBeFocused();
    await expect(page.getByRole("progressbar", { name: "Step 2 of 4" })).toBeVisible();
    await expect(page.getByText("Saved on this phone, not on our servers")).toBeVisible();
    const lookup = page.getByRole("link", { name: /Find my district/ });
    await expect(lookup).toHaveAttribute("target", "_blank");
    await expect(lookup).toHaveAttribute("rel", /noopener/);

    // Continue without choosing: the error offers "I'm not sure".
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(/Pick a district, or choose/)).toBeVisible();

    // Back keeps her county answer.
    await page.getByRole("button", { name: "Back" }).click();
    await expect(h1(page)).toHaveText("Where is your business?");
    await expect(page.getByRole("radio", { name: "Miami-Dade" })).toBeChecked();
    await page.getByRole("button", { name: "Continue" }).click();

    // Skip the district.
    await page.getByRole("button", { name: "I'm not sure" }).click();
    await expect(h1(page)).toHaveText("Tell us about your business");
    await expect(page.getByRole("progressbar", { name: "Step 3 of 4" })).toBeVisible();

    // Stage is required. For-profit defaults to Yes, and No shows a plain note.
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Pick a stage to continue.")).toBeVisible();
    await expect(page.getByRole("radio", { name: /^Yes/ })).toBeChecked();
    await page.getByRole("radio", { name: /^No/ }).check();
    await expect(page.getByText("Most listings are for for-profit businesses. You can still look.")).toBeVisible();
    await page.getByRole("radio", { name: /^Yes/ }).check();
    await page.getByRole("radio", { name: /Started/ }).check();
    await page.getByRole("button", { name: "Continue" }).click();

    // Needs: choose any or none. Money only here.
    await expect(h1(page)).toHaveText("What do you need most right now?");
    await expect(page.getByRole("progressbar", { name: "Step 4 of 4" })).toBeVisible();
    await page.getByRole("checkbox", { name: /Money/ }).check();
    await page.getByRole("button", { name: "See my plan" }).click();

    // The plan screen suggests Member for a started business; Start free goes on to Home.
    await expect(page).toHaveURL(/#\/plan$/);
    await expect(h1(page)).toHaveText("Here's your plan.");
    await expect(h1(page)).toBeFocused();
    await expect(page.locator("#tabbar")).toBeHidden();
    await expect(page.getByTestId("plan-card")).toHaveAttribute("data-plan", "member");
    await expect(page.getByTestId("plan-reserve")).toHaveAttribute("href", "https://fanmco.netlify.app/#join");
    await expect(page.getByTestId("plan-reserve")).toHaveAttribute("target", "_blank");
    await expect(page.getByText("No plan can promise funding.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Start free" }).click();

    // Home shows matches for Miami-Dade, and the profile has no district because she skipped it.
    await expect(page).toHaveURL(/#\/home$/);
    await expect(h1(page)).toHaveText("This week");
    await expect(h1(page)).toBeFocused();
    await expect(page.getByRole("heading", { level: 2, name: "Top matches for you" })).toBeVisible();
    const cards = page.getByTestId("match-card");
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThanOrEqual(1);
    expect(await cards.count()).toBeLessThanOrEqual(3);
    const profile = JSON.parse((await stored(page, KEYS.profile)) ?? "null");
    expect(profile).toEqual({ county: "miami-dade", stage: "started", forProfit: true, needs: ["money"] });

    // A reload keeps the profile: no onboarding, same matches.
    await page.reload();
    await expect(page).toHaveURL(/#\/home$/);
    await expect(h1(page)).toHaveText("This week");
    await expect(cards.first()).toBeVisible();
    expect(JSON.parse((await stored(page, KEYS.profile)) ?? "null")).toEqual(profile);
    // And onboarding is never asked again.
    await page.goto("/#/onboarding");
    await expect(page).toHaveURL(/#\/home$/);
  });

  test("Miami-Dade with a district stores it; a non-Miami-Dade county has 3 steps and drops a stale district", async ({ page }) => {
    await page.goto("/#/onboarding");
    await page.getByRole("radio", { name: "Miami-Dade" }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel("District", { exact: true }).selectOption("5");
    await page.getByRole("button", { name: "Continue" }).click();
    // Go back twice and switch county: the district answer is discarded.
    await page.getByRole("button", { name: "Back" }).click();
    await page.getByRole("button", { name: "Back" }).click();
    await page.getByRole("radio", { name: "Broward" }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("progressbar", { name: "Step 2 of 3" })).toBeVisible();
    await page.getByRole("radio", { name: /Growing/ }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "See my plan" }).click(); // needs: none is allowed
    await expect(page).toHaveURL(/#\/plan$/);
    await expect(page.getByTestId("plan-card")).toHaveAttribute("data-plan", "founding"); // growing -> Founding
    await expect(page.getByTestId("plan-card")).toContainText("as long as you've done your checklist steps");
    await page.getByRole("button", { name: "Start free" }).click();
    await expect(page).toHaveURL(/#\/home$/);
    expect(JSON.parse((await stored(page, KEYS.profile)) ?? "null")).toEqual({ county: "broward", stage: "growing", forProfit: true, needs: [] });
    expect(realListings().some((l) => l.counties.includes("broward"))).toBe(true);
    await expect(page.getByTestId("match-card").first()).toBeVisible();
  });

  test("the 'Not in South Florida?' disclosure keeps focus and offers guides", async ({ page }) => {
    await page.goto("/#/onboarding");
    const toggle = page.getByRole("button", { name: "Not in South Florida?" });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toBeFocused();
    await expect(page.getByRole("link", { name: "Browse guides" })).toBeVisible();
  });
});

test.describe("2. Funding: badges, filters, empty states", () => {
  test.beforeEach(async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE });
    await mockListings(page);
  });

  test("shows both fit badges, sorted by the closest deadline, and filters work", async ({ page }) => {
    await page.goto("/#/funding");
    await expect(h1(page)).toHaveText("Funding");
    const cards = page.getByTestId("match-card");
    await expect(cards).toHaveCount(4);
    await expect(page.getByRole("status").filter({ hasText: "4 listings" })).toBeVisible();
    await expect(page.getByText("Looks like a fit").first()).toBeVisible();
    await expect(page.getByText("Check the details").first()).toBeVisible();
    // Closest deadline first. The one that closes in 3 days says so in words.
    await expect(cards.first()).toContainText("Sample Closing Grant (Sample)");
    await expect(cards.first()).toContainText("Closes in 3 days");
    await expect(cards.first()).toContainText("Looks like a fit");
    await expect(cards.filter({ hasText: "Sample Years Loan (Sample)" })).toContainText("Check the details");

    const filter = page.getByRole("button", { name: "Filter", exact: true });
    await filter.click();
    const sheet = page.getByRole("dialog", { name: "Filter funding" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("radio", { name: "Check the details" }).check();
    await sheet.getByRole("button", { name: "Done" }).click();
    await expect(sheet).toBeHidden();
    await expect(cards).toHaveCount(1);
    await expect(page.getByRole("status").filter({ hasText: "1 listing" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Filter, 1 on" })).toBeFocused(); // focus returns to the opener

    // Kind filter on top: grants only, with "Check the details" gives nothing, so the filtered empty state shows.
    await page.getByRole("button", { name: "Filter, 1 on" }).click();
    await sheet.getByRole("checkbox", { name: "Grant" }).check();
    await sheet.getByRole("button", { name: "Done" }).click();
    await expect(page.getByText("No listings with these filters")).toBeVisible();
    await expect(cards).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Filter, 2 on" })).toBeVisible();

    // Clear filters brings everything back.
    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await expect(cards).toHaveCount(4);
    await expect(page.getByRole("button", { name: "Filter", exact: true })).toBeVisible();

    // "Closing in the next 7 days" keeps only the grant that closes in 3 days.
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    await sheet.getByRole("checkbox", { name: "Closing in the next 7 days" }).check();
    await sheet.getByRole("button", { name: "Done" }).click();
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Sample Closing Grant (Sample)");

    // Filters reset when she leaves Funding.
    await page.getByTestId("tab-home").click();
    await expect(h1(page)).toHaveText("This week");
    await page.getByTestId("topbar-funded").click();
    await page.getByTestId("switch-funding").click();
    await expect(cards).toHaveCount(4);
  });

  test("Cancel on a changed filter asks before discarding, with Keep editing focused", async ({ page }) => {
    await page.goto("/#/funding");
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    const sheet = page.getByRole("dialog", { name: "Filter funding" });
    await sheet.getByRole("checkbox", { name: "Closing in the next 7 days" }).check();
    await sheet.getByRole("button", { name: "Cancel" }).click();
    await expect(sheet.getByText("Discard changes?")).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Keep editing" })).toBeFocused();
    await sheet.getByRole("button", { name: "Discard" }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByTestId("match-card")).toHaveCount(4);
  });

  test("shows an honest empty state when nothing matches, with no promise", async ({ page }) => {
    // Every sample listing is moved to Miami-Dade, so a Broward profile has no matches.
    const only = sampleListings().map((l) => ({ ...l, counties: ["miami-dade"] }));
    await page.unroute("**/data/listings.json");
    await mockListings(page, only);
    await page.goto("/#/funding");
    await expect(page.getByText("Nothing open right now")).toBeVisible();
    await expect(page.getByText("No open listings match your answers. We add listings as we find them.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Change my answers" })).toBeVisible();
    await expect(page.getByTestId("match-card")).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(/guarantee|will get|you will receive/i);
  });

  test("a listings failure shows a retry that works", async ({ page, guard }) => {
    guard.allowConsole(/listings\.json/); // the failure is on purpose
    await page.unroute("**/data/listings.json");
    let fail = true;
    await page.route("**/data/listings.json", (route) => (fail ? route.fulfill({ status: 500, body: "nope" }) : route.fulfill({ json: sampleListings() })));
    await page.goto("/#/funding");
    await expect(page.getByText("Matches didn't load")).toBeVisible();
    fail = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByTestId("match-card")).toHaveCount(4);
  });
});

test.describe("3. Listing detail and shortlist", () => {
  test.beforeEach(async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE, deviceId: DEVICE_ID });
    await mockListings(page);
  });

  test("shows the unverified note, a safe source link, saves and changes the stage", async ({ page }) => {
    await page.goto("/#/funding");
    await page.getByRole("link", { name: /Sample Closing Grant \(Sample\)/ }).click();
    await expect(page).toHaveURL(new RegExp(`#/listing/${SAMPLE_IDS.closing}$`));
    await expect(h1(page)).toHaveText("Sample Closing Grant (Sample)");
    await expect(h1(page)).toBeFocused();
    await expect(page.getByRole("link", { name: "Back to Funding" })).toBeVisible();
    // Funding has no tab now (Plans took its place), so no tab is marked on a listing opened from Funding.
    await expect(page.locator("#tabbar [aria-current=page]")).toHaveCount(0);

    await expect(page.getByText("Not yet verified by Fanm staff.")).toBeVisible();
    await expect(page.getByText("You should never have to pay to apply.")).toBeVisible();
    await expect(page.getByText("Looks like a fit").first()).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Why you're seeing this" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "The facts" })).toBeVisible();

    const source = page.getByRole("link", { name: /Open the official page for Sample Closing Grant/ }).first();
    await expect(source).toHaveAttribute("href", "https://example.org/official-page");
    await expect(source).toHaveAttribute("target", "_blank");
    await expect(source).toHaveAttribute("rel", /noopener/);
    // Every link that opens a new tab on this page is noopener.
    for (const a of await page.locator("main a[target=_blank]").all()) await expect(a).toHaveAttribute("rel", /noopener/);

    // Save adds to the shortlist, and focus moves to the stage select because the button went away.
    await page.getByRole("button", { name: "Save to shortlist" }).click();
    const stage = page.getByLabel("Stage", { exact: true });
    await expect(stage).toBeFocused();
    await expect(stage).toHaveValue("saved");
    await expect(page.locator("#status")).toHaveText("Saved to your shortlist");
    let list = JSON.parse((await stored(page, KEYS.shortlist)) ?? "[]");
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ listingId: SAMPLE_IDS.closing, stage: "saved" });

    // The stage picker changes the stage at once, with no change of context.
    await stage.selectOption("applying");
    await expect(page.locator("#status")).toHaveText("Moved to Applying");
    await expect(page).toHaveURL(new RegExp(`#/listing/${SAMPLE_IDS.closing}$`));
    list = JSON.parse((await stored(page, KEYS.shortlist)) ?? "[]");
    expect(list[0].stage).toBe("applying");

    // It shows in Me, in the same stage. Reload keeps it.
    await page.reload();
    await expect(page.getByLabel("Stage", { exact: true })).toHaveValue("applying");
    await page.getByTestId("tab-me").click();
    await expect(page.getByRole("listitem").filter({ hasText: "Sample Closing Grant (Sample)" })).toBeVisible();
    await expect(page.getByLabel("Stage for Sample Closing Grant (Sample)")).toHaveValue("applying");
  });

  test("Remove offers Undo and a missing listing is handled kindly", async ({ page }) => {
    await page.goto(`/#/listing/${SAMPLE_IDS.closing}`);
    await page.getByRole("button", { name: "Save to shortlist" }).click();
    await page.getByRole("button", { name: "Remove from shortlist" }).click();
    await expect(page.getByRole("button", { name: "Save to shortlist" })).toBeFocused();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByLabel("Stage", { exact: true })).toHaveValue("saved");

    await page.goto("/#/listing/does-not-exist");
    await expect(h1(page)).toHaveText("This listing isn't here");
    await expect(page.getByRole("link", { name: "Back to Funding" }).last()).toBeVisible();
  });
});

test.describe("3b. Listing without a profile", () => {
  test("the listing still opens and saves, and offers the questions instead of a fit badge", async ({ page }) => {
    await mockListings(page);
    await page.goto(`/#/listing/${SAMPLE_IDS.closing}`);
    await expect(h1(page)).toHaveText("Sample Closing Grant (Sample)");
    await expect(page.getByText("Answer 3 quick questions to see if this looks like a fit.")).toBeVisible();
    await expect(page.getByText("Looks like a fit", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Not yet verified by Fanm staff.")).toBeVisible();
    await page.getByRole("button", { name: "Save to shortlist" }).click();
    await expect(page.getByLabel("Stage", { exact: true })).toHaveValue("saved");
  });
});

test.describe("5. Me: edit profile, reorder, delete my data", () => {
  const names = ["Sample Closing Grant (Sample)", "Sample Years Loan (Sample)", "Sample Pitch Contest (Sample)"];
  const shortlist = [
    { listingId: "sample-grant-closing", stage: "saved", updatedAt: "2026-12-01T00:00:00.000Z" },
    { listingId: "sample-loan-check", stage: "applying", updatedAt: "2026-12-02T00:00:00.000Z" },
    { listingId: "sample-contest", stage: "saved", updatedAt: "2026-12-03T00:00:00.000Z" },
  ];
  test.beforeEach(async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE, shortlist, deviceId: DEVICE_ID });
    await mockListings(page);
  });

  const order = async (page: import("@playwright/test").Page) =>
    (JSON.parse((await stored(page, KEYS.shortlist)) ?? "[]") as { listingId: string }[]).map((i) => i.listingId);

  test("edit profile saves, validates numbers in words, and asks before discarding", async ({ page }) => {
    await page.goto("/#/me");
    await expect(h1(page)).toHaveText("Me");
    const edit = page.getByRole("button", { name: "Edit my answers" });
    await edit.click();
    const sheet = page.getByRole("dialog", { name: "Edit my answers" });
    await expect(sheet.getByLabel("County")).toHaveValue("broward"); // prefilled: no re-asking
    await expect(sheet.getByRole("radio", { name: /Started/ })).toBeChecked();

    await sheet.getByRole("radio", { name: /Growing/ }).check();
    await sheet.getByLabel("Years in business (optional)").fill("150");
    await sheet.getByRole("button", { name: "Save" }).click();
    await expect(sheet.locator(".field-error:not([hidden])")).toHaveText("Enter a whole number from 0 to 100.");
    await expect(sheet.getByLabel("Years in business (optional)")).toBeFocused();
    await expect(sheet.getByLabel("Years in business (optional)")).toHaveAttribute("aria-invalid", "true");

    await sheet.getByLabel("Years in business (optional)").fill("3");
    await sheet.getByLabel("Employees (optional)").fill("2");
    await sheet.getByRole("button", { name: "Save" }).click();
    await expect(sheet).toBeHidden();
    await expect(edit).toBeFocused();
    await expect(page.locator("#status")).toHaveText("Saved on this phone");
    const profile = JSON.parse((await stored(page, KEYS.profile)) ?? "null");
    expect(profile).toEqual({ county: "broward", stage: "growing", forProfit: true, needs: ["money"], yearsInBusiness: 3, employees: 2 });
    await expect(page.locator("dl").first()).toContainText("Growing");

    // Changing county to Miami-Dade shows a district select; cancel after a change asks first.
    await edit.click();
    await sheet.getByLabel("County").selectOption("miami-dade");
    await expect(sheet.getByLabel("District")).toBeVisible();
    await sheet.getByRole("button", { name: "Cancel" }).click();
    await expect(sheet.getByRole("button", { name: "Keep editing" })).toBeFocused();
    await sheet.getByRole("button", { name: "Discard" }).click();
    expect(JSON.parse((await stored(page, KEYS.profile)) ?? "null").county).toBe("broward");
  });

  test("Move up and Move down reorder the shortlist and keep keyboard focus", async ({ page }) => {
    await page.goto("/#/me");
    const items = page.getByTestId("shortlist-item");
    await expect(items).toHaveCount(3);
    await expect(items.nth(0)).toContainText(names[0]!);

    // The first Move up and the last Move down are aria-disabled but still in the tab order.
    await expect(page.getByRole("button", { name: `Move ${names[0]} up` })).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByRole("button", { name: `Move ${names[2]} down` })).toHaveAttribute("aria-disabled", "true");
    await page.getByRole("button", { name: `Move ${names[0]} up` }).click({ force: true }); // force: Playwright won't click aria-disabled
    expect(await order(page)).toEqual(["sample-grant-closing", "sample-loan-check", "sample-contest"]); // a press on a disabled one does nothing

    // Keyboard: focus the button and press Enter. Focus stays on the same button after the re-render.
    const down = page.getByRole("button", { name: `Move ${names[0]} down` });
    await down.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: `Move ${names[0]} down` })).toBeFocused();
    expect(await order(page)).toEqual(["sample-loan-check", "sample-grant-closing", "sample-contest"]);
    await expect(page.locator("#status")).toHaveText(`${names[0]} moved to position 2 of 3`);

    // Now it reaches the end: Move down is disabled, so focus goes to the other Move button of the same item.
    await page.keyboard.press("Enter");
    expect(await order(page)).toEqual(["sample-loan-check", "sample-contest", "sample-grant-closing"]);
    await expect(page.getByRole("button", { name: `Move ${names[0]} up` })).toBeFocused();
    await expect(page.getByRole("button", { name: `Move ${names[0]} down` })).toHaveAttribute("aria-disabled", "true");

    // Move up again with Space.
    await page.keyboard.press("Space");
    await expect(page.getByRole("button", { name: `Move ${names[0]} up` })).toBeFocused();
    expect(await order(page)).toEqual(["sample-loan-check", "sample-grant-closing", "sample-contest"]);

    // The order survives a reload.
    await page.reload();
    await expect(page.getByTestId("shortlist-item").nth(0)).toContainText(names[1]!);
  });

  test("stage changes, Remove and Undo on the shortlist", async ({ page }) => {
    await page.goto("/#/me");
    await page.getByLabel(`Stage for ${names[0]}`).selectOption("submitted");
    await expect(page.locator("#status")).toHaveText(`${names[0]} moved to Submitted`);
    expect(JSON.parse((await stored(page, KEYS.shortlist)) ?? "[]")[0].stage).toBe("submitted");

    await page.getByRole("button", { name: `Remove ${names[0]}` }).click();
    await expect(page.getByTestId("shortlist-item")).toHaveCount(2);
    await expect(page.getByRole("link", { name: names[1]! })).toBeFocused(); // focus goes to the next item's name
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByTestId("shortlist-item")).toHaveCount(3);
    await expect(page.getByRole("link", { name: names[0]! })).toBeFocused();
    expect(await order(page)).toEqual(["sample-grant-closing", "sample-loan-check", "sample-contest"]);
  });

  test("Delete my data: Cancel is the default, Delete clears the profile and shortlist but keeps the device id", async ({ page }) => {
    await page.goto("/#/me");
    const del = page.getByRole("button", { name: "Delete my data on this phone" });
    await del.click();
    const dialog = page.getByRole("dialog", { name: "Delete your data on this phone?" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await expect(dialog).toContainText("deleting your data won't reset the count");

    // Cancel (and Escape) change nothing and return focus to the Delete button.
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(del).toBeFocused();
    expect(await stored(page, KEYS.profile)).not.toBeNull();
    await del.click();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    expect(await stored(page, KEYS.profile)).not.toBeNull();

    // Delete for real.
    await del.click();
    await dialog.getByRole("button", { name: "Delete my data" }).click();
    await expect(page).toHaveURL(/#\/welcome$/);
    await expect(h1(page)).toHaveText("FANM The Collective");
    await expect(h1(page)).toBeFocused();
    await expect(page.locator("#status")).toHaveText("Your data was deleted from this phone.");
    expect(await stored(page, KEYS.profile)).toBeNull();
    expect(await stored(page, KEYS.shortlist)).toBeNull();
    expect(await stored(page, KEYS.installDismissedAt)).toBeNull();
    expect(JSON.parse((await stored(page, KEYS.deviceId)) ?? "null")).toBe(DEVICE_ID); // the monthly count can't be reset
  });

  test("Me shows its sections in a fixed order, with the iPhone-or-fallback install help and the help link", async ({ page }) => {
    await page.goto("/#/me");
    await expect(page.locator("main h2")).toHaveText(["My profile", "Your plan", "My shortlist", "Add Fanm to your home screen", "Get help", "Your data"]);
    await page.getByRole("button", { name: /What does "Looks like a fit" mean\?/ }).click();
    await expect(page.getByText(/It is not a promise of funding/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Read the scam checklist" })).toHaveAttribute("href", "#/learn/spot-funding-scams");
  });

  test("the footer Get help link goes to the Get help heading from any screen", async ({ page }) => {
    await page.goto("/#/learn");
    await page.getByRole("link", { name: "Get help" }).click();
    await expect(page).toHaveURL(/#\/me$/);
    await expect(page.getByRole("heading", { level: 2, name: "Get help" })).toBeFocused();
  });
});

test.describe("6. Learn (route #/learn)", () => {
  test("lists the guides and opens one with 'Do this this week' and the disclaimer", async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE });
    await page.goto("/#/learn");
    await expect(h1(page)).toHaveText("Learn");
    await expect(page.getByTestId("tab-learn")).toHaveAttribute("aria-current", "page");
    const rows = page.getByRole("list", { name: "Learn" }).getByRole("listitem");
    await expect(rows).toHaveCount(19);
    await expect(page.getByRole("heading", { level: 2, name: "How to spot a funding scam" })).toBeVisible();

    await page.getByRole("link", { name: /Get your documents ready/ }).click();
    await expect(page).toHaveURL(/#\/learn\/get-your-documents-ready$/);
    await expect(h1(page)).toHaveText("Get your documents ready");
    await expect(h1(page)).toBeFocused();
    await expect(page.getByTestId("tab-learn")).toHaveAttribute("aria-current", "page");
    const callout = page.locator(".callout");
    await expect(callout).toContainText("Do this this week");
    await expect(page.locator(".disclaimer")).toHaveText("General information, not legal or tax advice.");
    // Headings inside the guide body start at h2, and any external link is safe.
    await expect(page.locator("main h1")).toHaveCount(1);
    for (const a of await page.locator("main a[target=_blank]").all()) await expect(a).toHaveAttribute("rel", /noopener/);

    // Back returns to the list with focus on the row that opened the guide.
    await page.getByRole("link", { name: "Back to Learn" }).click();
    await expect(page).toHaveURL(/#\/learn$/);
    await expect(page.getByRole("link", { name: /Get your documents ready/ })).toBeFocused();
  });

  test("every guide has 'Do this this week' and the disclaimer", async ({ page }) => {
    await page.goto("/#/learn");
    // The list fills in after guides.json loads, so wait for it (a one-shot read can see the skeleton).
    const cards = page.locator("main ul a[href^='#/learn/']");
    await expect(cards).toHaveCount(19);
    const guides = await cards.evaluateAll((as) =>
      as.map((a) => ({ href: a.getAttribute("href")!, title: a.querySelector(".article-card__title")!.textContent!.trim() })),
    );
    for (const { href, title } of guides) {
      // Guide-to-guide is a hash-only navigation: wait for THIS guide's heading so the checks
      // below can't pass on the previous guide's content.
      await page.goto(`/${href}`);
      await expect(h1(page), href).toHaveText(title);
      const article = page.locator("main article.guide");
      await expect(article.locator(".callout"), href).toContainText("Do this this week");
      await expect(article.locator(".disclaimer"), href).toBeVisible();
    }
  });

  test("an unknown guide says so and links back", async ({ page }) => {
    await page.goto("/#/learn/not-a-guide");
    await expect(h1(page)).toHaveText("This article isn't here");
    await expect(page.getByRole("link", { name: "Back to Learn" }).last()).toBeVisible();
  });

  test("topic chips filter the articles and keep the filter after Back", async ({ page }) => {
    await page.goto("/#/learn");
    const all = page.getByRole("button", { name: "All", exact: true });
    await expect(all).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("19 articles")).toBeVisible();
    const chip = page.getByRole("button", { name: "Copyright & brand" });
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expect(all).toHaveAttribute("aria-pressed", "false");
    const rows = page.getByRole("list", { name: "Learn" }).getByRole("listitem");
    await expect(rows).toHaveCount(2);
    await expect(page.getByText("2 articles")).toBeVisible();
    await page.getByRole("link", { name: /Copyright basics for founders/ }).click();
    await expect(page.locator(".guide .kicker")).toContainText(/Copyright & brand · \d+ min read/i);
    await page.getByRole("link", { name: "Back to Learn" }).click();
    await expect(page.getByRole("button", { name: "Copyright & brand" })).toHaveAttribute("aria-pressed", "true");
    await expect(rows).toHaveCount(2);
    await page.getByRole("button", { name: "All", exact: true }).click();
  });

  test("links to the website for the bigger picture, in a new tab", async ({ page }) => {
    await page.goto("/#/learn");
    const link = page.getByRole("link", { name: /Visit fanmco\.netlify\.app/ });
    await expect(link).toHaveAttribute("href", "https://fanmco.netlify.app/");
    await expect(link).toHaveAttribute("rel", /noopener/);
  });

  test("tab bar switches screens and marks the current one", async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE });
    await mockListings(page);
    await page.goto("/#/home");
    for (const [tab, heading, title] of [["plans", "Start free. Grow into the room.", "Plans"], ["learn", "Learn", "Learn"], ["agents", "Agents", "Agents"], ["me", "Me", "Me"], ["home", "This week", "This week"]] as const) {
      await page.getByTestId(`tab-${tab}`).click();
      await expect(h1(page)).toHaveText(heading);
      await expect(h1(page)).toBeFocused();
      await expect(page).toHaveTitle(new RegExp(`^${title} · The FANM Collective`));
      await expect(page.getByTestId(`tab-${tab}`)).toHaveAttribute("aria-current", "page");
    }
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveCount(5);
  });
});

test.describe("7. Funding-Ready Scorecard and This week", () => {
  test("Home invites the Scorecard; answering 8 questions shows a score, stage and fixes, saved on the phone", async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE });
    await page.goto("/#/home");
    await expect(h1(page)).toHaveText("This week");
    await expect(page.locator("main .kicker").first()).toHaveText(/^Week of /i);
    await page.getByTestId("home-scorecard").click();
    await expect(page).toHaveURL(/#\/scorecard$/);
    await expect(h1(page)).toHaveText("Funding-Ready Scorecard");
    await expect(page.getByTestId("tab-home")).toHaveAttribute("aria-current", "page");

    // Continue without an answer shows an error and stays put.
    await page.getByTestId("scorecard-next").click();
    await expect(page.getByText("Pick one answer to go on.")).toBeVisible();
    await expect(page.getByText("Question 1 of 8")).toBeVisible();

    // Everything "yes" except the bank account, which is mixed.
    for (let i = 0; i < 8; i++) {
      await expect(page.getByText(`Question ${i + 1} of 8`)).toBeVisible();
      // After Continue, focus moves to the new question so screen readers hear it.
      if (i > 0) await expect(page.locator(".scorecard__question")).toBeFocused();
      const radios = page.getByRole("radio");
      await (i === 3 ? radios.nth(1) : radios.first()).check();
      await page.getByTestId("scorecard-next").click();
    }
    await expect(page.locator(".scorecard__number")).toHaveText("93");
    await expect(page.locator(".stage-tag")).toHaveText("Fanm Path stage III: Loan-ready");
    await expect(page.locator(".fix")).toHaveCount(1);
    await expect(page.locator(".fix a")).toHaveAttribute("href", "#/learn/separate-business-and-personal-money");
    await expect(page.getByText(/not a credit score, not a lender.s decision and not a promise of funding/)).toBeVisible();
    const saved = JSON.parse((await stored(page, "fanm.scorecard.v1")) ?? "null");
    expect(saved).toMatchObject({ answers: { bank: "partly", ein: "yes" } });

    // Home now shows the next step from the Scorecard.
    await page.getByTestId("tab-home").click();
    await expect(page.locator(".next-step")).toContainText("Your score 93");
    await expect(page.locator(".next-step")).toContainText("Open a business bank account");

    // Retake starts again at question 1 with the old answers kept.
    await page.getByTestId("home-scorecard").click();
    await page.getByTestId("scorecard-retake").click();
    await expect(page.getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("radio").first()).toBeChecked();
  });

  test("Delete my data also removes the Scorecard", async ({ page }) => {
    await seed(page, { profile: BROWARD_PROFILE });
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("sc")) {
        sessionStorage.setItem("sc", "1");
        const answers = { selling: "yes", registered: "yes", ein: "yes", bank: "yes", books: "yes", pricing: "yes", description: "yes", documents: "yes" };
        localStorage.setItem("fanm.scorecard.v1", JSON.stringify({ answers, takenOn: "2026-12-01" }));
      }
    });
    await page.goto("/#/me");
    await expect(page.getByTestId("me-scorecard")).toHaveText("See my Scorecard");
    await page.getByTestId("data-delete").click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete my data" }).click();
    expect(await stored(page, "fanm.scorecard.v1")).toBeNull();
  });
});
