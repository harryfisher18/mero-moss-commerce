import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const E2E_DB_PATH = ".data/e2e.db";

/** Shopper-facing specs, also run on WebKit. */
const STOREFRONT_SPECS = [
  "journey-shopper-to-order.spec.ts",
  "collections.spec.ts",
  "product.spec.ts",
  "cart.spec.ts",
  "checkout.spec.ts",
  "search.spec.ts",
  "help.spec.ts",
  "advisor.spec.ts",
];

/**
 * E2E tests run against a production build (`npm run build` first) served with an
 * isolated database that is recreated from seed data on every run.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    // The keyboard-only journey is a desktop concern: phones have no Tab key.
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"] },
      testIgnore: ["keyboard-journey.spec.ts"],
    },
    // Safari's engine on an iPhone. Storefront specs only: these are the pages iPhone shoppers
    // use, and running everything a third time would double the E2E time for little gain.
    {
      name: "mobile-webkit",
      use: { ...devices["iPhone 15"] },
      testMatch: STOREFRONT_SPECS,
    },
  ],
  webServer: {
    command: `npm run db:reset && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { MERO_MOSS_DB_PATH: E2E_DB_PATH, NEXT_TELEMETRY_DISABLED: "1" },
  },
});
