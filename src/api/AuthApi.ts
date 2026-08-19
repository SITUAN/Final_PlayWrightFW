import { ENDPOINTS } from '@config/env';
import { HttpClient } from './HttpClient';
import type { ApiUser, AuthResponse } from './types';

/** `/api/auth/*`. */
export class AuthApi extends HttpClient {
  /** `POST /api/auth/login` — throws when the credentials are rejected. */
  async login(username: string, password: string): Promise<AuthResponse> {
    const response = await this.withRateLimitRetry(() =>
      this.request.post(this.url(ENDPOINTS.login), { data: { username, password } }),
    );
    return this.expectOk<AuthResponse>(response, `login "${username}"`);
  }

  /** `GET /api/auth/me` — the identity behind a token. */
  async me(token: string): Promise<ApiUser> {
    const response = await this.request.get(this.url(ENDPOINTS.me), {
      headers: this.bearer(token),
    });
    return this.expectOk<ApiUser>(response, 'get current user');
  }
}
