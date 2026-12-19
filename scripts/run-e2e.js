import { spawn } from 'node:child_process';
import path from 'node:path';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

async function waitForUrl(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 600));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const serverProc = spawn(isWin ? 'node' : 'node', ['src/server.js'], {
  cwd: path.resolve('server'),
  env: {
    ...process.env,
    NODE_ENV: 'development',
    USE_IN_MEMORY_DB: 'true',
    PORT: '5000',
    GEMINI_API_KEY: '',
  },
  stdio: 'inherit',
});

const clientProc = spawn(npmCmd, ['run', 'dev', '--', '--port', '5173'], {
  cwd: path.resolve('client'),
  stdio: 'inherit',
  shell: isWin,
});

function cleanup() {
  try { serverProc.kill(); } catch {}
  try { clientProc.kill(); } catch {}
}

process.on('SIGINT', () => { cleanup(); process.exit(1); });
process.on('SIGTERM', () => { cleanup(); process.exit(1); });

try {
  await waitForUrl('http://localhost:5000/api/health');
  await waitForUrl('http://localhost:5173');

  const pw = spawn(npmCmd, ['run', 'test:e2e'], {
    cwd: path.resolve('client'),
    stdio: 'inherit',
    shell: isWin,
  });

  const code = await new Promise((resolve) => pw.on('close', resolve));
  cleanup();
  process.exit(code ?? 1);
} catch (err) {
  console.error('E2E runner failed:', err.message);
  cleanup();
  process.exit(1);
}
