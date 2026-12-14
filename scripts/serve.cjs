// Run the site on this machine: wwwad-core's server, serving the built page and its WebSocket.
//   npm run serve                       http://127.0.0.1:8765/
//   npm run serve -- --host 0.0.0.0     to try it from a phone on the same network
// Sign-in settings are read from ~/.config/wwwad/dev.env if it exists (or the file named by WWWAD_ENV_FILE): NAME=value lines,
// as wwwad-core's docs/SIGN-IN-SETUP.md describes. Without them the site has no sign-in and everyone is a watcher.
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REPO = path.resolve(__dirname, '..');
const CORE = path.join(REPO, 'node_modules', 'wwwad-core');
const PORT = '8765';

const env = Object.assign({}, process.env);
const envFile = process.env.WWWAD_ENV_FILE || path.join(os.homedir(), '.config', 'wwwad', 'dev.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) { const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line); if (m && !(m[1] in process.env)) env[m[1]] = m[2]; }
  console.log('sign-in settings read from ' + envFile);
}
const args = ['run', '--project', path.join(CORE, 'server'), 'wwwad-server', '--place', path.join(REPO, 'place.json'), '--page', path.join(REPO, 'dist', 'index.html'), '--port', PORT, ...process.argv.slice(2)];
const child = spawn('uv', args, { cwd: REPO, env, stdio: 'inherit' });
child.on('exit', (code) => process.exit(code === null ? 1 : code));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
