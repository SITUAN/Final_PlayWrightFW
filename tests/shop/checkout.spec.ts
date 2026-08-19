import { test, expect } from '@fixtures/test-fixtures';
import { STANDARD_ACCOUNT } from '@data/accounts';
import { PAYMENT_METHOD, SHIPPING_INFO } from '@data/checkout-data';
import type { ProductSummary } from '@pages/HomePage';

/**
 * Checkout test suite — add to cart → verify cart → pay with COD.
 *
 * Design notes
 * ------------
 * POM ............ every interaction goes through HomePage / CartPage /
 *                  CheckoutPage / OrdersPage; the spec contains no selectors.
 * Hooks .......... beforeEach signs in and starts from an empty cart;
 *                  afterEach deletes the order the test created.
 * Independence ... the cart lives in the browser's localStorage and each test
 *                  gets a fresh context, so the test starts from an empty cart
 *                  no matter what ran before. The one piece of server-side
 *                  state it creates — the order — it removes again.
 */
test.describe('Checkout — ShopVN', () => {
  /** Order created by the running test, deleted in `afterEach`. */
  let orderCode: string | null = null;

  // Set up: sign in and land on the product grid with an empty cart.
  test.beforeEach(async ({ loginPage, homePage }) => {
    orderCode = null;

    await loginPage.open();
    await loginPage.loginAs(STANDARD_ACCOUNT);
    await homePage.waitUntilLoaded();
    await homePage.expectCartCount(0);
  });

  // Tear down: remove the order this test placed, then clear client-side state.
  // Scoped to this test's own order code, so pre-existing orders are untouched.
  test.afterEach(async ({ ordersPage, page }) => {
    if (orderCode) {
      await test.step(`Tear down: delete order #${orderCode}`, async () => {
        await ordersPage.open();
        await ordersPage.deleteOrder(orderCode!);
      });
    }

    await page
      .evaluate(() => {
        window.sessionStorage.clear();
        window.localStorage.clear();
      })
      .catch(() => {
        /* the page may already be closed */
      });
  });

  test('TC-CART-01: adds the first product to the cart and pays with COD', async ({
    homePage,
    cartPage,
    checkoutPage,
    ordersPage,
  }) => {
    // --- Add the first product ------------------------------------------
    const product: ProductSummary = await test.step('Add the first product to the cart', async () => {
      const added = await homePage.addFirstProductToCart();
      await homePage.expectCartCount(1);
      return added;
    });

    // --- 1. Verify the cart ---------------------------------------------
    await test.step('Verify the cart contents', async () => {
      await homePage.openCart();
      await cartPage.waitUntilLoaded();

      // Exactly the product we added, quantity 1, line total and grand total
      // both equal to its price.
      await cartPage.expectContainsOnly(product, 1);
      await expect(cartPage.shippingFee).toBeVisible();
    });

    // --- 2. Enter the recipient details ---------------------------------
    await test.step('Fill in the recipient details', async () => {
      await cartPage.proceedToCheckout();
      await checkoutPage.waitUntilLoaded();

      await checkoutPage.fillShippingInfo(SHIPPING_INFO);
      await checkoutPage.expectShippingInfo(SHIPPING_INFO);

      // The order summary still shows the same product and price.
      await expect(checkoutPage.summaryItem).toContainText(product.name);
      expect(await checkoutPage.getSummaryTotal()).toBe(product.price);
    });

    // --- 3. Pay with COD -------------------------------------------------
    await test.step('Place the order with COD', async () => {
      await checkoutPage.selectPaymentMethod(PAYMENT_METHOD.cod);
      await checkoutPage.expectPaymentMethodSelected(PAYMENT_METHOD.cod);

      await checkoutPage.placeOrder();

      await checkoutPage.expectOrderPlaced(SHIPPING_INFO, product.price);
      await checkoutPage.expectPaidByCod();

      orderCode = await checkoutPage.getOrderCode();
      expect(orderCode, 'the confirmation should show an order code').toBeTruthy();
    });

    // --- The order really exists, with the details we submitted ----------
    await test.step('Verify the order in the order history', async () => {
      await ordersPage.open();

      await ordersPage.expectOrderVisible(orderCode!);
      await expect(ordersPage.recipientOf(orderCode!)).toContainText(SHIPPING_INFO.name);
      await expect(ordersPage.recipientOf(orderCode!)).toContainText(SHIPPING_INFO.address);
      await expect(ordersPage.paymentOf(orderCode!)).toContainText('Tiền mặt');
      await expect(ordersPage.totalOf(orderCode!)).toHaveText(product.price);
    });
  });
});
