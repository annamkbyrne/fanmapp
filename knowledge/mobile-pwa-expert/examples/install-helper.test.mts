import { test } from "node:test";
import assert from "node:assert/strict";
import { installUi } from "./install-helper.mjs";

const now = Date.UTC(2026, 11, 12);
const base = { standalone: false, hasDeferredPrompt: false, isIOS: false, sawValue: true, dismissedAt: null, now };

test("Android with a captured prompt gets our button; iOS gets Share-sheet instructions", () => {
  assert.equal(installUi({ ...base, hasDeferredPrompt: true }), "android-button");
  assert.equal(installUi({ ...base, isIOS: true }), "ios-instructions");
});

test("nothing when installed, before value, after a recent dismissal, or with no install path", () => {
  assert.equal(installUi({ ...base, standalone: true, isIOS: true }), "none");
  assert.equal(installUi({ ...base, sawValue: false, hasDeferredPrompt: true }), "none");
  assert.equal(installUi({ ...base, isIOS: true, dismissedAt: now - 3 * 86_400_000 }), "none");
  assert.equal(installUi({ ...base, isIOS: true, dismissedAt: now - 20 * 86_400_000 }), "ios-instructions");
  assert.equal(installUi(base), "none");
});
