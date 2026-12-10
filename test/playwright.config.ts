import { defineConfig, devices } from '@playwright/test'
import type { Impl } from './helpers/fixtures'

const PORT = Number(process.env.FLIPBOOK_TEST_PORT || 47311)
const impl = (process.env.IMPL || 'legacy-vue3') as Impl

// Numeric/visual layers are recorded from Chromium; other engines run the behavior specs only.
const behaviorOnly = /\.(golden|visual)\.spec\.ts$/

const projects = [
  { name: 'chromium', use: { ...devices['Desktop Chrome'], impl } },
  { name: 'firefox', testIgnore: behaviorOnly, use: { ...devices['Desktop Firefox'], impl } },
  { name: 'webkit', testIgnore: behaviorOnly, use: { ...devices['Desktop Safari'], impl } },
]
// Second oracle: the Vue 2 build must satisfy the very same specs and goldens.
if (impl === 'legacy-vue3') {
  projects.push({ name: 'chromium-vue2', use: { ...devices['Desktop Chrome'], impl: 'legacy-vue2' as Impl } })
}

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
    env: { FLIPBOOK_TEST_PORT: String(PORT), ...(process.env.FLIPBOOK_DIST ? { FLIPBOOK_DIST: process.env.FLIPBOOK_DIST } : {}), ...(process.env.FLIPBOOK_EXTRA_ROOT ? { FLIPBOOK_EXTRA_ROOT: process.env.FLIPBOOK_EXTRA_ROOT } : {}) },
  },
  projects,
})
