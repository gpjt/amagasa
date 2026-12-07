
// ===========================================================================
// The city. A narrow street of pencil buildings runs north-south; an avenue
// crosses it under a railway viaduct. Two alleys lead off to a bar-lined dead
// end and a pocket shrine. Everything beyond the walkable part is set dressing.
// ===========================================================================

const SW = 4.5;                 // half-width of the street, wall to wall
const AV = 6.5;                 // half-width of the avenue
const FLOOR = 3.2, SHOPH = 4.0, MODW = 3.0;
const FRONTS = ['zakkyoA', 'zakkyoB', 'zakkyoA', 'zakkyoB', 'resi', 'office', 'capsule'];
const TINTS = [[1, 1, 1], [1.05, 0.95, 0.88], [0.85, 0.92, 1.0], [1.0, 0.9, 0.86], [0.8, 0.8, 0.86], [1.0, 0.86, 0.8], [0.86, 0.95, 0.88]];
const groundPatches = [];       // rectangles of wet asphalt, built into one mirror by the effects code
const rainCovers = [];          // [x0, z0, x1, z1, height]: no rain falls under these

function cycler(list) { let bag = []; return () => { if (!bag.length) { bag = list.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); }; }
let nextBlade, nextBoard, nextBill, nextMark;
const FRONT_FACE = { '+x': 'e', '-x': 'w', '+z': 's', '-z': 'n' };

// The side of a corner building where it faces the avenue: windows, a few ground-floor units, something big to read.
// streetEnd: 1 if the street corner is at the far end of the frame (u = w), 0 if at u = 0.
function flank(F, w, H, kind, tint, wall, streetEnd) {
  const nb = Math.max(1, Math.floor((w - 0.6) / MODW)), m = (w - nb * MODW) / 2, trade = pick(['conbini', 'parts', 'game', 'pharmacy']), mid = (nb - 1) >> 1;
  F.quad(kind, m, w - m, SHOPH, H, 0, { us: 1 / 24, vs: 1 / 25.6, uo: ri(0, 7) / 8, vo: ri(0, 7) / 8, tint });
  F.quad('concrete', 0, m, 0, H, 0, { tint: wall }); F.quad('concrete', w - m, w, 0, H, 0, { tint: wall });
  for (let i = 0; i < nb; i++) {
    const u0 = m + i * MODW, shop = i === mid || i === mid + 1, r = shop ? (i === mid ? SHOP[trade].glass : SHOP[trade].door) : SHOP.special[pick(['shutterA', 'wallPosters', 'wallVent', 'shutterC', 'stairDown'])];
    F.quad('shops', u0, u0 + MODW, 0, 3.75, 0, { uv: [r.u0, r.v0, r.u1, r.v1], su: 2, sv: 2 });
    if (shop) F.lamp(u0 + MODW / 2, 1.7, 1.3, TRADES[trade].light, 2.1, 8); else if (r === SHOP.special.stairDown) F.lamp(u0 + MODW / 2, 1.7, 1.3, '#b06bff', 1.6, 7);
  }
  F.quad('black', m, w - m, 3.75, SHOPH, 0);
  F.sign(nextBoard(), m + (mid + 1) * MODW, SHOPH + 0.2, 4.2, 1.05, 0.14);
  const bw = Math.min(w - 3, 9.5), by = Math.min(H - bw / 2 - 1.5, 12.2);
  if (by > SHOPH + 3) F.sign(nextBill(), w / 2, by + bw / 4, bw, bw / 2, 0.22, { light: 1.2, halo: 0.12 });
  F.blade(nextBlade(), streetEnd ? w - 0.5 : 0.5, SHOPH + 1.2, Math.min(5.5, H - SHOPH - 2));
  vending(F, streetEnd ? m + 0.7 : w - m - 0.7, ri(0, 2));
  acUnit(F, w * 0.3, SHOPH + FLOOR + 0.3); acUnit(F, w * 0.72, SHOPH + FLOOR * 2 + 0.3);
}

