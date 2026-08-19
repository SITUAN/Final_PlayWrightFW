#!/usr/bin/env node
/**
 * Stops any forgotten `playwright show-report` servers.
 *
 * Scans the ports this project may have used and kills the process holding one,
 * but only when that process really is a Playwright report server — so it can
 * never take down an unrelated application that happens to use the port.
 */
const { execSync } = require('child_process');

const START_PORT = Number(process.env.REPORT_PORT ?? 9323);
const PORT_RANGE = 20;
const PORTS = Array.from({ length: PORT_RANGE }, (_, i) => START_PORT + i);

const isWindows = process.platform === 'win32';

function run(command) {
  try {
    return execSync(command, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return ''; // no match, or the tool is unavailable
  }
}

/**
 * Map of port -> PIDs listening on it.
 *
 * On Windows the whole table is parsed in one pass rather than filtered with
 * `netstat -p TCP`: that flag covers IPv4 only, and Playwright binds `[::1]`,
 * which Windows reports under the separate "TCPv6" protocol.
 */
function findListeners() {
  const found = new Map();
  const add = (port, pid) => {
    if (!found.has(port)) found.set(port, new Set());
    found.get(port).add(pid);
  };

  if (isWindows) {
    for (const line of run('netstat -ano').split('\n')) {
      const [proto, local, , state, pid] = line.trim().split(/\s+/);
      if (!proto?.startsWith('TCP') || state !== 'LISTENING' || !/^\d+$/.test(pid ?? '')) continue;

      // local looks like "[::1]:9323" or "127.0.0.1:9323"
      const port = Number(local.slice(local.lastIndexOf(':') + 1));
      if (PORTS.includes(port)) add(port, pid);
    }
    return found;
  }

  for (const port of PORTS) {
    for (const pid of run(`lsof -ti tcp:${port} -sTCP:LISTEN`).split('\n').filter(Boolean)) {
      add(port, pid);
    }
  }
  return found;
}

/** True when the process command line looks like a Playwright report server. */
function isReportServer(pid) {
  const command = isWindows
    ? run(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId = ${pid}').CommandLine"`)
    : run(`ps -p ${pid} -o command=`);
  return command.includes('show-report');
}

function kill(pid) {
  run(isWindows ? `taskkill /PID ${pid} /F` : `kill -9 ${pid}`);
}

let stopped = 0;
for (const [port, pids] of findListeners()) {
  for (const pid of pids) {
    if (!isReportServer(pid)) {
      console.log(`Port ${port} is used by PID ${pid}, which is not a report server — left alone.`);
      continue;
    }
    kill(pid);
    console.log(`Stopped report server on port ${port} (PID ${pid}).`);
    stopped++;
  }
}

console.log(stopped === 0 ? 'No report server was running.' : `Stopped ${stopped} report server(s).`);
