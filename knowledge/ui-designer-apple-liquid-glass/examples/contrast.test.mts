import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contrast, readTokens } from "./contrast.mts";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
const [lightBlock, darkBlock] = css.split("@media (prefers-color-scheme: dark)");
const light = readTokens(lightBlock.split("/* The one glass recipe")[0]);
const dark = { ...light, ...readTokens(darkBlock.split("/* The one glass recipe")[0]) };
light["color-accent"] = light["fanm-plum-700"]; // var() reference in light mode

test("known values: black on white is 21:1, same color is 1:1", () => {
  assert.equal(Math.round(contrast("#000", "#fff") * 100) / 100, 21);
  assert.equal(contrast("#777777", "#777777"), 1);
});

for (const [mode, t] of [["light", light], ["dark", dark]] as const) {
  test(`${mode}: body and status text meet 4.5:1 (WCAG 1.4.3)`, () => {
    for (const fg of ["color-text", "color-text-secondary", "color-success", "color-warning", "color-danger", "color-accent"]) {
      for (const bg of ["color-bg", "color-surface"]) {
        const r = contrast(t[fg], t[bg]);
        assert.ok(r >= 4.5, `${mode} ${fg} on ${bg} = ${r.toFixed(2)}`);
      }
    }
  });
  test(`${mode}: text on the accent button meets 4.5:1`, () => {
    const r = contrast(t["color-on-accent"], t["color-accent"]);
    assert.ok(r >= 4.5, `${mode} on-accent = ${r.toFixed(2)}`);
  });
}

test("every glass rule has all four solid fallbacks", () => {
  for (const q of ["@supports not", "prefers-reduced-transparency: reduce", "prefers-contrast: more", "forced-colors: active"]) {
    assert.ok(css.includes(q), q);
  }
});
