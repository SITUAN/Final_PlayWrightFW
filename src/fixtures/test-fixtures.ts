import { test as base, expect } from '@playwright/test';
import { ApiClient } from '@api/ApiClient';
import { LoginPage } from '@pages/LoginPage';
import { HomePage } from '@pages/HomePage';
import { CartPage } from '@pages/CartPage';
import { CheckoutPage } from '@pages/CheckoutPage';
import { OrdersPage } from '@pages/OrdersPage';

/**
 * Fixtures wire the page objects and the API client into every test, so a spec
 * declares what it needs instead of constructing them by hand.
 *
 * The page objects are test-scoped and bound to that test's own browser context.
 * `api` is worker-scoped: one API context per worker rather than per test.
 */
type WorkerFixtures = {
  api: ApiClient;
};

type TestFixtures = {
  loginPage: LoginPage;
  homePage: HomePage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  ordersPage: OrdersPage;
};

export const test = base.extend<TestFixtures, WorkerFixtures>({
  api: [
    async ({}, use) => {
      const client = await ApiClient.create();
      await use(client);
      await client.dispose();
    },
    { scope: 'worker' },
  ],

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },

  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },

  ordersPage: async ({ page }, use) => {
    await use(new OrdersPage(page));
  },
});

export { expect };
