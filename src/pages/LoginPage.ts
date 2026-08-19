import { Locator, Page, expect } from '@playwright/test';
import { ROUTES } from '@config/env';
import { BasePage } from './BasePage';
import type { TestCredentials } from '@data/accounts';

/** Page object for https://testing.platformforge.dev/login */
export class LoginPage extends BasePage {
  readonly path = ROUTES.login;

  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly heading: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = this.testId('login-username');
    this.passwordInput = this.testId('login-password');
    this.submitButton = this.testId('login-submit');
    // The app renders failures as <div class="error-message" role="alert">.
    this.errorMessage = page.locator('.error-message[role="alert"]');
    this.heading = page.locator('h2.login-title');
  }

  async waitUntilLoaded(): Promise<void> {
    await expect(this.usernameInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
    await expect(this.submitButton).toBeEnabled();
  }

  // -------------------------------------------------------------- actions

  async fillCredentials(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  /** Fills the form and submits it. Does **not** assume the login succeeds. */
  async login(username: string, password: string): Promise<void> {
    await this.fillCredentials(username, password);
    await this.submit();
  }

  /** Logs in and waits for the redirect away from `/login`. */
  async loginExpectingSuccess(username: string, password: string): Promise<void> {
    await this.login(username, password);
    await this.page.waitForURL(`**${ROUTES.home}`);
  }

  /** Convenience overload taking the credentials object straight from test data. */
  async loginAs(credentials: TestCredentials): Promise<void> {
    await this.loginExpectingSuccess(credentials.username, credentials.password);
  }

  /** Logs in, waits for the inline error and returns its text. */
  async loginExpectingFailure(username: string, password: string): Promise<string> {
    await this.login(username, password);
    await expect(this.errorMessage).toBeVisible();
    return this.getErrorText();
  }

  // ------------------------------------------------------------ assertions

  /** Error text with the leading "⚠️" decoration stripped. */
  async getErrorText(): Promise<string> {
    const text = (await this.errorMessage.innerText()).trim();
    return text.replace(/^⚠️\s*/, '');
  }

  async expectErrorMessage(expected: string): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
    expect(await this.getErrorText()).toBe(expected);
  }

  async expectNoError(): Promise<void> {
    await expect(this.errorMessage).toHaveCount(0);
  }

  /** Confirms the browser is still sitting on the login form. */
  async expectStillOnLoginPage(): Promise<void> {
    await this.expectOnPath(ROUTES.login);
    await expect(this.submitButton).toBeVisible();
  }

  /** Confirms no session was established. */
  async expectNotAuthenticated(): Promise<void> {
    expect(await this.getSessionToken()).toBeNull();
  }

  async getPasswordInputType(): Promise<string | null> {
    return this.passwordInput.getAttribute('type');
  }

  async getUsernameValue(): Promise<string> {
    return this.usernameInput.inputValue();
  }
}
