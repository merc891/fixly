import { defineConfig, devices } from '@playwright/test'

const publishedUrl = process.env.FIXLY_TEST_URL

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: (publishedUrl ?? 'http://127.0.0.1:4173').replace(/\/?$/, '/'),
    trace: 'retain-on-failure',
  },
  webServer: publishedUrl ? undefined : {
    command: 'npm run dev -- --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'mobile-webkit', use: { ...devices['iPhone 15'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
})
