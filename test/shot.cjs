// Headless render harness.
// usage: node test/shot.cjs '<json spec>'
// spec: { html, w, h, touch, mobile, cfg, shots:[{out, ...view}], eval:[js...], timeout }
const { chromium } = require('playwright'); const THREE_DIR = require('path').resolve(require('path').dirname(require.resolve('three')), '..'); require('fs').mkdirSync(require('path').resolve(__dirname, '..', 'shots'), { recursive: true });
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.185.1/';
const ORIGIN = 'https://amagasa.test/';

(async () => {
  const spec = JSON.parse(process.argv[2] || '{}');
  const html = path.resolve(ROOT, spec.html || 'dist/index.html');
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    headless: true,
    args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist', '--enable-webgl', '--no-sandbox', '--disable-dev-shm-usage'],
  });
  const ctx = await browser.newContext({
    viewport: { width: spec.w || 1280, height: spec.h || 720 },
    deviceScaleFactor: spec.dpr || 1,
    hasTouch: !!spec.touch,
    isMobile: !!spec.mobile,
  });
  const page = await ctx.newPage();
  const t0 = Date.now();
  const stamp = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
  page.on('console', (m) => console.log(`[${stamp()} console.${m.type()}]`, m.text()));
  page.on('pageerror', (e) => console.log(`[${stamp()} pageerror]`, e.message, '\n', e.stack || ''));
  page.on('requestfailed', (r) => console.log(`[${stamp()} requestfailed]`, r.url(), r.failure() && r.failure().errorText));

  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(CDN)) {
      const f = path.join(THREE_DIR, url.slice(CDN.length));
      if (fs.existsSync(f)) {
        return route.fulfill({ path: f, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
      }
      console.log('[cdn miss]', url);
      return route.fulfill({ status: 404, body: 'not found' });
    }
    if (url.startsWith(ORIGIN)) {
      return route.fulfill({ path: html, contentType: 'text/html; charset=utf-8' });
    }
    // Everything else (fonts etc.) is offline in the sandbox: fail it the way a blocked host would.
    return route.abort();
  });

  await page.addInitScript((cfg) => { window.__SCENE_TEST__ = cfg; }, spec.cfg || { manual: true });
  await page.goto(ORIGIN + 'index.html');
  try {
    await page.waitForFunction('window.__ready === true', null, { timeout: spec.timeout || 240000 });
  } catch (e) {
    console.log('[harness] not ready:', e.message.split('\n')[0]);
    await page.screenshot({ path: path.resolve(ROOT, 'shots/_notready.png') });
    await browser.close();
    process.exit(2);
  }
  console.log(`[${stamp()} harness] ready`);

  for (const js of spec.eval || []) {
    const r = await page.evaluate(js);
    console.log('[eval]', js.slice(0, 70), '=>', JSON.stringify(r));
  }
  for (const shot of spec.shots || []) {
    const info = await page.evaluate((s) => window.__dbg.view(s), shot);
    await page.screenshot({ path: path.resolve(ROOT, shot.out), type: shot.out.endsWith('.jpg') ? 'jpeg' : 'png', quality: shot.out.endsWith('.jpg') ? 88 : undefined });
    console.log(`[${stamp()} shot]`, shot.out, JSON.stringify(info));
  }
  for (const js of spec.after || []) {
    const r = await page.evaluate(js);
    console.log('[eval]', js.slice(0, 70), '=>', JSON.stringify(r));
  }
  await browser.close();
})().catch((e) => { console.error('[harness error]', e); process.exit(1); });
