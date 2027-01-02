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
  // The controls as a visitor finds them: the two switches, the arrow, the notice and the menu.
  const ui = (page) => page.evaluate(() => {
    const shown = (el) => !!el && el.getClientRects().length > 0, by = (name) => document.querySelector('.wwwad-' + name);
    return { mic: shown(by('mic')), micOn: by('mic').getAttribute('aria-pressed') === 'true', sound: by('sound-on').getAttribute('aria-pressed') === 'true', more: !by('sound-more').disabled,
      menu: shown(by('sound-menu')), rows: [...document.querySelectorAll('.wwwad-sound-menu [data-key]')].filter(shown).map((el) => el.dataset.key),
      note: shown(by('sound-note')) ? by('sound-note').textContent : '', state: __dbg.sound.state(), rain: __dbg.rain() };
  });
  // A control in the menu is moved as a visitor would move it: its value changed and the page told.
  const control = (page, key, value) => page.evaluate(([key, value]) => {
    const input = document.querySelector('.wwwad-sound-menu [data-key="' + key + '"] input');
    if (input.type === 'checkbox') input.checked = value; else input.value = String(value);
    input.dispatchEvent(new Event(input.type === 'checkbox' ? 'change' : 'input', { bubbles: true }));
  }, [key, value]);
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
  // What goes to each ear, read while something is playing.
  async function earsOf(page) { let ears = [0, 0]; for (let i = 0; i < 80 && Math.max(...ears) < 0.03; i++) { ears = (await stats(page)).ears; if (Math.max(...ears) < 0.03) await page.waitForTimeout(100); } return ears; }
  const TUNING = ['farEar', 'farDelay', 'farDelayMs', 'reverb', 'reverbSeconds', 'reverbBright', 'reverbDelayMs', 'reverbFar', 'resetTuning', 'copy'];

  const ada = await visitor('ada', 'ada@example.com', AT.behind, { viewport: { width: 1024, height: 576 } });
  const ben = await visitor('ben', 'ben@example.com', AT.front, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });

  console.log('--- a watcher');
  let a = await ui(ada), b = await ui(ben);
  check('a watcher has no microphone button, the sound is off, and the arrow beside it cannot be pressed', !a.mic && !b.mic && !a.sound && !b.sound && !a.more && !b.more && !a.menu, [a, b]);
  await ada.click('.wwwad-sound-on');
  a = await ui(ada);
  check('Ada turns the sound on: the rain plays, at the street\'s own level', a.sound && a.more && a.rain && a.rain.on && Math.abs(a.rain.volume - 0.48) < 1e-9, a);
  await ada.click('.wwwad-sound-more');
  a = await ui(ada);
  check('the arrow opens a menu, which for a watcher has the rain\'s slider and nothing of voice', a.menu && a.rows.join() === 'background,reset', a.rows);
  await ada.screenshot({ path: path.join(SITE.shots, 'sound_desktop_watcher.jpg'), type: 'jpeg', quality: 85 });
  await ada.click('#view', { position: { x: 200, y: 400 } });
  check('and a press anywhere else closes it', !(await ui(ada)).menu);

  console.log('--- joining in');
  check('both join in', (await join(ada, 'Ada')) && (await join(ben, 'Ben')));
  check('each sees the other', (await until(ada, '__dbg.visitors().length === 1')) && (await until(ben, '__dbg.visitors().length === 1')));
  // Ben is the one who tunes the street. Its owner's controls are shown only at the address that asks for them (since wwwad-core
  // c8f8e23, 2 January 2027), and signing in came back to the plain address: so he opens that address now, as Giles does, and
  // walks back from the start of the street to where he stood.
  await ben.goto(server.http + '?sound=tune');
  await ben.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  check('Ben opens the page again at ?sound=tune, and is a denizen without being asked', await until(ben, 'document.body.dataset.net === "on"', 60000));
  await benTo(AT.front[1]);
  check('and each sees the other still', (await until(ada, '__dbg.visitors().length === 1')) && (await until(ben, '__dbg.visitors().length === 1')));
  // Where each is looking from: the visor of their own figure (1.6 m up at the middle size: EYES in src/47-people.js), at the
  // size the other one's page draws it. Not a matter of voice; it is here because this test has two visitors who are in.
  const sizeSeen = (page) => page.evaluate(() => { const v = [...__dbg.net.visitors.values()][0]; return v.s * v.tall; });
  const eyesUp = (page) => page.evaluate(() => __dbg.camera.position.y - __dbg.P.gy);
  const adaSize = await sizeSeen(ben), benSize = await sizeSeen(ada);
  await until(ada, 'Math.abs(__dbg.camera.position.y - __dbg.P.gy - ' + 1.6 * adaSize + ') < 0.005', 5000);
  await until(ben, 'Math.abs(__dbg.camera.position.y - __dbg.P.gy - ' + 1.6 * benSize + ') < 0.005', 5000);
  const adaUp = await eyesUp(ada), benUp = await eyesUp(ben);
  check('each sees from the visor of their own figure, at the size the other sees it (the `worn` line in src/60-visitors.js)',
    Math.abs(adaUp - 1.6 * adaSize) < 0.005 && Math.abs(benUp - 1.6 * benSize) < 0.005 && (Math.abs(adaSize - 1) > 0.008 || Math.abs(benSize - 1) > 0.008),
    { ada: [adaUp, adaSize], ben: [benUp, benSize] });
  // Where each is looking, up or down: sent with where they stand, and drawn by the other's page as a tip of the head (aPitch
  // in src/47-people.js). Here for the same reason as the visor above.
  const headSeen = (page) => page.evaluate(() => { const v = [...__dbg.net.visitors.values()][0]; return { told: v.pitch, drawn: __dbg.scene.getObjectByName('visitors').geometry.attributes.aPitch.getX(0) }; });
  const looks = async (degrees) => { await ada.evaluate(([at, pitch]) => __dbg.view({ walk: at, yaw: 0, pitch }), [AT.behind, degrees]); await until(ben, `Math.abs([...__dbg.net.visitors.values()][0].pitch - ${degrees * Math.PI / 180}) < 0.01`, 8000); await ben.waitForTimeout(200); return headSeen(ben); };
  const lookUp = await looks(20), lookDown = await looks(-60), lookLevel = await looks(0);
  check('Ada looks up twenty degrees: Ben\'s page is told, and tips her figure\'s head up that far', Math.abs(lookUp.told - 0.349) < 0.01 && Math.abs(lookUp.drawn - 0.349) < 0.01, lookUp);
  check('she looks sixty degrees down: he is told that, and her head tips as far as a neck goes and no further', Math.abs(lookDown.told + 1.047) < 0.01 && Math.abs(lookDown.drawn + 0.6) < 0.001, lookDown);
  check('and level again', Math.abs(lookLevel.told) < 0.01 && Math.abs(lookLevel.drawn) < 0.01, lookLevel);
  a = await ui(ada); b = await ui(ben);
  check('a denizen has a microphone button, and it is off', a.mic && b.mic && !a.micOn && !b.micOn, [a, b]);
  check('Ada\'s browser remembered that her sound was on, across signing in; Ben\'s is still off', a.sound && a.state.kept.on === true && !b.sound && b.state.kept.on === undefined, [a.state, b.state]);
  let sa = await stats(ada), sb = await stats(ben);
  check('with her sound on she is listening for voices, with nothing more to press; Ben, with his off, is connected to nothing', (await until(ada, '__dbg.voice.stats().listening && __dbg.voice.stats().connected')) && !sb.listening && !sb.connected && sb.context === null, [sa, sb]);
  check('no microphone is open for either', !(await stats(ada)).microphone && !sb.microphone);
  await ada.screenshot({ path: path.join(SITE.shots, 'sound_desktop.jpg'), type: 'jpeg', quality: 85 });
  await ben.screenshot({ path: path.join(SITE.shots, 'sound_phone_off.jpg'), type: 'jpeg', quality: 85 });

  console.log('--- listening');
  await ben.tap('.wwwad-sound-on');
  check('Ben turns his sound on: the rain plays and a voice connection opens', (await until(ben, '__dbg.voice.stats().connected')) && (await ui(ben)).rain.on, await ui(ben));
  check('nobody is speaking, so he is sent nothing', (await arriving(ben, 1500)) === 0);
  sb = await stats(ben);
  check('listening opened no microphone', !sb.sending && sb.microphone === false, sb);

  console.log('--- speaking');
  await ada.click('.wwwad-mic');
  a = await ui(ada);
  check('Ada presses the microphone: it is on, and nothing else changed, since her sound was on already', (await until(ada, '__dbg.voice.stats().sending && __dbg.voice.stats().microphone')) && (await ui(ada)).micOn && (await ui(ada)).note === '', await ui(ada));
  check('the button glows while her voice is going out', await until(ada, 'document.querySelector(".wwwad-mic").classList.contains("live")', 8000));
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
  await ada.screenshot({ path: path.join(SITE.shots, 'sound_desktop_speaking.jpg'), type: 'jpeg', quality: 85 });

  console.log('--- which side');
  // Ben turns so that Ada is square on one side of him, then the other. Which side that is is worked out here from the camera
  // itself (the way its own right-hand side points), not from the sum the page does. Measured with no reverb: the echo comes
  // from all round, in both ears alike, and so narrows the difference between them.
  await ben.evaluate(() => __dbg.voice.setTune('reverb', 0));
  const across = [AT.behind[0] - AT.front[0], AT.behind[1] - AT.front[1]];
  async function sideAt(yaw) {
    await ben.evaluate(([at, yaw]) => __dbg.view({ walk: at, yaw }), [AT.front, yaw]);
    await ben.waitForTimeout(600);
    const onRight = await ben.evaluate((d) => { const r = __dbg.right(); return d[0] * r[0] + d[1] * r[1]; }, across);
    const ears = await earsOf(ben), s = await stats(ben);
    return { yaw, onRight, ears, side: s.speakers.length ? s.speakers[0].side : 0 };
  }
  const one = await sideAt(90), other = await sideAt(270);
  const louderIn = (r) => (r.ears[1] > r.ears[0] * 2 ? 'right' : r.ears[0] > r.ears[1] * 2 ? 'left' : 'neither');
  check('Ben turns side-on to her: her voice is louder in the ear on her side', Math.abs(one.onRight) > 4 && louderIn(one) === (one.onRight > 0 ? 'right' : 'left'), one);
  check('he turns the other way: it is louder in the other ear', Math.abs(other.onRight) > 4 && Math.sign(other.onRight) === -Math.sign(one.onRight) && louderIn(other) === (other.onRight > 0 ? 'right' : 'left'), other);
  check('and the quieter ear still has some of it', Math.min(...one.ears) > Math.max(...one.ears) * 0.2 && Math.min(...other.ears) > Math.max(...other.ears) * 0.2, [one.ears, other.ears]);
  await ben.evaluate((at) => __dbg.view({ walk: at, yaw: 0 }), AT.front);
  await ben.waitForTimeout(600);
  const facingHer = await earsOf(ben);
  check('with her straight ahead or straight behind, it is the same in both ears', Math.abs(facingHer[0] - facingHer[1]) < Math.max(...facingHer) * 0.2, facingHer);

  console.log('--- how loud, for how far');
  // What comes out of Ben's page, not what the page means to play: the loudest it gets over one whole stretch of her speech,
  // from four and a half metres and then from ten. (On an iPhone the page meant to turn her down and did not: see `ease` in
  // wwwad-core's wwwad-voice.js. This is Chrome, which always did; the check is that it still does.)
  async function loudestOver(ms) { let most = 0; for (const until = Date.now() + ms; Date.now() < until;) { most = Math.max(most, (await stats(ben)).peak); await ben.waitForTimeout(60); } return most; }
  async function benTo(z) {                                 // in steps a walker could take, so that the server lets them pass
    let at = await ben.evaluate(() => __dbg.P.z);
    while (Math.abs(z - at) > 0.01) { at += Math.max(-1.8, Math.min(1.8, z - at)); await ben.evaluate(([x, z]) => __dbg.view({ walk: [x, z], yaw: 0 }), [AT.front[0], at]); await ben.waitForTimeout(700); }
  }
  const near = await loudestOver(4500);
  await benTo(AT.front[1] - 5.4);
  await ben.waitForTimeout(1500);
  const far = await loudestOver(4500), farStats = (await stats(ben)).speakers[0];
  check('Ben walks to ten metres from her: the page means to play her at about a fifth', farStats && Math.abs(farStats.distance - 9.9) < 0.3 && farStats.level > 0.12 && farStats.level < 0.3, farStats);
  check('and what comes out is that much quieter', near > 0.03 && far < near * 0.5 && far > near * 0.1, { near, far, ratio: far / near });
  await benTo(AT.front[1]);
  await ben.evaluate(() => __dbg.voice.setTune('reverb', 0.15));

  console.log('--- the sound menu');
  await ben.tap('.wwwad-sound-more');
  b = await ui(ben);
  check('for a denizen the menu has the rain, voices and a button to put them back', b.menu && b.rows.slice(0, 3).join() === 'background,voices,reset' && b.state.background === 100 && b.state.voices === 100, b.rows);
  check('at ?sound=tune it also has "Tuning", open: a control for each of the voice code\'s numbers, a button to put them back and one to copy the settings', b.state.tuning && b.rows.join() === ['background', 'voices', 'reset'].concat(TUNING).join(), b.rows);
  await ben.screenshot({ path: path.join(SITE.shots, 'sound_phone_menu.jpg'), type: 'jpeg', quality: 85 });
  await ada.click('.wwwad-sound-more');
  a = await ui(ada);
  check('Ada, at the street\'s plain address, has the two sliders and their button, and no "Tuning"', !a.state.tuning && a.rows.join() === 'background,voices,reset' && (await ada.evaluate(() => document.querySelector('.wwwad-sound-menu details').getClientRects().length)) === 0, a.rows);
  await ada.screenshot({ path: path.join(SITE.shots, 'sound_desktop_menu.jpg'), type: 'jpeg', quality: 85 });
  await ada.keyboard.press('Escape');
  check('Escape closes it', !(await ui(ada)).menu);

  await control(ben, 'background', 50);
  b = await ui(ben);
  check('the rain\'s slider at 50%: the rain is half the street\'s level, and the browser keeps that and nothing else', Math.abs(b.rain.volume - 0.24) < 1e-9 && JSON.stringify(b.state.kept) === JSON.stringify({ on: true, background: 50 }), b.state.kept);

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
  const oneEar = await earsOf(ben);
  check('far ear volume at nothing: side-on to her, she is all in one ear', Math.min(...oneEar) < Math.max(...oneEar) * 0.05, oneEar);
  await control(ben, 'farEar', 1); await control(ben, 'farDelay', false); await ben.waitForTimeout(800);
  const level = await earsOf(ben);
  check('at full, with the far ear\'s delay off: as loud in both', Math.min(...level) > Math.max(...level) * 0.7, level);
  b = await ui(ben);
  check('the browser keeps none of the numbers he changed there: they are the street\'s to set, and last for the visit', JSON.stringify(b.state.kept) === JSON.stringify({ on: true, background: 50 }) && (await ben.evaluate(() => localStorage.getItem('wwwad.sound'))) === JSON.stringify({ on: true, background: 50 }), b.state.kept);
  const all = JSON.parse(b.state.settings);
  check('the settings as JSON have every number, changed or not', Object.keys(all).join() === 'backgroundPercent,voicesPercent,farEar,farDelay,farDelayMs,reverb,reverbSeconds,reverbBright,reverbDelayMs,reverbFar' && all.backgroundPercent === 50 && all.reverbBright === 2200 && all.farEar === 1, all);
  await ben.tap('.wwwad-sound-menu [data-key="resetTuning"]');
  b = await ui(ben);
  check('"Reset tuning" puts those back to the street\'s own, and leaves the mix alone', JSON.stringify(b.state.kept) === JSON.stringify({ on: true, background: 50 }) && JSON.parse(b.state.settings).reverb === 0.15 && JSON.parse(b.state.settings).farDelay === true, b.state);

  await control(ben, 'voices', 0);
  check('voices at nothing: he stops listening and the voice connection closes, with the rain still playing', (await until(ben, '!__dbg.voice.stats().listening && !__dbg.voice.stats().connected')) && (await ui(ben)).rain.on, await stats(ben));
  await ben.tap('.wwwad-sound-menu [data-key="reset"]');
  b = await ui(ben);
  check('"Reset the mix" puts both sliders back to the street\'s mix, and he hears her again', b.state.background === 100 && b.state.voices === 100 && JSON.stringify(b.state.kept) === JSON.stringify({ on: true }) && (await until(ben, '(() => { const s = __dbg.voice.stats(); window.__m1 = window.__m1 === undefined ? s.played : window.__m1; return s.connected && s.played > window.__m1 + 20; })()', 15000)), b.state);
  await ben.evaluate((at) => __dbg.view({ walk: at, yaw: 0 }), AT.front);

  console.log('--- the microphone turns the sound on');
  await ben.tap('.wwwad-sound-on');
  b = await ui(ben);
  check('Ben turns his sound off: the menu closes, the arrow cannot be pressed, the rain stops and he is no longer listening', !b.sound && !b.menu && !b.more && !b.rain.on && (await until(ben, '!__dbg.voice.stats().listening && !__dbg.voice.stats().connected')), b);
  await ben.tap('.wwwad-mic');
  check('he presses the microphone with his sound off: both come on, and he is told why', (await until(ben, '__dbg.voice.stats().sending && __dbg.voice.stats().listening')) && (await ui(ben)).sound && (await ui(ben)).note === 'Microphone on. Sound turned on too, so you can hear replies.', await ui(ben));
  check('Ada hears him', await until(ada, '__dbg.voice.stats().played > 20'), await stats(ada));
  await ben.tap('.wwwad-mic');
  check('he turns it off: the microphone is let go and the notice goes', (await until(ben, '!__dbg.voice.stats().microphone')) && (await ui(ben)).note === '' && (await ui(ben)).state.kept.mic === undefined, await ui(ben));
  await ben.tap('.wwwad-sound-more'); await control(ben, 'voices', 0); await ben.tap('.wwwad-sound-more');
  await ben.tap('.wwwad-mic');
  check('with voices at nothing, the microphone turns them up and says so', (await until(ben, '__dbg.voice.stats().sending && __dbg.voice.stats().listening')) && (await ui(ben)).state.voices === 100 && (await ui(ben)).note === 'Microphone on. Voice chat volume turned up too, so you can hear replies.', await ui(ben));
  await ben.screenshot({ path: path.join(SITE.shots, 'sound_phone_notice.jpg'), type: 'jpeg', quality: 85 });
  await ben.tap('.wwwad-mic'); await until(ben, '!__dbg.voice.stats().microphone');

  console.log('--- out of earshot and back');
  await ben.evaluate(() => __dbg.view({ place: 1 }));       // the crossing, some forty metres off
  await ben.waitForTimeout(1500);
  check('Ben goes to the crossing, out of earshot: no more of her voice is sent to him', (await arriving(ben, 4000)) === 0);
  await ben.evaluate(() => __dbg.view({ place: 0 }));       // back to the start of the street, a place in the menu, which the server lets anyone jump to
  check('he comes back, and hears her again', await until(ben, `(() => { const s = __dbg.voice.stats(); window.__mark = window.__mark === undefined ? s.received : window.__mark; return s.received > window.__mark + 20; })()`, 15000), await stats(ben));

  console.log('--- from the catwalk');
  // Ben goes up onto the catwalk, 4.4 m over the pavement (a place in the menu). How far off she is counts that height, on the
  // page as on the server: until 21 December 2026 both measured along the ground.
  await ben.evaluate(() => __dbg.view({ place: __dbg.PLACES.findIndex((p) => p[0] === 'Catwalk') }));
  await until(ben, `(() => { const s = __dbg.voice.stats(); window.__m3 = window.__m3 === undefined ? s.played : window.__m3; return s.played > window.__m3 + 20; })()`, 15000);
  const where = (page) => page.evaluate(() => [__dbg.P.x, __dbg.P.gy, __dbg.P.z]);
  const hers = await where(ada), his = await where(ben), along = Math.hypot(his[0] - hers[0], his[2] - hers[2]), straight = Math.hypot(along, his[1] - hers[1]);
  const fromAbove = (await stats(ben)).speakers[0];
  check('on the catwalk he is over four metres up, and still in earshot of her', his[1] - hers[1] > 4 && straight < 12 && !!fromAbove, { hers, his, along, straight });
  check('the page takes her to be as far off as she is in a straight line, and plays her quieter than it would for the distance along the ground',
    fromAbove && Math.abs(fromAbove.distance - straight) < 0.2 && straight > along + 0.8 && Math.abs(fromAbove.level - (12 - straight) / 10.5) < 0.03 && fromAbove.level < (12 - along) / 10.5 - 0.05, { fromAbove, along, straight });
  await ben.evaluate(() => __dbg.view({ place: 0 }));

  console.log('--- coming back to the page');
  // Ada's microphone is on. She loads the page again, as someone does who comes back later or through a gate.
  // Her browser is given what one would hold that had changed the voice code's numbers before 2 January 2027, when they were kept.
  await ada.evaluate(() => { const k = JSON.parse(localStorage.getItem('wwwad.sound')); k.tune = { reverb: 1.5, farEar: 1 }; localStorage.setItem('wwwad.sound', JSON.stringify(k)); });
  await ada.reload();
  await ada.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  check('she is a denizen again without being asked', await until(ada, 'document.body.dataset.net === "on"', 60000));
  check('numbers of the voice code that an earlier page kept in her browser are dropped, and the street\'s own are used', await ada.evaluate(() => !('tune' in JSON.parse(localStorage.getItem('wwwad.sound'))) && !('tune' in __dbg.sound.state().kept) && __dbg.voice.tune.reverb === 0.15 && __dbg.voice.tune.farEar === 0.3),
    await ada.evaluate(() => [localStorage.getItem('wwwad.sound'), __dbg.voice.tune.reverb, __dbg.voice.tune.farEar]));
  // Counted while the notice is looked at, not after: the notice lasts fifteen seconds, and under software rendering the steps
  // between its coming and the press on its button have used nearly all of them.
  const sentMeanwhile = arriving(ben, 2500);
  a = await ui(ada);
  check('her microphone is off, and a notice says so and offers to turn it on', (await until(ada, 'document.querySelector(".wwwad-sound-note").getClientRects().length > 0')) && !(await stats(ada)).microphone && !(await ui(ada)).micOn
    && (await ui(ada)).note === 'Your microphone is off. It was on last time you were here.Turn it on', await ui(ada));
  check('her sound is on, as she left it', (await ui(ada)).sound);
  await ada.screenshot({ path: path.join(SITE.shots, 'sound_desktop_notice.jpg'), type: 'jpeg', quality: 85 });
  check('Ben is sent no more of her', (await sentMeanwhile) === 0);
  await ada.click('.wwwad-sound-note button');
  check('she presses "Turn it on": the microphone is on, the notice is gone, and Ben hears her', (await until(ada, '__dbg.voice.stats().sending && __dbg.voice.stats().microphone')) && (await ui(ada)).note === ''
    && (await until(ben, `(() => { const s = __dbg.voice.stats(); window.__m2 = window.__m2 === undefined ? s.received : window.__m2; return s.received > window.__m2 + 20; })()`, 15000)), await ui(ada));

  console.log('--- turning it off, and leaving');
  await ada.click('.wwwad-mic');
  check('Ada presses the microphone again: it is let go, and she is still listening', (await until(ada, '!__dbg.voice.stats().sending && !__dbg.voice.stats().microphone')) && !(await ui(ada)).micOn && (await stats(ada)).connected);
  await ben.waitForTimeout(800);
  check('and Ben is sent no more', (await arriving(ben, 2500)) === 0);
  await ada.click('.wwwad-sound-on');
  check('she turns her sound off: with neither on, her voice connection closes', await until(ada, '!__dbg.voice.stats().connected'));
  await ada.click('.wwwad-mic');
  await until(ada, '__dbg.voice.stats().microphone && __dbg.voice.stats().connected');
  await ben.evaluate(() => __dbg.net.leave()); await ada.evaluate(() => __dbg.net.leave());
  check('a visitor who stops being a denizen loses the microphone button and the connection', (await until(ben, '!__dbg.voice.stats().connected && !__dbg.voice.stats().available')) && (await until(ada, '!__dbg.voice.stats().connected')) && !(await ui(ada)).mic && !(await ui(ben)).mic, [await stats(ben), await stats(ada)]);
  check('and at once the microphone is let go', await until(ada, '!__dbg.voice.stats().microphone && !__dbg.voice.stats().sending', 2000), await stats(ada));
  check('the rain plays on for Ben, who left his sound on', (await ui(ben)).rain.on && (await ui(ben)).sound);

  check('no errors or warnings on either page', errs.length === 0, errs);
  for (const browser of browsers) await browser.close();
  await server.stop();
  finish();
})().catch((err) => { console.error(err); process.exit(1); });
