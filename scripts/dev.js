// Starts the API (server/, port 3001) and the frontend (web/, port 5173) together.
// Output is prefixed [api] / [web]. Ctrl+C stops both; if one exits, the other is stopped too.
// Runs node directly (no npm shims), because the "&" in the folder name breaks them on Windows.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const apps = [
  { name: 'api', color: 36, cwd: `${root}server`, args: ['--watch', 'src/index.js'] },
  { name: 'web', color: 35, cwd: `${root}web`, args: ['./node_modules/vite/bin/vite.js'] },
];

for (const app of apps) {
  if (!existsSync(`${app.cwd}/node_modules`)) {
    console.error(`Missing ${app.name === 'api' ? 'server' : 'web'}/node_modules. Run "npm install" in that folder first.`);
    process.exit(1);
  }
}
if (!existsSync(`${root}server/.env`)) {
  console.error('Missing server/.env. Copy server/.env.example to server/.env and fill in DATABASE_URL.');
  process.exit(1);
}

const children = apps.map((app) => {
  // Keep the children's colors through the pipe, unless the user turned colors off.
  const env = process.env.NO_COLOR ? process.env : { ...process.env, FORCE_COLOR: '1' };
  const child = spawn(process.execPath, app.args, { cwd: app.cwd, env });
  const tag = process.env.NO_COLOR ? `[${app.name}] ` : `\x1b[${app.color}m[${app.name}]\x1b[0m `;
  for (const stream of [child.stdout, child.stderr]) {
    let rest = '';
    stream.on('data', (chunk) => {
      const lines = (rest + chunk).split(/\r?\n/);
      rest = lines.pop();
      for (const line of lines) (stream === child.stderr ? process.stderr : process.stdout).write(tag + line + '\n');
    });
  }
  child.on('exit', (code) => {
    console.log(`${tag}stopped${code ? ` (exit code ${code})` : ''}`);
    stopAll(code ?? 0);
  });
  return child;
});

let stopping = false;
function stopAll(code) {
  if (stopping) return;
  stopping = true;
  for (const c of children) if (c.exitCode === null) c.kill();
  process.exitCode = code;
}
process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
