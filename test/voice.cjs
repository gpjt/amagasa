// Voice chat, end to end: wwwad-core's real server, and two real pages of the street in two browsers. One has a microphone
// (a sound file that the browser plays in place of one) and the other only listens. What it shows is that the pieces join
// up: the buttons, the microphone, the gate, the encoder, the server, the decoder and the playing. It cannot show how it
// sounds: only a person can, on a real device.
//   node test/voice.cjs       (from this folder, after building)
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startServer, asUser } = require('wwwad-core/test/server.cjs');
const { site, launch, serveLibrary, watch, checker, GL } = require('wwwad-core/test/tools/browser.cjs');

const SITE = site(), AT = SITE.presence;
const { check, finish } = checker();

// The "microphone": a second and a half of a buzz that rises and falls as a voice does, then two seconds of nothing, over and
// over. So the gate has something to open for and something to close on.
function microphoneFile() {
  const rate = 48000, seconds = 3.5, samples = new Int16Array(rate * seconds);
  for (let i = 0; i < rate * 1.5; i++) {
    const t = i / rate, swell = Math.sin(Math.PI * t / 1.5) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 4 * t));
    samples[i] = Math.round(9000 * swell * (Math.sin(2 * Math.PI * 180 * t) + 0.5 * Math.sin(2 * Math.PI * 360 * t) + 0.3 * Math.sin(2 * Math.PI * 900 * t)));
  }
  const data = Buffer.from(samples.buffer), head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
  head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(data.length, 40);
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wwwad-voice-')), 'microphone.wav');
  fs.writeFileSync(file, Buffer.concat([head, data]));
  return file;
}

