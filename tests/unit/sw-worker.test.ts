// Loads the real public/sw.js in a fake worker context. Proves it matches src/pwa/sw-routes.ts
// and that install, activate, fetch and message behave as the plan says.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { cacheName, decideRoute, staleCaches } from "../../src/pwa/sw-routes.ts";

const SRC = readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8");
const origin = "https://fanm.example";

type Handler = (e: any) => void;

function load(version: string | null) {
  const handlers: Record<string, Handler> = {};
  const store = new Map<string, Map<string, Response>>();
  const fetchMock = vi.fn(async (req: any) => new Response("net:" + (req.url ?? req), { status: 200 }));
  const keyOf = (r: any, o?: any) => {
    const u = new URL(typeof r === "string" ? r : r.url, origin);
    return o?.ignoreSearch ? u.pathname : u.pathname + u.search;
  };
  const mkCache = (name: string) => {
    if (!store.has(name)) store.set(name, new Map());
    const m = store.get(name)!;
    return {
      match: async (r: any, o?: any) => {
        const k = keyOf(r, o);
        for (const [mk, v] of m) if ((o?.ignoreSearch ? new URL(mk, origin).pathname : mk) === k) return v.clone();
        return undefined;
      },
      put: async (r: any, v: Response) => void m.set(keyOf(r), v),
      add: async (r: any) => void m.set(keyOf(r), await fetchMock(r)),
      addAll: async (rs: any[]) => { for (const r of rs) m.set(keyOf(r), await fetchMock(r)); },
    };
  };
  const skipWaiting = vi.fn();
  const claim = vi.fn(async () => {});
  const ctx: any = {
    self: {
      location: { origin },
      addEventListener: (t: string, h: Handler) => (handlers[t] = h),
      skipWaiting,
      clients: { claim },
    },
    caches: {
      open: async (n: string) => mkCache(n),
      keys: async () => [...store.keys()],
      delete: async (n: string) => store.delete(n),
    },
    fetch: fetchMock, Response, Request: class { url: string; constructor(u: string, public init?: unknown) { this.url = new URL(u, origin).href; } }, URL, Promise, setTimeout, console,
  };
  vm.createContext(ctx);
  vm.runInContext(version === null ? SRC : SRC.replace('"__BUILD_ID__"', JSON.stringify(version)), ctx);
  const run = async (type: string, ev: any = {}) => {
    const waits: Promise<unknown>[] = [];
    let responded: Promise<Response> | undefined;
    handlers[type]({ ...ev, waitUntil: (p: Promise<unknown>) => waits.push(p), respondWith: (p: Promise<Response>) => (responded = Promise.resolve(p)) });
    await Promise.all(waits);
    return responded;
  };
  const req = (path: string, init: { method?: string; mode?: string } = {}) =>
    ({ url: origin + path, method: init.method ?? "GET", mode: init.mode ?? "no-cors" });
  return { ctx, store, fetchMock, run, req, skipWaiting, claim };
}

describe("sw.js matches src/pwa/sw-routes.ts", () => {
  const cases: [string, string, string?][] = [
    ["/api/assistant", "POST"], ["/api/assistant", "GET"], ["/console/x", "GET"], ["/sw.js", "GET"],
    ["/data/listings.json", "GET"], ["/app/main.js", "GET"], ["/app/main.js.map", "GET"],
    ["/icons/icon-512.png", "GET"], ["/manifest.webmanifest", "GET"], ["/", "GET", "navigate"], ["/zzz", "GET"],
  ];
  for (const stamped of [true, false]) {
    it(`same decisions (stamped=${stamped})`, () => {
      const { ctx } = load(stamped ? "b1" : null);
      for (const [path, method, mode] of cases) {
        const input = { url: origin + path, method, mode, origin, stamped };
        expect(ctx.decideRoute(input), `${method} ${path}`).toBe(decideRoute(input));
      }
      const keys = [cacheName("shell", "b1"), "fanm-shell-old", "x"];
      expect(JSON.parse(JSON.stringify(ctx.staleCaches(keys, "b1")))).toEqual(staleCaches(keys, "b1"));
    });
  }
});

