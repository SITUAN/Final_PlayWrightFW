#!/usr/bin/env node
/**
 * Serves an already-generated `allure-report/`.
 *
 * Opening `allure-report/index.html` straight from disk shows an empty shell —
 * the page loads its data over XHR, which browsers block on file:// URLs — so
 * the report has to come off a real server.
 */
const fs = require('fs');
const path = require('path');
const allureCli = require('allure-commandline');

const REPORT_DIR = path.join(__dirname, '..', 'allure-report');

if (!fs.existsSync(path.join(REPORT_DIR, 'index.html'))) {
  console.error('No report in allure-report/. Build one first with "npm run allure:generate".');
  process.exit(1);
}

const child = allureCli(['open', REPORT_DIR]);
child.on('exit', (code) => process.exit(code ?? 0));
