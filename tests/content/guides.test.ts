import { describe, expect, it } from "vitest";
import { fkGrade, proseOf } from "../helpers/readability.ts";
import { bannedHits, guides } from "../helpers/content.ts";

const all = guides();

describe("guides: format", () => {
  it("has guides", () => {
    expect(all.length).toBeGreaterThan(0);
  });

  for (const g of all) {
    describe(g.file, () => {
      const lines = g.text.replace(/\r\n/g, "\n").split("\n");

      it("line 1 is a '# ' title", () => {
        expect(lines[0]).toMatch(/^# \S/);
      });

      // Markdown needs a blank line after the heading, so "line 2" in the plan means the next
      // non-blank line. The shipped guides are: line 1 title, line 2 blank, line 3 summary.
      it("the line right after the title (skipping one blank line) is a one-line italic summary _..._", () => {
        const next = lines[1] === "" ? lines[2] : lines[1];
        expect(next).toMatch(/^_[^_\n].*[^_\n]_$/);
        expect(lines[1] === "" ? lines[3] : lines[2], "summary must be one line").toBe("");
      });

      it("ends with a '**Do this this week:**' paragraph", () => {
        const paragraphs = g.text.trim().split(/\n\s*\n/);
        expect(paragraphs[paragraphs.length - 1]).toMatch(/^\*\*Do this this week:\*\*\s*\S/);
      });

      it("has exactly one 'Do this this week' paragraph", () => {
        expect((g.text.match(/\*\*Do this this week:\*\*/g) ?? []).length).toBe(1);
      });
    });
  }
});

describe("guides: readability (Flesch-Kincaid grade 8 or below)", () => {
  for (const g of all) {
    it(`${g.file} is grade 8 or below`, () => {
      const grade = fkGrade(proseOf(g.text));
      expect(grade, `${g.file} scored grade ${grade}`).toBeLessThanOrEqual(8);
    });
  }
});

describe("guides: banned claim words", () => {
  for (const g of all) {
    it(`${g.file} has no "guaranteed", "first", "only" or "#1"`, () => {
      expect(bannedHits(g.text)).toEqual([]);
    });
  }
});
