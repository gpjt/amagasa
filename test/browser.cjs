// What the browser tests have in common: how to start a browser that can draw the scene without a graphics card, and how to
// feed a page its files without the network. Adapted from test/scenes.cjs in world-wide-wad, for a repository that holds one scene.
//   const { sceneArg, launch, serve, watch, checker } = require('./browser.cjs');
//   const scene = sceneArg();                 // the scene, and the command line's arguments in scene.rest
//   const browser = await launch(), page = await (await browser.newContext()).newPage();
//   await serve(page, scene);                 // the scene's built page at scene.origin; three.js from node_modules; nothing else but fonts
//   await page.goto(scene.origin + 'index.html');
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..');
const THREE_DIR = path.resolve(path.dirname(require.resolve('three')), '..');
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.185.1/';
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

// The one scene here. flag: the global it reads its test settings from. quick: settings that make it light enough to run a live
// frame loop under software rendering. Its walking routes are in test/routes.json and test/routes2.json.
const SCENE = { name: 'amagasa', dir: REPO, shots: path.join(REPO, 'shots'), page: path.join(REPO, 'dist', 'index.html'), origin: 'https://amagasa.test/', flag: '__SCENE_TEST__', quick: { q: { reflection: 256 } } };
fs.mkdirSync(SCENE.shots, { recursive: true });
// The scene, with the command line's arguments in `rest`.
function sceneArg() { return Object.assign({}, SCENE, { rest: process.argv.slice(2) }); }

const GL = ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'];       // WebGL drawn in software
const launch = (args) => chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: args || GL });

const three = (route, url) => route.fulfill({ path: path.join(THREE_DIR, url.slice(CDN.length)), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });

// Serve a scene's built page as if from its own site, with no server behind it. o.html: another file to serve as the page.
// o.noLib: the library fails to arrive. o.seen: a Set that collects every host asked for.
async function serve(page, s, o = {}) {
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (o.seen) o.seen.add(new URL(url).host + (url.startsWith(CDN) ? '/npm/three@0.185.1/…' : ''));
    if (url.startsWith(CDN)) return o.noLib ? route.abort() : three(route, url);
    if (url.startsWith(s.origin)) return route.fulfill({ path: o.html || s.page, contentType: 'text/html; charset=utf-8' });
    if (!process.env.NO_FONTS && FONTS.test(url)) return route.continue();       // web fonts come from the network, as deployed; NO_FONTS=1 blocks them
    return route.abort();                                                         // everything else fails the way a blocked host would
  });
}
// For a page that comes from a real server: only three.js is served from here, and NO_FONTS=1 blocks the fonts.
async function serveLibrary(page) {
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(CDN)) return three(route, url);
    if (process.env.NO_FONTS && FONTS.test(url)) return route.abort();
    return route.continue();
  });
}
// Collect a page's errors and warnings into errs. A refused WebSocket is not one: with no server the page must carry on alone.
function watch(page, errs, label = '') {
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!/GPU stall|ERR_FAILED|Failed to load resource|WebSocket connection to/.test(t)) errs.push(label + m.type() + ': ' + t); } });
  page.on('pageerror', (e) => errs.push(label + 'pageerror: ' + e.message));
}
// check(name, ok, detail) prints a line; finish() prints the verdict and exits with 1 if anything failed.
function checker() {
  const fails = [];
  const check = (name, ok, detail) => { console.log(ok ? '  ok  ' : '  FAIL', name, ok ? '' : JSON.stringify(detail === undefined ? '' : detail)); if (!ok) fails.push(name); };
  const finish = () => { console.log(fails.length ? fails.length + ' check(s) FAILED: ' + fails.join('; ') : 'all checks passed'); process.exit(fails.length ? 1 : 0); };
  return { check, fails, finish };
}

module.exports = { SCENE, REPO, CDN, THREE_DIR, sceneArg, launch, serve, serveLibrary, watch, checker };
