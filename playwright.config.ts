import { defineConfig, devices } from "@playwright/test";

// The evaluator starts both servers — there is intentionally NO webServer block.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1, // specs share one database
  retries: 0,
  timeout: 30000,
  reporter: [
    ["list"],
    [
      "json",
      { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || "test-results/results.json" },
    ],
  ],
  use: {
    baseURL: process.env.UI_BASE_URL || process.env.BASE_URL || "http://127.0.0.1:5173",
    trace: "off",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
