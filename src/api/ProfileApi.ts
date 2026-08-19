import { ENDPOINTS } from '@config/env';
import { HttpClient } from './HttpClient';
import type { ApiUser, ProfileUpdate } from './types';

/**
 * `/api/profile` — see
 * https://testing.platformforge.dev/api-docs/#/Profile/patch_profile
 *
 * `PATCH` takes `multipart/form-data` (the endpoint also accepts an avatar
 * file), and returns the updated user.
 */
export class ProfileApi extends HttpClient {
  /** `GET /api/profile` — the current profile. */
  async get(token: string): Promise<ApiUser> {
    const response = await this.request.get(this.url(ENDPOINTS.profile), {
      headers: this.bearer(token),
    });
    return this.expectOk<ApiUser>(response, 'get profile');
  }

  /**
   * `PATCH /api/profile` — updates the full name and returns the updated user.
   * Throws when the server rejects the change.
   */
  async update(token: string, update: ProfileUpdate): Promise<ApiUser> {
    const multipart: Record<string, string> = {};
    if (update.name !== undefined) multipart.name = update.name;

    const response = await this.request.patch(this.url(ENDPOINTS.profile), {
      headers: this.bearer(token),
      multipart,
    });
    return this.expectOk<ApiUser>(response, `update profile ${JSON.stringify(update)}`);
  }

  /** Convenience wrapper for the only field this suite changes. */
  async updateFullName(token: string, name: string): Promise<ApiUser> {
    return this.update(token, { name });
  }
}
