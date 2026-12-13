import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createT, formatMessage } from "../../src/app/i18n.ts";

describe("formatMessage", () => {
  it("fills {name} placeholders", () => {
    expect(formatMessage("Open the page for {name}", { name: "SBDC" })).toBe("Open the page for SBDC");
    expect(formatMessage("{a} and {b}", { a: 1, b: "two" })).toBe("1 and two");
  });
  it("leaves an unknown placeholder visible", () => {
    expect(formatMessage("Hi {who}", {})).toBe("Hi {who}");
  });
  it("handles the plural form with one and other", () => {
    const m = "{count, plural, one {# listing} other {# listings}}";
    expect(formatMessage(m, { count: 1 })).toBe("1 listing");
    expect(formatMessage(m, { count: 0 })).toBe("0 listings");
    expect(formatMessage(m, { count: 12 })).toBe("12 listings");
  });
  it("supports exact =0 matches and nested placeholders", () => {
    const m = "{count, plural, =0 {None for {name}} one {# for {name}} other {# for {name}}}";
    expect(formatMessage(m, { count: 0, name: "you" })).toBe("None for you");
    expect(formatMessage(m, { count: 3, name: "you" })).toBe("3 for you");
  });
  it("keeps text around a plural and ordinary apostrophes", () => {
    expect(formatMessage("You're done: {count, plural, one {# left} other {# left}}.", { count: 2 })).toBe("You're done: 2 left.");
  });
  it("does not choke on an unbalanced brace", () => {
    expect(formatMessage("oops {name", { name: "x" })).toBe("oops {name");
  });
  it("never produces HTML from params", () => {
    expect(formatMessage("{x}", { x: "<b>hi</b>" })).toBe("<b>hi</b>"); // returned as text; the app uses textContent
  });
});

describe("createT and the real microcopy", () => {
  const messages = JSON.parse(readFileSync("content/microcopy.json", "utf8")) as Record<string, string>;
  const t = createT(messages);
  it("returns the key for a missing message", () => {
    expect(t("no.such.key")).toBe("no.such.key");
  });
  it("formats real plural keys", () => {
    expect(t("funding.count", { count: 1 })).toBe("1 listing");
    expect(t("nav.me.badge", { count: 2 })).toBe("Me, 2 deadlines this week");
    expect(t("assistant.quota.remaining", { count: 1 })).toMatch(/^1 free question left/);
    expect(t("listing.deadline.soon", { days: 3 })).toBe("Closes in 3 days");
  });
  it("every {param} style message formats without leftover braces when given its params", () => {
    const params = { count: 2, name: "N", n: 3, days: 2, date: "Jan 1", amount: "$1", stage: "S", current: 1, total: 3, position: 1, title: "T" };
    for (const key of Object.keys(messages)) expect(t(key, params), key).not.toMatch(/[{}]/);
  });
});
