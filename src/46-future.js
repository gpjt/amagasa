
// ===========================================================================
// The newer city, bolted onto the old one: conduit and add-on rooms on every
// front, ducts and bridges slung across the street, decks far overhead, a
// market in the dry under the railway, and signs that are only light.
// ===========================================================================

const flames = [];                                         // [x, y, z, size]: fires; the effects code lights them
const extraPeople = [];                                    // [list, x, z, heading, options]: people these places ask for

// What the years have fixed to a building's front. Called for every ordinary building.
function clutter(F, w, H, floors, m, nb) {
  const cy = SHOPH + 1.25 + rr(0, 0.3), steel = [0.8, 0.82, 0.9];
  F.box('metal', 0.02, w - 0.02, cy, cy + 0.09, 0.05, 0.14, { d: true, tint: steel }); F.box('black', 0.02, w - 0.02, cy + 0.17, cy + 0.23, 0.05, 0.11, { d: true, tint: [1.6, 1.6, 1.9] });      // conduit, and a cable run above it
  for (let k = 0; k < (w > 8 ? 2 : 1); k++) {              // junction boxes with their status lights
    const ju = rr(0.7, w - 0.7); F.box('metal', ju - 0.2, ju + 0.2, cy - 0.3, cy + 0.36, 0.03, 0.2, { d: true, tint: [0.7, 0.72, 0.78] });
    led(F.pt(ju + 0.09, cy + 0.2, 0.215), pick(['red', 'green', 'amber', 'cyan', 'red']), chance(0.5) ? 1 : 0); if (chance(0.5)) led(F.pt(ju - 0.09, cy + 0.2, 0.215), 'green');
  }
  F.box('metal', w - 0.34, w - 0.27, 0.15, cy, 0.02, 0.09, { d: true, tint: steel });
  if (chance(0.55)) {                                      // a stack of air conditioners and the pipe that drains them
    const u = rr(0.9, w - 0.9), n = ri(2, Math.max(2, Math.min(4, floors - 1)));
    for (let k = 0; k < n; k++) acUnit(F, u, SHOPH + FLOOR * (k + 1) + 0.25);
    F.box('metal', u + 0.43, u + 0.48, SHOPH + 0.7, SHOPH + FLOOR * n + 0.8, 0.02, 0.07, { d: true, tint: steel });
  }
  if (chance(0.3)) {                                       // a dish, aimed at something
    const p = F.pt(rr(0.8, w - 0.8), SHOPH + FLOOR * ri(1, Math.max(1, floors - 2)) + 1.7, 0.45), g = new THREE.CylinderGeometry(0.36, 0.3, 0.05, 10);
    g.applyQuaternion(_qa.setFromUnitVectors(UP, F.N.clone().multiplyScalar(0.75).add(V(0, 0.66, 0)).normalize())); addGeo('white', g.translate(p.x, p.y, p.z), { d: true, tint: [0.5, 0.5, 0.54] });
    beam('metal', p, V(p.x - F.N.x * 0.45, p.y - 0.25, p.z - F.N.z * 0.45), 0.05, { d: true });
  }
  if (chance(0.2)) {                                       // a vent that breathes
    const u = rr(0.8, w - 0.8), v = rr(3.3, 6.2), p = F.pt(u, v, 0.3); F.box('metal', u - 0.17, u + 0.17, v - 0.2, v + 0.1, 0.02, 0.22, { d: true, tint: steel }); steamSpots.push([p.x, p.y + 0.15, p.z, 1.3]);
  }
  if (floors >= 5 && chance(0.42)) pod(F, m + (ri(0, nb - 1) + 0.5) * MODW, SHOPH + FLOOR * ri(2, floors - 2) + 0.35);      // mid-module, so clear of the signs at the joints
  if (chance(0.5)) {                                       // a mast on the roof
    const p = F.pt(rr(1, w - 1), H, -rr(1.2, 3)), mh = rr(3.5, 9);
    prop('metal', p.x - 0.04, p.x + 0.04, H, H + mh, p.z - 0.04, p.z + 0.04, { d: true }); prop('metal', p.x - 0.5, p.x + 0.5, H + mh * 0.7, H + mh * 0.7 + 0.05, p.z - 0.03, p.z + 0.03, { d: true });
    led(V(p.x, H + mh + 0.07, p.z), 'red', 1, 0.07);
  }
}
function pod(F, u, v) {                                    // a room somebody hung on the outside of the building
  const e = SIGN.solid[pick(['warm', 'warm', 'cyan', 'pink'])];
  F.box('corr', u - 1.15, u + 1.15, v, v + 2.1, 0, 1.45, { tint: pick([[0.7, 0.72, 0.8], [0.8, 0.6, 0.45], [0.5, 0.62, 0.6]]) }); F.box('black', u - 1.2, u + 1.2, v + 2.1, v + 2.17, 0, 1.52, { d: true, tint: [1.5, 1.5, 1.7] });
  signQuad(e, F.pt(u - 0.8, v + 0.9, 1.462), F.U.clone().multiplyScalar(0.95), V(0, 0.62, 0), 1.05, 0, { d: true }); F.box('black', u - 0.35, u - 0.31, v + 0.9, v + 1.52, 1.45, 1.475, { d: true });
  F.box('white', u + 0.3, u + 0.98, v + 0.25, v + 0.75, 1.45, 1.76, { d: true, tint: [0.55, 0.55, 0.56] });
  F.lamp(u - 0.3, v + 1.2, 2.3, e.col, 0.9, 6); led(F.pt(u + 0.98, v + 1.9, 1.47), 'red', 1);
  for (const s of [-0.95, 0.95]) beam('metal', F.pt(u + s, v + 0.05, 1.35), F.pt(u + s, v - 1.3, 0.03), 0.07, { d: true });
}
function dome(x, y, z, r, tint, o) {                       // an open umbrella with nobody under it: seen from above and below
  const top = new THREE.SphereGeometry(r * 1.27, 12, 3, 0, TAU, 0, 0.92).translate(x, y - r * 1.27, z), under = top.clone(), idx = under.index.array, n = under.attributes.normal;
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 2]; idx[i + 2] = t; }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  addGeo('white', top, Object.assign({ tint, d: true }, o)); addGeo('white', under, Object.assign({ tint, d: true }, o));
}