// One building, given the frame of its street wall. Returns its height.
function building(F, w, depth, floors, o = {}) {
  const H = SHOPH + floors * FLOOR, kind = o.kind || pick(FRONTS), tint = o.tint || pick(TINTS);
  const nb = Math.max(1, Math.floor((w - 0.2) / MODW)), m = (w - nb * MODW) / 2, wall = [tint[0] * 0.8, tint[1] * 0.8, tint[2] * 0.82];
  const y0 = o.raised || 0;
  F.quad(kind, m, w - m, SHOPH, H, 0, { us: 1 / 24, vs: 1 / 25.6, uo: ri(0, 7) / 8, vo: ri(0, 7) / 8, tint });
  if (m > 0.02) { F.quad('concrete', 0, m, y0, H, 0, { tint: wall }); F.quad('concrete', w - m, w, y0, H, 0, { tint: wall }); }
  const a = F.pt(0, 0, 0), b = F.pt(w, 0, -depth), x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z);
  box('concrete', x0, x1, y0, H, z0, z1, { faces: 'nsewt'.replace(FRONT_FACE[F.face], '').replace(o.open || '~', ''), tint: wall, seg: 3 });
  if (o.open) flank(o.open === 's' ? frame(x0, 0, z1, '+z') : frame(x1, 0, z0, '-z'), x1 - x0, H, kind, tint, wall, o.open === 's' ? (F.face === '+x' ? 1 : 0) : (F.face === '+x' ? 0 : 1));
  if (o.shell) return H;

  // ground floor: a run of 3 m shop modules under a fascia
  const trade = o.trade || (chance(0.2) ? 'closed' : pick(['ramen', 'izakaya', 'conbini', 'pharmacy', 'parts', 'game', 'capsule', 'bar', 'parts', 'izakaya']));
  const T_ = TRADES[trade], food = trade === 'ramen' || trade === 'izakaya';
  for (let i = 0; i < nb; i++) {
    const u0 = m + i * MODW, mid = i === ((nb - 1) >> 1);
    let r;
    if (trade === 'closed') r = SHOP.special[pick(['shutterA', 'shutterB', 'shutterC'])];
    else if (trade === 'ramen' && mid) r = SHOP.special.norenRed;
    else if (trade === 'izakaya' && mid) r = SHOP.special.norenBlue;
    else if (trade === 'bar' && !mid) r = chance(0.5) ? SHOP.special.stairDown : SHOP.special.wallPosters;
    else if (nb > 3 && (i === 0 || i === nb - 1) && chance(0.35)) r = SHOP.special[pick(['wallVent', 'wallPosters', 'shutterB'])];
    else r = mid ? SHOP[trade].door : SHOP[trade].glass;
    F.quad('shops', u0, u0 + MODW, 0, 3.75, 0, { uv: [r.u0, r.v0, r.u1, r.v1], su: 2, sv: 2 });
    const litUp = trade !== 'closed' && r !== SHOP.special.wallVent && r !== SHOP.special.wallPosters && r !== SHOP.special.shutterB;
    if (litUp) F.lamp(u0 + MODW / 2, 1.7, 1.3, r === SHOP.special.stairDown ? '#b06bff' : T_.light, 2.1, 8);
  }
  F.quad('black', m, w - m, 3.75, SHOPH, 0);
  if (trade !== 'closed' && !o.noBoard) { const bw = Math.min(w - 0.8, 4.4); F.sign(nextBoard(), w / 2, SHOPH + 0.2, bw, bw / 4, 0.14, { flick: chance(0.05) ? 1 : 0 }); }
  if (food) for (let u = m + 0.5; u < w - m - 0.3; u += 0.62) { const p = F.pt(u, 3.25, 0.55); lantern(p.x, p.y, p.z, trade === 'ramen' ? 'noodle' : 'red'); }

  // upper floors: blade signs, the odd air conditioner, a pipe
  const nBl = o.blades === undefined ? (w > 8 ? 2 : 1) + (chance(0.35) ? 1 : 0) : o.blades, used = [];
  for (let k = 0; k < nBl; k++) {
    const slot = ri(0, nb); if (used.includes(slot)) continue; used.push(slot);
    const v0 = SHOPH + rr(0.9, 2.6), h = Math.min(rr(3.2, 6.6), H - v0 - 0.6); if (h < 2.4) continue;
    F.blade(nextBlade(), clamp(m + slot * MODW, 0.25, w - 0.25), v0, h, { flick: chance(0.07) ? 1 : 0 });
  }
  for (let k = 0; k < 2; k++) if (chance(0.6)) acUnit(F, rr(0.8, w - 0.8), SHOPH + FLOOR * ri(1, Math.min(floors - 1, 3)) + 0.25);
  if (chance(0.5)) F.box('metal', 0.12, 0.22, 0.2, H - 0.5, 0.01, 0.12, { d: true });
  if (trade !== 'closed' && chance(0.3)) { const u = m + rr(0.4, w - 2 * m - 0.4), cols = [[1.3, 0.3, 0.25], [0.3, 0.5, 1.2], [1.2, 1.0, 0.3], [0.3, 1.0, 0.6]];
    quad('white', F.pt(u - 1.3, 3.5, 0.02), F.U.clone().multiplyScalar(2.6), F.N.clone().multiplyScalar(1.1).add(V(0, -0.45, 0)), { tint: pick(cols), su: 1, sv: 1, d: true }); }
  if (trade !== 'closed' && chance(0.28)) { const p = F.pt(rr(0.6, w - 0.6), 0, 0.95); standSign(p.x, p.z, nextMark(), F.face.includes('x') ? 0 : PI / 2); }
  if (chance(0.16)) vending(F, clamp(m + 0.6, 0.6, w - 0.6), ri(0, 2));

  if (!o.plain) clutter(F, w, H, floors, m, nb);

  // roof
  if (floors >= 5 && chance(0.45) && !o.noRoofSign) {
    const bw = Math.min(w - 0.6, 7.5), e = nextBill();
    F.sign(e, w / 2, H + 0.9 + bw / 4, bw, bw / 2, -0.35, { bare: true, light: 0.8, halo: 0.12 });
    F.box('black', w / 2 - bw / 2, w / 2 - bw / 2 + 0.14, H, H + 0.9, -0.5, -0.37); F.box('black', w / 2 + bw / 2 - 0.14, w / 2 + bw / 2, H, H + 0.9, -0.5, -0.37);
    F.box('black', w / 2 - bw / 2, w / 2 + bw / 2, H + 0.9, H + 0.9 + bw / 2, -0.5, -0.36);
  } else if (chance(0.6)) { const p = F.pt(rr(1.2, w - 1.2), H, -rr(2, 4)); cyl('metal', p.x, H, H + 2.2, p.z, 0.9, { seg: 10, tint: [1.3, 1.3, 1.35] }); }
  if (H > 30) { const p = F.pt(0.4, H, -0.4); tube('red', p.x - 0.12, p.x + 0.12, H + 0.1, H + 0.34, p.z - 0.12, p.z + 0.12, 2.2, { flick: 1 }); }
  return H;
}

