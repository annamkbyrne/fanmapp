import { marked } from "marked";
import { describe, expect, it } from "vitest";
import { guides } from "../helpers/content.ts";

// Security S5. Same rule as checkGuide() in scripts/build.mjs: no raw HTML, and every link or
// image URL is https or a relative path (no other scheme, no protocol-relative "//", no backslash).
function okUrl(u: string | undefined): boolean {
  const t = (u ?? "").trim();
  if (/^https:\/\//i.test(t)) return true;
  if (t.startsWith("//") || t.startsWith("\\")) return false;
  return !/^[a-z][a-z0-9+.-]*:/i.test(t.replace(/[\u0000- ]/g, ""));
}

export function problems(body: string): string[] {
  const bad: string[] = [];
  marked.walkTokens(marked.lexer(body), (tok) => {
    if (tok.type === "html") bad.push(`raw HTML: ${tok.raw.trim().slice(0, 40)}`);
    if ((tok.type === "link" || tok.type === "image") && !okUrl(tok.href)) bad.push(`disallowed URL: ${tok.href}`);
  });
  return bad;
}

describe("guide markdown security (S5)", () => {
  it("self-check: flags raw HTML and bad URLs, allows https and relative", () => {
    expect(problems("<script>alert(1)</script>")).not.toEqual([]);
    expect(problems("text <b>bold</b> text")).not.toEqual([]);
    expect(problems("[x](javascript:alert(1))")).not.toEqual([]);
    expect(problems("[x](http://example.org)")).not.toEqual([]);
    expect(problems("[x](//evil.example)")).not.toEqual([]);
    expect(problems("![x](data:image/png;base64,AAAA)")).not.toEqual([]);
    expect(problems("[x](JaVaScRiPt:alert(1))")).not.toEqual([]);
    expect(problems("[ok](https://example.org) [rel](#/learn) ![i](/icons/a.png)")).toEqual([]);
  });

  for (const g of guides()) {
    it(`${g.file} has no raw HTML and only https or relative URLs`, () => {
      expect(problems(g.text)).toEqual([]);
    });
  }
});
