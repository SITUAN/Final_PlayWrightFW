import { APIRequestContext, request as playwrightRequest } from '@playwright/test';
import { API_BASE } from '@config/env';
import { AuthApi } from './AuthApi';
import { ProfileApi } from './ProfileApi';

/**
 * Facade over the API modules, so callers reach everything through one object:
 *
 * ```ts
 * const { token } = await api.auth.login(username, password);
 * await api.profile.updateFullName(token, 'New Name');
 * ```
 *
 * Created and disposed by the worker-scoped `api` fixture.
 */
export class ApiClient {
  readonly auth: AuthApi;
  readonly profile: ProfileApi;

  private constructor(private readonly request: APIRequestContext) {
    this.auth = new AuthApi(request);
    this.profile = new ProfileApi(request);
  }

  /** Creates a client with its own request context. */
  static async create(): Promise<ApiClient> {
    const context = await playwrightRequest.newContext({ baseURL: API_BASE });
    return new ApiClient(context);
  }

  /** Releases the underlying request context. */
  async dispose(): Promise<void> {
    await this.request.dispose();
  }
}
