// ===========================================================================
// Walking. The body, the input and the controls round the view are the shared
// code in wwwad-walk.js, from the wwwad-walk repository; this file tells it about the street, and
// runs the frame loop. It walks on floors and nothing else: where no floor was laid, there is no going.
// ===========================================================================

const $ = (id) => document.getElementById(id);

// --- places -------------------------------------------------------------------------
const PLACES = [   // name, x, z, heading (0 = up the street toward the railway, 90 = west, 180 = toward the plaza), pitch
  ['The street', 0.6, 58, 0, 5], ['Crossing', 0.4, 10.5, 0, 8], ['Market under the tracks', -14.6, 1.2, 80, 4], ['Noodle counter', -1.6, -17.4, 82, 3],
  ['Game arcade', 6.4, 11.2, 262, 0], ['Shrine alley', -19.5, 31.9, 90, 3], ['Drinking alley', 6.2, -38.7, 270, 4], ['Catwalk', -3.6, 62.5, 325, -9],
  ['Big screen', 0, 85.5, 180, 15],
  ['Hainmoor gate', 27.6, -38.7, 90, 4],                   // at the end of the drinking alley with the gate to the moor behind, as if having stepped out of it
  ['Palazzo gate', -3.6, 67.2, 0, 0],                      // on the catwalk with the gate to the palace behind, looking back along the walkway
  ['Interstice gate', 0, 97.5, 0, 2],                      // on the square with the gate to the Interstice behind, under the big screen, facing back down the street
];
// Places by portals are left out of the Places menu, so that portals are found by walking. They are still places: the site at
// the other end of each portal asks for its one by name, and place.json lists them all.
const OFF_MENU = ['Hainmoor gate', 'Palazzo gate', 'Interstice gate'];

wwwadIcon($('placesBtn'), 'places'); wwwadIcon($('fsBtn'), 'fullscreen');       // their pictures, from wwwad-core's wwwad-icons.js; what they do is the walking library's
const walker = wwwadWalk({
  view: canvas, camera, colliders, floors, reduced: REDUCED, test: !!TEST,
  body: { radius: 0.36, step: 0.5, drop: 0.95, eye: EYES }, speed: { walk: 2.6, run: 5.4 }, start: { x: 0.6, z: 58, yaw: 0 },
  ground(x, z, y) { const g = floorAt(x, z, y); return g === -Infinity ? 0 : g; },       // for putting the visitor somewhere: the floor there
  stand: (x, z, y) => standAt(x, z, y),                    // for walking: only where the whole body has floor under it
  places: PLACES, offMenu: OFF_MENU,
  elements: { placesBtn: $('placesBtn'), places: $('places'), fsBtn: $('fsBtn'), hint: $('hint'), fade: $('fade'), joy: $('joy'), knob: $('knob') },
  canChat: () => net.present, openChat: () => net.chat.open(),
  onPlace() { standAside(); net.enter(); },                 // step aside from anyone already there, and tell the server
  onMode() { resize(true); },                                   // the overview and the walk have different fields of view
});
const { P, keys, placeAt, tryMove, resolve, goTo, closePlaces } = walker;
const floorAt = walker.floorAt;                            // highest floor here that a step from height y could reach, or -Infinity
const RING = Array.from({ length: 8 }, (_, i) => [Math.cos(i * PI / 4) * walker.body.radius * 0.9, Math.sin(i * PI / 4) * walker.body.radius * 0.9]);
function standAt(x, z, y) {                              // ground height if the whole body has floor under it, else null
  const g = floorAt(x, z, y);
  if (g === -Infinity) return null;
  for (let i = 0; i < 8; i++) { const h = floorAt(x + RING[i][0], z + RING[i][1], g); if (h === -Infinity || g - h > walker.body.step) return null; }
  return g;
}

