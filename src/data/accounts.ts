import { fromEnv } from '@config/env';

/** Credentials typed into the login form. */
export interface TestCredentials {
  username: string;
  password: string;
}

/**
 * The pre-existing account the suite logs in with.
 * No account is created, modified or deleted by the tests.
 */
export const STANDARD_ACCOUNT: TestCredentials = {
  username: fromEnv('TEST_USERNAME', 'tuanho'),
  password: fromEnv('TEST_PASSWORD', 'Tuanho@1995'),
};
