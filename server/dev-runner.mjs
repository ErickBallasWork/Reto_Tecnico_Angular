import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npxBin = isWindows ? 'npx.cmd' : 'npx';

const apiProc = spawn(
  process.execPath,
  ['--no-warnings', 'server/index.mjs'],
  { stdio: 'inherit' }
);

const webProc = spawn(npxBin, ['ng', 'serve'], {
  stdio: 'inherit',
  shell: isWindows,
});

function shutdown(code = 0) {
  if (!apiProc.killed) {
    apiProc.kill();
  }
  if (!webProc.killed) {
    webProc.kill();
  }
  process.exit(code);
}

apiProc.on('exit', (code) => {
  if (code && code !== 0) {
    shutdown(code);
  }
});

webProc.on('exit', (code) => {
  shutdown(code ?? 0);
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
