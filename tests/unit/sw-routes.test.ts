import { describe, expect, it } from "vitest";
import { cacheName, decideRoute, staleCaches } from "../../src/pwa/sw-routes.ts";

const origin = "https://fanm.example";
const r = (path: string, extra: Partial<Parameters<typeof decideRoute>[0]> = {}) =>
  decideRoute({ url: origin + path, method: "GET", mode: "no-cors", origin, stamped: true, ...extra });

describe("service worker routing", () => {
  it("never touches /api/*, including POST and SSE", () => {
    expect(r("/api/assistant", { method: "POST" })).toBe("network-only");
    expect(r("/api/assistant")).toBe("network-only");
    expect(r("/api")).toBe("network-only");
    expect(r("/api/console/jobs")).toBe("network-only");
    expect(r("/api/anything", { mode: "navigate" })).toBe("network-only");
  });

  it("never caches console routes, sw.js, mutations or other origins", () => {
    expect(r("/console/")).toBe("network-only");
    expect(r("/console", { mode: "navigate" })).toBe("network-only");
    expect(r("/sw.js")).toBe("network-only");
    expect(r("/data/listings.json", { method: "PUT" })).toBe("network-only");
    expect(decideRoute({ url: "https://evil.example/data/x.json", method: "GET", origin, stamped: true })).toBe("network-only");
    expect(decideRoute({ url: "not a url", method: "GET", origin, stamped: true })).toBe("network-only");
  });

  it("navigations are network-first with a cache fallback", () => {
    expect(r("/", { mode: "navigate" })).toBe("navigation");
    expect(r("/?source=pwa", { mode: "navigate" })).toBe("navigation");
  });

  it("/data/* is stale-while-revalidate", () => {
    for (const f of ["listings", "guides", "microcopy"]) expect(r(`/data/${f}.json`)).toBe("stale-while-revalidate");
  });

  it("shell assets are cache-first when stamped, network-first when not", () => {
    for (const p of ["/app/main.js", "/app/app.css", "/manifest.webmanifest", "/icons/icon-192.png"]) {
      expect(r(p)).toBe("cache-first");
      expect(r(p, { stamped: false })).toBe("network-first");
    }
  });

  it("leaves source maps and unknown paths to the network", () => {
    expect(r("/app/main.js.map")).toBe("network-only");
    expect(r("/something-else.txt")).toBe("network-only");
  });
});

describe("old cache cleanup", () => {
  it("keeps only the current shell and data caches", () => {
    const keys = [cacheName("shell", "b2"), cacheName("data", "b2"), cacheName("shell", "b1"), cacheName("data", "b1"), "other-thing"];
    expect(staleCaches(keys, "b2")).toEqual([cacheName("shell", "b1"), cacheName("data", "b1"), "other-thing"]);
  });
  it("deletes nothing when everything is current", () => {
    expect(staleCaches([cacheName("shell", "x"), cacheName("data", "x")], "x")).toEqual([]);
  });
});
