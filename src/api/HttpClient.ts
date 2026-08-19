import { APIRequestContext, APIResponse } from '@playwright/test';
import { API_BASE } from '@config/env';

/** `/auth/*` is rate limited (HTTP 429) — back off and retry. */
const RATE_LIMIT_RETRIES = 4;
const RATE_LIMIT_BASE_DELAY_MS = 1_500;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Transport concerns shared by every API module: URL building, auth headers,
 * rate-limit retries and error unwrapping.
 */
export abstract class HttpClient {
  constructor(protected readonly request: APIRequestContext) {}

  protected url(path: string): string {
    return `${API_BASE}${path}`;
  }

  protected bearer(token?: string): Record<string, string> {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  /** Retries a call while the server answers 429 Too Many Requests. */
  protected async withRateLimitRetry(call: () => Promise<APIResponse>): Promise<APIResponse> {
    let response = await call();
    for (let attempt = 1; response.status() === 429 && attempt <= RATE_LIMIT_RETRIES; attempt++) {
      await sleep(RATE_LIMIT_BASE_DELAY_MS * attempt);
      response = await call();
    }
    return response;
  }

  /** Unwraps a response, throwing a readable error when the call failed. */
  protected async expectOk<T>(response: APIResponse, action: string): Promise<T> {
    if (!response.ok()) {
      throw new Error(
        `[API] ${action} failed: ${response.status()} ${response.statusText()} — ${await response.text()}`,
      );
    }
    return (await response.json()) as T;
  }
}
