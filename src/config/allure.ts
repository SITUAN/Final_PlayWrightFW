/**
 * Allure-specific configuration, kept out of `playwright.config.ts` so that
 * file stays about *running* tests rather than reporting them.
 */
import { ENV } from './env';

/**
 * The "Environment" widget on the Allure overview page.
 *
 * It answers the first question anyone asks about a red run — *what was this
 * run actually pointed at?* — which matters here because `BASE_URL` and the
 * credentials are overridable per environment.
 */
export const ALLURE_ENVIRONMENT: Record<string, string> = {
  'Base URL': ENV.baseURL,
  'API base': `${ENV.baseURL}${ENV.apiPath}`,
  Browser: 'chromium (Desktop Chrome)',
  Node: process.version,
  OS: `${process.platform} ${process.arch}`,
  'Run on': process.env.CI ? `CI — ${process.env.GITHUB_WORKFLOW ?? 'GitHub Actions'}` : 'local',
};

/**
 * Buckets for the "Categories" tab.
 *
 * Allure compiles these with `java.util.regex` and matches them against the
 * *whole* error message, so two flags are not optional here:
 *
 * - `(?s)` — Playwright errors are multi-line: the summary, a blank line,
 *   then the locator and the call log. Without DOTALL a leading `.*` stops
 *   at the first newline and nothing ever matches.
 * - `(?i)` — the same condition is worded both ways across Playwright versions
 *   ("Timeout ... exceeded" vs "Timed out ...").
 *
 * Order matters: Allure takes the first bucket that matches, so the specific
 * patterns come first and the catch-alls last.
 */
export const ALLURE_CATEGORIES = [
  {
    name: 'Rate limited by the API',
    messageRegex: '(?si).*(429|too many requests|rate limit).*',
    matchedStatuses: ['failed', 'broken'],
    description:
      'The app throttles /api/auth/*. Lower the worker count rather than treating this as a product bug.',
  },
  {
    name: 'Element not found',
    messageRegex:
      '(?si).*(element[(]s[)] not found|resolved to 0 elements|strict mode violation|' +
      'waiting for locator).*',
    matchedStatuses: ['failed', 'broken'],
    description:
      'A selector no longer matches anything. Usually a page object that has drifted from the UI.',
  },
  {
    name: 'Timeout',
    messageRegex: '(?si).*(timeout .* exceeded|timed out|exceeded while running).*',
    matchedStatuses: ['failed', 'broken'],
    description:
      'The app never reached the expected state in time — a slow environment, or a real hang.',
  },
  {
    name: 'Assertion failed',
    messageRegex: '(?si).*(expect[(]|assertionerror).*',
    matchedStatuses: ['failed'],
    description:
      'The app answered, but not with what the test expected — the interesting bucket.',
  },
  {
    name: 'Infrastructure problem',
    matchedStatuses: ['broken'],
    description:
      'Blew up before it could assert anything — a bad fixture, a network error, a crashed browser.',
  },
  {
    name: 'Skipped on purpose',
    matchedStatuses: ['skipped'],
  },
];
