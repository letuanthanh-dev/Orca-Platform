import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  timeout: 35_000,
  expect: { timeout: 9_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: './playwright-report', open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.ORCA_WEB_URL || 'http://localhost:8088',
    viewport: { width: 1440, height: 930 },
    locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh',
    screenshot: 'off', trace: 'off', video: 'off',
    actionTimeout: 9500, navigationTimeout: 20000,
  },
  projects: [{ name: 'chromium-desktop' }],
});