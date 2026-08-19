import { Locator, Page, expect } from '@playwright/test';
import { ROUTES } from '@config/env';
import { BasePage } from './BasePage';

/** A product as displayed on the home page grid. */
export interface ProductSummary {
  name: string;
  /** Formatted exactly as shown, e.g. "199.000đ". */
  price: string;
}

/**
 * Landing page after a successful login (`/home`):
 * the authenticated header plus the featured-product grid.
 */
export class HomePage extends BasePage {
  readonly path = ROUTES.home;

  // header
  readonly username: Locator;
  readonly profileLink: Locator;
  readonly logoutButton: Locator;
  readonly avatarPlaceholder: Locator;
  readonly cartButton: Locator;
  readonly cartBadge: Locator;
  readonly ordersButton: Locator;

  // product grid
  readonly productCards: Locator;

  constructor(page: Page) {
    super(page);
    this.username = this.testId('header-username');
    this.profileLink = this.testId('header-profile-link');
    this.logoutButton = this.testId('logout-btn');
    this.avatarPlaceholder = this.testId('header-avatar-placeholder');
    // The header controls carry no data-testid, so they are addressed by class.
    this.cartButton = page.locator('header .cart-btn');
    this.cartBadge = page.locator('header .cart-btn .cart-badge');
    this.ordersButton = page.locator('header .orders-btn');
    this.productCards = page.locator('.product-card');
  }

  async waitUntilLoaded(): Promise<void> {
    await expect(this.logoutButton).toBeVisible();
    await expect(this.productCards.first()).toBeVisible();
  }

  /** The header greets the user as "Xin chào, <name>". */
  async getGreeting(): Promise<string> {
    return (await this.username.innerText()).trim();
  }

  /** Confirms the authenticated header is rendered on `/home`. */
  async expectLoggedIn(): Promise<void> {
    await this.expectOnPath(ROUTES.home);
    await expect(this.username).toBeVisible();
    await expect(this.logoutButton).toBeVisible();
  }

  /** Same as `expectLoggedIn()`, and additionally checks the displayed name. */
  async expectLoggedInAs(displayName: string): Promise<void> {
    await this.expectLoggedIn();
    await expect(this.username).toContainText(displayName);
  }

  // ------------------------------------------------------------- products

  /** Nth product card, 0-based. */
  productCard(index: number): Locator {
    return this.productCards.nth(index);
  }

  /** Name and price of a product, read from its card. */
  async getProduct(index: number): Promise<ProductSummary> {
    const card = this.productCard(index);
    return {
      name: (await card.locator('.product-name').innerText()).trim(),
      price: (await card.locator('.product-price').innerText()).trim(),
    };
  }

  /**
   * Clicks "Thêm vào giỏ" on a product and returns what was added, so the test
   * can assert the cart against the real product instead of a hard-coded name.
   */
  async addProductToCart(index: number): Promise<ProductSummary> {
    const product = await this.getProduct(index);
    await this.productCard(index).locator('button.add-to-cart').click();
    return product;
  }

  /** Convenience wrapper for the first product in the grid. */
  async addFirstProductToCart(): Promise<ProductSummary> {
    return this.addProductToCart(0);
  }

  // ----------------------------------------------------------------- cart

  /** Item count shown on the cart badge; `0` when the badge is absent. */
  async getCartCount(): Promise<number> {
    if ((await this.cartBadge.count()) === 0) return 0;
    return Number((await this.cartBadge.innerText()).trim());
  }

  async expectCartCount(expected: number): Promise<void> {
    if (expected === 0) {
      await expect(this.cartBadge).toHaveCount(0);
      return;
    }
    await expect(this.cartBadge).toHaveText(String(expected));
  }

  /** Opens the cart via the header icon. */
  async openCart(): Promise<void> {
    await this.cartButton.click();
    await this.page.waitForURL(`**${ROUTES.cart}`);
  }

  /** Opens the order history via the header button. */
  async openOrders(): Promise<void> {
    await this.ordersButton.click();
    await this.page.waitForURL(`**${ROUTES.orders}`);
  }

  /** Clicks "Đăng xuất" and waits to land back on the login page. */
  async logout(): Promise<void> {
    await this.logoutButton.click();
    await this.page.waitForURL(`**${ROUTES.login}`);
  }
}
