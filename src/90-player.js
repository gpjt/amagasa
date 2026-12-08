
// ===========================================================================
// Walking: a first-person body with a radius, a step height and a dislike of drops.
// It walks on floors and nothing else: where no floor was laid, there is no going.
// ===========================================================================

const BODY = 0.36, STEP = 0.5, DROP = 0.95, EYE = 1.66;
const P = { x: 0.6, z: 58, gy: 0, y: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, bob: 0 };

function resolve(x, z, y) {                              // push the body out of anything solid at its height
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.y1 < y + 0.3 || c.y0 > y + 1.75) continue;
      if (c.r !== undefined) {
        const dx = x - c.cx, dz = z - c.cz, R = c.r + BODY, d2 = dx * dx + dz * dz;
        if (d2 < R * R) { const d = Math.sqrt(d2) || 1e-4; x = c.cx + dx / d * R; z = c.cz + dz / d * R; }
        continue;
      }
      if (x < c.x0 - BODY || x > c.x1 + BODY || z < c.z0 - BODY || z > c.z1 + BODY) continue;
      const nx = clamp(x, c.x0, c.x1), nz = clamp(z, c.z0, c.z1), dx = x - nx, dz = z - nz, d2 = dx * dx + dz * dz;
      if (d2 >= BODY * BODY) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); x = nx + dx / d * BODY; z = nz + dz / d * BODY; }
      else {                                             // centre is inside the box: leave by the nearest face
        const a = x - c.x0, b = c.x1 - x, e = z - c.z0, f = c.z1 - z, m = Math.min(a, b, e, f);
        if (m === a) x = c.x0 - BODY; else if (m === b) x = c.x1 + BODY; else if (m === e) z = c.z0 - BODY; else z = c.z1 + BODY;
      }
    }
  }
  return [x, z];
}
function floorAt(x, z, y) {                              // highest floor here that a step from height y could reach
  let best = -Infinity;
  for (let i = 0; i < floors.length; i++) {
    const f = floors[i];
    if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue;
    const h = typeof f.y === 'number' ? f.y : f.y(x, z);
    if (h <= y + STEP && h > best) best = h;
  }
  return best;
}
const RING = Array.from({ length: 8 }, (_, i) => [Math.cos(i * PI / 4) * BODY * 0.9, Math.sin(i * PI / 4) * BODY * 0.9]);
function standAt(x, z, y) {                              // ground height if the whole body has floor under it, else null
  const g = floorAt(x, z, y);
  if (g === -Infinity) return null;
  for (let i = 0; i < 8; i++) { const h = floorAt(x + RING[i][0], z + RING[i][1], g); if (h === -Infinity || g - h > STEP) return null; }
  return g;
}
function tryMove(dx, dz) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.18)); dx /= n; dz /= n;
  for (let i = 0; i < n; i++) {
    for (const [mx, mz] of [[dx, dz], [dx, 0], [0, dz]]) {       // full step, else slide along one axis
      if (mx === 0 && mz === 0) continue;
      const [nx, nz] = resolve(P.x + mx, P.z + mz, P.gy), g = standAt(nx, nz, P.gy);
      if (g === null || P.gy - g > DROP) continue;
      P.x = nx; P.z = nz; P.gy = g; break;
    }
  }
}
function placeAt(x, z, yawDeg, pitchDeg = 0) {
  const g = floorAt(x, z, 1e9);
  P.x = x; P.z = z; P.gy = g === -Infinity ? 0 : g; P.y = P.gy; P.vx = P.vz = 0;
  P.yaw = yawDeg * PI / 180; P.pitch = pitchDeg * PI / 180;
}

// --- input --------------------------------------------------------------------------
const keys = new Set();
const input = { moved: false };
const stick = { id: -1, ox: 0, oy: 0, x: 0, y: 0 }, look = { id: -1, x: 0, y: 0, mouse: false, travel: 0 };
let mode = 'intro';                                      // 'intro' (a slow glide up the street) or 'walk'
const $ = (id) => document.getElementById(id);

