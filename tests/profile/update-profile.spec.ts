import { test, expect } from '@fixtures/test-fixtures';
import { STANDARD_ACCOUNT } from '@data/accounts';
import { buildUpdatedFullName } from '@data/profile-data';

/**
 * Profile test suite — update the account's full name through the API.
 * https://testing.platformforge.dev/api-docs/#/Profile/patch_profile
 *
 * Design notes
 * ------------
 * Hooks .......... beforeEach signs in via API and records the current name;
 *                  afterEach writes it back, so the shared account is restored
 *                  even when the test fails half-way.
 * Independence ... the test captures and restores the name it found, so it does
 *                  not care what the name was before and leaves nothing behind.
 * POM ............ the UI cross-check goes through LoginPage / HomePage; the
 *                  spec contains no selectors.
 *
 * The account is shared with the other specs, so this file runs its cases
 * serially — two renames at the same time would race on the same field.
 */
test.describe.configure({ mode: 'serial' });

test.describe('Profile — ShopVN', () => {
  let token: string;
  /** Name the account had before the test touched it. */
  let originalName: string;

  // Set up: authenticate over the API and remember the current full name.
  test.beforeEach(async ({ api }) => {
    const auth = await api.auth.login(STANDARD_ACCOUNT.username, STANDARD_ACCOUNT.password);
    token = auth.token;

    const profile = await api.profile.get(token);
    originalName = profile.name;
    expect(originalName, 'the account should start with a name').toBeTruthy();
  });

  // Tear down: put the original name back and prove it was restored.
  test.afterEach(async ({ api }) => {
    await test.step(`Tear down: restore the full name to "${originalName}"`, async () => {
      const restored = await api.profile.updateFullName(token, originalName);
      expect(restored.name).toBe(originalName);
    });
  });

  test('TC-PROFILE-01: updates the account full name via PATCH /profile', async ({
    api,
    loginPage,
    homePage,
  }) => {
    const newName = buildUpdatedFullName();
    expect(newName).not.toBe(originalName);

    // --- Update ----------------------------------------------------------
    const updated = await test.step('PATCH /profile with the new full name', async () =>
      api.profile.updateFullName(token, newName),
    );

    // The response carries the new name and changes nothing else.
    expect(updated).toMatchObject({
      username: STANDARD_ACCOUNT.username,
      name: newName,
      role: 'customer',
    });

    // --- Verify it was persisted ----------------------------------------
    await test.step('Verify the change through the API', async () => {
      const profile = await api.profile.get(token);
      expect(profile.name).toBe(newName);

      // The same name is reported by the identity endpoint.
      const me = await api.auth.me(token);
      expect(me.name).toBe(newName);
      expect(me.id).toBe(updated.id);
    });

    // --- Verify the UI reflects it --------------------------------------
    await test.step('Verify the new name greets the user in the UI', async () => {
      await loginPage.open();
      await loginPage.loginAs(STANDARD_ACCOUNT);

      await homePage.expectLoggedInAs(newName);
    });
  });
});
