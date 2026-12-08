// Production-mode smoke test: no test flag at all, so this is the page exactly as published.
const { chromium } = require('playwright'); const THREE_DIR = require('path').resolve(require('path').dirname(require.resolve('three')), '..'); require('fs').mkdirSync(require('path').resolve(__dirname, '..', 'shots'), { recursive: true }); const path = require('path');
const ROOT = path.resolve(__dirname, '..'), CDN = 'https://cdn.jsdelivr.net/npm/three@0.185.1/';
(async () => {
  const touch = process.argv[2] === 'touch';
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const ctx = await browser.newContext(touch ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 } : { viewport: { width: 900, height: 520 } });
  const page = await ctx.newPage(); const errs = [], reqs = new Set();
  const fails = []; const check = (name, ok, detail) => { console.log(ok ? '  ok  ' : '  FAIL', name, ok ? '' : JSON.stringify(detail === undefined ? '' : detail)); if (!ok) fails.push(name); };
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!/GPU stall|ERR_FAILED|Failed to load resource|WebSocket connection to/.test(t))   /* no server answers in this test: the page must carry on alone */ errs.push(m.type() + ': ' + t); } });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await page.route('**/*', (route) => { const url = route.request().url(); reqs.add(new URL(url).host + (url.startsWith(CDN) ? '/npm/three@0.185.1/…' : ''));
    if (url.startsWith(CDN)) return route.fulfill({ path: path.join(THREE_DIR, url.slice(CDN.length)), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
    if (url.startsWith('https://amagasa.test/')) return route.fulfill({ path: path.join(ROOT, 'dist/index.html'), contentType: 'text/html; charset=utf-8' });
    if (!process.env.NO_FONTS && /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) return route.continue(); // web fonts come from the network, as deployed; NO_FONTS=1 blocks them
    return route.abort(); });
  const t0 = Date.now();
  await page.goto('https://amagasa.test/index.html');
  await page.waitForFunction('document.body.dataset.ready === "1"', null, { timeout: 180000 });
  console.log('ready after', ((Date.now() - t0) / 1000).toFixed(1) + 's', '| hosts asked for:', [...reqs].join(', '));
  console.log('test hooks present:', await page.evaluate(() => typeof window.__dbg), '| status:', JSON.stringify(await page.evaluate(() => document.getElementById('status').textContent)));
  check('no test hooks on the published page', await page.evaluate(() => typeof window.__dbg === 'undefined'));
  check('status line is empty once ready', await page.evaluate(() => document.getElementById('status').textContent === ''));
  const strangers = [...reqs].filter((h) => !/^(amagasa\.test|cdn\.jsdelivr\.net\/npm\/three@0\.185\.1\/…|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(h));
  check('only the page, three.js and the web fonts are requested', strangers.length === 0, strangers);
  const vp = page.viewportSize();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(ROOT, 'shots', touch ? 'prod_touch_intro.jpg' : 'prod_intro.jpg'), type: 'jpeg', quality: 85 });
  if (touch) await page.tap('#enter'); else await page.click('#enter');
  await page.waitForTimeout(1500);
  const st = () => page.evaluate(() => { const c = document.getElementById('view'); return { mode: document.body.dataset.mode, canvas: [c.width, c.height], css: [c.clientWidth, c.clientHeight], hint: document.getElementById('hint').className, lock: document.pointerLockElement === c }; });
  let s = await st(); console.log('after enter', JSON.stringify(s));
  check('Enter starts walk mode', s.mode === 'walk', s);
  const alone = await page.evaluate(() => ({ nameBox: !document.getElementById('who').hidden, chat: getComputedStyle(document.getElementById('chat')).display !== 'none', labels: document.getElementById('labels').children.length }));
  check('with no server there is no name box, no chat and nobody else', !alone.nameBox && !alone.chat && alone.labels === 0, alone);
  check('the view fills the window', s.css[0] === vp.width && s.css[1] === vp.height, s);
  if (!touch) {
    await page.keyboard.down('KeyW'); await page.waitForTimeout(2000); await page.keyboard.up('KeyW');
    await page.mouse.move(400, 260); await page.mouse.down(); await page.mouse.move(480, 270, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(500);
    s = await st(); console.log('after W and a drag on the view', JSON.stringify(s));
    check('dragging looks around without taking pointer lock', s.lock === false, s);
    await page.mouse.click(450, 260); await page.waitForTimeout(800);
    s = await st(); console.log('after a plain click on the view', JSON.stringify(s));
    check('a plain click takes pointer lock', s.lock === true, s);
    check('the hint fades once you move', /\bgone\b/.test(s.hint), s);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  } else {
    const fire = (type, id, x, y) => page.evaluate(([type, id, x, y]) => { document.getElementById('view').dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 11 })); }, [type, id, x, y]);
    await fire('pointerdown', 11, 90, 640); await fire('pointermove', 11, 90, 590); await page.waitForTimeout(2500); await fire('pointerup', 11, 90, 590);
    s = await st(); console.log('after joystick', JSON.stringify(s));
    check('the hint fades once the joystick is used', /\bgone\b/.test(s.hint), s);
    check('touch never takes pointer lock', s.lock === false, s);
  }
  await page.waitForTimeout(6000);                           // let the quality tuner have a few turns
  s = await st(); console.log('after 6s more', JSON.stringify(s));
  check('still in walk mode with a drawable view after 6 s', s.mode === 'walk' && s.canvas[0] > 0 && s.canvas[1] > 0, s);
  await page.screenshot({ path: path.join(ROOT, 'shots', touch ? 'prod_touch_walk.jpg' : 'prod_walk.jpg'), type: 'jpeg', quality: 85 });
  if (!touch) {                                             // the Full screen button stays lit for as long as the page is full screen
    const lit = () => page.evaluate(() => ({ pressed: document.getElementById('fsBtn').getAttribute('aria-pressed'), full: !!document.fullscreenElement, border: getComputedStyle(document.getElementById('fsBtn')).borderTopColor }));
    await page.evaluate(() => document.exitPointerLock()); await page.waitForTimeout(300);       // headless, Escape does not give the mouse back
    const off = await lit();
    await page.click('#fsBtn'); await page.waitForFunction(() => !!document.fullscreenElement && document.getElementById('fsBtn').getAttribute('aria-pressed') === 'true', null, { timeout: 8000 }).catch(() => {});       // the page hears of the change a frame or so after it happens
    const on = await lit();
    await page.keyboard.press('KeyW'); await page.waitForTimeout(100);
    check('walking after clicking Full screen does not put the browser\'s focus ring on the button', await page.evaluate(() => document.activeElement.id === 'view' && !document.getElementById('fsBtn').matches(':focus-visible')));
    await page.evaluate(() => document.exitFullscreen()); await page.waitForFunction(() => !document.fullscreenElement && document.getElementById('fsBtn').getAttribute('aria-pressed') === 'false', null, { timeout: 8000 }).catch(() => {});
    const after = await lit();
    check('the Full screen button is lit while full screen and not otherwise', off.pressed === 'false' && on.full && on.pressed === 'true' && on.border !== off.border && after.pressed === 'false' && after.border === off.border, { off, on, after });
  }
  check('no page errors or warnings', errs.length === 0, errs);
  await browser.close();
  if (fails.length) { console.log(fails.length + ' check(s) FAILED: ' + fails.join('; ')); process.exit(1); }
  console.log('all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
