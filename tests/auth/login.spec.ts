import { test, expect } from '@fixtures/test-fixtures';
import { STANDARD_ACCOUNT } from '@data/accounts';

/**
 * Login test suite — https://testing.platformforge.dev/login
 *
 * A single happy-path case: log in with the pre-existing account
 * `STANDARD_ACCOUNT` and verify the application really signed the user in.
 *
 * Design notes
 * ------------
 * POM ............ every interaction goes through LoginPage / HomePage;
 *                  the spec contains no selectors.
 * Hooks .......... beforeEach opens the login page and asserts a signed-out
 *                  start; afterEach clears the client-side session.
 * Independence ... the test creates no data and leaves no state behind, so it
 *                  can run alone, repeatedly, or in parallel with others.
 */
test.describe('Login — ShopVN', () => {
  // Set up: start every test from a freshly loaded, signed-out login page.
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.expectNotAuthenticated();
  });

  // Tear down: drop any client-side session this test created.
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

  test('TC-LOGIN-01: logs in successfully with valid credentials', async ({
    loginPage,
    homePage,
  }) => {
    await loginPage.loginAs(STANDARD_ACCOUNT);

    // The app redirected to /home and renders the authenticated header.
    await homePage.expectLoggedIn();

    // A session was actually established, for the account we signed in with.
    expect(await homePage.getSessionToken()).toBeTruthy();

    const sessionUser = await homePage.getSessionUser();
    expect(sessionUser).toMatchObject({ username: STANDARD_ACCOUNT.username });
    expect(sessionUser?.name).toBeTruthy();

    // The header greets that same user by name.
    await expect(homePage.username).toContainText(sessionUser!.name);
  });
});
