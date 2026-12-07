// Live-loop check: the page runs its own frame loop; we press the real button and feed real input events.
const { chromium } = require('playwright'); const THREE_DIR = require('path').resolve(require('path').dirname(require.resolve('three')), '..'); require('fs').mkdirSync(require('path').resolve(__dirname, '..', 'shots'), { recursive: true }); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..'), CDN = 'https://cdn.jsdelivr.net/npm/three@0.185.1/';
(async () => {
  const touch = process.argv[2] === 'touch';
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const ctx = await browser.newContext(touch ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1024, height: 576 } });
  const page = await ctx.newPage(); const errs = [];
  const fails = []; const check = (name, ok, detail) => { console.log(ok ? '  ok  ' : '  FAIL', name, ok ? '' : JSON.stringify(detail === undefined ? '' : detail)); if (!ok) fails.push(name); };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), turn = (a, b) => Math.abs(((a.yaw - b.yaw + 540) % 360) - 180);
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!/GPU stall|ERR_FAILED|Failed to load resource|WebSocket connection to/.test(t))   /* no server answers in this test: the page must carry on alone */ errs.push(m.type() + ': ' + t); } });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await page.route('**/*', (route) => { const url = route.request().url();
    if (url.startsWith(CDN)) return route.fulfill({ path: path.join(THREE_DIR, url.slice(CDN.length)), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
    if (url.startsWith('https://amagasa.test/')) return route.fulfill({ path: path.join(ROOT, 'dist/index.html'), contentType: 'text/html; charset=utf-8' });
    if (!process.env.NO_FONTS && /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) return route.continue(); // web fonts come from the network, as deployed; NO_FONTS=1 blocks them
    return route.abort(); });
  await page.addInitScript((CFG) => { window.__SCENE_TEST__ = Object.assign({ manual: false, q: { reflection: 256 } }, JSON.parse(CFG)); }, process.argv[3] || '{}');
  await page.goto('https://amagasa.test/index.html');
  await page.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  const state = () => page.evaluate(() => ({ t: +performance.now().toFixed(0), mode: document.body.dataset.mode, x: +__dbg.P.x.toFixed(2), z: +__dbg.P.z.toFixed(2), yaw: +(__dbg.P.yaw * 180 / Math.PI).toFixed(1), pitch: +(__dbg.P.pitch * 180 / Math.PI).toFixed(1), hint: document.getElementById('hint').className, enterDisabled: document.getElementById('enter').disabled }));
  let s = await state(), prev; console.log('after load', JSON.stringify(s));
  check('loads to the title card with Enter usable', s.mode === 'intro' && s.enterDisabled === false, s);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(ROOT, 'shots', touch ? 'live_touch_intro.jpg' : 'live_intro.jpg'), type: 'jpeg', quality: 85 });
  if (touch) await page.tap('#enter'); else await page.click('#enter');
  await page.waitForTimeout(1200);
  s = await state(); console.log('after enter', JSON.stringify(s));
  check('Enter starts walk mode', s.mode === 'walk', s);
  if (!touch) {
    await page.keyboard.down('KeyW'); await page.waitForTimeout(2500); await page.keyboard.up('KeyW');
    prev = s; s = await state(); console.log('after W 2.5s', JSON.stringify(s));
    check('W walks forward', dist(s, prev) > 0.05, { moved: dist(s, prev) });   // software rendering is slow: a few frames is all we get
    check('the hint fades once you move', /\bgone\b/.test(s.hint), s);
    await page.mouse.move(500, 300); await page.mouse.down(); await page.mouse.move(620, 330, { steps: 6 }); await page.mouse.up();
    await page.waitForTimeout(400);
    prev = s; s = await state(); console.log('after drag right/down', JSON.stringify(s));
    check('dragging turns the view', turn(s, prev) > 5 && Math.abs(s.pitch - prev.pitch) > 1, { from: prev, to: s });
    await page.click('#placesBtn'); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(ROOT, 'shots/live_menu.jpg'), type: 'jpeg', quality: 85 });
    await page.click('#places button:nth-child(3)'); await page.waitForTimeout(1500);
    prev = s; s = await state(); console.log('after Places > third entry', JSON.stringify(s));
    check('a Places entry jumps somewhere else, still walking', dist(s, prev) > 5 && s.mode === 'walk', { from: prev, to: s });
  } else {
    // synthetic touch pointers: a left-thumb joystick push forward, then a right-thumb look drag
    const fire = (type, id, x, y) => page.evaluate(([type, id, x, y]) => { document.getElementById('view').dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: id === 11 })); }, [type, id, x, y]);
    await fire('pointerdown', 11, 150, 280); await fire('pointermove', 11, 150, 230);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(ROOT, 'shots/live_touch_walk.jpg'), type: 'jpeg', quality: 85 });
    await page.waitForTimeout(2000);
    prev = s; s = await state(); console.log('after joystick forward 2.4s', JSON.stringify(s));
    check('the joystick walks forward', dist(s, prev) > 0.05, { moved: dist(s, prev) });
    await fire('pointerdown', 12, 600, 200); await fire('pointermove', 12, 660, 200); await fire('pointerup', 12, 660, 200);
    await fire('pointerup', 11, 150, 230);
    await page.waitForTimeout(300);
    prev = s; s = await state(); console.log('after look drag', JSON.stringify(s));
    check('a right-thumb drag turns the view', turn(s, prev) > 2, { from: prev, to: s });
  }
  const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 3000) res(+(n / 3).toFixed(1)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  console.log('software-rendered fps (not representative of a GPU):', fps);
  check('the frame loop is running', fps > 0, fps);
  check('no page errors or warnings', errs.length === 0, errs);
  await browser.close();
  if (fails.length) { console.log(fails.length + ' check(s) FAILED: ' + fails.join('; ')); process.exit(1); }
  console.log('all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
