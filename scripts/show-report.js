#!/usr/bin/env node
/**
 * Opens the Playwright HTML report on the first free port.
 *
 * `playwright show-report` always binds port 9323 and keeps running until you
 * stop it with Ctrl+C. Closing a terminal window does not reliably kill the
 * node process, so a forgotten server keeps holding the port and the next run
 * dies with `EADDRINUSE`. This wrapper probes for a free port instead.
 */
const net = require('net');
const path = require('path');
const { spawn } = require('child_process');

const DEFAULT_PORT = Number(process.env.REPORT_PORT ?? 9323);
const MAX_ATTEMPTS = 20;

/**
 * Hosts to probe. Playwright binds the loopback address specifically, and
 * Windows lets a wildcard bind succeed alongside an address-specific one — so
 * probing with a wildcard would wrongly report the port as free.
 */
const LOOPBACK_HOSTS = ['::1', '127.0.0.1'];

/** Resolves true when `host:port` can be bound right now. */
function canBind(port, host) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', (error) => {
      // No IPv6 (or no such address) on this machine: nothing can be listening
      // there either, so it does not block us.
      resolve(error.code === 'EAFNOSUPPORT' || error.code === 'EADDRNOTAVAIL');
    });
    server.once('listening', () => server.close(() => resolve(true)));
    server.listen(port, host);
  });
}

/** A port counts as free only when every loopback address is bindable. */
async function isPortFree(port) {
  for (const host of LOOPBACK_HOSTS) {
    if (!(await canBind(port, host))) return false;
  }
  return true;
}

async function findFreePort(start) {
  for (let port = start; port < start + MAX_ATTEMPTS; port++) {
    if (await isPortFree(port)) return port;
  }
  throw new Error(
    `No free port between ${start} and ${start + MAX_ATTEMPTS - 1}. ` +
      'Run "npm run report:stop" to shut down forgotten report servers.',
  );
}

/** Path to Playwright's CLI, so we can run it with node — no shell needed. */
function playwrightCli() {
  try {
    return require.resolve('@playwright/test/cli');
  } catch {
    return path.join(__dirname, '..', 'node_modules', '@playwright', 'test', 'cli.js');
  }
}

(async () => {
  const port = await findFreePort(DEFAULT_PORT);

  if (port !== DEFAULT_PORT) {
    console.log(
      `Port ${DEFAULT_PORT} is busy — an earlier "show-report" is probably still running.\n` +
        `Serving on port ${port} instead. Use "npm run report:stop" to shut the old one down.\n`,
    );
  }

  const child = spawn(
    process.execPath,
    [playwrightCli(), 'show-report', '--port', String(port), ...process.argv.slice(2)],
    { stdio: 'inherit' },
  );

  child.on('exit', (code) => process.exit(code ?? 0));
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
