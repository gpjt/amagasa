// The build's two checks (build.mjs; docs/DESIGN.md, "Done since the move", 21): it refuses when node_modules does not hold
// the commits package.json names, and it prints a NOTE when the server there has no .venv.
//   node test/build.cjs          (npm run test:build builds first, so that dist/ is this source's page)
//
// No browser. Each case builds a copy of the site in a folder of its own: build.mjs itself, package.json and place.json
// copied, src/ and the shared libraries reached by links, so that nothing in the real node_modules is moved or changed
// (something may be running from it). wwwad-core is linked a piece at a time and not whole, so that the copy's server can
// be given a .venv or left without one, whatever the real one has.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const real = (...p) => path.join(ROOT, ...p);

let failed = 0;
function check(what, ok, detail) {
  if (ok) console.log('  ok   ' + what); else { failed++; console.log('  FAIL ' + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); }
}
function linkAllBut(from, to, but) {                       // a folder `to` with a link to each thing in `from`, but for one
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from)) if (f !== but) fs.symlinkSync(path.join(from, f), path.join(to, f));
}
// A copy of the site to build. `o.pins` changes package.json's dependencies, `o.venv` says whether its server has a .venv,
// and `o.record` whether npm's note of what it installed is there.
function site(o) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'amagasa-build-'));
  fs.copyFileSync(real('build.mjs'), path.join(dir, 'build.mjs'));       // a copy: it finds the site by where it is itself
  fs.copyFileSync(real('place.json'), path.join(dir, 'place.json'));
  fs.symlinkSync(real('src'), path.join(dir, 'src'));
  fs.symlinkSync(real('static'), path.join(dir, 'static'));
  const pkg = JSON.parse(fs.readFileSync(real('package.json'), 'utf8'));
  Object.assign(pkg.dependencies, o.pins || {});
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(pkg, null, 2));
  const nm = path.join(dir, 'node_modules');
  linkAllBut(real('node_modules', 'wwwad-core'), path.join(nm, 'wwwad-core'), 'server');
  linkAllBut(real('node_modules', 'wwwad-core', 'server'), path.join(nm, 'wwwad-core', 'server'), '.venv');
  if (o.venv) fs.mkdirSync(path.join(nm, 'wwwad-core', 'server', '.venv'));
  fs.symlinkSync(real('node_modules', 'wwwad-walk'), path.join(nm, 'wwwad-walk'));
  if (o.record) fs.copyFileSync(real('node_modules', '.package-lock.json'), path.join(nm, '.package-lock.json'));
  return dir;
}
function build(o) {
  const dir = site(o), r = spawnSync(process.execPath, ['build.mjs'], { cwd: dir, encoding: 'utf8' });
  const page = path.join(dir, 'dist', 'index.html');
  const out = { code: r.status, said: r.stdout + r.stderr, page: fs.existsSync(page) ? fs.readFileSync(page) : null };
  fs.rmSync(dir, { recursive: true, force: true });
  return out;
}

const deps = JSON.parse(fs.readFileSync(real('package.json'), 'utf8')).dependencies;
const pin = (name) => deps[name].split('#')[1];
const other = 'f'.repeat(7) + pin('wwwad-core').slice(7);  // a commit that is not the one installed
const here = fs.existsSync(real('dist', 'index.html')) ? fs.readFileSync(real('dist', 'index.html')) : null;

let r = build({ venv: true, record: true });
check('as it should be: it builds', r.code === 0 && !!r.page, r.said);
check('and says nothing of a .venv', !/NOTE/.test(r.said), r.said);
check('and the page is the one built here, byte for byte', !!r.page && !!here && r.page.equals(here), { copy: r.page && r.page.length, here: here && here.length });

r = build({ venv: true, record: true, pins: { 'wwwad-core': deps['wwwad-core'].split('#')[0] + '#' + other } });
check('package.json names a commit that is not installed: it refuses', r.code === 1, { code: r.code, said: r.said });
check('and writes no page', r.page === null);
check('and names the library, both commits and the cure', r.said.includes('wwwad-core: package.json names ' + other.slice(0, 7) + ', and ' + pin('wwwad-core').slice(0, 7) + ' is installed') && r.said.includes('npm ci') && !r.said.includes('wwwad-walk:'), r.said);

r = build({ venv: false, record: true });
check('the server has no .venv: it builds all the same', r.code === 0 && !!r.page, { code: r.code });
check('and prints a NOTE with the line that makes one', /NOTE/.test(r.said) && r.said.includes('uv sync --project node_modules/wwwad-core/server --no-dev'), r.said);

r = build({ venv: true, record: false });
check('npm\'s note of what it installed is missing: it refuses, and names both libraries', r.code === 1 && r.page === null && r.said.includes('wwwad-core:') && r.said.includes('wwwad-walk:'), { code: r.code, said: r.said });

console.log(failed ? failed + ' check(s) FAILED' : 'all checks passed');
process.exit(failed ? 1 : 0);
