import { test as base } from "@playwright/test";

/** Every page a visitor can reach. The sitemap test keeps this list complete. */
export const PAGES = [
  "/",
  "/ai-operations-platform/",
  "/career-vault/",
  "/falah-platform/",
] as const;

/** Replaces the analytics script, so test runs never count as real visits. */
export const test = base.extend({
  page: async ({ page }, runTest) => {
    await page.route("https://cloud.umami.is/**", (route) =>
      route.fulfill({ contentType: "text/javascript", body: "" }),
    );
    await runTest(page);
  },
});

export { expect } from "@playwright/test";
