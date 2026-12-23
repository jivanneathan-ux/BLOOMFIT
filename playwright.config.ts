import { defineConfig, devices } from "@playwright/test";

/**
 * Runs against a real database, by default the one from `supabase start`. The tests make
 * two new accounts, walk through the whole app with them and delete them at the end.
 * See docs/TESTING.md.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000";
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  // Every test shares the same two accounts, so they run one after another.
  workers: 1,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL,
    locale: "en-GB",
    timezoneId: "Asia/Kuala_Lumpur",
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure",
    launchOptions: {
      executablePath: process.env.E2E_CHROMIUM || undefined,
      args: process.env.E2E_CHROMIUM_ARGS?.split(" ").filter(Boolean),
    },
  },
  projects: [
    { name: "accounts", testMatch: "accounts.setup.ts", teardown: "goodbye", use: phone },
    { name: "phone", testMatch: "*.spec.ts", dependencies: ["accounts"], use: phone },
    {
      name: "desktop",
      testMatch: "7-screens.spec.ts",
      dependencies: ["phone"],
      use: devices["Desktop Chrome"],
    },
    { name: "goodbye", testMatch: "accounts.teardown.ts", use: phone },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run build && npm run start",
        url: baseURL,
        timeout: 240_000,
        reuseExistingServer: true,
        env: { ALLOW_INSECURE_COOKIES: "true" },
      },
});