function buildOverhead() {
  const off = (p, dy, dz) => p.clone().add(V(0, dy, dz));
  // Service runs slung across the street, just above the highest signs. Each looks for a gap between them.
  const clear = (z, y) => !bladeLog.some((b) => Math.abs(b.z - z) < 1.0 && b.y1 > y - 1.3);
  for (const [z0, y] of [[-66, 11.9], [-33, 12.3], [19, 11.7], [52, 12.2], [73, 11.8]]) {
    let z = z0; for (let k = 1; k < 8 && !clear(z, y); k++) z = z0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.2;
    const sk = rr(-0.8, 0.8), a = V(-SW - 0.4, y, z - sk), b = V(SW + 0.4, y, z + sk), dir = b.clone().sub(a).normalize();
    pipe('metal', a, b, 0.5, { seg: 9, cuts: 4, tint: [0.72, 0.75, 0.84] });
    for (const t of [0.2, 0.5, 0.8]) { const c = a.clone().lerp(b, t); pipe('white', c.clone().addScaledVector(dir, -0.07), c.clone().addScaledVector(dir, 0.07), 0.56, { seg: 9, cuts: 1, tint: [0.75, 0.6, 0.12] }); }
    pipe('black', off(a, -0.72, 0.52), off(b, -0.72, 0.52), 0.1, { seg: 5, cuts: 3, tint: [1.7, 1.7, 2] }); pipe('metal', off(a, -0.58, -0.56), off(b, -0.58, -0.56), 0.14, { seg: 6, cuts: 3 });
    for (let k = 0; k < 3; k++) cable(off(a, -0.5, -0.2 + k * 0.2), off(b, -0.5, -0.2 + k * 0.2), rr(0.7, 1.5), 0.02);
    const mid = a.clone().lerp(b, 0.5); led(V(mid.x, y - 0.58, mid.z), 'amber', 1, 0.06);
    if (chance(0.6)) { const c = a.clone().lerp(b, rr(0.25, 0.75)); steamSpots.push([c.x, y - 0.3, c.z + 0.55, 1.5]); }
  }
  // Enclosed bridges between the blocks behind, higher up. A lift core stands at each end so that none hangs in the air.
  for (const [z, y, wd] of [[-58, 24, 3.4], [12, 27.5, 3.8], [62, 22.5, 3.2]]) {
    box('dark', -27, 27, y, y + 3, z - wd / 2, z + wd / 2, { faces: 'nstb', seg: 4.5, tint: [0.8, 0.85, 1.05] });
    for (let x = -24; x < 24; x += 8) { signQuad(SIGN.train, V(x, y + 1.15, z + wd / 2 + 0.03), V(8, 0, 0), V(0, 1.45, 0), 0.85); signQuad(SIGN.train, V(x + 8, y + 1.15, z - wd / 2 - 0.03), V(-8, 0, 0), V(0, 1.45, 0), 0.85); }
    for (const s of [-1, 1]) { tube('cyan', -27, 27, y - 0.07, y - 0.01, z + s * wd * 0.3 - 0.04, z + s * wd * 0.3 + 0.04, 1.5); lamp(s * 3.2, y - 0.6, z, '#2ee6ff', 1.3, 9); }
    for (let x = -24; x <= 24; x += 6) prop('black', x - 0.14, x + 0.14, y - 0.3, y, z - wd / 2 - 0.15, z + wd / 2 + 0.15, { tint: [1.5, 1.5, 1.8] });
    led(V(0, y - 0.38, z), 'red', 1, 0.09);
    block(-35, -26.5, z - 4.5, z + 4.5, y + 9 + rr(0, 8), 'office'); block(26.5, 35, z - 4.5, z + 4.5, y + 9 + rr(0, 8), 'office');
  }
  ticker(V(-4.5, 27.72, 12 + 1.9 + 0.04), V(9, 0, 0), V(0, 0.6, 0), { color: INK.amb });                 // the middle bridge reads the news to the street
  // Two decks of the upper city, far overhead, with pods running along their undersides.
  for (const [a, b, wd, th, col] of [[V(-190, 46, -48), V(190, 46, 18), 15, 4.5, INK.cyan], [V(-170, 56, 160), V(180, 56, 62), 18, 6, INK.amb]]) {
    slab('dark', a, b, wd, th, { cuts: 30, tint: [0.75, 0.8, 1.0] });
    const d = b.clone().sub(a).normalize(), side = new THREE.Vector3().crossVectors(UP, d).normalize(), under = V(0, -th / 2 - 0.08, 0);
    for (const s of [-1, 1]) tubeAB(s < 0 ? 'cyan' : 'white', a.clone().add(under).addScaledVector(side, s * wd * 0.36), b.clone().add(under).addScaledVector(side, s * wd * 0.36), 0.3, 2.4);
    runner(off(a.clone().add(under), -0.5, 0), off(b.clone().add(under), -0.5, 0), 1.7, V(0, -1, 0), { color: col, count: 9, speed: 0.11, len: 0.06, gain: 3 });
    for (let t = 0.08; t < 1; t += 0.12) for (const s of [-1, 1]) { const p = a.clone().lerp(b, t).addScaledVector(side, s * (wd / 2 + 0.1)); led(V(p.x, p.y + th / 2 + 0.3, p.z), 'red', 1, 0.16); }
  }
  // Searchlights from three of the towers, and a cable to orbit with its climbers.
  searchlight(V(26, 436, -440), 520, { speed: 0.09, lean: 0.75 }); searchlight(V(-300, 346, 40), 480, { speed: -0.07, lean: 0.9, color: 0xffd9c0 }); searchlight(V(230, 266, -330), 460, { speed: 0.11, lean: 0.6 });
  runner(V(-57, 0, -1040), V(-57, 2200, -1040), 6, V(0.05, 0, 1).normalize(), { far: true, color: '#cfe8ff', count: 6, speed: 0.05, len: 0.012, gain: 1.7 });      // seen up the street, left of the tallest tower
}

