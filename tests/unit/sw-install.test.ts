import { describe, expect, it } from "vitest";
import { INSTALL_DISMISSED_KEY, SNOOZE_DAYS, installUi, isIOSDevice, isIOSSafari, isSnoozed } from "../../src/pwa/install.ts";

const DAY = 86_400_000;
const now = Date.parse("2026-12-13T12:00:00Z");
const ago = (days: number) => new Date(now - days * DAY).toISOString();

describe("install snooze", () => {
  it("uses the agreed key and 30 days", () => {
    expect(INSTALL_DISMISSED_KEY).toBe("fanm.installDismissedAt.v1");
    expect(SNOOZE_DAYS).toBe(30);
  });
  it("is snoozed for 30 days, then not", () => {
    expect(isSnoozed(ago(0), now)).toBe(true);
    expect(isSnoozed(ago(29.9), now)).toBe(true);
    expect(isSnoozed(ago(30), now)).toBe(false);
    expect(isSnoozed(ago(90), now)).toBe(false);
  });
  it("treats missing, garbage or future dates as not snoozed", () => {
    expect(isSnoozed(null, now)).toBe(false);
    expect(isSnoozed("", now)).toBe(false);
    expect(isSnoozed("not a date", now)).toBe(false);
    expect(isSnoozed(ago(-5), now)).toBe(false);
  });
});

describe("installUi", () => {
  const base = { standalone: false, canPrompt: false, ios: false, sawValue: true, dismissedAt: null, now };
  it("shows nothing when installed, before value, or while snoozed", () => {
    expect(installUi({ ...base, standalone: true, canPrompt: true })).toBe("none");
    expect(installUi({ ...base, sawValue: false, canPrompt: true })).toBe("none");
    expect(installUi({ ...base, ios: true, dismissedAt: ago(3) })).toBe("none");
  });
  it("offers the Android button when the prompt was captured", () => {
    expect(installUi({ ...base, canPrompt: true })).toBe("android-button");
  });
  it("offers iOS steps on iOS, and the snooze expiry brings them back", () => {
    expect(installUi({ ...base, ios: true })).toBe("ios-steps");
    expect(installUi({ ...base, ios: true, dismissedAt: ago(31) })).toBe("ios-steps");
  });
  it("offers nothing on browsers that cannot install", () => {
    expect(installUi(base)).toBe("none");
  });
});

describe("iOS detection", () => {
  const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
  const chromeIos = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/124.0 Mobile/15E148 Safari/604.1";
  const chromeAndroid = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36";
  it("recognizes iPhone Safari", () => {
    expect(isIOSDevice({ ua: safari })).toBe(true);
    expect(isIOSSafari({ ua: safari })).toBe(true);
  });
  it("iOS Chrome is iOS but not Safari", () => {
    expect(isIOSDevice({ ua: chromeIos })).toBe(true);
    expect(isIOSSafari({ ua: chromeIos })).toBe(false);
  });
  it("recognizes iPadOS posing as a Mac, but not a real Mac or Android", () => {
    const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.4 Safari/605.1.15";
    expect(isIOSDevice({ ua: mac, platform: "MacIntel", maxTouchPoints: 5 })).toBe(true);
    expect(isIOSDevice({ ua: mac, platform: "MacIntel", maxTouchPoints: 0 })).toBe(false);
    expect(isIOSDevice({ ua: chromeAndroid })).toBe(false);
  });
});
