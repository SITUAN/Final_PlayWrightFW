import { Locator, Page, expect } from '@playwright/test';
import { ROUTES } from '@config/env';
import { PAYMENT_METHOD, type PaymentMethod, type ShippingInfo } from '@data/checkout-data';
import { BasePage } from './BasePage';

/**
 * Checkout page (`/checkout`) — recipient form, payment method, and the
 * confirmation panel the application swaps in once the order is placed.
 */
export class CheckoutPage extends BasePage {
  readonly path = ROUTES.checkout;

  // form
  readonly title: Locator;
  readonly nameInput: Locator;
  readonly phoneInput: Locator;
  readonly addressInput: Locator;
  readonly codOption: Locator;
  readonly cardOption: Locator;
  readonly submitButton: Locator;
  readonly backToCartButton: Locator;

  // order summary panel
  readonly summaryItem: Locator;
  readonly summaryTotal: Locator;

  // success panel
  readonly successHeading: Locator;
  readonly successPanel: Locator;
  readonly continueButton: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.locator('.checkout-title');
    this.nameInput = this.testId('checkout-name');
    this.phoneInput = this.testId('checkout-phone');
    this.addressInput = this.testId('checkout-address');
    this.codOption = page.locator(`input[name="paymentMethod"][value="${PAYMENT_METHOD.cod}"]`);
    this.cardOption = page.locator(`input[name="paymentMethod"][value="${PAYMENT_METHOD.card}"]`);
    this.submitButton = this.testId('checkout-submit');
    this.backToCartButton = this.testId('checkout-back');

    this.summaryItem = page.locator('.summary-item');
    this.summaryTotal = page.locator('.summary-total-price');

    this.successHeading = this.testId('checkout-success-heading');
    this.successPanel = page.locator('.checkout-success');
    this.continueButton = this.testId('checkout-continue');
  }

  async waitUntilLoaded(): Promise<void> {
    await expect(this.nameInput).toBeVisible();
    await expect(this.submitButton).toBeEnabled();
  }

  // ------------------------------------------------------------- actions

  async fillShippingInfo(info: ShippingInfo): Promise<void> {
    await this.nameInput.fill(info.name);
    await this.phoneInput.fill(info.phone);
    await this.addressInput.fill(info.address);
  }

  /** Selects a payment method. COD is pre-selected by the application. */
  async selectPaymentMethod(method: PaymentMethod): Promise<void> {
    const option = method === PAYMENT_METHOD.cod ? this.codOption : this.cardOption;
    await option.check();
  }

  /** Submits the order and waits for the confirmation panel. */
  async placeOrder(): Promise<void> {
    await this.submitButton.click();
    await expect(this.successHeading).toBeVisible();
  }

  // ---------------------------------------------------------- assertions

  async expectShippingInfo(info: ShippingInfo): Promise<void> {
    await expect(this.nameInput).toHaveValue(info.name);
    await expect(this.phoneInput).toHaveValue(info.phone);
    await expect(this.addressInput).toHaveValue(info.address);
  }

  async expectPaymentMethodSelected(method: PaymentMethod): Promise<void> {
    const [selected, other] =
      method === PAYMENT_METHOD.cod ? [this.codOption, this.cardOption] : [this.cardOption, this.codOption];
    await expect(selected).toBeChecked();
    await expect(other).not.toBeChecked();
  }

  /** Grand total shown in the right-hand order summary, e.g. "199.000đ". */
  async getSummaryTotal(): Promise<string> {
    return (await this.summaryTotal.innerText()).trim();
  }

  // ---------------------------------------------------------- confirmation

  /**
   * Order code from the confirmation panel, without the leading "#".
   * Returns `null` when the panel does not show one.
   */
  async getOrderCode(): Promise<string | null> {
    const text = await this.successPanel.innerText();
    return text.match(/#([a-f0-9]+)/i)?.[1] ?? null;
  }

  async expectOrderPlaced(info: ShippingInfo, total: string): Promise<void> {
    await expect(this.successHeading).toBeVisible();
    await expect(this.successPanel).toContainText(info.name);
    await expect(this.successPanel).toContainText(info.address);
    await expect(this.successPanel).toContainText(total);
    await expect(this.continueButton).toBeVisible();
  }

  /** The confirmation panel labels a COD order "Tiền mặt khi nhận hàng". */
  async expectPaidByCod(): Promise<void> {
    await expect(this.successPanel).toContainText('Tiền mặt khi nhận hàng');
  }
}