// West of the crossing, in the dry under the railway: four stalls and a fire in a drum.
function buildMarket() {
  const cloth = [[0.22, 0.32, 0.56], [0.56, 0.42, 0.1], [0.52, 0.15, 0.11], [0.14, 0.4, 0.36]], steel = [0.7, 0.72, 0.8], zb = -3.15, zf = -1.35;
  ['parts', 'umbrellas', 'skewers', 'augments'].forEach((kind, i) => {
    const x0 = -31 + i * 4, x1 = x0 + 3, mid = x0 + 1.5;
    for (const x of [x0 + 0.06, x1 - 0.06]) for (const z of [zb + 0.05, zf - 0.05]) prop('metal', x - 0.035, x + 0.035, 0, z < -2 ? 2.6 : 2.28, z - 0.035, z + 0.035, { d: true, tint: steel });
    quad('white', V(x0 - 0.15, 2.62, zb - 0.1), V(3.3, 0, 0), V(0, -0.36, zf - zb + 0.35), { tint: cloth[i], su: 2, sv: 2 }); quad('white', V(x1 + 0.15, 2.64, zb - 0.1), V(-3.3, 0, 0), V(0, -0.36, zf - zb + 0.35), { tint: cloth[i], su: 2, sv: 2 });   // the tarp, from below and from above
    quad('white', V(x0 - 0.15, 2.0, zf + 0.26), V(3.3, 0, 0), V(0, 0.28, 0), { tint: cloth[i].map((v) => v * 1.25), su: 3, sv: 1 }); quad('white', V(x1 + 0.15, 2.0, zf + 0.25), V(-3.3, 0, 0), V(0, 0.28, 0), { tint: cloth[i], su: 3, sv: 1 });     // valance
    prop('corr', x0 + 0.1, x1 - 0.1, 0.85, 2.45, zb, zb + 0.05, { tint: [0.55, 0.57, 0.62] });                               // a back board, hung with stock
    for (let k = 0; k < 14; k++) { const hx = x0 + 0.3 + (k % 7) * 0.38, hy = 1.25 + ((k / 7) | 0) * 0.55 + rr(0, 0.1); prop('white', hx, hx + rr(0.14, 0.26), hy, hy + rr(0.16, 0.36), zb + 0.05, zb + 0.11, { d: true, tint: pick([[0.5, 0.12, 0.1], [0.1, 0.28, 0.5], [0.5, 0.4, 0.08], [0.32, 0.32, 0.36], [0.1, 0.4, 0.3]]) }); }
    signQuad(SIGN.warn[[2, 0, 3, 4][i]], V(x0 + 0.55, 2.34, zf + 0.3), V(1.9, 0, 0), V(0, 0.475, 0), 1.25); prop('black', x0 + 0.5, x0 + 2.5, 2.3, 2.86, zf + 0.22, zf + 0.29, { d: true });
    prop('wood', x0 + 0.2, x1 - 0.2, 0, 0.82, -2.5, -1.6, { solid: true, tint: [0.7, 0.6, 0.5] });
    for (let k = 0; k < 3; k++) { const bx = x0 + 0.5 + k; tube('warm', bx - 0.04, bx + 0.04, 2.02, 2.1, zf - 0.3, zf - 0.22, 2.2, { d: true }); prop('black', bx - 0.006, bx + 0.006, 2.1, 2.3, zf - 0.266, zf - 0.254, { d: true }); }
    lamp(mid, 1.9, -1.5, '#ffd9a0', 2.6, 7); lamp(mid, 1.7, -2.6, '#ffd9a0', 1.3, 4); extraPeople.push(['sheltering', mid + (i % 2 ? 0.5 : -0.4), -2.88, 0]);
    if (kind === 'parts') {                                 // salvaged screens, still running, and trays of whatever came out of them
      for (let k = 0; k < 6; k++) { const sx = x0 + 0.34 + k * 0.4; prop('black', sx - 0.02, sx + 0.34, 0.82, 1.16, -2.0, -1.9, { d: true }); signQuad(SIGN.arcade[(k * 3 + 1) % 8], V(sx, 0.85, -1.895), V(0.3, 0, 0), V(0, 0.28, 0), 1.3, k === 2 ? 1 : 0, { d: true }); }
      for (let k = 0; k < 9; k++) prop('white', x0 + 0.3 + k * 0.27, x0 + 0.5 + k * 0.27, 0.82, 0.88 + (k % 3) * 0.03, -2.4, -2.15, { d: true, tint: pick([[0.1, 0.3, 0.12], [0.3, 0.3, 0.34], [0.5, 0.35, 0.1], [0.1, 0.2, 0.4]]) });
      lamp(mid, 1.2, -1.2, '#7fe9ff', 0.9, 4.5); hologram(SIGN.holo.coin, V(x1 - 0.75, 1.55, -1.62), V(0.5, 0, 0), V(0, 0.5, 0), { both: true, spin: 1.2 });
    } else if (kind === 'umbrellas') {                      // what this street is named for: the cloth kind, for those who cannot afford the other
      BROLLIES.forEach((c, k) => cyl('white', x0 + 0.4 + k * 0.27, 0.82, 1.62, -2.25, 0.035, { r1: 0.012, seg: 6, d: true, tint: c.map((v) => v * 1.5) }));
      dome(x0 + 0.8, 2.2, -1.75, 0.5, BROLLIES[5].map((v) => v * 1.4)); dome(x1 - 0.75, 2.12, -1.9, 0.46, BROLLIES[7].map((v) => v * 1.4)); dome(mid, 2.28, -2.5, 0.5, BROLLIES[4].map((v) => v * 1.4));
      hologram(SIGN.holo.hazard, V(mid - 0.4, 2.85, zf - 0.1), V(0.8, 0, 0), V(0, 0.8, 0), { both: true });
    } else if (kind === 'skewers') {                        // charcoal and steam
      prop('metal', x0 + 0.5, x0 + 1.5, 0.82, 0.98, -2.1, -1.75, { d: true, tint: [0.5, 0.5, 0.52] }); tube('fire', x0 + 0.56, x0 + 1.44, 0.975, 0.99, -2.05, -1.8, 1.5, { flick: 1, d: true });
      for (const sx of [x1 - 1.1, x1 - 0.6]) { cyl('wood', sx, 0.82, 1.1, -2.05, 0.2, { seg: 10, d: true, tint: [1.4, 1.2, 0.9] }); steamSpots.push([sx, 1.15, -2.05, 1]); }
      steamSpots.push([x0 + 1, 1.05, -1.95, 0.9]); lantern(x0 + 0.5, 2.0, zf - 0.1, 'red'); lantern(x1 - 0.5, 2.0, zf - 0.1, 'red'); lamp(x0 + 1, 1.2, -1.6, '#ff8a2a', 1.0, 4.5);
    } else {                                                // arms, second-hand, some of them still warm
      prop('metal', x0 + 0.4, x1 - 0.4, 0.82, 0.86, -2.3, -2.0, { d: true, tint: steel });
      for (let k = 0; k < 5; k++) { const ax = x0 + 0.6 + k * 0.45, lean = (k % 2 ? 0.05 : -0.04); pipe('metal', V(ax, 0.86, -2.15), V(ax + lean, 1.2, -2.15), 0.05, { seg: 6, cuts: 1, d: true, tint: [1.3, 1.35, 1.5] }); pipe('metal', V(ax + lean, 1.22, -2.15), V(ax - lean, 1.52, -2.12), 0.04, { seg: 6, cuts: 1, d: true, tint: [1.3, 1.35, 1.5] });
        led(V(ax + lean, 1.21, -2.09), k === 3 ? 'red' : 'cyan', k === 3 ? 1 : 0, 0.02); }
      tube('cyan', x0 + 0.25, x1 - 0.25, 0.78, 0.8, -1.6, -1.58, 1.8, { d: true }); lamp(mid, 1.1, -1.2, '#2ee6ff', 1.0, 4.5);
      hologram(SIGN.holo.colSale, V(x1 - 0.5, 1.0, zf - 0.08), V(0.36, 0, 0), V(0, 1.44, 0), { both: true });
    }
  });
  const fx = -9.4, fz = 1.5, fire = new THREE.Color('#ff8a2a');                                         // the fire, and those it has gathered
  cyl('metal', fx, 0, 0.86, fz, 0.3, { seg: 10, solid: true, tint: [1.2, 0.62, 0.36] }); cyl('black', fx, 0.8, 0.86, fz, 0.26, { seg: 10, tint: [3, 1.5, 0.6] });
  flames.push([fx, 0.84, fz, 1]); lamp(fx, 1.25, fz, '#ff8a2a', 3.4, 9); haloQuad(V(fx, 1.2, fz), V(2.2, 0, 0), V(0, 2.2, 0), fire, 0.2); haloQuad(V(fx, 1.2, fz), V(0, 0, 2.2), V(0, 2.2, 0), fire, 0.2);
  extraPeople.push(['sheltering', fx - 0.95, fz + 0.35, 110], ['sheltering', fx + 0.85, fz + 0.5, -120], ['sheltering', fx + 0.1, fz - 1.0, -6]);
}

