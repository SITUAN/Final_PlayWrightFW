import { Locator, Page, expect } from '@playwright/test';
import { ROUTES } from '@config/env';
import { BasePage } from './BasePage';

/**
 * Order history (`/orders`).
 *
 * The checkout test creates a real order, so this page is what lets the test
 * clean up after itself — it deletes the one order it created and leaves every
 * pre-existing order untouched.
 */
export class OrdersPage extends BasePage {
  readonly path = ROUTES.orders;

  readonly title: Locator;
  readonly orderCards: Locator;
  readonly confirmDeleteButton: Locator;
  readonly deleteAllButton: Locator;

  constructor(page: Page) {
    super(page);
    this.title = this.testId('orders-title');
    this.orderCards = this.testId('order-card');
    this.confirmDeleteButton = this.testId('confirm-delete-btn');
    this.deleteAllButton = this.testId('delete-all-btn');
  }

  async waitUntilLoaded(): Promise<void> {
    await expect(this.title).toBeVisible();
  }

  /** The card for one specific order code. */
  orderCard(orderCode: string): Locator {
    return this.orderCards.filter({ hasText: orderCode });
  }

  /** Order codes currently listed on the page, without the leading "#". */
  async getOrderCodes(): Promise<string[]> {
    if ((await this.orderCards.count()) === 0) return [];
    const codes = await this.orderCards.evaluateAll((cards) =>
      cards.map((card) => (card.textContent?.match(/#([a-f0-9]+)/i) ?? [])[1]),
    );
    return codes.filter(Boolean) as string[];
  }

  async expectOrderVisible(orderCode: string): Promise<void> {
    await expect(this.orderCard(orderCode)).toHaveCount(1);
  }

  async expectOrderAbsent(orderCode: string): Promise<void> {
    await expect(this.orderCard(orderCode)).toHaveCount(0);
  }

  /** Recipient block of an order card, e.g. "👤 Hồ Sĩ Tuấn 📍 Hải Châu - Đà Nẵng". */
  recipientOf(orderCode: string): Locator {
    return this.orderCard(orderCode).locator('.order-recipient');
  }

  /** Payment label of an order card, e.g. "Tiền mặt (COD)". */
  paymentOf(orderCode: string): Locator {
    return this.orderCard(orderCode).locator('.order-payment');
  }

  /** Grand total of an order card. */
  totalOf(orderCode: string): Locator {
    return this.orderCard(orderCode).locator('.order-total');
  }

  /**
   * Deletes exactly one order, confirming the modal the application shows.
   * Deliberately scoped to a single code so no other order can be affected.
   */
  async deleteOrder(orderCode: string): Promise<void> {
    const card = this.orderCard(orderCode);
    await expect(card, `order #${orderCode} should be listed before deleting`).toHaveCount(1);

    await card.getByTestId('order-delete-btn').click();
    await this.confirmDeleteButton.click();
    await expect(card).toHaveCount(0);
  }
}
