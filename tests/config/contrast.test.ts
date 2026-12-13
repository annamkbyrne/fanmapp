import { describe, expect, it } from "vitest";
import { contrast, readTokens } from "../helpers/contrast.ts";
import { readText } from "../helpers/content.ts";

const css = readText("src/styles/tokens.css");

// Light tokens are the first `:root { ... }` block. Dark tokens sit inside the
// prefers-color-scheme: dark media block. Dark overrides light, so each theme is merged separately.
const darkStart = css.indexOf("@media (prefers-color-scheme: dark)");
const darkEnd = css.indexOf("@media (prefers-contrast: more)");
const lightCss = css.slice(css.indexOf(":root {"), darkStart);
const darkCss = css.slice(darkStart, darkEnd);

// Tokens may alias another token (for example --color-accent: var(--fanm-plum-700)). Resolve them.
function withAliases(css: string, base: Record<string, string>): Record<string, string> {
  const out = { ...base, ...readTokens(css) };
  for (const m of css.matchAll(/--([\w-]+):\s*var\(--([\w-]+)\)\s*;/g)) {
    const target = out[m[2]!];
    if (target) out[m[1]!] = target;
  }
  return out;
}
const light = withAliases(lightCss, {});
const dark = withAliases(darkCss, light);
const themes = { light, dark } as const;

type Pair = [fg: string, bg: string];
// The pairs documented in the CONTRAST table of tokens.css.
const TEXT_PAIRS: Pair[] = [
  ["color-text", "color-bg"],
  ["color-text", "color-surface"],
  ["color-text-secondary", "color-bg"],
  ["color-text-secondary", "color-surface"],
  ["color-accent", "color-bg"],
  ["color-accent", "color-surface"],
  ["color-success", "color-bg"],
  ["color-success", "color-surface"],
  ["color-warning", "color-bg"],
  ["color-warning", "color-surface"],
  ["color-danger", "color-bg"],
  ["color-danger", "color-surface"],
  ["color-on-accent", "color-accent"],
  // Soft fills (stage pills and similar, always with a text label)
  ["color-accent", "color-accent-soft"],
  ["color-text", "color-accent-soft"],
  ["color-success", "color-success-soft"],
  ["color-warning", "color-warning-soft"],
  ["color-danger", "color-danger-soft"],
  ["color-text", "color-bg-muted"],
  ["color-text-secondary", "color-bg-muted"],
];
const UI_PAIRS: Pair[] = [
  ["color-border-strong", "color-bg"],
  ["color-border-strong", "color-surface"],
  ["color-accent", "color-bg"], // focus ring (--color-focus = accent)
  ["color-accent", "color-surface"],
];

describe("contrast tokens", () => {
  it("parses both themes", () => {
    expect(Object.keys(light).length).toBeGreaterThan(10);
    expect(dark["color-bg"]).not.toBe(light["color-bg"]);
  });

  it("contrast() matches known WCAG values", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
  });

  for (const [theme, t] of Object.entries(themes)) {
    describe(theme, () => {
      it.each(TEXT_PAIRS)("text %s on %s is at least 4.5:1", (fg, bg) => {
        expect(t[fg], `missing ${fg}`).toBeDefined();
        expect(t[bg], `missing ${bg}`).toBeDefined();
        const r = contrast(t[fg]!, t[bg]!);
        expect(r, `${theme}: ${fg} ${t[fg]} on ${bg} ${t[bg]} = ${r.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
      });

      it.each(UI_PAIRS)("UI part %s on %s is at least 3:1", (fg, bg) => {
        const r = contrast(t[fg]!, t[bg]!);
        expect(r, `${theme}: ${fg} ${t[fg]} on ${bg} ${t[bg]} = ${r.toFixed(2)}`).toBeGreaterThanOrEqual(3);
      });
    });
  }
});
