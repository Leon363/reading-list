// `npm run dev`: starts the backend and the frontend together (constitution: a single command to
// run the app). Uses node:child_process instead of an extra dependency such as concurrently.
// When one of them exits, or on Ctrl+C, both are stopped.
import { spawn, spawnSync } from 'node:child_process';

const isWindows = process.platform === 'win32';

const apps = [
  { name: 'backend', workspace: '@reading-list/backend' },
  { name: 'frontend', workspace: '@reading-list/frontend' },
].map(({ name, workspace }) => {
  const child = spawn('npm', ['run', 'dev', '-w', workspace], {
    stdio: 'inherit',
    shell: isWindows, // npm is npm.cmd on Windows
  });
  return { name, child };
});

let stopping = false;

function stopTree(child) {
  if (child.exitCode !== null || child.pid === undefined) return;
  if (isWindows) {
    // With shell: true, kill() would stop only the shell, not npm and the server under it.
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    child.kill('SIGTERM');
  }
}

function stopAll(exitCode) {
  if (stopping) return;
  stopping = true;
  for (const { child } of apps) stopTree(child);
  process.exitCode = exitCode;
}

for (const { name, child } of apps) {
  child.on('exit', (code) => {
    if (!stopping) {
      console.log(`[dev] ${name} stopped (exit code ${String(code)}), stopping the other one.`);
    }
    stopAll(code ?? 0);
  });
}

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