function bindInput() {
  addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (mode === 'walk' && net.present && !e.repeat && (e.code === 'Enter' || e.code === 'KeyT') && (e.target === canvas || e.target === document.body)) { e.preventDefault(); net.chat.open(); return; }
    keys.add(e.code);
    if (e.code === 'Escape') closePlaces();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  const joy = $('joy'), knob = $('knob');
  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'walk') return;
    canvas.focus({ preventScroll: true }); closePlaces();
    if (e.pointerType === 'mouse') {
      look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; look.mouse = true; look.travel = 0;
    } else if (e.clientX < innerWidth * 0.45 && stick.id < 0) {
      stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0;
      joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.classList.add('on'); knob.style.transform = 'translate(-50%,-50%)';
    } else if (look.id < 0) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; look.mouse = false; }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (mode !== 'walk') return;
    if (document.pointerLockElement === canvas) { turn(e.movementX, e.movementY, 0.0021); return; }
    if (e.pointerId === stick.id) {
      const R = 56; let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      stick.x = dx / R; stick.y = dy / R; knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    } else if (e.pointerId === look.id) {
      look.travel += Math.abs(e.clientX - look.x) + Math.abs(e.clientY - look.y);
      turn(e.clientX - look.x, e.clientY - look.y, e.pointerType === 'mouse' ? 0.0032 : 0.0046); look.x = e.clientX; look.y = e.clientY;
    }
  });
  const up = (e) => {
    if (e.pointerId === stick.id) { stick.id = -1; stick.x = stick.y = 0; joy.classList.remove('on'); }
    if (e.pointerId === look.id) look.id = -1;
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('click', () => {                 // a plain mouse click (not the end of a drag) captures the pointer for free looking; Esc lets go
    if (mode !== 'walk' || !look.mouse || look.travel > 6 || TEST || !canvas.requestPointerLock || document.pointerLockElement === canvas) return;
    try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (err) { /* frame may refuse */ }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
function turn(dx, dy, k) { P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.35, 1.35); input.moved = true; }

// --- places -------------------------------------------------------------------------
const PLACES = [   // name, x, z, heading (0 = up the street toward the railway, 90 = west, 180 = toward the plaza), pitch
  ['The street', 0.6, 58, 0, 5], ['Crossing', 0.4, 10.5, 0, 8], ['Market under the tracks', -14.6, 1.2, 80, 4], ['Noodle counter', -1.6, -17.4, 82, 3],
  ['Game arcade', 6.4, 11.2, 262, 0], ['Shrine alley', -19.5, 31.9, 90, 3], ['Drinking alley', 6.2, -38.7, 270, 4], ['Catwalk', -3.6, 62.5, 325, -9],
  ['Big screen', 0, 85.5, 180, 15],
  ['Hainmoor gate', 27.6, -38.7, 90, 4],                   // at the end of the drinking alley with the gate to the moor behind, as if having stepped out of it
];
let startPlace = 0;                                        // where Enter puts you: the first place, unless the page's link names another
function goTo(i) {
  const fade = $('fade'); fade.classList.add('on');
  setTimeout(() => {
    if (i < 0) { mode = 'intro'; document.body.dataset.mode = 'intro'; if (document.pointerLockElement) document.exitPointerLock(); net.leave(); }
    else { const p = PLACES[i]; placeAt(p[1], p[2], p[3], p[4]); standAside(); mode = 'walk'; document.body.dataset.mode = 'walk'; net.enter(); }
    resize(true); fade.classList.remove('on');
  }, TEST ? 0 : 260);
  closePlaces();
}
function closePlaces() { const m = $('places'); if (m) { m.hidden = true; $('placesBtn').setAttribute('aria-expanded', 'false'); } }
function bindUI() {
  const menu = $('places');
  PLACES.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = p[0]; b.addEventListener('click', () => goTo(i)); menu.appendChild(b); });
  const over = document.createElement('button'); over.type = 'button'; over.textContent = 'Back to the title'; over.className = 'alt'; over.addEventListener('click', () => goTo(-1)); menu.appendChild(over);
  $('placesBtn').addEventListener('click', () => { menu.hidden = !menu.hidden; $('placesBtn').setAttribute('aria-expanded', String(!menu.hidden)); });
  $('enter').addEventListener('click', () => { goTo(startPlace); canvas.focus({ preventScroll: true }); });
  $('soundBtn').addEventListener('click', toggleSound);
  const fs = $('fsBtn');
  if (!document.fullscreenEnabled) fs.hidden = true;
  const showFs = () => fs.setAttribute('aria-pressed', String(!!document.fullscreenElement)); showFs();      // the button stays lit while the page is full screen, however it got there or left
  document.addEventListener('fullscreenchange', showFs);
  // After a mouse click or a tap on one of these, give the keyboard back to the view. Otherwise the button keeps the focus, and the
  // browser rings it as soon as a walking key is pressed. Reached with Tab and pressed from the keyboard (detail 0), it keeps focus and its ring.
  for (const id of ['soundBtn', 'fsBtn']) $(id).addEventListener('click', (e) => { if (e.detail > 0) canvas.focus({ preventScroll: true }); });
  fs.addEventListener('click', () => { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* frame may refuse */ } });
  $('hint').textContent = TOUCH ? 'Left thumb walks, right thumb looks' : 'W A S D or arrows to walk, drag to look (or click to hold the view), Shift to hurry';
}

