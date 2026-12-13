import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseGuides } from "../../src/app/data.ts";
import type { Guide } from "../../src/app/data.ts";
import { TOPICS, filterGuides } from "../../src/app/view-learn.ts";

const g = (slug: string, topic: string, title = slug): Guide => ({ slug, title, summary: "", topic, minutes: 3, html: "" });

describe("resources filter", () => {
  const guides = [g("b", "money", "Beta"), g("a", "funding", "Zed"), g("c", "money", "Alpha"), g("d", "mystery", "Odd")];

  it("All lists every article, topic order first, then title", () => {
    expect(filterGuides(guides, "all").map((x) => x.slug)).toEqual(["a", "c", "b", "d"]);
  });

  it("a topic lists only its articles", () => {
    expect(filterGuides(guides, "money").map((x) => x.slug)).toEqual(["c", "b"]);
    expect(filterGuides(guides, "taxes")).toEqual([]);
  });

  it("parseGuides defaults a missing topic and read time", () => {
    const [x] = parseGuides([{ slug: "s", title: "T", html: "<p>x</p>" }]);
    expect(x).toMatchObject({ topic: "funding", minutes: 1 });
  });
});

describe("resources content", () => {
  const dir = join(__dirname, "../../content/guides");
  const files = readdirSync(dir).filter((f) => f.endsWith(".md"));

  it("has 10 or more articles across every topic", () => {
    expect(files.length).toBeGreaterThanOrEqual(10);
    const topics = new Set(files.map((f) => /^---\ntopic:\s*(\S+)/.exec(readFileSync(join(dir, f), "utf8"))?.[1]));
    for (const t of TOPICS) expect(topics.has(t), t).toBe(true);
  });

  it.each(files)("%s has a known topic and a Do this this week step", (f) => {
    const src = readFileSync(join(dir, f), "utf8");
    const topic = /^---\ntopic:\s*(\S+)\n---\n/.exec(src)?.[1];
    expect(TOPICS as readonly string[]).toContain(topic);
    expect(src).toMatch(/\*\*Do this this week:\*\*/);
  });

  it("chip topics match the build's topic list", () => {
    const build = readFileSync(join(__dirname, "../../scripts/build.mjs"), "utf8");
    const list = /const GUIDE_TOPICS = (\[[^\]]+\])/.exec(build)?.[1];
    expect(JSON.parse(list ?? "[]")).toEqual([...TOPICS]);
  });
});
