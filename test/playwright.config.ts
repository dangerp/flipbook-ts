import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.FLIPBOOK_TEST_PORT || 47311)

// Numeric/visual layers are recorded from Chromium; other engines run the behavior specs only.
const behaviorOnly = /\.(golden|visual)\.spec\.ts$/

const projects = [
  { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  { name: 'firefox', testIgnore: behaviorOnly, use: { ...devices['Desktop Firefox'] } },
  { name: 'webkit', testIgnore: behaviorOnly, use: { ...devices['Desktop Safari'] } },
]

export default defineConfig({
  testDir: './specs',
  snapshotPathTemplate: '{testDir}/../__screenshots__/{testFilePath}/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1000, height: 800 },
    deviceScaleFactor: 1,
    launchOptions: {},
  },
  webServer: {
    command: 'node server/server.mjs',
    port: PORT,
    reuseExistingServer: false,
    env: { FLIPBOOK_TEST_PORT: String(PORT) },
  },
  projects,
})