// A run of buildings along the street: side -1 is the west wall, +1 the east.
function row(side, z0, z1, o = {}) {
  let z = z0;
  while (z < z1 - 0.01) {
    let w = rr(5.6, 10.4); if (z1 - (z + w) < 5.2) w = z1 - z;
    const F = side < 0 ? frame(-SW, 0, z + w, '+x') : frame(SW, 0, z, '-x');
    building(F, w, o.depth || rr(11, 16), o.floors ? o.floors() : ri(3, 9), Object.assign({}, o.b, z === z0 ? o.first : null, z + w >= z1 - 0.01 ? o.last : null));
    z += w;
  }
}
// The same along the avenue: face '+z' for its north wall, '-z' for its south wall.
function rowX(face, zWall, x0, x1, o = {}) {
  let x = x0;
  while (x < x1 - 0.01) {
    let w = rr(9, 16); if (x1 - (x + w) < 8) w = x1 - x;
    const F = face === '+z' ? frame(x, 0, zWall, '+z') : frame(x + w, 0, zWall, '-z');
    building(F, w, rr(14, 20), ri(7, 15), Object.assign({ kind: pick(['office', 'glassWall', 'zakkyoA', 'zakkyoB', 'office']) }, o.b || {}));
    x += w;
  }
}
// Plain block behind the street fronts: just lit windows in the murk.
function block(x0, x1, z0, z1, H, kind) {
  const tint = pick(TINTS).map((v) => v * 0.85);
  box(kind || pick(['office', 'glassWall', 'resi', 'office']), x0, x1, 0, H, z0, z1, { faces: 'nsew', us: 1 / 24, vs: 1 / 25.6, tint, seg: 5 });
  quad('dark', V(x0, H, z1), V(x1 - x0, 0, 0), V(0, 0, z0 - z1), { su: 1, sv: 1 });
  if (H > 34) tube('red', x0 + 0.5, x0 + 0.8, H + 0.1, H + 0.4, z0 + 0.5, z0 + 0.8, 2.2, { flick: 1 });
}

