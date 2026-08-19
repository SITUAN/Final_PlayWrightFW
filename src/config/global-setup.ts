import { rm } from 'node:fs/promises';

/**
 * Runs once before the whole suite.
 *
 * The Allure reporter only ever *appends* to `allure-results`, so without this
 * every run would inherit the leftovers of the previous one — a fixed test
 * would keep showing up as failed, and the pass rate would be meaningless.
 *
 * Set `ALLURE_KEEP_RESULTS=1` to skip the wipe. That is what you want when
 * several `--shard`ed runs deliberately write into one shared results folder.
 */
async function globalSetup(): Promise<void> {
  if (process.env.ALLURE_KEEP_RESULTS === '1') return;

  await rm('allure-results', { recursive: true, force: true });
}

export default globalSetup;
