// Assemble the single-file page: wwwad-core's client code (the protocol client, the chat box, visitors, portal links), the
// walking library from wwwad-walk, then src/*.js in name order, inlined into src/page.html.
//
// The views through the gates are not in the page. They are files in static/pictures, served beside it: place.json lists that
// folder, and wwwad-core's docs/STATIC.md says how such files are served. What goes into the page is the folder's name and
// its address, so that the code can ask for a picture by name (wwwadStatic); the page cannot ask a server for them, since it
// must work with no server at all. Until 17 December 2026 the pictures were written into the page as text, nearly a fifth of
// its size. docs/DESIGN.md says where each comes from and how it is remade.
import fs from 'node:fs';
import path from 'node:path';
import staticFiles from 'wwwad-core/scripts/static.cjs';
const root = path.dirname(new URL(import.meta.url).pathname);

// The shared code is taken from node_modules, so a page is only as new as what is installed there. If package.json names one
// commit of a shared library and another is installed (a `git pull` that moved a pin, with no `npm ci` after it), this would
// quietly build a page with the old code in it. Refuse, and say what to run. What npm installed is in its own note of it,
// node_modules/.package-lock.json.
{
  const wanted = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).dependencies || {};
  let installed = {};
  try { installed = JSON.parse(fs.readFileSync(path.join(root, 'node_modules', '.package-lock.json'), 'utf8')).packages || {}; } catch (err) { /* nothing installed by npm: each pin is reported below */ }
  const wrong = [];
  for (const [name, spec] of Object.entries(wanted)) {
    const pin = String(spec).split('#')[1];
    if (!pin) continue;                                     // only what is pinned to a commit: the shared libraries
    const has = String((installed['node_modules/' + name] || {}).resolved || '').split('#')[1] || '';
    if (!has.startsWith(pin)) wrong.push('  ' + name + ': package.json names ' + pin.slice(0, 7) + ', and ' + (has ? has.slice(0, 7) + ' is installed' : 'npm has none installed'));
  }
  if (wrong.length) {
    console.error('Not built: node_modules does not hold the shared code that package.json names.\n' + wrong.join('\n') + '\n'
      + 'Run `npm ci`, then build again. On a deployed machine do the whole of "Updating" in docs/DEPLOY.md:\n'
      + '`npm ci` takes the server\'s .venv away with node_modules, so `uv sync` and a restart must follow it.');
    process.exit(1);
  }
}

const parts = fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js')).sort();
const shared = (...f) => fs.readFileSync(path.join(root, 'node_modules', ...f), 'utf8');
const client = [['wwwad-core', 'client', 'wwwad.js'], ['wwwad-core', 'client', 'wwwad-chat.js'], ['wwwad-core', 'client', 'wwwad-visitors.js'], ['wwwad-core', 'client', 'wwwad-links.js'], ['wwwad-core', 'client', 'wwwad-icons.js'], ['wwwad-core', 'client', 'wwwad-voice.js'], ['wwwad-core', 'client', 'wwwad-sound.js'], ['wwwad-walk', 'wwwad-walk.js']].map((f) => shared(...f)).join('\n');
const names = staticFiles.source(path.join(root, 'place.json'));       // wwwadStatic, and the names place.json gives this site's folders of files
const code = [client, names, ...parts.map((f) => fs.readFileSync(path.join(root, 'src', f), 'utf8'))].join('\n');
const page = fs.readFileSync(path.join(root, 'src', 'page.html'), 'utf8');
if (!page.includes('/*__CODE__*/')) throw new Error('placeholder missing');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'app.mjs'), code);                 // for `node --check`
fs.writeFileSync(path.join(root, 'dist', 'index.html'), page.replace('/*__CODE__*/', () => code));
console.log(`built dist/index.html from ${parts.length} parts and the shared code, ${(code.length / 1024).toFixed(1)} KB of script`);

// `npm ci` empties node_modules, and wwwad-core keeps its server's .venv in there. A deployed site left without one goes on
// running from memory and cannot start again after a restart or a reboot, with nothing to show for it until then: the street
// was so from 1 January 2027 until it was noticed that evening. The build is the one step every update runs, so it says so.
if (!fs.existsSync(path.join(root, 'node_modules', 'wwwad-core', 'server', '.venv'))) {
  console.warn('\nNOTE: the server has nothing installed to run from (no node_modules/wwwad-core/server/.venv).\n'
    + '  On a deployed machine, run this before the service next restarts, or it will not start:\n'
    + '    uv sync --project node_modules/wwwad-core/server --no-dev\n'
    + '  On a developer\'s machine it is made by `npm run serve` and by the tests, and this can be left.');
}
