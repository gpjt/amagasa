// What does the page say when it cannot start? Case 1: the library never arrives. Case 2: no WebGL.
const { chromium } = require('playwright'); const THREE_DIR = require('path').resolve(require('path').dirname(require.resolve('three')), '..'); require('fs').mkdirSync(require('path').resolve(__dirname, '..', 'shots'), { recursive: true }); const path = require('path');
const ROOT = path.resolve(__dirname, '..'), CDN = 'https://cdn.jsdelivr.net/npm/three@0.185.1/';
(async () => {
  const fails = []; const check = (name, ok, detail) => { console.log(ok ? '  ok  ' : '  FAIL', name, ok ? '' : JSON.stringify(detail === undefined ? '' : detail)); if (!ok) fails.push(name); };
  for (const mode of ['nolib', 'nogl']) {
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: mode === 'nogl' ? ['--disable-3d-apis', '--no-sandbox'] : ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
    const page = await (await browser.newContext({ viewport: { width: 600, height: 400 } })).newPage();
    await page.route('**/*', (route) => { const url = route.request().url();
      if (url.startsWith(CDN)) return mode === 'nolib' ? route.abort() : route.fulfill({ path: path.join(THREE_DIR, url.slice(CDN.length)), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
      if (url.startsWith('https://amagasa.test/')) return route.fulfill({ path: path.join(ROOT, 'dist/index.html'), contentType: 'text/html; charset=utf-8' });
      if (!process.env.NO_FONTS && /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) return route.continue(); // web fonts come from the network, as deployed; NO_FONTS=1 blocks them
      return route.abort(); });
    await page.goto('https://amagasa.test/index.html'); await page.waitForTimeout(2500);
    const [msg, disabled] = await page.evaluate(() => [document.getElementById('status').textContent, document.getElementById('enter').disabled]);
    console.log(mode, '=>', JSON.stringify([msg, disabled]));
    check(mode + ': says the 3D view could not start', /could not start the 3D view/.test(msg), msg);
    if (mode === 'nolib') check('nolib: names the missing library', /library did not load/.test(msg), msg);
    check(mode + ': Enter stays disabled', disabled === true, disabled);
    await browser.close();
  }
  if (fails.length) { console.log(fails.length + ' check(s) FAILED: ' + fails.join('; ')); process.exit(1); }
  console.log('all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
