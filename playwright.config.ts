import { defineConfig, devices } from "@playwright/test";

const localUrl = "http://127.0.0.1:4173";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    // Set BASE_URL to run the same tests against a preview or the live site.
    baseURL: process.env.BASE_URL ?? localUrl,
    // Set PLAYWRIGHT_CHANNEL=chrome to use an installed Chrome.
    channel: process.env.PLAYWRIGHT_CHANNEL,
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "node e2e/serve-out.mjs",
        url: localUrl,
        reuseExistingServer: false,
      },
});