// --- sound: rain, made from noise; off until asked for, and duller when there is a roof overhead -----------
let audio = null;
let voice = null;                                          // voice chat (wwwad-core's wwwad-voice.js), once the page has a connection to ask
let sound = null;                                          // the buttons and the menu for everything heard, and the microphone (wwwad-core's wwwad-sound.js)
const voiceLooks = new THREE.Vector3();
// How loud the rain is: less under a roof. RAIN is its level beside what it was until 19 December 2026. It went to four fifths
// that day, when Giles found it "pretty loud" and a voice too low against it, and to three fifths of that on 20 December, when
// people talking found that "otherwise people have to shout over it -- which would be actually pretty realistic in-world, but
// is too annoying". It is the same whether or not anyone is speaking: turning it down under a voice was tried on the 19th and
// was "very distracting". The sound menu's slider turns it up and down from there (rainVolume).
const RAIN = 0.48;
let rainVolume = RAIN;
const rainLevel = () => (audio.on ? (audio.covered ? 0.07 : 0.12) * rainVolume : 0);
function rainTo(seconds) { audio.out.gain.setTargetAtTime(rainLevel(), audio.ctx.currentTime, seconds); }
// Play the rain, or stop it. `level` is 1 for the street's own mix (the sound menu's slider, in wwwad-core's wwwad-sound.js). It is made the first
// time it is asked for, which must be at a press or a key: a browser will not start sound before one.
function rainSound(play, level) {
  if (!audio) {
    if (!play) return;
    const AC = window.AudioContext || window.webkitAudioContext; let ctx = null;
    try { ctx = AC ? new AC() : null; } catch (err) { ctx = null; }
    if (!ctx) return;
    const n = ctx.sampleRate * 3, buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    const src = ctx.createBufferSource(), hiss = ctx.createBiquadFilter(), roof = ctx.createBiquadFilter(), rumble = ctx.createBiquadFilter(), low = ctx.createGain(), out = ctx.createGain();
    src.buffer = buf; src.loop = true;
    hiss.type = 'highpass'; hiss.frequency.value = 420; roof.type = 'lowpass'; roof.frequency.value = 7200;
    rumble.type = 'lowpass'; rumble.frequency.value = 170; low.gain.value = 1.6; out.gain.value = 0;
    src.connect(hiss); hiss.connect(roof); roof.connect(out); src.connect(rumble); rumble.connect(low); low.connect(out); out.connect(ctx.destination); src.start();
    audio = { ctx, roof, out, on: false, covered: false };
  }
  audio.on = play; rainVolume = RAIN * level;
  if (play) rainWake();
  rainTo(0.25);
}
function rainWake() { if (audio && audio.on && audio.ctx.state !== 'running') { const r = audio.ctx.resume(); if (r && r.catch) r.catch(() => {}); } }
function soundFollows() {                                  // under the railway, the arcade roof or the noodle bar's eaves the rain is further away
  if (!audio || !audio.on) return;
  const y = camera.position.y, x = camera.position.x, z = camera.position.z;
  const covered = walker.mode === 'walk' && rainCovers.some((c) => x > c[0] && x < c[2] && z > c[1] && z < c[3] && y < c[4]);
  if (covered === audio.covered) return;
  audio.covered = covered; const t = audio.ctx.currentTime;
  audio.roof.frequency.setTargetAtTime(covered ? 1500 : 7200, t, 0.3); rainTo(0.3);
}

// --- frame loop ------------------------------------------------------------------------
let lastT = 0, clock = 0, frameMs = 16.7, sized = '';
function resize(force) {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, key = w + 'x' + h + '@' + pixelRatio;
  if (key !== sized || force === true) {
    if (key !== sized) { renderer.setSize(w, h, false); if (composer) composer.setSize(w, h); sized = key; }
    camera.aspect = w / h;
    camera.fov = camera.aspect >= 1.2 ? (walker.mode === 'intro' ? 54 : 64) : clamp(2 * Math.atan(Math.tan(29 * PI / 180) / camera.aspect) * 180 / PI, 62, 86);   // keep the width of view on a tall phone
    camera.updateProjectionMatrix();
    pxScale.value = h * pixelRatio * camera.zoom / (2 * Math.tan(camera.fov * PI / 360));       // a view brought nearer (a tour's stop may ask it) brings the drops nearer too
  }
}
function setRatio(r) { pixelRatio = r; renderer.setPixelRatio(r); if (composer) composer.setPixelRatio(r); resize(); }
function draw(dt) { if (composer) composer.render(dt); else renderer.render(scene, camera); }