describe("sw.js behavior", () => {
  it("falls back to an unstamped dev mode when the placeholder is still there", () => {
    const { ctx } = load(null);
    expect(vm.runInContext("STAMPED", ctx)).toBe(false);
    const stamped = load("abc123").ctx;
    expect(vm.runInContext("STAMPED", stamped)).toBe(true);
  });

  it("lets /api/* and POSTs pass straight through (no respondWith)", async () => {
    const { run, req } = load("v1");
    expect(await run("fetch", { request: req("/api/assistant", { method: "POST" }) })).toBeUndefined();
    expect(await run("fetch", { request: req("/api/assistant") })).toBeUndefined();
    expect(await run("fetch", { request: req("/console/") })).toBeUndefined();
  });

  it("precaches the shell on install and survives a missing optional file", async () => {
    const t = load("v1");
    t.fetchMock.mockImplementation(async (r: any) => (r.url.endsWith("/app/main.js") ? Promise.reject(new Error("404")) : new Response("ok")));
    await t.run("install");
    const shell = t.store.get(cacheName("shell", "v1"))!;
    expect([...shell.keys()]).toEqual(expect.arrayContaining(["/", "/index.html", "/app/app.css", "/manifest.webmanifest", "/icons/icon-192.png"]));
    expect(shell.has("/app/main.js")).toBe(false);
    expect(t.skipWaiting).not.toHaveBeenCalled(); // waits for her tap
  });

  it("navigation: network when online, cached index.html when offline, 503 when never cached", async () => {
    const t = load("v1");
    const online = await t.run("fetch", { request: t.req("/", { mode: "navigate" }) });
    expect(await (await online)!.text()).toContain("net:");
    t.fetchMock.mockRejectedValue(new Error("offline"));
    const off = await (await t.run("fetch", { request: t.req("/?source=pwa", { mode: "navigate" }) }))!;
    expect(await off.text()).toContain("net:"); // the copy saved from the online visit
    const fresh = load("v1");
    fresh.fetchMock.mockRejectedValue(new Error("offline"));
    const none = await (await fresh.run("fetch", { request: fresh.req("/", { mode: "navigate" }) }))!;
    expect(none.status).toBe(503);
  });

  it("does not cache a failed navigation response", async () => {
    const t = load("v1");
    t.fetchMock.mockResolvedValue(new Response("boom", { status: 500 }));
    await (await t.run("fetch", { request: t.req("/", { mode: "navigate" }) }));
    expect(t.store.get(cacheName("shell", "v1"))?.has("/index.html") ?? false).toBe(false);
  });

  it("/data/*: serves the cached copy at once and refreshes it in the background", async () => {
    const t = load("v1");
    const first = await (await t.run("fetch", { request: t.req("/data/listings.json") }))!;
    expect(first.status).toBe(200);
    t.fetchMock.mockResolvedValue(new Response("new-data"));
    const second = await (await t.run("fetch", { request: t.req("/data/listings.json") }))!;
    expect(await second.text()).toContain("net:"); // stale copy served first
    await new Promise((r) => setTimeout(r, 0));
    const third = await (await t.run("fetch", { request: t.req("/data/listings.json") }))!;
    expect(await third.text()).toBe("new-data"); // refreshed copy now stored
  });

  it("/data/*: offline with a cached copy still works", async () => {
    const t = load("v1");
    await t.run("fetch", { request: t.req("/data/guides.json") });
    t.fetchMock.mockRejectedValue(new Error("offline"));
    const res = await (await t.run("fetch", { request: t.req("/data/guides.json") }))!;
    expect(res.status).toBe(200);
  });

  it("activate deletes old caches and claims clients", async () => {
    const t = load("v2");
    for (const k of [cacheName("shell", "v1"), cacheName("data", "v1"), cacheName("shell", "v2"), "unrelated"]) t.store.set(k, new Map());
    await t.run("activate");
    expect([...t.store.keys()].sort()).toEqual([cacheName("shell", "v2")]);
    expect(t.claim).toHaveBeenCalled();
  });

  it("skips waiting only on the SKIP_WAITING message", async () => {
    const t = load("v1");
    await t.run("message", { data: "hello" });
    expect(t.skipWaiting).not.toHaveBeenCalled();
    await t.run("message", { data: { type: "SKIP_WAITING" } });
    expect(t.skipWaiting).toHaveBeenCalledTimes(1);
    await t.run("message", { data: "SKIP_WAITING" });
    expect(t.skipWaiting).toHaveBeenCalledTimes(2);
  });
});
