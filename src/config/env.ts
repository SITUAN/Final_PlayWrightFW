/**
 * Reads an environment variable, falling back to `fallback` when it is unset
 * *or empty*. CI systems export undefined secrets as empty strings, which `??`
 * would happily pass through.
 */
export function fromEnv(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.trim() !== '' ? value.trim() : fallback;
}

/**
 * Central runtime configuration.
 *
 * Every value can be overridden with an environment variable so the same suite
 * can be pointed at another deployment without touching code.
 */
export const ENV = {
  /** Web application under test. */
  baseURL: fromEnv('BASE_URL', 'https://testing.platformforge.dev').replace(/\/$/, ''),

  /** REST API root, relative to `baseURL` (see https://testing.platformforge.dev/api-docs/). */
  apiPath: fromEnv('API_PATH', '/api'),
} as const;

export const API_BASE = `${ENV.baseURL}${ENV.apiPath}`;

/** Application routes. */
export const ROUTES = {
  login: '/login',
  home: '/home',
  cart: '/cart',
  checkout: '/checkout',
  orders: '/orders',
  profile: '/profile',
} as const;

/** API endpoints this suite talks to. */
export const ENDPOINTS = {
  login: '/auth/login',
  me: '/auth/me',
  profile: '/profile',
} as const;
