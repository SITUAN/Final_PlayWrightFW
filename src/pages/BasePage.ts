import { Locator, Page, expect } from '@playwright/test';
import { ENV } from '@config/env';

/**
 * Shared behaviour for every page object: navigation, waiting and access to the
 * client-side session the application keeps in `sessionStorage`.
 */
export abstract class BasePage {
  /** Route this page lives at, e.g. `/login`. */
  abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  get url(): string {
    return `${ENV.baseURL}${this.path}`;
  }

  /** Opens the page and waits for it to be interactive. */
  async open(): Promise<this> {
    await this.page.goto(this.url, { waitUntil: 'domcontentloaded' });
    await this.waitUntilLoaded();
    return this;
  }

  /** Navigates to any route, without assuming which page renders. */
  async navigateTo(path: string): Promise<void> {
    await this.page.goto(`${ENV.baseURL}${path}`, { waitUntil: 'domcontentloaded' });
  }

  /** Each page decides what "loaded" means for it. */
  abstract waitUntilLoaded(): Promise<void>;

  async currentPath(): Promise<string> {
    return new URL(this.page.url()).pathname;
  }

  async expectOnPath(path: string): Promise<void> {
    await expect(this.page).toHaveURL(new RegExp(`${path.replace('/', '\\/')}(\\?.*)?$`));
  }

  async reload(): Promise<void> {
    await this.page.reload({ waitUntil: 'domcontentloaded' });
  }

  // ----------------------------------------------------------- session state

  /** The JWT the SPA stores after a successful login (`sessionStorage.token`). */
  async getSessionToken(): Promise<string | null> {
    return this.page.evaluate(() => window.sessionStorage.getItem('token'));
  }

  /** The user object the SPA caches alongside the token. */
  async getSessionUser<T = { id: string; username: string; name: string; role: string }>(): Promise<T | null> {
    const raw = await this.page.evaluate(() => window.sessionStorage.getItem('user'));
    return raw ? (JSON.parse(raw) as T) : null;
  }

  /** Wipes client-side state so a test never inherits another test's session. */
  async clearSession(): Promise<void> {
    await this.page.evaluate(() => {
      window.sessionStorage.clear();
      window.localStorage.clear();
    });
  }

  protected testId(id: string): Locator {
    return this.page.getByTestId(id);
  }
}
