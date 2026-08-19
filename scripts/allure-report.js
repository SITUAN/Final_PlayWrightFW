#!/usr/bin/env node
/**
 * Builds the Allure HTML report from `allure-results`, then opens it.
 *
 * Two things the raw `allure generate` command will not do for you:
 *
 * 1. **Trends.** Allure reads the previous run's `history/` folder out of the
 *    *results*, not the report. `allure generate --clean` deletes the old
 *    report first, so unless the history is carried across beforehand every
 *    run looks like the first one and the Trend / Retries widgets stay empty.
 * 2. **A useful error.** With no results the CLI prints a bare stack trace;
 *    here you get told to run the tests first.
 *
 * Flags: `--generate-only` builds the report without opening a browser.
 */
const fs = require('fs');
const path = require('path');

/**
 * The Allure CLI is a Java program behind a launcher script. Its npm package
 * exports a spawn helper that already knows which of `allure` / `allure.bat`
 * to run, so calling that beats hand-rolling a platform switch here.
 */
const allureCli = require('allure-commandline');

const ROOT = path.join(__dirname, '..');
const RESULTS_DIR = path.join(ROOT, 'allure-results');
const REPORT_DIR = path.join(ROOT, 'allure-report');
const HISTORY = 'history';

/** Runs the Allure CLI and resolves once it exits successfully. */
function allure(args) {
  return new Promise((resolve, reject) => {
    const child = allureCli(args);
    child.on('error', reject);
    child.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`"allure ${args[0]}" exited with code ${code}.`)),
    );
  });
}

/** True when the folder exists and holds at least one entry. */
function hasContent(dir) {
  return fs.existsSync(dir) && fs.readdirSync(dir).length > 0;
}

/**
 * Copies the previous report's history into the fresh results, so the new
 * report can show how the suite moved run over run.
 */
function carryHistoryForward() {
  const previous = path.join(REPORT_DIR, HISTORY);
  if (!hasContent(previous)) return false;

  fs.cpSync(previous, path.join(RESULTS_DIR, HISTORY), { recursive: true });
  return true;
}

(async () => {
  if (!hasContent(RESULTS_DIR)) {
    throw new Error(
      'No test results in allure-results/.\nRun the suite first — "npm test" — then generate the report.',
    );
  }

  if (carryHistoryForward()) {
    console.log('Carried the previous run forward, so the trend widgets stay intact.\n');
  }

  await allure(['generate', RESULTS_DIR, '--clean', '--output', REPORT_DIR]);

  if (process.argv.includes('--generate-only')) {
    console.log(
      `\nReport written to ${path.relative(ROOT, REPORT_DIR)}/. Open it with "npm run allure:open".`,
    );
    return;
  }

  // `allure open` serves the report and blocks until Ctrl+C. Opening the files
  // directly does not work: the report fetches its data over XHR, which
  // browsers refuse to do from a file:// page.
  await allure(['open', REPORT_DIR]);
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
