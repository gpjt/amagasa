// Robustness check: live loop, walkers, every step of the quality ladder, a resize, the sound toggle.
const { chromium } = require('playwright'); const THREE_DIR = require('path').resolve(require('path').dirname(require.resolve('three')), '..'); require('fs').mkdirSync(require('path').resolve(__dirname, '..', 'shots'), { recursive: true }); const path = require('path');
const ROOT = path.resolve(__dirname, '..'), CDN = 'https://cdn.jsdelivr.net/npm/three@0.185.1/';
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
  const page = await ctx.newPage(); const errs = [];
  const fails = []; const check = (name, ok, detail) => { console.log(ok ? '  ok  ' : '  FAIL', name, ok ? '' : JSON.stringify(detail === undefined ? '' : detail)); if (!ok) fails.push(name); };
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!/GPU stall|ERR_FAILED|Failed to load resource|WebSocket connection to/.test(t))   /* no server answers in this test: the page must carry on alone */ errs.push(m.type() + ': ' + t); } });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await page.route('**/*', (route) => { const url = route.request().url();
    if (url.startsWith(CDN)) return route.fulfill({ path: path.join(THREE_DIR, url.slice(CDN.length)), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
    if (url.startsWith('https://amagasa.test/')) return route.fulfill({ path: path.join(ROOT, 'dist/index.html'), contentType: 'text/html; charset=utf-8' });
    if (!process.env.NO_FONTS && /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) return route.continue(); // web fonts come from the network, as deployed; NO_FONTS=1 blocks them
    return route.abort(); });
  await page.addInitScript(() => { window.__SCENE_TEST__ = { manual: false, q: { reflection: 256 } }; });
  await page.goto('https://amagasa.test/index.html');
  await page.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  await page.click('#enter'); await page.waitForTimeout(1500);
  const ws = () => page.evaluate(() => __dbg.walkers.map((w) => [+w.z.toFixed(1), w.dir, +w.v.toFixed(2), +w.wait.toFixed(1)]));
  const a = await ws(); await page.waitForTimeout(6000); const b = await ws();
  console.log('walkers moved (m):', a.map((w, i) => +(b[i][0] - w[0]).toFixed(1)).join(' '), '| range', Math.min(...b.map((w) => w[0])), Math.max(...b.map((w) => w[0])));
  const sizes = () => page.evaluate(() => ({ canvas: [__dbg.renderer.domElement.width, __dbg.renderer.domElement.height], rt: __dbg.composer ? [__dbg.composer.renderTarget1.width, __dbg.composer.renderTarget1.height, __dbg.composer.renderTarget1.samples] : null, fov: +__dbg.camera.fov.toFixed(1), bloom: __dbg.bloom && __dbg.bloom.enabled, mem: __dbg.renderer.info.memory }));
  check('most walkers are moving', a.filter((w, i) => b[i][0] !== w[0]).length >= a.length / 2, { before: a, after: b });
  check('walkers stay on the street', b.every((w) => Math.abs(w[0]) < 110), b.map((w) => w[0]));
  const start = await sizes(); console.log('start', JSON.stringify(start));
  const steps = [];
  for (let i = 0; i < 12; i++) { const s = await page.evaluate(() => __dbg.giveUp()); if (!s) break; steps.push(s); await page.waitForTimeout(700); }
  console.log('ladder:', steps.join(' > '));
  let z = await sizes(); console.log('after ladder', JSON.stringify(z));
  check('the quality ladder has several steps and then ends', steps.length >= 3 && steps.length < 12, steps);
  check('the bottom of the ladder draws fewer pixels with no bloom', z.canvas[0] * z.canvas[1] < start.canvas[0] * start.canvas[1] && !z.bloom, z);
  await page.screenshot({ path: path.join(ROOT, 'shots/r01-ladder.jpg'), type: 'jpeg', quality: 85 });
  await page.setViewportSize({ width: 420, height: 700 }); await page.waitForTimeout(1500);
  z = await sizes(); console.log('after resize', JSON.stringify(z));
  check('the canvas follows a resize to portrait', Math.abs(z.canvas[0] / z.canvas[1] - 420 / 700) < 0.01, z);
  check('portrait widens the vertical field of view', z.fov > start.fov, z);
  const before = await page.evaluate(() => [__dbg.P.x, __dbg.P.z]);
  await page.evaluate(() => __dbg.setRatio(1)); await page.waitForTimeout(800);
  await page.click('#soundBtn'); await page.waitForTimeout(300);
  await page.click('#placesBtn'); await page.click('#places button:nth-child(5)'); await page.waitForTimeout(1500);
  const sound = await page.evaluate(() => document.getElementById('soundBtn').textContent), at = await page.evaluate(() => [__dbg.P.x, __dbg.P.z]);
  console.log('sound:', sound, '| place:', JSON.stringify(at));
  check('the sound button turns sound on', sound === 'Sound on', sound);
  check('a Places entry moves the visitor', Math.hypot(at[0] - before[0], at[1] - before[1]) > 5, { before, at });
  await page.screenshot({ path: path.join(ROOT, 'shots/r02-resized.jpg'), type: 'jpeg', quality: 85 });
  await page.click('#placesBtn'); await page.click('#places button.alt'); await page.waitForTimeout(1500);
  const mode = await page.evaluate(() => document.body.dataset.mode); z = await sizes();
  console.log('mode after "Back to the title":', mode, JSON.stringify(z));
  check('"Back to the title" returns to the title card', mode === 'intro', mode);
  await page.waitForTimeout(4000);
  const mem = await page.evaluate(() => __dbg.renderer.info.memory); console.log('end mem', JSON.stringify(mem));
  check('no geometry or texture growth over the run', mem.geometries <= start.mem.geometries && mem.textures <= start.mem.textures, { start: start.mem, end: mem });
  check('no page errors or warnings', errs.length === 0, errs);
  await browser.close();
  if (fails.length) { console.log(fails.length + ' check(s) FAILED: ' + fails.join('; ')); process.exit(1); }
  console.log('all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
