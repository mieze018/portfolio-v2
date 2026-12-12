import { defineConfig, devices } from '@playwright/test'

const previewURL = process.env.PREVIEW_URL
export default defineConfig({
  testDir: './tests/real-content',
  timeout: 120_000,
  workers: 2,
  forbidOnly: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: previewURL || 'http://127.0.0.1:4321',
    trace: 'retain-on-failure',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {},
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } },
    },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: previewURL
    ? undefined
    : {
        command: 'pnpm preview --host 127.0.0.1 --port 4321 --ignore-lock',
        url: 'http://127.0.0.1:4321',
        reuseExistingServer: false,
        env: { ASTRO_TELEMETRY_DISABLED: '1' },
      },
})
