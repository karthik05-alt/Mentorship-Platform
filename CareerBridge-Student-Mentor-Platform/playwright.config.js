import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 60000, // Give each test 60s instead of 30s
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: 'http://localhost:5173',
    navigationTimeout: 45000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'Desktop Chrome', use: { ...devices['Desktop Chrome'] } },
    { name: 'Desktop Firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'Mobile View', use: { ...devices['iPhone 13'] } },
  ],
  reporter: 'html',
});
