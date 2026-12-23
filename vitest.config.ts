import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Browser tests in e2e/ run with Playwright instead.
  test: { include: ["src/**/*.test.ts", ".github/scripts/*.test.mjs"] },
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
});
