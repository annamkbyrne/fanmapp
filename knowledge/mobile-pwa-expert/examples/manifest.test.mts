import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const m = JSON.parse(readFileSync(new URL("./manifest.webmanifest", import.meta.url), "utf8"));

test("meets MDN's Chromium install requirements", () => {
  assert.ok(m.name || m.short_name);
  const sizes = m.icons.filter((i: any) => i.purpose !== "maskable").flatMap((i: any) => i.sizes.split(" "));
  assert.ok(sizes.includes("192x192") && sizes.includes("512x512"));
  assert.ok(m.start_url);
  assert.ok(["standalone", "fullscreen", "minimal-ui"].includes(m.display) || m.display_override);
  assert.ok(m.prefer_related_applications === undefined || m.prefer_related_applications === false);
});

test("recommended extras: id, maskable icon, Android install-dialog content", () => {
  assert.ok(m.id);
  assert.ok(m.icons.some((i: any) => i.purpose?.includes("maskable")));
  assert.ok(m.description && m.description.length <= 300);
  assert.ok(m.screenshots.every((s: any) => s.label && s.form_factor));
});

test("iOS Home Screen push needs standalone (or fullscreen) display", () => {
  assert.ok(["standalone", "fullscreen"].includes(m.display));
});
