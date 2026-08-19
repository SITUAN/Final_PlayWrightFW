import { defineConfig, devices, type ReporterDescription } from '@playwright/test';
import { ENV } from './src/config/env';
import { ALLURE_CATEGORIES, ALLURE_ENVIRONMENT } from './src/config/allure';

/**
 * Allure is the primary report; the built-in HTML report is kept alongside it
 * because it is the only one that plays back traces and videos.
 *
 * `detail: false` drops Playwright's own `pw:api` entries (every click, every
 * `expect`) from the Allure step tree. The specs already narrate themselves
 * with `test.step`, and keeping both would bury those titles under the noise.
 */
const reporters: ReporterDescription[] = [
  ['list'],
  ['html', { open: 'never' }],
  [
    'allure-playwright',
    {
      resultsDir: 'allure-results',
      detail: false,
      environmentInfo: ALLURE_ENVIRONMENT,
      categories: ALLURE_CATEGORIES,
    },
  ],
];

/* Annotates failures inline on the pull request diff. */
if (process.env.CI) reporters.push(['github']);

/**
 * https://playwright.dev/docs/test-configuration
 *
 * `tests/` holds specs only; the framework (pages, api, fixtures, data, config)
 * lives under `src/` and is reached through the `@…` aliases in tsconfig.json.
 */
export default defineConfig({
  testDir: './tests',

  /* Wipes stale allure-results so a report never mixes two runs together. */
  globalSetup: './src/config/global-setup.ts',

  /* Tests only read — each gets its own browser context and leaves no state
     behind, so files and tests inside a file can safely run at the same time. */
  fullyParallel: true,

  /* The app under test rate-limits /api/auth/*, so keep concurrency moderate. */
  workers: process.env.CI ? 2 : 4,

  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,

  /* Retry on CI only. */
  retries: process.env.CI ? 2 : 0,

  reporter: reporters,

  /* The app is remote, so allow generous but bounded waits. */
  timeout: 60_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: ENV.baseURL,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,

    /* Page objects address elements through data-testid. */
    testIdAttribute: 'data-testid',

    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    /* Enable when you want cross-browser coverage. Note that each extra project
       multiplies the number of login calls, which the API rate-limits.
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    */
  ],
});