// --- sound: rain, made from noise; off until asked for, and duller when there is a roof overhead -----------
let audio = null;
function toggleSound() {
  const btn = $('soundBtn');
  if (!audio) {
    const AC = window.AudioContext || window.webkitAudioContext; let ctx = null;
    try { ctx = AC ? new AC() : null; } catch (err) { ctx = null; }
    if (!ctx) { btn.hidden = true; return; }
    const n = ctx.sampleRate * 3, buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    const src = ctx.createBufferSource(), hiss = ctx.createBiquadFilter(), roof = ctx.createBiquadFilter(), rumble = ctx.createBiquadFilter(), low = ctx.createGain(), out = ctx.createGain();
    src.buffer = buf; src.loop = true;
    hiss.type = 'highpass'; hiss.frequency.value = 420; roof.type = 'lowpass'; roof.frequency.value = 7200;
    rumble.type = 'lowpass'; rumble.frequency.value = 170; low.gain.value = 1.6; out.gain.value = 0;
    src.connect(hiss); hiss.connect(roof); roof.connect(out); src.connect(rumble); rumble.connect(low); low.connect(out); out.connect(ctx.destination); src.start();
    audio = { ctx, roof, out, on: false, covered: false };
  }
  audio.on = !audio.on;
  if (audio.on && audio.ctx.state !== 'running') { const r = audio.ctx.resume(); if (r && r.catch) r.catch(() => {}); }
  audio.out.gain.setTargetAtTime(audio.on ? (audio.covered ? 0.07 : 0.12) : 0, audio.ctx.currentTime, 0.25);
  btn.textContent = audio.on ? 'Sound on' : 'Sound off'; btn.setAttribute('aria-pressed', String(audio.on));
}
function soundFollows() {                                  // under the railway, the arcade roof or the noodle bar's eaves the rain is further away
  if (!audio || !audio.on) return;
  const y = camera.position.y, x = camera.position.x, z = camera.position.z;
  const covered = mode === 'walk' && rainCovers.some((c) => x > c[0] && x < c[2] && z > c[1] && z < c[3] && y < c[4]);
  if (covered === audio.covered) return;
  audio.covered = covered; const t = audio.ctx.currentTime;
  audio.roof.frequency.setTargetAtTime(covered ? 1500 : 7200, t, 0.3); audio.out.gain.setTargetAtTime(covered ? 0.07 : 0.12, t, 0.3);
}

// --- frame loop ------------------------------------------------------------------------
let lastT = 0, clock = 0, frameMs = 16.7, hintGone = false, sized = '';
function resize(force) {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, key = w + 'x' + h + '@' + pixelRatio;
  if (key !== sized || force === true) {
    if (key !== sized) { renderer.setSize(w, h, false); if (composer) composer.setSize(w, h); sized = key; }
    camera.aspect = w / h;
    camera.fov = camera.aspect >= 1.2 ? (mode === 'intro' ? 54 : 64) : clamp(2 * Math.atan(Math.tan(29 * PI / 180) / camera.aspect) * 180 / PI, 62, 86);   // keep the width of view on a tall phone
    camera.updateProjectionMatrix();
    pxScale.value = h * pixelRatio / (2 * Math.tan(camera.fov * PI / 360));
  }
}
function setRatio(r) { pixelRatio = r; renderer.setPixelRatio(r); if (composer) composer.setPixelRatio(r); resize(); }
function draw(dt) { if (composer) composer.render(dt); else renderer.render(scene, camera); }

