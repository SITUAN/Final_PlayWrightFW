import { Locator, Page, expect } from '@playwright/test';
import { ROUTES } from '@config/env';
import { BasePage } from './BasePage';
import type { ProductSummary } from './HomePage';

/**
 * Shopping cart (`/cart`).
 *
 * The page carries no `data-testid`, so elements are addressed through the
 * stable class names the application renders.
 */
export class CartPage extends BasePage {
  readonly path = ROUTES.cart;

  readonly title: Locator;
  readonly items: Locator;
  readonly summaryTotal: Locator;
  readonly shippingFee: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingLink: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.locator('.cart-title');
    this.items = page.locator('.cart-item');
    this.summaryTotal = page.locator('.summary-total');
    this.shippingFee = page.locator('.summary-row .free');
    this.checkoutButton = page.locator('.checkout-btn');
    this.continueShoppingLink = page.locator('.back-btn');
  }

  async waitUntilLoaded(): Promise<void> {
    await expect(this.title).toBeVisible();
  }

  /** Nth line item in the cart, 0-based. */
  item(index: number): Locator {
    return this.items.nth(index);
  }

  async getItemCount(): Promise<number> {
    return this.items.count();
  }

  async getItemName(index = 0): Promise<string> {
    return (await this.item(index).locator('.item-name').innerText()).trim();
  }

  /** Unit price as rendered, e.g. "199.000đ / cái". */
  async getItemUnitPrice(index = 0): Promise<string> {
    return (await this.item(index).locator('.item-unit-price').innerText()).trim();
  }

  async getItemQuantity(index = 0): Promise<number> {
    return Number((await this.item(index).locator('.qty-value').innerText()).trim());
  }

  async getItemTotal(index = 0): Promise<string> {
    return (await this.item(index).locator('.item-total').innerText()).trim();
  }

  /** Grand total from the summary panel, e.g. "199.000đ". */
  async getSummaryTotal(): Promise<string> {
    const text = (await this.summaryTotal.innerText()).trim();
    // The row reads "Tổng cộng\n199.000đ" — keep the amount only.
    return text.split('\n').pop()!.trim();
  }

  // ---------------------------------------------------------- assertions

  /**
   * Verifies the cart holds exactly this product, at this quantity, and that
   * the line total and grand total agree with the product's price.
   */
  async expectContainsOnly(product: ProductSummary, quantity = 1): Promise<void> {
    await expect(this.items).toHaveCount(1);
    await expect(this.title).toContainText(`(${quantity})`);

    await expect(this.item(0).locator('.item-name')).toHaveText(product.name);
    expect(await this.getItemUnitPrice(0)).toContain(product.price);
    expect(await this.getItemQuantity(0)).toBe(quantity);

    if (quantity === 1) {
      expect(await this.getItemTotal(0)).toBe(product.price);
      expect(await this.getSummaryTotal()).toBe(product.price);
    }
  }

  async expectEmpty(): Promise<void> {
    await expect(this.items).toHaveCount(0);
  }

  // ------------------------------------------------------------- actions

  /** Clicks "Thanh toán ngay" and waits for the checkout page. */
  async proceedToCheckout(): Promise<void> {
    await this.checkoutButton.click();
    await this.page.waitForURL(`**${ROUTES.checkout}`);
  }

  async increaseQuantity(index = 0): Promise<void> {
    await this.item(index).locator('.qty-btn', { hasText: '+' }).click();
  }

  async removeItem(index = 0): Promise<void> {
    await this.item(index).locator('.remove-btn').click();
  }
}
