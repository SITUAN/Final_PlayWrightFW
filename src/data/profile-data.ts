/**
 * Builds the full name the profile test writes.
 *
 * The value is unique per worker and per run, so a failed run that skipped its
 * cleanup is obvious in the data and can never be mistaken for a real name.
 */
export function buildUpdatedFullName(): string {
  const worker = process.env.TEST_WORKER_INDEX ?? '0';
  return `QA Automation w${worker}-${Date.now().toString(36)}`;
}