function update(dt) {
  clock += dt; clockU.value = clock;
  for (const fn of animated) fn(clock, dt);

  if (mode === 'intro') {                                  // a slow glide along the south half of the street, looking toward the railway
    const a = REDUCED ? 0.6 : clock * 0.05 + 0.6, z = 50 + 15 * Math.cos(a);
    camera.position.set(0.9 * Math.sin(a * 1.7), 3.1 + 0.5 * Math.sin(a * 0.9), z);
    camera.lookAt(0.3, camera.aspect >= 1.2 ? 5.2 : 9.5, z - 44);
    return;
  }
  if (mode !== 'walk') return;
  let mx = stick.x, mz = -stick.y;
  if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
  if (keys.has('KeyD')) mx += 1;
  if (keys.has('KeyA')) mx -= 1;
  if (keys.has('ArrowLeft')) P.yaw += dt * 1.9;
  if (keys.has('ArrowRight')) P.yaw -= dt * 1.9;
  const mag = Math.hypot(mx, mz); if (mag > 1) { mx /= mag; mz /= mag; }
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(stick.x, stick.y) > 0.92;
  const speed = run ? 5.4 : 2.6, sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
  const tx = (-sy * mz + cy * mx) * speed, tz = (-cy * mz - sy * mx) * speed, k = 1 - Math.exp(-dt * 9);
  P.vx += (tx - P.vx) * k; P.vz += (tz - P.vz) * k;
  const before = P.x * 31 + P.z;
  if (Math.abs(P.vx) + Math.abs(P.vz) > 0.01) tryMove(P.vx * dt, P.vz * dt);
  const v = Math.hypot(P.vx, P.vz);
  if (P.x * 31 + P.z !== before) { P.bob += v * dt * 1.9; if (mag > 0.2) input.moved = true; }
  P.y += (P.gy - P.y) * (1 - Math.exp(-dt * 14));
  const bob = REDUCED ? 0 : Math.sin(P.bob * PI) * 0.028 * Math.min(1, v / 2.6);
  camera.position.set(P.x, P.y + EYE + bob, P.z);
  camera.rotation.set(P.pitch, P.yaw, 0);
  if (input.moved && !hintGone) { hintGone = true; $('hint').classList.add('gone'); }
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
  document.body.dataset.jp = HAS_JP ? '1' : '0';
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
  const status = $('status'), pause = () => new Promise((r) => (TEST ? r() : requestAnimationFrame(() => setTimeout(r, 0))));
  const stage = async (label, fn) => { status.textContent = label; await pause(); fn(); };
  await stage('Lettering the signs', buildSignAtlas);
  await stage('Mixing concrete and rust', () => { buildSurfaces(); buildFacades(); buildShops(); buildMaterials(); });
  await stage('Putting up the buildings', buildCity);
  await stage('Switching on the lights', flushBatches);
  await stage('Making it rain', () => { buildSky(); buildGround(); buildRain(); buildPoints(); buildTrain(); buildKoi(); buildScreen(); buildFlames(); buildPeople(); buildPortal(); buildFlyers(); buildPost(); });
  scene.updateMatrixWorld(true);
  tune.msaa0 = composer ? composer.renderTarget1.samples : 0; tune.mirror0 = mirrorEvery;
  resize(true);
  bindInput(); bindUI(); net.bind();
  const arrival = wwwadArrival();                           // did the link that brought them here say where to appear, or who they are?
  startPlace = Math.max(0, PLACES.findIndex((p) => wwwadSlug(p[0]) === arrival.arrive));
  net.arrive(arrival);
  addEventListener('resize', () => resize());
  if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(canvas);
  document.body.dataset.ready = '1'; document.body.dataset.mode = 'intro';
  status.textContent = ''; $('enter').disabled = false;
  if (arrival.from) { goTo(startPlace); canvas.focus({ preventScroll: true }); }       // they walked here through a portal: no title card, straight in

  if (TEST) installDebug();
  if (!TEST || !TEST.manual) requestAnimationFrame((t) => { lastT = t; frame_(t); });
  window.__ready = true;
}

