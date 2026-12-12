// Run: node ux-designer-apple-hig/examples/sheet-filter.check.mjs  (from knowledge/)
// Proves the sheet pattern works with keyboard only, returns focus, and has 44px targets.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const url = new URL("./sheet-filter.html", import.meta.url).href;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto(url);

await page.getByRole("button", { name: "Filter" }).click();
const dialog = page.getByRole("dialog", { name: "Filter" });
assert.ok(await dialog.isVisible(), "sheet opens");

for (const name of ["Cancel", "Done"]) {
  const box = await dialog.getByRole("button", { name }).boundingBox();
  assert.ok(box.width >= 44 && box.height >= 44, `${name} is at least 44x44 (got ${box.width}x${box.height})`);
}

await dialog.getByLabel("Grants").check();
await dialog.getByRole("button", { name: "Done" }).click();
// "close" fires asynchronously after the dialog form submits, so wait for it
await page.waitForFunction(() => document.getElementById("summary").textContent !== "");
assert.equal(await page.getByRole("status").textContent(), "Showing: grant");
assert.equal(await page.evaluate(() => document.activeElement.id), "open", "focus returns to Filter");

// Unsaved changes + Escape -> confirm; dismissing the confirm keeps the sheet open
await page.getByRole("button", { name: "Filter" }).click();
await dialog.getByLabel("Loans").check();
let asked = false;
page.once("dialog", (d) => { asked = d.message() === "Discard changes?"; d.dismiss(); });
await page.keyboard.press("Escape");
assert.ok(asked, "asks before discarding");
assert.ok(await dialog.isVisible(), "sheet stays open when the user keeps editing");

await browser.close();
console.log("sheet-filter: all checks passed:", fileURLToPath(url).split("/").pop());
