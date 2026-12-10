import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.FLIPBOOK_TEST_PORT || 47311);

const projects = [
  { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  { name: "webkit", use: { ...devices["Desktop Safari"] } },
];

export default defineConfig({
  testDir: "./specs",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"]],
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1000, height: 800 },
    deviceScaleFactor: 1,
    launchOptions: {},
  },
  webServer: {
    command: "node server/server.mjs",
    port: PORT,
    reuseExistingServer: false,
    env: { FLIPBOOK_TEST_PORT: String(PORT) },
  },
  projects,
});