function installDebug() {                                  // hooks for the headless render harness; never set on the published page
  const walkMode = () => { mode = 'walk'; document.body.dataset.mode = 'walk'; };
  renderer.info.autoReset = false;
  window.__dbg = {
    view(s) {
      if (s.ui !== undefined) document.body.dataset.ui = s.ui ? '1' : '0';
      if (s.t !== undefined) clock = s.t;
      if (s.place !== undefined) { const p = PLACES[s.place]; placeAt(p[1], p[2], s.yaw ?? p[3], s.pitch ?? p[4]); walkMode(); update(0); }
      else if (s.walk) { placeAt(s.walk[0], s.walk[1], s.yaw || 0, s.pitch || 0); walkMode(); update(0); }
      else if (s.intro !== undefined) { mode = 'intro'; document.body.dataset.mode = 'intro'; clock = s.intro; update(0); }
      else { mode = 'free'; update(0); camera.position.fromArray(s.pos); camera.lookAt(new THREE.Vector3().fromArray(s.look)); }
      resize(true); if (mode === 'intro') update(0);
      if (s.fov) { camera.fov = s.fov; camera.updateProjectionMatrix(); }
      const d = scene.fog.density; if (s.fog !== undefined) scene.fog.density = s.fog;
      renderer.info.reset(); draw(0.016);
      scene.fog.density = d;
      const r = renderer.info.render; return { calls: r.calls, tris: r.triangles, cam: camera.position.toArray().map((v) => +v.toFixed(1)), post: !!composer };
    },
    walk(from, to, speed = 2.6) {                          // drive the real controller in a straight line and report where it ends up
      placeAt(from[0], from[1], 0); let steps = 0;
      for (; steps < 6000; steps++) { const dx = to[0] - P.x, dz = to[1] - P.z, d = Math.hypot(dx, dz); if (d < 0.25) break; const px = P.x, pz = P.z; tryMove(dx / d * speed / 60, dz / d * speed / 60); if (Math.hypot(P.x - px, P.z - pz) < 1e-4) break; }
      return { x: +P.x.toFixed(2), z: +P.z.toFixed(2), y: +P.gy.toFixed(2), reached: Math.hypot(to[0] - P.x, to[1] - P.z) < 0.3 };
    },
    route(pts) { const out = []; placeAt(pts[0][0], pts[0][1], 0); for (let i = 1; i < pts.length; i++) { let steps = 0;
      for (; steps < 6000; steps++) { const dx = pts[i][0] - P.x, dz = pts[i][1] - P.z, d = Math.hypot(dx, dz); if (d < 0.25) break; const px = P.x, pz = P.z; tryMove(dx / d * 2.6 / 60, dz / d * 2.6 / 60); if (Math.hypot(P.x - px, P.z - pz) < 1e-4) break; }
      out.push({ to: pts[i], at: [+P.x.toFixed(2), +P.z.toFixed(2), +P.gy.toFixed(2)], ok: Math.hypot(pts[i][0] - P.x, pts[i][1] - P.z) < 0.3 }); } return out; },
    stats: () => ({ geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, colliders: colliders.length, floors: floors.length, lamps: lamps.length, programs: renderer.info.programs.length, post: !!composer, msaa: composer ? composer.renderTarget1.samples : -1, jp: HAS_JP }),
    instances: () => scene.children.filter((o) => o.isInstancedMesh).map((o) => { const out = [], m = new THREE.Matrix4(), v = new THREE.Vector3(); for (let i = 0; i < Math.min(o.count, 6); i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); out.push(v.toArray().map((x) => +x.toFixed(1))); } return { n: o.count, tris: o.geometry.index.count / 3, first: out }; }),
    PLACES, net, visitors: () => [...net.visitors.values()].map((v) => ({ id: v.id, name: v.name, colour: v.colour, at: [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)], target: v.person.p, shown: v.el.style.display !== 'none' })),
    tune, giveUp, setRatio, P, THREE, scene, camera, renderer, standAt, floorAt, get composer() { return composer; }, get bloom() { return bloomPass; }, get ground() { return ground; },
  };
}

main().catch((err) => { console.error(err); window.__fail(err && err.message ? err.message : 'WebGL error'); });
