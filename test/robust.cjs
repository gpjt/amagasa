// Robustness check for the street: live loop, every step of its quality ladder, a resize, the sound toggle.
// (In world-wide-wad this was the one test that was the street's alone: the other scenes there had no quality ladder.)
//   node test/robust.cjs
const path = require('path');
const { site, launch, serve, watch, checker } = require('wwwad-core/test/tools/browser.cjs');
(async () => {
  const scene = site();
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
  const page = await ctx.newPage(); const errs = [];
  const { check, finish } = checker();
  watch(page, errs);
  await serve(page, scene);
  await page.addInitScript(([flag, cfg]) => { window[flag] = cfg; }, [scene.flag, Object.assign({ manual: false }, scene.quick)]);
  await page.goto(scene.origin + 'index.html');
  await page.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  await page.evaluate(() => window.__dbg.loaded());       // the views through the gates, which arrive after the page: nothing is to be still coming in while textures are counted
  await page.waitForTimeout(1500);
  const sizes = () => page.evaluate(() => ({ canvas: [__dbg.renderer.domElement.width, __dbg.renderer.domElement.height], rt: __dbg.composer ? [__dbg.composer.renderTarget1.width, __dbg.composer.renderTarget1.height, __dbg.composer.renderTarget1.samples] : null, fov: +__dbg.camera.fov.toFixed(1), bloom: __dbg.bloom && __dbg.bloom.enabled, mem: __dbg.renderer.info.memory }));
  const start = await sizes(); console.log('start', JSON.stringify(start));
  const steps = [];
  for (let i = 0; i < 12; i++) { const s = await page.evaluate(() => __dbg.giveUp()); if (!s) break; steps.push(s); await page.waitForTimeout(700); }
  console.log('ladder:', steps.join(' > '));
  let z = await sizes(); console.log('after ladder', JSON.stringify(z));
  check('the quality ladder has several steps and then ends', steps.length >= 3 && steps.length < 12, steps);
  check('the bottom of the ladder draws fewer pixels with no bloom', z.canvas[0] * z.canvas[1] < start.canvas[0] * start.canvas[1] && !z.bloom, z);
  await page.screenshot({ path: path.join(scene.shots, 'r01-ladder.jpg'), type: 'jpeg', quality: 85 });
  await page.setViewportSize({ width: 420, height: 700 }); await page.waitForTimeout(1500);
  z = await sizes(); console.log('after resize', JSON.stringify(z));
  check('the canvas follows a resize to portrait', Math.abs(z.canvas[0] / z.canvas[1] - 420 / 700) < 0.01, z);
  check('portrait widens the vertical field of view', z.fov > start.fov, z);
  const before = await page.evaluate(() => [__dbg.P.x, __dbg.P.z]);
  await page.evaluate(() => __dbg.setRatio(1)); await page.waitForTimeout(800);
  await page.click('.wwwad-sound-on'); await page.waitForTimeout(300);
  await page.click('#placesBtn'); await page.click('#places button:nth-child(5)'); await page.waitForTimeout(1500);
  const sound = await page.evaluate(() => document.querySelector('.wwwad-sound-on').getAttribute('aria-label') + (__dbg.rain() && __dbg.rain().on ? ', and the rain is playing' : '')), at = await page.evaluate(() => [__dbg.P.x, __dbg.P.z]);
  console.log('sound:', sound, '| place:', JSON.stringify(at));
  check('the sound button turns sound on', sound === 'Sound: on, and the rain is playing', sound);
  check('a Places entry moves the visitor', Math.hypot(at[0] - before[0], at[1] - before[1]) > 5, { before, at });
  await page.screenshot({ path: path.join(scene.shots, 'r02-resized.jpg'), type: 'jpeg', quality: 85 });
  await page.waitForTimeout(4000);
  const mem = await page.evaluate(() => __dbg.renderer.info.memory); console.log('end mem', JSON.stringify(mem));
  // The signs' three typefaces (fetchLettering in src/10-paint.js), which are fetched before the signs are lettered.
  const hands = await page.evaluate(() => ({ faces: [...document.fonts].filter((f) => /Amagasa /.test(f.family)).map((f) => f.family.replace(/"/g, '') + ' ' + f.status).sort(), jp: document.body.dataset.jp }));
  if (process.env.NO_FONTS) check('with the fonts\' host blocked none of the signs\' three hands came, and the signs are in the device\'s own Japanese', hands.faces.length === 0 && hands.jp === '1', hands);
  else check('the signs\' three hands were fetched, and the signs are in Japanese', hands.faces.join() === 'Amagasa co loaded,Amagasa old loaded,Amagasa shop loaded' && hands.jp === '1', hands);
  check('no geometry or texture growth over the run', mem.geometries <= start.mem.geometries && mem.textures <= start.mem.textures, { start: start.mem, end: mem });
  check('no page errors or warnings', errs.length === 0, errs);
  await browser.close();
  finish();
})().catch((e) => { console.error(e); process.exit(1); });
