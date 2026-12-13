import { describe, expect, it } from "vitest";
import { parse } from "smol-toml";
import { readText } from "../helpers/content.ts";

type Header = { for: string; values: Record<string, string> };
const cfg = parse(readText("netlify.toml")) as {
  build?: { publish?: string; command?: string; environment?: Record<string, unknown> };
  functions?: { directory?: string };
  headers?: Header[];
  context?: Record<string, { environment?: Record<string, unknown> }>;
};

const headersFor = (p: string) => (cfg.headers ?? []).find((h) => h.for === p)?.values;

describe("netlify.toml", () => {
  it("publishes public/ and builds with npm run build", () => {
    expect(cfg.build?.publish).toBe("public");
    expect(cfg.build?.command).toBe("npm run build");
  });

  it("has the functions directory", () => {
    expect(cfg.functions?.directory).toBe("netlify/functions");
  });

  describe("CSP on /*", () => {
    const csp = headersFor("/*")?.["Content-Security-Policy"] ?? "";
    const directives = new Map(
      csp.split(";").map((d) => d.trim()).filter(Boolean).map((d) => {
        const [name, ...vals] = d.split(/\s+/);
        return [name!, vals.join(" ")] as const;
      }),
    );

    it("exists", () => expect(csp).not.toBe(""));

    it.each([
      ["default-src", "'self'"],
      ["script-src", "'self'"],
      ["style-src", "'self'"],
      ["connect-src", "'self'"],
      ["img-src", "'self' data:"],
      ["frame-ancestors", "'none'"],
    ])("%s is exactly %s", (name, value) => {
      expect(directives.get(name)).toBe(value);
    });

    it("never allows inline or eval code or wildcards", () => {
      expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|unsafe-hashes/);
      expect(csp).not.toMatch(/(^|[\s;])\*(\s|;|$)/);
      expect(csp).not.toMatch(/https?:/); // 'self' only, no third-party origins
    });
  });

  it("serves other security headers on /*", () => {
    const v = headersFor("/*")!;
    expect(v["X-Content-Type-Options"]).toBe("nosniff");
    expect(v["Strict-Transport-Security"]).toMatch(/max-age=\d+/);
  });

  it.each(["/sw.js", "/index.html"])("%s is no-cache", (path) => {
    expect(headersFor(path)?.["Cache-Control"]).toBe("no-cache");
  });

  it("has no secret-looking values in any environment block", () => {
    const blocks = [cfg.build?.environment, ...Object.values(cfg.context ?? {}).map((c) => c.environment)];
    for (const env of blocks) {
      for (const [k, v] of Object.entries(env ?? {})) {
        expect(k, `${k} looks like a secret name`).not.toMatch(/KEY|TOKEN|SECRET|PASSWORD|PRIVATE/i);
        expect(String(v), `${k} value looks like a secret`).not.toMatch(/sk-ant-|ghp_|github_pat_|sk_live_|whsec_|-----BEGIN/);
      }
    }
  });
});