// Signs that are only light.
function buildHolos() {
  const H = SIGN.holo, emitter = (x, y, z) => { prop('black', x - 0.12, x + 0.12, y, y + 0.1, z - 0.12, z + 0.12, { d: true, tint: [1.6, 1.6, 1.9] }); led(V(x, y - 0.03, z), 'cyan', 0, 0.025); };
  // warnings and offers hung in mid-air down the middle of the street, readable from both ways
  for (const [e, x, z, y, h] of [[H.colAcid, 0, 44, 6.5, 6], [H.colDrone, 0.4, -24, 6.6, 5.6], [H.colSale, -0.3, -55, 6.4, 5.6], [H.colAcid, 0.2, 81.5, 6.3, 5.2]]) {
    hologram(e, V(x - h / 8, y, z), V(h / 4, 0, 0), V(0, h, 0), { both: true, gain: 1.25 });
    cable(V(-SW, y + h + 0.5, z), V(SW, y + h + 0.5, z), 0.25, 0.014); emitter(x, y + h + 0.16, z);
  }
  // a very large character over the railway, where everyone crossing can see it
  hologram(H.rain, V(-2.25, 11.9, 0), V(4.5, 0, 0), V(0, 6, 0), { both: true, gain: 1.15, glitch: 1.6 });
  // crossing signals: walk for the street, wait for the avenue, and lights running along the stripes
  hologram(H.walk, V(-3.2, 2.5, -6.2), V(0.95, 0, 0), V(0, 0.95, 0), { both: true }); hologram(H.walk, V(2.25, 2.5, 6.2), V(0.95, 0, 0), V(0, 0.95, 0), { both: true });
  hologram(H.wait, V(-4.0, 2.5, 5.0), V(0, 0, -0.95), V(0, 0.95, 0), { both: true }); hologram(H.wait, V(4.0, 2.5, -4.05), V(0, 0, -0.95), V(0, 0.95, 0), { both: true });
  for (const [x, z] of [[-2.72, -6.2], [2.72, 6.2], [-4.0, 4.52], [4.0, -4.52]]) emitter(x, 3.52, z);
  runner(V(-2.5, 0.03, 5.9), V(-2.5, 0.03, -5.9), 0.16, UP, { color: INK.grn, count: 7, speed: 0.5, len: 0.3, gain: 1.6, d: true });
  runner(V(2.5, 0.03, -5.9), V(2.5, 0.03, 5.9), 0.16, UP, { color: INK.grn, count: 7, speed: 0.5, len: 0.3, gain: 1.6, d: true });
  // the arcade's coin, turning over its door; the shrine's crest, turning more slowly; tonight's prices over the noodle counter; the way down to the trains
  hologram(H.coin, V(SW - 1.2, 5.3, 9.7), V(0, 0, 1.6), V(0, 1.6, 0), { both: true, spin: 1 }); emitter(SW - 1.2, 7.02, 10.5);
  hologram(H.mon, V(-30.3, 3.25, 32.75), V(0, 0, -1.5), V(0, 1.5, 0), { both: true, spin: 0.35, glitch: 0.4, gain: 2.0 }); lamp(-29.2, 3.6, 32, '#ffd27a', 1.5, 7); lamp(-23.0, 2.6, 31.9, '#ff3a2e', 1.5, 6.5);
  tube('red', -23.5, -23.3, 2.955, 2.985, 30.62, 33.18, 1.5); tube('red', -23.44, -23.36, 2.46, 2.49, 30.95, 32.85, 1.3);                          // and a line of neon under each beam of its gate
  hologram(H.menu, V(-SW + 0.34, 1.12, -13.45), V(0, 0, -0.98), V(0, 1.3, 0), { both: true, glitch: 0.5 });
  hologram(H.arrow, V(9.6, 3.35, 89.9), V(-1.2, 0, 0), V(0, 1.2, 0), { both: true });
  // news on the move: along both sides of the railway, and under the big screen
  ticker(V(-26, 8.62, 3.32), V(52, 0, 0), V(0, 0.72, 0), { color: INK.amb, start: 0 }); ticker(V(26, 8.62, -3.32), V(-52, 0, 0), V(0, 0.72, 0), { color: INK.amb, start: 0.4 });
  ticker(V(12, 7.02, 99.68), V(-24, 0, 0), V(0, 0.72, 0), { color: '#ff7ac0', speed: 0.04 });
}
