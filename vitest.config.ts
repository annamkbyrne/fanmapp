import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/content/**/*.test.ts", "tests/config/**/*.test.ts", "tests/eval/**/*.test.ts"],
    exclude: ["tests/e2e/**", "knowledge/**", "node_modules/**"],
  },
});