function megaTower(x, z, w, h, sign) {
  const dist = Math.hypot(x, z), far = clamp((dist - 200) / 600, 0.25, 0.8);
  const part = (hw, y0, y1) => {
    for (const [p0, eu] of [[V(x - hw, y0, z + hw), V(2 * hw, 0, 0)], [V(x + hw, y0, z - hw), V(-2 * hw, 0, 0)], [V(x + hw, y0, z + hw), V(0, 0, -2 * hw)], [V(x - hw, y0, z - hw), V(0, 0, 2 * hw)]]) {
      const g = new THREE.BufferGeometry(), P = [p0, p0.clone().add(eu), p0.clone().add(eu).add(V(0, y1 - y0, 0)), p0.clone().add(V(0, y1 - y0, 0))];
      g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((p) => [p.x, p.y, p.z]), 3));
      const u0 = rand(), us = 2 * hw / TILE.tower, v0 = y0 / TILE.tower, v1 = y1 / TILE.tower;
      g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u0 + us, v0, u0 + us, v1, u0, v1], 2));
      const hz = (y) => clamp(far + 0.45 * (1 - smoothstep(0, 160, y)), 0, 0.96);
      g.setAttribute('aH', new THREE.Float32BufferAttribute([hz(y0), hz(y0), hz(y1), hz(y1)], 1)); g.setIndex([0, 1, 2, 0, 2, 3]); addGeo('tower', g);
    }
  };
  part(w / 2, 0, h * 0.62); part(w * 0.36, h * 0.62, h * 0.9); part(w * 0.2, h * 0.9, h);
  farLights.push([x, h + 14, z, 1, 0.12, 0.1, rand()], [x - w * 0.36, h * 0.9 + 2, z, 1, 0.12, 0.1, rand()], [x + w / 2, h * 0.62 + 2, z + w / 2, 1, 0.12, 0.1, rand()]);
  { const t0 = Math.atan2(-x, -z), U0 = V(Math.cos(t0), 0, -Math.sin(t0)), N0 = V(Math.sin(t0), 0, Math.cos(t0));       // a line of light up each near edge
    for (const s of [-1, 1]) { const c = V(x, h * 0.03, z).addScaledVector(N0, w / 2 + 1).addScaledVector(U0, s * (w / 2 - 1.5) - 0.9); addGeo('signFar', signGeo(SIGN.solid[s < 0 ? 'cyan' : 'pink'], c, U0.clone().multiplyScalar(1.8), V(0, h * 0.58, 0), 0.5 * (1 - far * 0.6))); } }
  if (sign) {                                                // a giant sign down one face, turned toward the street
    const e = sign, sh = h * 0.42, sw = sh * e.asp, toward = Math.atan2(-x, -z), U = V(Math.cos(toward), 0, -Math.sin(toward)), N = V(Math.sin(toward), 0, Math.cos(toward));
    const c = V(x, h * 0.36, z).addScaledVector(N, w / 2 + 2);
    addGeo('signFar', signGeo(e, c.clone().addScaledVector(U, -sw / 2), U.clone().multiplyScalar(sw), V(0, sh, 0), 0.5 * (1 - far * 0.6)));
  }
}
const farLights = [];           // [x,y,z, r,g,b, phase]: blinking points far off, drawn by the effects code

