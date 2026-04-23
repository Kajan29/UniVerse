const { defineConfig, devices } = require('@playwright/test');

const adminIdentifier =
  process.env.PLAYWRIGHT_ADMIN_IDENTIFIER ||
  process.env.PLAYWRIGHT_ADMIN_EMAIL ||
  'admin@universe.edu';
const adminPassword = process.env.PLAYWRIGHT_ADMIN_PASSWORD || 'Admin@123';

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30 * 1000,
  expect: {
    timeout: 5 * 1000,
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    screenshot: 'on',
    video: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'dotnet run --project ../backend/UniVerse.Api.csproj --no-launch-profile',
      url: 'http://127.0.0.1:5001/swagger/index.html',
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
      env: {
        ...process.env,
        ASPNETCORE_ENVIRONMENT: process.env.ASPNETCORE_ENVIRONMENT || 'Development',
        ASPNETCORE_URLS: process.env.ASPNETCORE_URLS || 'http://127.0.0.1:5001',
        PLAYWRIGHT_ADMIN_IDENTIFIER: adminIdentifier,
        PLAYWRIGHT_ADMIN_EMAIL: process.env.PLAYWRIGHT_ADMIN_EMAIL || adminIdentifier,
        PLAYWRIGHT_ADMIN_PASSWORD: adminPassword,
        ADMIN_EMAIL: process.env.ADMIN_EMAIL || adminIdentifier,
        ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || adminPassword,
      },
    },
    {
      command: 'npm --prefix ../frontend run dev -- --host 127.0.0.1 --port 4173',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
  ],
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
