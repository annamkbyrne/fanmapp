import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "../helpers/content.ts";

// Tracked files plus new files that are not ignored, so a secret is caught before its first commit.
function textFiles(): string[] {
  const out = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { cwd: ROOT, encoding: "utf8" });
  return out.split("\0").filter(Boolean).filter((f) => !/\.(png|jpe?g|gif|ico|webp|woff2?|ttf|pdf|zip)$/i.test(f));
}

// Realistic token SHAPES: long enough that prose which merely names a prefix ("scan for sk-ant-") does not match.
const SHAPES: [string, RegExp][] = [
  ["Anthropic key", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["GitHub classic token", /gh[pousr]_[A-Za-z0-9]{30,}/],
  ["GitHub fine-grained token", /github_pat_[A-Za-z0-9_]{20,}/],
  ["Stripe live key", /sk_live_[A-Za-z0-9]{16,}/],
  ["Stripe webhook secret", /whsec_[A-Za-z0-9]{20,}/],
  ["PEM private key block", /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]{20,}?-----END/],
];

// Documented exclusion: knowledge/** holds test fixtures with deliberately FAKE keys
// (for example knowledge/agent-console-engineer/examples/propose-change.test.mts uses
// "sk-ant-api03-AAAA..." to prove the secret scanner rejects it). Nothing else is excluded.
const EXCLUDED = /^knowledge\//;

// Code that ships or runs must not even contain a bare prefix.
const SHIPPED = /^(src|netlify|public|scripts|content)\//;
const BARE = /sk-ant-|ghp_|github_pat_|sk_live_|-----BEGIN/;

describe("repo secret scan", () => {
  const files = textFiles();

  it("scans a meaningful number of files", () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it("finds no token-shaped secrets outside the documented knowledge/ fakes", () => {
    const hits: string[] = [];
    for (const f of files) {
      if (EXCLUDED.test(f)) continue;
      let text: string;
      try { text = readFileSync(join(ROOT, f), "utf8"); } catch { continue; }
      for (const [name, re] of SHAPES) if (re.test(text)) hits.push(`${f}: ${name}`);
    }
    expect(hits).toEqual([]);
  });

  it("finds no secret prefixes at all in shipped code and content", () => {
    const hits: string[] = [];
    for (const f of files) {
      if (!SHIPPED.test(f)) continue;
      let text: string;
      try { text = readFileSync(join(ROOT, f), "utf8"); } catch { continue; }
      if (BARE.test(text)) hits.push(f);
    }
    expect(hits).toEqual([]);
  });

  it("does not track .env files or private keys", () => {
    expect(files.filter((f) => /(^|\/)\.env(\.|$)|\.pem$|\.key$/.test(f) && !/\.env\.example$/.test(f))).toEqual([]);
  });

  it("the scanner itself catches a fake key (self-check)", () => {
    const fake = "key=sk-ant-api03-" + "A".repeat(24);
    expect(SHAPES.some(([, re]) => re.test(fake))).toBe(true);
  });
});
