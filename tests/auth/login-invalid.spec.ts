import { test } from '@fixtures/test-fixtures';
import { INVALID_LOGIN_CASES } from '@data/login-data';

/**
 * Negative login suite — data-driven.
 *
 * The scenarios live in
 * [test-data/login/invalid-credentials.json](../../test-data/login/invalid-credentials.json);
 * this file only describes *how* a scenario is executed. Adding a case means
 * editing the JSON, not the test code.
 *
 * Independence: a rejected login establishes no session and creates no data, so
 * every case is self-contained and they can all run in parallel.
 */
test.describe('Login (invalid credentials) — ShopVN', () => {
  // Set up: start every case from a freshly loaded, signed-out login page.
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.expectNotAuthenticated();
  });

  // Tear down: make sure a rejected attempt really left nothing behind.
  test.afterEach(async ({ page }) => {
    await page
      .evaluate(() => {
        window.sessionStorage.clear();
        window.localStorage.clear();
      })
      .catch(() => {
        /* the page may already be closed */
      });
  });

  for (const testCase of INVALID_LOGIN_CASES) {
    test(`${testCase.id}: rejects login with ${testCase.title}`, async ({ loginPage }) => {
      await loginPage.login(testCase.username, testCase.password);

      // The app shows the expected message, keeps the user on /login,
      // and stores no session token.
      await loginPage.expectErrorMessage(testCase.expectedError);
      await loginPage.expectStillOnLoginPage();
      await loginPage.expectNotAuthenticated();
    });
  }
});