function update(dt) {
  clock += dt; clockU.value = clock;
  for (const fn of animated) fn(clock, dt);

  if (walker.mode === 'intro') {                                  // an overview nobody reaches by walking: the test hooks use it, to remake the picture in another scene's portal. a slow glide along the south half of the street, looking toward the railway
    const a = REDUCED ? 0.6 : clock * 0.05 + 0.6, z = 50 + 15 * Math.cos(a);
    camera.position.set(0.9 * Math.sin(a * 1.7), 3.1 + 0.5 * Math.sin(a * 0.9), z);
    camera.lookAt(0.3, camera.aspect >= 1.2 ? 5.2 : 9.5, z - 44);
    return;
  }
  if (walker.mode !== 'walk') return;
  walker.step(dt);
  soundFollows();
  net.frame(dt);
  portalFrame();
}

// Slower GPUs give things up one at a time, in the order they are least missed; resolution comes back when there is headroom.
const tune = { on: !TEST, t: -4, ceil: Infinity, ceilT: 0, lastDrop: 0, noGain: 0, steps: 0, msaa0: 0, mirror0: 1 };
function giveUp() {
  const max = Math.min(window.devicePixelRatio || 1, Q.maxPixelRatio), mid = Math.min(max, 1.15), low = Math.min(max, 0.85);
  if (pixelRatio > mid + 0.01) { setRatio(Math.max(mid, pixelRatio * 0.85)); tune.ceil = pixelRatio; tune.ceilT = 0; return 'pixels'; }
  if (composer && composer.renderTarget1.samples > 0) { setMsaa(0); return 'msaa'; }
  if (fxaaPass && fxaaPass.enabled) { fxaaPass.enabled = false; return 'edges'; }
  if (mirrorEvery < 4) { mirrorEvery *= 2; return 'mirror'; }
  if (bloomPass && bloomPass.enabled) { bloomPass.enabled = false; return 'glow'; }
  if (pixelRatio > low + 0.01) { setRatio(Math.max(low, pixelRatio * 0.85)); tune.ceil = pixelRatio; tune.ceilT = 0; return 'pixels'; }
  return null;
}
function frame_(t) {
  const dt = Math.min(0.1, (t - lastT) / 1000 || 0.016); lastT = t;
  update(dt);
  draw(dt);
  frameMs += (dt * 1000 - frameMs) * 0.05;
  if (tune.on) {
    tune.t += dt; tune.ceilT += dt;
    if (tune.t > 1.5) {
      tune.t = 0;
      const max = Math.min(window.devicePixelRatio || 1, Q.maxPixelRatio);
      if (tune.ceilT > 30) { tune.ceil *= 1.12; tune.ceilT = 0; }
      if (frameMs > 25) {
        // If the first cuts in resolution change nothing, the frame rate is capped by something else (a battery saver, say): put the pixels back and stop.
        if (tune.lastDrop && frameMs > tune.lastDrop - 1.5) tune.noGain++; else tune.noGain = 0;
        if (tune.noGain >= 2 && tune.steps <= 3) { tune.on = false; setRatio(max); setMsaa(tune.msaa0); mirrorEvery = tune.mirror0; if (fxaaPass) fxaaPass.enabled = true; }
        else { tune.lastDrop = frameMs; if (giveUp()) tune.steps++; else tune.on = false; }
      } else {
        tune.lastDrop = 0; tune.noGain = 0;
        if (frameMs < 18 && pixelRatio < Math.min(max, tune.ceil) - 0.01) setRatio(Math.min(max, tune.ceil, pixelRatio * 1.08));
      }
    }
  }
  requestAnimationFrame(frame_);
}