function buildCity() {
  SIGN.special = { ramen: SIGN.board[0], arcade: SIGN.board[5], street: SIGN.board[13], subway: SIGN.board[14], works: SIGN.board[18] };
  nextBlade = cycler(SIGN.blade); nextBoard = cycler(SIGN.board.filter((e, i) => ![0, 5, 13, 14, 18].includes(i))); nextBill = cycler(SIGN.bill); nextMark = cycler(SIGN.square);

  // ---- wet ground ----
  groundPatches.push([-SW, SW, -170, -AV], [-SW, SW, AV, 84], [-125, 125, -AV, AV], [-21.5, -SW, 30.5, 33.3], [-32, -21.5, 26, 38], [SW, 32, -40, -37.4], [-14, 14, 84, 100]);
  floorRect(-SW, SW, -84, 84); floorRect(-32, 32, -AV, AV); floorRect(-21.5, -SW, 30.5, 33.3); floorRect(-32, -21.5, 26, 38); floorRect(SW, 31.5, -40, -37.4); floorRect(-14, 14, 84, 99.4);

  // ---- the street's two walls ----
  const tall = () => ri(5, 10);
  row(-1, -168, -92, { b: { shell: false, blades: 1 } });
  row(-1, -92, -22.5);
  building(frame(-SW, 0, -AV, '+x'), 6, 13, 9, { kind: 'zakkyoA', trade: 'pharmacy', open: 's' });      // corner on the avenue
  row(-1, AV, 22.5, { floors: tall, depth: 17, first: { open: 'n' } });
  building(frame(-SW, 0, 30.5, '+x'), 8, 17, 6, { trade: 'izakaya' });                                 // north of the shrine alley
  building(frame(-SW, 0, 44, '+x'), 10.7, 17, 8, { trade: 'bar' });                                    // south of it
  building(frame(-SW, 0, 70, '+x'), 26, 15, 9, { kind: 'office', trade: 'parts', blades: 0, noBoard: true, plain: true });   // carries the catwalk
  row(-1, 70, 84, { depth: 14 });
  row(1, -168, -92, { b: { blades: 1 } });
  row(1, -92, -52);
  building(frame(SW, 0, -52, '-x'), 12, 14, 7, { trade: 'capsule', kind: 'capsule' });                 // north of the drinking alley
  building(frame(SW, 0, -37.4, '-x'), 9.4, 14, 5, { trade: 'izakaya' });                               // south of it
  row(1, -28, -AV, { floors: tall, depth: 16, last: { open: 's' } });
  row(1, 22.5, 84);

  // ---- avenue fronts and the blocks behind everything ----
  rowX('+z', -AV, -118, -4.5 - 13); rowX('+z', -AV, 4.5 + 16, 118);
  rowX('-z', AV, -118, -4.5 - 17); rowX('-z', AV, 4.5 + 13, 118);
  const reserved = [[-24, 24, -172, 84], [-125, 125, -28, 28], [-46, -21.5, 12, 52], [4.5, 42, -54, -24], [-48, 48, 82, 152]];        // built by hand
  const hits = (x0, x1, z0, z1) => reserved.some(([a, b, c, d]) => x1 > a && x0 < b && z1 > c && z0 < d);
  for (const sz of [-1, 1]) for (let x = -120; x < 104; x += rr(22, 32)) {                              // slabs behind the avenue's own rows
    if (Math.abs(x + 10) < 64) continue;
    const w = rr(16, 22), d = rr(14, 22), z0 = sz > 0 ? 29 : -29 - d; block(x, x + w, z0, z0 + d, rr(46, 100)); reserved.push([x - 2, x + w + 2, z0 - 2, z0 + d + 2]);
  }
  for (const sx of [-1, 1]) for (const [d0, hMin, hMax] of [[25, 26, 70], [57, 50, 120]]) for (let z = -170; z < 146;) {
    const len = rr(14, 26), w = rr(18, 28), near = d0 + rr(0, 5), x0 = sx > 0 ? near : -near - w;
    if (!hits(x0, x0 + w, z, z + len)) block(x0, x0 + w, z, z + len, rr(hMin, hMax));
    z += len + rr(3, 9);
  }
  quad('black', V(-900, -0.07, 900), V(1800, 0, 0), V(0, 0, -1800), { su: 1, sv: 1, tint: [0.6, 0.6, 0.75] });        // dark ground under the whole city, so no gap shows sky
  block(-44, -20, 118, 142, 72, 'office'); block(20, 46, 118, 146, 96, 'glassWall'); block(-12, 14, 120, 150, 58, 'office');
  megaTower(26, -440, 84, 430, SIGN.mega[0]); megaTower(-190, -380, 70, 300); megaTower(230, -330, 60, 260, SIGN.mega[1]); megaTower(-300, 40, 76, 340, SIGN.mega[2]);
  megaTower(330, 150, 64, 280); megaTower(-150, 430, 86, 380, SIGN.mega[3]); megaTower(170, 470, 66, 300); megaTower(-30, 360, 60, 330); megaTower(420, -120, 70, 360, SIGN.mega[1]);
  megaTower(-420, -180, 80, 400);
  megaTower(-120, -265, 58, 520); megaTower(150, -215, 54, 470, SIGN.mega[3]); megaTower(-205, -95, 60, 430, SIGN.mega[1]); megaTower(195, 85, 56, 480, SIGN.mega[0]); megaTower(-135, 245, 60, 450); megaTower(112, 305, 54, 520, SIGN.mega[2]);

  buildAvenue(); buildNorthEnd(); buildNoodleBar(); buildArcade(); buildShrineAlley(); buildDrinkingAlley(); buildCatwalk(); buildPlaza(); buildStreetDetail(); buildOverhead(); buildMarket(); buildHolos(); planPortal();
}
