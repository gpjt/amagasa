// Production-mode smoke test: no test flag at all, so this is the page exactly as published.
const { chromium } = require('playwright'); const THREE_DIR = require('path').resolve(require('path').dirname(require.resolve('three')), '..'); require('fs').mkdirSync(require('path').resolve(__dirname, '..', 'shots'), { recursive: true }); const path = require('path');
const ROOT = path.resolve(__dirname, '..'), CDN = 'https://cdn.jsdelivr.net/npm/three@0.185.1/';
(async () => {
  const touch = process.argv[2] === 'touch';
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const ctx = await browser.newContext(touch ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 } : { viewport: { width: 900, height: 520 } });
  const page = await ctx.newPage(); const errs = [], reqs = new Set();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!/GPU stall|ERR_FAILED|Failed to load resource/.test(t)) errs.push(m.type() + ': ' + t); } });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await page.route('**/*', (route) => { const url = route.request().url(); reqs.add(new URL(url).host + (url.startsWith(CDN) ? '/npm/three@0.185.1/…' : ''));
    if (url.startsWith(CDN)) return route.fulfill({ path: path.join(THREE_DIR, url.slice(CDN.length)), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
    if (url.startsWith('https://amagasa.test/')) return route.fulfill({ path: path.join(ROOT, 'dist/index.html'), contentType: 'text/html; charset=utf-8' });
    return route.abort(); });
  const t0 = Date.now();
  await page.goto('https://amagasa.test/index.html');
  await page.waitForFunction('document.body.dataset.ready === "1"', null, { timeout: 180000 });
  console.log('ready after', ((Date.now() - t0) / 1000).toFixed(1) + 's', '| hosts asked for:', [...reqs].join(', '));
  console.log('test hooks present:', await page.evaluate(() => typeof window.__dbg), '| status:', JSON.stringify(await page.evaluate(() => document.getElementById('status').textContent)));
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(ROOT, 'shots', touch ? 'prod_touch_intro.jpg' : 'prod_intro.jpg'), type: 'jpeg', quality: 85 });
  if (touch) await page.tap('#enter'); else await page.click('#enter');
  await page.waitForTimeout(1500);
  const st = () => page.evaluate(() => { const c = document.getElementById('view'); return { mode: document.body.dataset.mode, canvas: [c.width, c.height], css: [c.clientWidth, c.clientHeight], hint: document.getElementById('hint').className, lock: document.pointerLockElement === c }; });
  console.log('after enter', JSON.stringify(await st()));
  if (!touch) {
    await page.keyboard.down('KeyW'); await page.waitForTimeout(2000); await page.keyboard.up('KeyW');
    await page.mouse.click(450, 260); await page.waitForTimeout(800);
    console.log('after W and a click on the view', JSON.stringify(await st()));
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  } else {
    const fire = (type, id, x, y) => page.evaluate(([type, id, x, y]) => { document.getElementById('view').dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 11 })); }, [type, id, x, y]);
    await fire('pointerdown', 11, 90, 640); await fire('pointermove', 11, 90, 590); await page.waitForTimeout(2500); await fire('pointerup', 11, 90, 590);
    console.log('after joystick', JSON.stringify(await st()));
  }
  await page.waitForTimeout(6000);                           // let the quality tuner have a few turns
  console.log('after 6s more', JSON.stringify(await st()));
  await page.screenshot({ path: path.join(ROOT, 'shots', touch ? 'prod_touch_walk.jpg' : 'prod_walk.jpg'), type: 'jpeg', quality: 85 });
  console.log('errors/warnings:', errs.length ? errs.join(' | ') : 'none');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
