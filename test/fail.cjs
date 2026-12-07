// What does the page say when it cannot start? Case 1: the library never arrives. Case 2: no WebGL.
const { chromium } = require('playwright'); const THREE_DIR = require('path').resolve(require('path').dirname(require.resolve('three')), '..'); require('fs').mkdirSync(require('path').resolve(__dirname, '..', 'shots'), { recursive: true }); const path = require('path');
const ROOT = path.resolve(__dirname, '..'), CDN = 'https://cdn.jsdelivr.net/npm/three@0.185.1/';
(async () => {
  for (const mode of ['nolib', 'nogl']) {
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: mode === 'nogl' ? ['--disable-3d-apis', '--no-sandbox'] : ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
    const page = await (await browser.newContext({ viewport: { width: 600, height: 400 } })).newPage();
    await page.route('**/*', (route) => { const url = route.request().url();
      if (url.startsWith(CDN)) return mode === 'nolib' ? route.abort() : route.fulfill({ path: path.join(THREE_DIR, url.slice(CDN.length)), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
      if (url.startsWith('https://amagasa.test/')) return route.fulfill({ path: path.join(ROOT, 'dist/index.html'), contentType: 'text/html; charset=utf-8' });
      return route.abort(); });
    await page.goto('https://amagasa.test/index.html'); await page.waitForTimeout(2500);
    console.log(mode, '=>', JSON.stringify(await page.evaluate(() => [document.getElementById('status').textContent, document.getElementById('enter').disabled])));
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
