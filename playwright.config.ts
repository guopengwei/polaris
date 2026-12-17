import { defineConfig } from "@playwright/test";

const clinicalGate = process.env.PLAYWRIGHT_REQUIRE_ATTENTION === "true";
const baseURL = process.env.PLAYWRIGHT_BASE_URL;
if (!baseURL) {
  throw new Error(
    "PLAYWRIGHT_BASE_URL is required for browser accessibility checks.",
  );
}

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: process.env.CI && !clinicalGate ? 1 : 0,
  reporter: clinicalGate
    ? [["github"], ["./scripts/quality/staging-browser.ts"]]
    : process.env.CI
      ? "github"
      : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : undefined,
  },
  projects: [
    {
      name: "chromium-375",
      use: { browserName: "chromium", viewport: { width: 375, height: 812 } },
    },
    {
      name: "chromium-768",
      use: { browserName: "chromium", viewport: { width: 768, height: 1024 } },
    },
    {
      name: "chromium-1024",
      use: { browserName: "chromium", viewport: { width: 1024, height: 768 } },
    },
    {
      name: "chromium-1440",
      use: { browserName: "chromium", viewport: { width: 1440, height: 900 } },
    },
  ],
});