// --- assembly ----------------------------------------------------------------------------
async function main() {
  { // Web fonts are a nicety: fetch them without holding up the scene if their host is slow or unreachable.
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700;900&display=swap';
    document.head.appendChild(l);
  }
  { // film grain: one small tile of noise, laid over the view by the stylesheet
    const n = Math.round(160 * Math.min(window.devicePixelRatio || 1, 3)), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), img = g.createImageData(n, n), r = mulberry32(5);      // one grain per device pixel
    for (let i = 0; i < img.data.length; i += 4) { const v = (r() * 255) | 0; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    try { document.documentElement.style.setProperty('--grain', 'url(' + c.toDataURL('image/png') + ')'); } catch (err) { /* no grain, no harm */ }
  }
  window.__boot('three.js loaded, WebGL context ok');
  const pause = () => new Promise((r) => (TEST ? r() : requestAnimationFrame(() => setTimeout(r, 0))));
  const stage = async (label, fn) => { window.__boot(label.toLowerCase() + ' ...'); await pause(); fn(); };
  await fetchLettering();
  document.body.dataset.jp = HAS_JP ? '1' : '0';
  await stage('Lettering the signs', buildSignAtlas);
  await stage('Mixing concrete and rust', () => { buildSurfaces(); buildFacades(); buildShops(); buildMaterials(); });
  await stage('Putting up the buildings', buildCity);
  await stage('Switching on the lights', flushBatches);
  await stage('Making it rain', () => { buildSky(); buildGround(); buildRain(); buildPoints(); buildTrain(); buildKoi(); buildScreen(); buildFlames(); buildPeople(); buildPortal(); buildFlyers(); buildPost(); });
  scene.updateMatrixWorld(true);
  tune.msaa0 = composer ? composer.renderTarget1.samples : 0; tune.mirror0 = mirrorEvery;
  resize(true);
  walker.bind(); net.bind();
  // Voice, where there is a server to ask (wwwad-core's wwwad-voice.js). With none there is no voice, and the sound controls work the rain alone.
  if (net.client) voice = wwwadVoice({ client: net.client, me: () => [P.x, P.gy, P.z],
    where: (id) => { const v = net.visitors.get(id); return v ? [v.x, v.y, v.z] : null; },
    right: () => { camera.updateMatrixWorld(); voiceLooks.setFromMatrixColumn(camera.matrixWorld, 0); return [voiceLooks.x, voiceLooks.y, voiceLooks.z]; },       // the view's right-hand side: what is on the right of the screen is heard on the right
    // How the street answers a voice: a short, dull echo that carries a long way. Giles's numbers, by ear, 20 December 2026: "a
    // starting point", to be tweaked.
    tune: { reverb: 0.15, reverbSeconds: 1.1, reverbBright: 2200, reverbDelayMs: 15, reverbFar: 0.25 },
    changed: (what) => { if (sound) sound.voiceChanged(what); }, notice: (text) => { if (sound) sound.note(text); } });
  const closePlaces = () => { $('places').hidden = true; $('placesBtn').setAttribute('aria-expanded', 'false'); };
  sound = wwwadSound({ buttons: $('sound'), box: $('soundBox'), buttonClass: 'chip',
    voice, background: rainSound, backgroundLabel: 'Rain', wake: () => { rainWake(); if (voice) voice.wake(); },
    closeOthers: closePlaces, refocus: () => $('view').focus({ preventScroll: true }) });
  $('placesBtn').addEventListener('click', () => sound.closeMenu());
  const arrival = wwwadArrival();                           // did the link that brought them here say where to appear, or who they are?
  walker.startPlace = Math.max(0, PLACES.findIndex((p) => wwwadSlug(p[0]) === arrival.arrive));
  net.arrive(arrival);
  addEventListener('resize', () => resize());
  if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(canvas);
  window.__boot('ready'); document.body.dataset.ready = '1';
  walker.land(walker.startPlace); canvas.focus({ preventScroll: true });       // straight in: there is no title card (decision 20 in the design note)
  if (net.returning) { const [x, y, z, yaw] = net.returning; placeAt(x, z, yaw * 180 / PI, 0, y + 1); }       // back from signing in: put them where they stood
  if (tour) tourBegin();                                    // the address asked for a tour: its bar, and its first view (55-tour.js)

  if (TEST) installDebug();
  if (!TEST || !TEST.manual) requestAnimationFrame((t) => { lastT = t; frame_(t); });
  window.__ready = true;
}

