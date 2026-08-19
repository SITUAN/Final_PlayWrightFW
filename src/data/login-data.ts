import invalidCredentials from '@test-data/login/invalid-credentials.json';
import { STANDARD_ACCOUNT } from './accounts';

/** One negative login scenario, as declared in the JSON data file. */
export interface InvalidLoginCase {
  /** Test case id, e.g. "TC-LOGIN-02". */
  id: string;
  /** Short description used in the test title. */
  title: string;
  username: string;
  password: string;
  /** Message the application is expected to render, without the "⚠️" prefix. */
  expectedError: string;
}

/**
 * Placeholders let the JSON stay free of real credentials, so overriding
 * `TEST_USERNAME` / `TEST_PASSWORD` still works for the "valid X, wrong Y" cases.
 */
const PLACEHOLDERS: Record<string, string> = {
  '{{validUsername}}': STANDARD_ACCOUNT.username,
  '{{validPassword}}': STANDARD_ACCOUNT.password,
};

function resolvePlaceholder(value: string): string {
  return value in PLACEHOLDERS ? PLACEHOLDERS[value] : value;
}

/**
 * Negative login cases, loaded from
 * [test-data/login/invalid-credentials.json](../../test-data/login/invalid-credentials.json).
 *
 * Adding a scenario means editing the JSON — no test code changes required.
 */
export const INVALID_LOGIN_CASES: InvalidLoginCase[] = invalidCredentials.cases.map((testCase) => ({
  ...testCase,
  username: resolvePlaceholder(testCase.username),
  password: resolvePlaceholder(testCase.password),
}));
