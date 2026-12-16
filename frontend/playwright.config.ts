import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests: `npm run test:e2e`. They use the Chrome that is installed on this computer
 * (`E2E_CHANNEL=msedge` for Edge) and their own servers with demo data (`e2e/servers.mjs`).
 */
export default defineConfig({
  testDir: './e2e',
  // One shared database: tests run one after another, and each file starts from the demo data.
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  outputDir: './node_modules/.tmp/e2e',
  use: {
    ...devices['Desktop Chrome'],
    channel: process.env.E2E_CHANNEL ?? 'chrome',
    baseURL: 'http://localhost:5183',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node e2e/servers.mjs',
    url: 'http://localhost:5183/api/v1/health',
    timeout: 180_000,
    reuseExistingServer: false,
  },
})
