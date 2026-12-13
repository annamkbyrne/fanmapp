import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { assistantError } from "../../src/app/errors.ts";

const messages = JSON.parse(readFileSync("content/microcopy.json", "utf8")) as Record<string, string>;

describe("assistant error mapping", () => {
  const cases: [string, Parameters<typeof assistantError>[0], string, "error" | "limit"][] = [
    ["400 bad_request", { status: 400, code: "bad_request" }, "assistant.error.badRequest", "error"],
    ["in-stream bad_input", { code: "bad_input" }, "assistant.error.badRequest", "error"],
    ["404", { status: 404, code: "unknown_listing" }, "assistant.error.unknownListing", "error"],
    ["404 no body", { status: 404 }, "assistant.error.unknownListing", "error"],
    ["405", { status: 405, code: "method_not_allowed" }, "assistant.error.generic", "error"],
    ["429 quota", { status: 429, code: "quota_exceeded" }, "assistant.limit.title", "limit"],
    ["429 rate_limited", { status: 429, code: "rate_limited" }, "assistant.error.rateLimited", "error"],
    ["platform 429 (not our JSON)", { status: 429, code: null }, "assistant.error.rateLimited", "error"],
    ["503 not_configured", { status: 503, code: "not_configured" }, "assistant.error.notConfigured", "error"],
    ["503 unavailable (store down)", { status: 503, code: "unavailable" }, "assistant.error.unavailable", "error"],
    ["503 no body", { status: 503 }, "assistant.error.notConfigured", "error"],
    ["busy", { code: "busy" }, "assistant.error.busy", "error"],
    ["unavailable", { code: "unavailable" }, "assistant.error.unavailable", "error"],
    ["declined", { code: "declined" }, "assistant.error.declined", "error"],
    ["403 forbidden", { status: 403, code: "forbidden" }, "assistant.error.generic", "error"],
    ["offline", { offline: true }, "assistant.error.offline", "error"],
    ["anything else", { status: 500 }, "assistant.error.generic", "error"],
  ];
  it.each(cases)("%s", (_n, input, key, kind) => {
    expect(assistantError(input)).toEqual({ key, kind });
  });
  it("only maps to keys that exist in the microcopy", () => {
    for (const [, input] of cases) expect(messages[assistantError(input).key], JSON.stringify(input)).toBeTruthy();
    expect(messages["assistant.error.partial"]).toBeTruthy();
  });
});