function installDebug() {                                  // hooks for the headless render harness; never set on the published page
  const walkMode = () => { walker.setMode('walk'); };
  renderer.info.autoReset = false;
  window.__dbg = {
    view(s) {
      if (s.ui !== undefined) document.body.dataset.ui = s.ui ? '1' : '0';
      if (s.tour) { const stop = tourShot(s.tour); if (!stop) throw new Error('no such stop of a tour: ' + s.tour); s = Object.assign(stop, s); }       // a stop of a tour (55-tour.js): the view the owner is shown by that name
      if (s.after) s.t = (s.t || 0) + s.after;
      if (s.t !== undefined) clock = s.t;
      camera.zoom = s.zoom || 1;                            // a view that asks for none is at 1, whatever the one before was. Before resize(), which works the projection out
      if (s.place !== undefined) { const p = PLACES[s.place]; placeAt(p[1], p[2], s.yaw ?? p[3], s.pitch ?? p[4]); walkMode(); update(0); }
      else if (s.walk) { placeAt(s.walk[0], s.walk[1], s.yaw || 0, s.pitch || 0, s.under); walkMode(); update(0); }
      else if (s.intro !== undefined) { walker.setMode('intro'); clock = s.intro; update(0); }
      else { walker.mode = 'free'; update(0); camera.position.fromArray(s.pos); camera.lookAt(new THREE.Vector3().fromArray(s.look)); }
      resize(true); if (walker.mode === 'intro') update(0);
      if (s.fov) { camera.fov = s.fov; camera.updateProjectionMatrix(); }
      const d = scene.fog.density; if (s.fog !== undefined) scene.fog.density = s.fog;
      renderer.info.reset(); draw(0.016);
      scene.fog.density = d;
      const r = renderer.info.render; return { calls: r.calls, tris: r.triangles, cam: camera.position.toArray().map((v) => +v.toFixed(1)), post: !!composer };
    },
    get clock() { return clock; }, get zoom() { return camera.zoom; }, get drops() { return pxScale.value; },       // the page's clock, how near the view is brought (what a stop of a tour sets), and the size the rain's drops are drawn at, which goes with it
    walk: (from, to, speed, under) => walker.walkLine(from, to, speed, under, 6000),       // drive the real body in a straight line and report where it ends up
    route(pts) { const out = []; placeAt(pts[0][0], pts[0][1], 0); for (let i = 1; i < pts.length; i++) { let steps = 0;
      for (; steps < 6000; steps++) { const dx = pts[i][0] - P.x, dz = pts[i][1] - P.z, d = Math.hypot(dx, dz); if (d < 0.25) break; const px = P.x, pz = P.z; tryMove(dx / d * 2.6 / 60, dz / d * 2.6 / 60); if (Math.hypot(P.x - px, P.z - pz) < 1e-4) break; }
      out.push({ to: pts[i], at: [+P.x.toFixed(2), +P.z.toFixed(2), +P.gy.toFixed(2)], ok: Math.hypot(pts[i][0] - P.x, pts[i][1] - P.z) < 0.3 }); } return out; },
    stats: () => ({ geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, colliders: colliders.length, floors: floors.length, lamps: lamps.length, programs: renderer.info.programs.length, post: !!composer, msaa: composer ? composer.renderTarget1.samples : -1, jp: HAS_JP }),
    instances: () => scene.children.filter((o) => o.isInstancedMesh).map((o) => { const out = [], m = new THREE.Matrix4(), v = new THREE.Vector3(); for (let i = 0; i < Math.min(o.count, 6); i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); out.push(v.toArray().map((x) => +x.toFixed(1))); } return { n: o.count, tris: o.geometry.index.count / 3, first: out }; }),
    PLACES, net, get voice() { return voice; }, get sound() { return sound; }, rain: () => (audio ? { on: audio.on, volume: rainVolume } : null),
    right() { camera.updateMatrixWorld(); const e = camera.matrixWorld.elements; return [e[0], e[2]]; },       // the way the right-hand side of the view points, along the ground
    visitors: () => [...net.visitors.values()].map((v) => ({ id: v.id, name: v.name, colour: v.colour, at: [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)], target: v.person.p, shown: v.el.style.display !== 'none' })),
    tune, giveUp, setRatio, P, keys, portalLeaving: () => portalWays.leaving, THREE, scene, camera, renderer, standAt, floorAt, get composer() { return composer; }, get bloom() { return bloomPass; }, get ground() { return ground; },
    // The files that arrive after the page (the views through the gates): settled when each has come or been given up, with
    // which came, in the order of GATES. The picture tool waits for this. And which gates are showing their pictures.
    loaded: () => Promise.all(arriving),
    gates: () => Object.fromEntries(GATES.map((G) => [G.key, G.field.uniforms.uHas.value === 1])),
  };
}

main().catch((err) => { console.error(err); window.__fail(err && err.message ? err.message : 'WebGL error'); });
