import { test as base, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

type Fixtures = { makeAxeBuilder: () => AxeBuilder };

export const test = base.extend<Fixtures>({
  makeAxeBuilder: async ({ page }, use) => {
    await use(() => new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]));
  },
});
export { expect };

export const seriousOrWorse = (violations: { impact?: string | null }[]) =>
  violations.filter((v) => v.impact === "serious" || v.impact === "critical");