(async () => {
  const server = await startServer({ place: SITE.place, page: SITE.page });
  const browsers = [], errs = [];
  // A browser that says yes when a page asks for the microphone, and plays the file as one. Sound may start without a press, as
  // it may for a person who has pressed a button.
  const MEDIA = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + microphoneFile(), '--autoplay-policy=no-user-gesture-required'];
  async function visitor(label, email, at, contextOptions) {
    const browser = await launch(GL.concat(MEDIA)); browsers.push(browser);
    const context = await browser.newContext(contextOptions), page = await context.newPage();
    await asUser(context, email);
    watch(page, errs, label + ' ');
    await serveLibrary(page);
    await page.addInitScript(([flag, cfg]) => { window[flag] = cfg; }, [SITE.flag, Object.assign({ manual: false }, AT.cfg)]);
    await page.goto(server.http);
    await page.waitForFunction('window.__ready === true', null, { timeout: 120000 });
    await page.waitForFunction('document.body.dataset.mode === "walk" && document.body.dataset.net === "watch"', null, { timeout: 60000 });
    await page.evaluate((at) => __dbg.view({ walk: at, yaw: 0 }), at);
    return page;
  }
  const until = (page, js, ms = 20000) => page.waitForFunction(js, null, { timeout: ms }).then(() => true, () => false);
  const stats = (page) => page.evaluate(() => __dbg.voice.stats());
  const bar = (page) => page.evaluate(() => { const el = document.getElementById('voiceBar'); return { shown: el.getClientRects().length > 0, text: [...el.querySelectorAll('.voice-send, .voice-listen')].map((b) => b.textContent) }; });
  // Sign in (to the stand-in for Google and back, which loads the page again) and join in under a name.
  async function join(page, name) {
    await page.evaluate(() => { window.__before = true; });
    const back = page.waitForResponse((r) => r.url().includes('/auth/google/callback'), { timeout: 30000 });
    await page.click('#chat .wwwad-join'); await back;
    for (let tries = 0; ; tries++) {
      try { await page.waitForFunction('window.__ready === true && !window.__before', null, { timeout: 120000 }); break; }
      catch (err) { if (tries > 5 || !/context|navigat/i.test(err.message)) throw err; }
    }
    await page.waitForFunction('!document.getElementById("who").hidden', null, { timeout: 30000 });
    await page.fill('#name', name); await page.press('#name', 'Enter');
    return until(page, 'document.body.dataset.net === "on"');
  }
  // How many messages of sound a page is sent in a while.
  async function arriving(page, ms) { const before = (await stats(page)).received; await page.waitForTimeout(ms); return (await stats(page)).received - before; }

  const ada = await visitor('ada', 'ada@example.com', AT.behind, { viewport: { width: 1024, height: 576 } });
  const ben = await visitor('ben', 'ben@example.com', AT.front, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });

  console.log('--- before joining in');
  check('a watcher is shown nothing of voice', !(await bar(ada)).shown && !(await bar(ben)).shown);

  console.log('--- joining in');
  check('both join in', (await join(ada, 'Ada')) && (await join(ben, 'Ben')));
  check('each sees the other', (await until(ada, '__dbg.visitors().length === 1')) && (await until(ben, '__dbg.visitors().length === 1')));
  let a = await bar(ada), b = await bar(ben);
  check('a denizen is shown two buttons, both off, in capitals', a.shown && b.shown && a.text.join('|') === 'SEND MIC VOICE CHAT: OFF|LISTEN TO VOICE CHAT: OFF', a.text);
  let sa = await stats(ada), sb = await stats(ben);
  check('nothing is connected for voice, and no microphone is open, until a button is pressed', !sa.connected && !sb.connected && !sa.sending && !sb.sending && sa.context === null && sb.context === null, [sa, sb]);
  await ada.screenshot({ path: path.join(SITE.shots, 'voice_desktop_off.jpg'), type: 'jpeg', quality: 85 });
  await ben.screenshot({ path: path.join(SITE.shots, 'voice_phone_off.jpg'), type: 'jpeg', quality: 85 });

  console.log('--- listening');
  await ben.tap('#voiceBar .voice-listen');
  check('Ben presses LISTEN: it says ON and a voice connection opens', (await until(ben, '__dbg.voice.stats().connected')) && (await bar(ben)).text[1] === 'LISTEN TO VOICE CHAT: ON', await stats(ben));
  check('nobody is speaking, so he is sent nothing', (await arriving(ben, 1500)) === 0);
  sb = await stats(ben);
  check('listening opened no microphone', !sb.sending && sb.microphone === false, sb);

  console.log('--- speaking');
  await ada.click('#voiceBar .voice-send');
  check('Ada presses SEND: it says ON, and a voice connection opens for her too', (await until(ada, '__dbg.voice.stats().sending && __dbg.voice.stats().connected')) && (await bar(ada)).text[0] === 'SEND MIC VOICE CHAT: ON', await stats(ada));
  check('Ben is sent her voice and plays it', await until(ben, '__dbg.voice.stats().played > 40'), await stats(ben));
  const adaId = await ada.evaluate(() => __dbg.net.client.you);
  sb = await stats(ben);
  check('it is marked as hers, and is quieter for the four and a half metres between them', sb.speakers.length === 1 && sb.speakers[0].id === adaId && sb.speakers[0].level > 0.5 && sb.speakers[0].level < 0.9, sb.speakers);
  let loudest = 0;
  for (let i = 0; i < 40 && loudest < 0.02; i++) { loudest = Math.max(loudest, (await stats(ben)).peak); await ben.waitForTimeout(100); }
  check('and what comes out of his page is sound, not silence', loudest >= 0.02, loudest);
  await ada.waitForTimeout(4000);
  sa = await stats(ada);
  check('her page sends while the "microphone" is loud and holds back while it is silent', sa.sent > 60 && sa.heldBack > 60, { sent: sa.sent, heldBack: sa.heldBack, room: sa.room });
  check('at about 24 kbit/s while it sends: under 80 bytes a message', sa.sentBytes / sa.sent > 20 && sa.sentBytes / sa.sent < 80, sa.sentBytes / sa.sent);
  check('she is sent nothing: not her own voice, and Ben is not speaking', sa.received === 0, sa.received);
  sb = await stats(ben);
  check('little of it ran dry or was thrown away', sb.dry <= 3 && sb.thrownAway <= 5, { dry: sb.dry, thrownAway: sb.thrownAway, played: sb.played });
  await ada.screenshot({ path: path.join(SITE.shots, 'voice_desktop_on.jpg'), type: 'jpeg', quality: 85 });
  await ben.screenshot({ path: path.join(SITE.shots, 'voice_phone_on.jpg'), type: 'jpeg', quality: 85 });

  console.log('--- which side');
  // Ben turns so that Ada is square on one side of him, then the other. Which side that is is worked out here from the camera
  // itself (the way its own right-hand side points), not from the sum the page does.
  // Measured with no reverb: the echo comes from all round, in both ears alike, and so narrows the difference between them.
  await ben.evaluate(() => __dbg.voice.setTune('reverb', 0));
  const across = [AT.behind[0] - AT.front[0], AT.behind[1] - AT.front[1]];
  async function sideAt(yaw) {
    await ben.evaluate(([at, yaw]) => __dbg.view({ walk: at, yaw }), [AT.front, yaw]);
    await ben.waitForTimeout(600);
    const onRight = await ben.evaluate((d) => { const r = __dbg.right(); return d[0] * r[0] + d[1] * r[1]; }, across);
    let ears = [0, 0], side = 0;
    for (let i = 0; i < 80 && Math.max(...ears) < 0.03; i++) { const s = await stats(ben); ears = s.ears; side = s.speakers.length ? s.speakers[0].side : 0; if (Math.max(...ears) < 0.03) await ben.waitForTimeout(100); }
    return { yaw, onRight, ears, side };
  }
  const one = await sideAt(90), other = await sideAt(270);
  const louderIn = (r) => (r.ears[1] > r.ears[0] * 2 ? 'right' : r.ears[0] > r.ears[1] * 2 ? 'left' : 'neither');
  check('Ben turns side-on to her: her voice is louder in the ear on her side', Math.abs(one.onRight) > 4 && louderIn(one) === (one.onRight > 0 ? 'right' : 'left'), one);
  check('he turns the other way: it is louder in the other ear', Math.abs(other.onRight) > 4 && Math.sign(other.onRight) === -Math.sign(one.onRight) && louderIn(other) === (other.onRight > 0 ? 'right' : 'left'), other);
  check('and the quieter ear still has some of it', Math.min(...one.ears) > Math.max(...one.ears) * 0.2 && Math.min(...other.ears) > Math.max(...other.ears) * 0.2, [one.ears, other.ears]);
  await ben.evaluate((at) => __dbg.view({ walk: at, yaw: 0 }), AT.front);
  await ben.waitForTimeout(600);
  let facingHer = [0, 0];
  for (let i = 0; i < 80 && Math.max(...facingHer) < 0.03; i++) { facingHer = (await stats(ben)).ears; if (Math.max(...facingHer) < 0.03) await ben.waitForTimeout(100); }
  check('with her straight ahead or straight behind, it is the same in both ears', Math.abs(facingHer[0] - facingHer[1]) < Math.max(...facingHer) * 0.2, facingHer);
  await ben.evaluate(() => __dbg.voice.setTune('reverb', 0.15));

  console.log('--- tuning by ear');
  // The panel of numbers. A control is moved as a visitor would move it: its value changed and the page told.
  const control = (page, key, value) => page.evaluate(([key, value]) => {
    const input = document.querySelector('#voiceBar .voice-panel input[data-key="' + key + '"]');
    if (input.type === 'checkbox') input.checked = value; else input.value = String(value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, [key, value]);
  const panel = (page) => page.evaluate(() => { const el = document.querySelector('#voiceBar .voice-panel');
    return { shown: el.getClientRects().length > 0, keys: [...el.querySelectorAll('input')].map((i) => i.dataset.key), numbers: el.querySelector('.voice-numbers').value }; });
  check('the panel of numbers is not shown until it is asked for', !(await panel(ben)).shown && !(await panel(ada)).shown);
  await ben.tap('#voiceBar .voice-tune'); await ada.click('#voiceBar .voice-tune');
  let p = await panel(ben);
  const KEYS = ['voice', 'farEar', 'farDelay', 'farDelayMs', 'reverb', 'reverbSeconds', 'reverbBright', 'reverbDelayMs', 'reverbFar', 'street'];
  check('TUNE SOUND shows a control for each number, the street\'s own among them, and all of them as text', p.shown && p.keys.join() === KEYS.join() && Object.keys(JSON.parse(p.numbers)).join() === KEYS.join() && JSON.parse(p.numbers).street === 80, p);
  await ada.screenshot({ path: path.join(SITE.shots, 'voice_desktop_tune.jpg'), type: 'jpeg', quality: 85 });
  await ben.screenshot({ path: path.join(SITE.shots, 'voice_phone_tune.jpg'), type: 'jpeg', quality: 85 });
  await ada.click('#voiceBar .voice-tune');

  // What is left in Ben's ears once her voice has stopped arriving and what was waiting has been played: nothing, or the echo.
  async function afterSheStops() {
    let last = (await stats(ben)).received, quiet = 0, spoke = false;
    for (let i = 0; i < 200 && !(spoke && quiet >= 3); i++) {
      await ben.waitForTimeout(250);
      const now = (await stats(ben)).received;
      if (now > last) { spoke = true; quiet = 0; } else quiet++;
      last = now;
    }
    return (await stats(ben)).peak;
  }
  await control(ben, 'reverb', 0);
  const bare = await afterSheStops();
  await control(ben, 'reverb', 1.5); await control(ben, 'reverbSeconds', 5);
  const echoing = await afterSheStops();
  check('with no reverb there is silence after her voice; with a long one, the place is still answering', bare < 0.002 && echoing > 0.004 && echoing > bare * 10, { bare, echoing });
  await control(ben, 'reverb', 0);

  await ben.evaluate((at) => __dbg.view({ walk: at, yaw: 90 }), AT.front);
  await control(ben, 'farEar', 0); await ben.waitForTimeout(600);
  let oneEar = [0, 0];
  for (let i = 0; i < 80 && Math.max(...oneEar) < 0.03; i++) { oneEar = (await stats(ben)).ears; if (Math.max(...oneEar) < 0.03) await ben.waitForTimeout(100); }
  check('FAR EAR VOLUME at nothing: side-on to her, she is all in one ear', Math.min(...oneEar) < Math.max(...oneEar) * 0.05, oneEar);
  await control(ben, 'farEar', 1); await control(ben, 'farDelay', false); await ben.waitForTimeout(800);
  let level = [0, 0];
  for (let i = 0; i < 80 && Math.max(...level) < 0.03; i++) { level = (await stats(ben)).ears; if (Math.max(...level) < 0.03) await ben.waitForTimeout(100); }
  check('at full, with the far ear\'s delay off: as loud in both, and still playing', Math.min(...level) > Math.max(...level) * 0.7, level);
  await control(ben, 'voice', 0); await ben.waitForTimeout(800);
  const before = (await stats(ben)).played; let hush = 0;
  for (let i = 0; i < 60 && (await stats(ben)).played < before + 30; i++) { hush = Math.max(hush, (await stats(ben)).peak); await ben.waitForTimeout(100); }
  check('VOICE VOLUME at nothing: her voice is still played, and nothing is heard', (await stats(ben)).played >= before + 30 && hush < 0.001, hush);
  await control(ben, 'street', 50);
  p = await panel(ben);
  const kept = await ben.evaluate(() => JSON.parse(localStorage.getItem('wwwad.voice.tune')));
  check('the numbers as text follow the controls, and the browser keeps them', JSON.parse(p.numbers).voice === 0 && JSON.parse(p.numbers).farDelay === false && JSON.parse(p.numbers).street === 50 && kept.street === 50 && kept.farEar === 1, [p.numbers, kept]);
  await ben.tap('#voiceBar .voice-reset');
  p = await panel(ben);
  check('PUT THEM ALL BACK puts them all back', (() => { const n = JSON.parse(p.numbers); return n.voice === 1 && n.farEar === 0.3 && n.farDelay === true && n.farDelayMs === 1 && n.reverb === 0.15 && n.reverbSeconds === 1.1 && n.reverbBright === 2200 && n.reverbDelayMs === 15 && n.reverbFar === 0.25 && n.street === 80; })(), p.numbers);
  await ben.tap('#voiceBar .voice-tune');
  await ben.evaluate((at) => __dbg.view({ walk: at, yaw: 0 }), AT.front);

  console.log('--- out of earshot and back');
  await ben.evaluate(() => __dbg.view({ place: 1 }));       // the crossing, some forty metres off
  await ben.waitForTimeout(1500);
  check('Ben goes to the crossing, out of earshot: no more of her voice is sent to him', (await arriving(ben, 4000)) === 0);
  await ben.evaluate(() => __dbg.view({ place: 0 }));       // back to the start of the street, a place in the menu, which the server lets anyone jump to
  check('he comes back, and hears her again', await until(ben, `(() => { const s = __dbg.voice.stats(); window.__mark = window.__mark === undefined ? s.received : window.__mark; return s.received > window.__mark + 20; })()`, 15000), await stats(ben));

  console.log('--- turning it off');
  await ada.click('#voiceBar .voice-send');
  check('Ada presses SEND again: it says OFF, and the microphone is let go', (await until(ada, '!__dbg.voice.stats().sending && !__dbg.voice.stats().microphone')) && (await bar(ada)).text[0] === 'SEND MIC VOICE CHAT: OFF');
  check('with neither button on, her voice connection closes', await until(ada, '!__dbg.voice.stats().connected'));
  await ben.waitForTimeout(800);
  check('and Ben is sent no more', (await arriving(ben, 2500)) === 0);
  await ben.tap('#voiceBar .voice-listen');
  check('Ben presses LISTEN again: OFF, and his voice connection closes', (await until(ben, '!__dbg.voice.stats().connected')) && (await bar(ben)).text[1] === 'LISTEN TO VOICE CHAT: OFF');

  console.log('--- leaving');
  await ben.tap('#voiceBar .voice-listen');
  await ada.click('#voiceBar .voice-send');
  await until(ben, '__dbg.voice.stats().connected'); await until(ada, '__dbg.voice.stats().microphone && __dbg.voice.stats().connected');
  await ben.evaluate(() => __dbg.net.leave()); await ada.evaluate(() => __dbg.net.leave());
  check('a visitor who stops being a denizen loses the buttons and the connection', (await until(ben, '!__dbg.voice.stats().connected && !__dbg.voice.stats().shown')) && (await until(ada, '!__dbg.voice.stats().connected && !__dbg.voice.stats().shown')), [await stats(ben), await stats(ada)]);
  check('at once both are turned off and the microphone is let go, since there is no button left to do it with',
    (await until(ada, '!__dbg.voice.stats().microphone && !__dbg.voice.stats().sending', 2000)) && (await until(ben, '!__dbg.voice.stats().listening', 2000)), [await stats(ada), await stats(ben)]);

  check('no errors or warnings on either page', errs.length === 0, errs);
  for (const browser of browsers) await browser.close();
  await server.stop();
  finish();
})().catch((err) => { console.error(err); process.exit(1); });
