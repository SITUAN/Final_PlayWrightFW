/** Shapes returned by the ShopVN API (see /api-docs/). */

export type UserRole = 'admin' | 'customer';

/** `#/components/schemas/User`. */
export interface ApiUser {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  avatar: string | null;
}

/** Response of `POST /auth/login`. */
export interface AuthResponse {
  token: string;
  user: ApiUser;
}

/** Fields accepted by `PATCH /profile`. */
export interface ProfileUpdate {
  /** New full name. Leave out to keep the current one. */
  name?: string;
}
