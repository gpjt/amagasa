
// ===========================================================================
// Set pieces along the street
// ===========================================================================

const steamSpots = [];          // [x, y, z, scale]: vents and cooking pots, animated by the effects code
const FAC = { us: 1 / 24, vs: 1 / 25.6 };

function buildAvenue() {
  // the railway viaduct down the middle of the avenue
  box('concrete', -150, 150, 7.2, 8.5, -3.3, 3.3, { faces: 'nsb', tint: [0.8, 0.8, 0.86], seg: 3 });
  box('dark', -150, 150, 8.5, 9.45, -3.3, -3.05, { faces: 'nst', seg: 4 }); box('dark', -150, 150, 8.5, 9.45, 3.05, 3.3, { faces: 'nst', seg: 4 });
  rainCovers.push([-150, -3.3, 150, 3.3, 7.2]);
  for (let x = -132; x <= 132; x += 24) {
    box('concrete', x - 0.8, x + 0.8, 0, 6.3, -0.8, 0.8, { faces: 'nsew', solid: Math.abs(x) < 40, seg: 1.6 });
    box('concrete', x - 1.1, x + 1.1, 6.3, 7.2, -3.1, 3.1, { faces: 'nsewb', seg: 2 });
    for (const [a, b, c, d] of [[x - 0.86, x + 0.86, -0.86, -0.82], [x - 0.86, x + 0.86, 0.82, 0.86], [x - 0.86, x - 0.82, -0.86, 0.86], [x + 0.82, x + 0.86, -0.86, 0.86]]) if (Math.abs(x) < 70) tube('amber', a, b, 5.5, 5.56, c, d, 1.5, { d: true });        // a band of light round each pier
  }
  for (const sz of [-1, 1]) tube('cyan', -150, 150, 9.45, 9.52, sz * 3.17 - 0.04, sz * 3.17 + 0.04, 1.7);            // the guideway's edge lights
  pipe('metal', V(-150, 6.86, -2.3), V(150, 6.86, -2.3), 0.17, { seg: 6, cuts: 60, tint: [0.8, 0.82, 0.9] }); pipe('black', V(-150, 6.95, -1.85), V(150, 6.95, -1.85), 0.09, { seg: 5, cuts: 60, tint: [1.6, 1.6, 1.9] }); pipe('metal', V(-150, 6.9, 2.5), V(150, 6.9, 2.5), 0.12, { seg: 6, cuts: 60 });
  for (let x = -120; x <= 120; x += 12) { tube('white', x - 0.9, x + 0.9, 7.08, 7.14, -0.06, 0.06, 2.0, { flick: chance(0.14) ? 1 : 0 }); lamp(x, 6.5, 0, '#cfe4ff', 3.4, 12); }
  // crossing stripes where the street meets the avenue; lane lines beyond
  for (const x0 of [-2.2]) for (let z = -5.6; z < 5.4; z += 0.9) quad('paint', V(x0, 0.015, z + 0.45), V(4.4, 0, 0), V(0, 0, -0.45), { su: 2, sv: 1, d: true });
  for (const sx of [-1, 1]) for (let x = 9; x < 112; x += 7) for (const z of [-4.4, 4.4]) quad('paint', V(sx * x - 1.6, 0.015, z + 0.07), V(3.2, 0, 0), V(0, 0, -0.14), { su: 1, sv: 1, d: true });
  // signals at the four corners: the avenue holds at red, walkers have green
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 4.1, z = sz * 6.1;
    cyl('metal', x, 0, 5.3, z, 0.08, { seg: 6, solid: true });
    beam('metal', V(x, 5.1, z), V(x, 5.1, z - sz * 2.6), 0.07, { d: true });
    prop('black', x - 0.14, x + 0.14, 4.86, 5.24, z - sz * 2.6 - 0.6, z - sz * 2.6 + 0.6, { d: true });
    ['green', 'amber', 'red'].forEach((k, i) => tube(k === 'red' ? 'red' : 'off', x - sx * 0.16 - 0.02, x - sx * 0.16 + 0.02, 4.94, 5.16, z - sz * 2.6 + (i - 1) * 0.36 - 0.11, z - sz * 2.6 + (i - 1) * 0.36 + 0.11, 2.4, { d: true }));
    lamp(x - sx * 1.2, 4.8, z - sz * 2.6, '#ff3a2e', 1.2, 7);
    prop('black', x - 0.13, x + 0.13, 2.5, 3.1, z - 0.1, z + 0.1, { d: true });
    tube('green', x - 0.09, x + 0.09, 2.54, 2.78, z - sz * 0.11 - 0.01, z - sz * 0.11 + 0.01, 2.2, { d: true }); tube('off', x - 0.09, x + 0.09, 2.82, 3.06, z - sz * 0.11 - 0.01, z - sz * 0.11 + 0.01, 1, { d: true });
  }
  // the street's name on the corner buildings
  for (const [F, u] of [[frame(-SW, 0, -AV, '+x'), 0.9], [frame(SW, 0, -28, '-x'), 20.6]]) F.sign(SIGN.special.street, u, 3.1, 1.5, 0.375, 0.08, { gain: 1.2, light: 0.4, halo: 0.08 });
  // barriers where the walkable avenue ends
  for (const sx of [-1, 1]) { for (const z of [-4.6, -1.9, 1.9, 4.6]) { prop('white', sx * 32.3 - 0.06, sx * 32.3 + 0.06, 0.5, 0.95, z - 1.1, z + 1.1, { d: true, tint: [1.3, 0.75, 0.2] }); prop('metal', sx * 32.3 - 0.2, sx * 32.3 + 0.2, 0, 0.5, z - 0.05, z + 0.05, { d: true }); }
    tube('amber', sx * 32.3 - 0.07, sx * 32.3 + 0.07, 1.0, 1.14, -0.07, 0.07, 2.4, { flick: 1 }); lamp(sx * 31.5, 1.1, 0, '#ffb02e', 1.4, 7); collideBox(Math.min(sx * 32, sx * 33), Math.max(sx * 32, sx * 33), -AV, AV); }
}

function buildNorthEnd() {                              // the street is shut by a fence of light; it carries on into the murk beyond
  const z = -84.5;
  for (const x of [-4.1, 0, 4.1]) {
    prop('metal', x - 0.11, x + 0.11, 0, 1.75, z - 0.11, z + 0.11, { tint: [0.6, 0.62, 0.7] }); prop('black', x - 0.15, x + 0.15, 1.75, 1.85, z - 0.15, z + 0.15, { tint: [1.6, 1.6, 1.9] }); led(V(x, 1.9, z), 'red', 1, 0.05);
    for (const y of [0.4, 0.75, 1.1, 1.45]) led(V(x, y, z + 0.115), 'cyan', 0, 0.022);
  }
  for (const y of [0.4, 0.75, 1.1, 1.45]) tube('red', -4.0, 4.0, y - 0.012, y + 0.012, z - 0.012, z + 0.012, 2.4, { flick: y === 0.75 ? 1 : 0 });
  hologram(SIGN.special.works, V(-1.9, 1.95, z + 0.03), V(3.8, 0, 0), V(0, 0.95, 0), { gain: 0.75, both: true, glitch: 2 });
  hologram(SIGN.holo.hazard, V(-3.6, 1.98, z + 0.03), V(0.9, 0, 0), V(0, 0.9, 0), { both: true }); hologram(SIGN.holo.hazard, V(2.7, 1.98, z + 0.03), V(0.9, 0, 0), V(0, 0.9, 0), { both: true });
  for (const x of [-3.9, -2.2, 0, 2.2, 3.9]) cyl('red', x, 0, 0.62, z + 0.9, 0.17, { r1: 0.03, seg: 8, d: true, tint: [1.2, 0.6, 0.3] });
  lamp(0, 1.2, z + 1.2, '#ff3a2e', 2.2, 8); lamp(-3, 1.8, z + 1.1, '#ffb02e', 1.1, 6); lamp(3, 1.8, z + 1.1, '#ffb02e', 1.1, 6);
  collideBox(-SW, SW, z - 0.3, z + 0.3);
}

function buildNoodleBar() {                             // west side, z -22.5..-12.5: a counter open to the street
  const z0 = -22.5, z1 = -12.5, xb = -SW - 3.2, H = SHOPH + 6 * FLOOR, tint = [1.0, 0.9, 0.84], F = frame(-SW, 0, z1, '+x'), W = [0.8, 0.68, 0.6], ST = [0.62, 0.64, 0.68];
  F.quad('zakkyoB', 0.5, 9.5, SHOPH, H, 0, Object.assign({ uo: 3 / 8, vo: 1 / 8, tint }, FAC));
  F.quad('concrete', 0, 0.5, 0, H, 0, { tint }); F.quad('concrete', 9.5, 10, 0, H, 0, { tint }); F.quad('black', 0.5, 9.5, 3.4, SHOPH, 0);
  box('concrete', -SW - 13, -SW, 0, H, z0, z1, { faces: 'nswt', tint, seg: 3 });
  // the kitchen: white tile to head height, timber above and at the ends, dark floor and ceiling
  quad('tile', V(xb, 0, z1 - 0.5), V(0, 0, -9), V(0, 2.15, 0), { seg: 1.2, tint: [1.2, 1.2, 1.2] }); quad('wood', V(xb, 2.15, z1 - 0.5), V(0, 0, -9), V(0, 1.25, 0), { tint: W, seg: 1.2 });
  quad('wood', V(-SW, 0, z1 - 0.5), V(-3.2, 0, 0), V(0, 3.4, 0), { tint: W, seg: 1.2 }); quad('wood', V(xb, 0, z0 + 0.5), V(3.2, 0, 0), V(0, 3.4, 0), { tint: W, seg: 1.2 });
  quad('dark', V(xb, 0.02, z1 - 0.5), V(3.2, 0, 0), V(0, 0, -9), { seg: 1.2 }); quad('black', V(xb, 3.4, z0 + 0.5), V(3.2, 0, 0), V(0, 0, 9), { seg: 1.2, tint: [1.6, 1.5, 1.4] });
  F.sign(SIGN.special.ramen, 5, 3.98, 5.2, 1.3, 0.14);
  // counter and stools
  box('wood', -SW - 0.3, -SW + 0.32, 0.9, 1.0, z0 + 0.9, z1 - 0.9, { faces: 'nsewt', seg: 1.1, tint: [1.1, 0.95, 0.8] });
  box('wood', -SW + 0.18, -SW + 0.26, 0, 0.9, z0 + 0.9, z1 - 0.9, { faces: 'e', seg: 1.1, tint: W });
  collideBox(-SW - 0.5, -SW + 0.36, z0 + 0.5, z1 - 0.5, 0, 1.3);
  for (let z = z0 + 1.6; z < z1 - 1.2; z += 1.3) { cyl('red', -SW + 0.9, 0.56, 0.66, z, 0.19, { seg: 10 }); cyl('metal', -SW + 0.9, 0, 0.56, z, 0.035, { seg: 5 }); collideCircle(-SW + 0.9, z, 0.2, 0, 0.8); }
  for (let z = z0 + 1.4; z < z1 - 1.3; z += 2.6) {            // what waits on the counter: a caddy of sauces, a stack of bowls
    for (let k = 0; k < 3; k++) cyl('white', -SW - 0.12 + k * 0.07, 1.0, 1.16, z + (k % 2) * 0.05, 0.025, { seg: 6, d: true, tint: [[1.2, 0.2, 0.15], [0.25, 0.14, 0.08], [1.1, 0.9, 0.3]][k] });
    for (let k = 0; k < 3; k++) cyl('white', -SW + 0.05, 1.0 + k * 0.045, 1.08 + k * 0.045, z + 0.5, 0.06, { r1: 0.105, seg: 9, d: true });
  }
  // steel along the back wall: worktop, hood, three stock pots that never stop steaming
  prop('white', xb + 0.05, xb + 0.8, 0, 0.9, z0 + 0.8, z1 - 0.8, { tint: ST }); prop('white', xb + 0.1, xb + 1.3, 2.5, 2.95, z0 + 1.5, z1 - 1.5, { tint: [0.5, 0.52, 0.56] });
  for (const z of [-20.2, -17.6, -15.0]) { cyl('white', xb + 0.45, 0.9, 1.34, z, 0.27, { seg: 12, tint: [0.75, 0.77, 0.8] }); cyl('black', xb + 0.45, 1.335, 1.345, z, 0.24, { seg: 12, tint: [3, 2.4, 1.6] }); steamSpots.push([xb + 0.45, 1.45, z, 1.2]); }
  prop('wood', xb + 0.02, xb + 0.28, 1.52, 1.56, -19.2, -15.9, { d: true, tint: W });
  for (let z = -19.0; z < -16; z += 0.34) cyl('white', xb + 0.15, 1.56, 1.62 + ((z * 7) % 3 | 0) * 0.05, z, 0.06, { r1: 0.1, seg: 8, d: true });
  for (let k = 0; k < 7; k++) cyl('white', xb + 0.14, 0.9, 1.16 + (k % 3) * 0.05, -21.6 + k * 0.17, 0.04, { seg: 6, d: true, tint: [[0.2, 0.5, 0.25], [0.7, 0.45, 0.12], [0.75, 0.75, 0.7]][k % 3] });
  signQuad(SIGN.board[10], V(xb + 0.02, 1.5, -13.25), V(0, 0, -2.4), V(0, 0.6, 0), 0.95); signQuad(SIGN.board[16], V(xb + 0.02, 1.5, -19.55), V(0, 0, -2.2), V(0, 0.55, 0), 0.95);
  tube('white', -SW - 1.75, -SW - 1.65, 3.3, 3.36, z0 + 1.2, z1 - 1.2, 1.8);
  ticker(V(xb + 1.31, 2.58, -14.3), V(0, 0, -6.4), V(0, 0.28, 0), { color: INK.amb, speed: 0.03, gain: 1.8 }); tube('cyan', -SW + 0.27, -SW + 0.29, 0.86, 0.88, z0 + 0.95, z1 - 0.95, 1.4);       // orders on the hood, a line of light under the counter
  for (const z of [-20.6, -17.5, -14.4]) { lamp(-SW - 1.6, 3.0, z, '#fff1d8', 2.6, 8); lamp(-SW + 1.1, 2.3, z, '#ffb766', 1.5, 7); }
  for (let k = 0; k < 2; k++) quad('noren', V(-SW + 0.03, 2.42, z1 - 0.9 - k * 4.1), V(0, 0, -4.0), V(0, 0.98, 0), { uv: [0.004, 0, 0.496, 1], su: 3, sv: 1, d: true, tint: [0.4, 0.4, 0.4] });
  for (let z = z0 + 1.1; z < z1 - 0.6; z += 1.56) lantern(-SW + 0.5, 3.02, z, 'noodle', 1.15);
  rainCovers.push([xb, z0, -SW + 0.45, z1, 3.4]);
}

function cabinet(x, z, dx, dz, k, fixed) {               // upright arcade machine facing (dx, dz). fixed: { body, phase } for a machine that must draw nothing from the seeded stream; left out, its colour and its screen's flicker are drawn from it
  const wx = dx ? 0.4 : 0.36, wz = dz ? 0.4 : 0.36, e = SIGN.arcade[k % SIGN.arcade.length], U = V(dz, 0, -dx), still = fixed ? { phase: fixed.phase } : undefined, body = fixed ? fixed.body : pick([[0.14, 0.14, 0.62], [0.62, 0.12, 0.36], [0.1, 0.42, 0.48], [0.55, 0.42, 0.08], [0.5, 0.5, 0.52]]);
  prop('white', x - wx, x + wx, 0, 1.78, z - wz, z + wz, { tint: body });
  prop('black', x + dx * 0.2 - (dx ? 0.2025 : 0.31), x + dx * 0.2 + (dx ? 0.2025 : 0.31), 0.95, 1.76, z + dz * 0.2 - (dz ? 0.2025 : 0.31), z + dz * 0.2 + (dz ? 0.2025 : 0.31), { d: true });
  const f = V(x + dx * 0.405, 0, z + dz * 0.405);
  signQuad(e, f.clone().add(V(0, 1.02, 0)).addScaledVector(U, -0.27), U.clone().multiplyScalar(0.54), V(0, 0.48, 0), 1.5, 0, still);
  signQuad(SIGN.solid[k % 2 ? 'pink' : 'cyan'], f.clone().add(V(0, 1.58, 0)).addScaledVector(U, -0.3), U.clone().multiplyScalar(0.6), V(0, 0.14, 0), 1.8, 0, still);
  prop('black', x + dx * 0.3 - (dx ? 0.22 : 0.33), x + dx * 0.3 + (dx ? 0.22 : 0.33), 0.82, 0.92, z + dz * 0.3 - (dz ? 0.22 : 0.33), z + dz * 0.3 + (dz ? 0.22 : 0.33), { d: true, tint: [1.6, 1.6, 1.8] });
  lamp(x + dx * 0.9, 1.25, z + dz * 0.9, e.col, 0.85, 4.6);
  collideBox(x - wx - 0.05, x + wx + 0.05, z - wz - 0.05, z + wz + 0.05, 0, 1.8);
}
function buildArcade() {                                // east side, z 6.5..22.5: open-fronted, walk straight in
  const z0 = 6.5, z1 = 22.5, xb = SW + 12.4, H = 4.2 + 7 * FLOOR, tint = [0.88, 0.86, 1.0], F = frame(SW, 0, z0, '-x'), P = [0.8, 0.6, 1.15];
  F.quad('zakkyoA', 0.5, 15.5, 4.2, H, 0, Object.assign({ uo: 5 / 8, vo: 2 / 8, tint }, FAC));
  F.quad('concrete', 0, 0.5, 4.2, H, 0, { tint }); F.quad('concrete', 15.5, 16, 4.2, H, 0, { tint });
  box('concrete', SW, SW + 13, 4.0, H, z0, z1, { faces: 'set', tint, seg: 3 });
  box('concrete', SW + 12.4, SW + 13, 0, 4.0, z0, z1, { faces: 'ne', tint, seg: 3 }); quad('concrete', V(SW + 13, 0, z0), V(-13, 0, 0), V(0, 4.0, 0), { tint });
  quad('carpet', V(SW, 0.02, z1 - 0.4), V(12.4, 0, 0), V(0, 0, -15.2), { seg: 1.3 }); quad('black', V(SW, 3.8, z0 + 0.4), V(12.4, 0, 0), V(0, 0, 15.2), { seg: 1.6, tint: [1.5, 1.5, 1.8] });
  quad('dark', V(xb, 0, z0 + 0.4), V(0, 0, 15.2), V(0, 3.8, 0), { tint: P, seg: 1.5 }); quad('dark', V(SW, 0, z0 + 0.4), V(12.4, 0, 0), V(0, 3.8, 0), { tint: P, seg: 1.5 }); quad('dark', V(xb, 0, z1 - 0.4), V(-12.4, 0, 0), V(0, 3.8, 0), { tint: P, seg: 1.5 });
  for (const [a, b] of [[z0, z0 + 0.9], [14.2, 14.8], [z1 - 0.9, z1]]) { box('black', SW, SW + 0.5, 0, 3.6, a, b, { faces: 'nsew', seg: 1.2, tint: [1.4, 1.2, 1.8] }); collideBox(SW - 0.05, SW + 0.55, a, b); }
  F.quad('black', 0, 16, 3.6, 4.2, 0); quad('black', V(SW, 3.6, z0), V(0.5, 0, 0), V(0, 0, 16), { su: 1, sv: 6 });
  F.sign(SIGN.special.arcade, 8, 4.25, 6.4, 1.6, 0.16, { gain: 2.2 });
  tube('pink', SW + 0.06, SW + 0.12, 3.5, 3.56, z0 + 0.9, 14.2, 2.0); tube('cyan', SW + 0.06, SW + 0.12, 3.5, 3.56, 14.8, z1 - 0.9, 2.0);
  for (let i = 0; i < 4; i++) { const x = SW + 1.9 + i * 3, k = i % 2 ? 'cyan' : 'pink'; tube(k, x, x + 0.08, 3.7, 3.76, z0 + 1.4, z1 - 1.4, 1.8); for (const z of [9.5, 14.5, 19.5]) lamp(x, 3.3, z, INK[k], 1.5, 7.5); }
  // The back row. Its two middle machines were taken out on 12 December 2026 for a gate to Nerathis, and put back when that gate went: they
  // are given their colour and their flicker, so that the row draws from the seeded stream exactly what it drew without them, and nothing built
  // after it is re-rolled. (A machine draws three times: once for its colour, once for each of its two lit panels.)
  for (let z = z0 + 1.5, k = 0; z < z1 - 1.2; z += 1.45, k++) cabinet(xb - 0.45, z, -1, 0, k, Math.abs(z - 14.5) < 1.2 ? (z < 14.5 ? { body: [0.1, 0.42, 0.48], phase: 0.31 } : { body: [0.62, 0.12, 0.36], phase: 0.74 }) : undefined);
  for (let z = 9.4, k = 3; z < 20; z += 1.5, k++) { cabinet(SW + 5.3, z, -1, 0, k); cabinet(SW + 6.12, z, 1, 0, k + 5); }
  for (const [x, z, dz] of [[SW + 8.6, z0 + 0.95, 1], [SW + 10.1, z0 + 0.95, 1], [SW + 8.6, z1 - 0.95, -1], [SW + 10.1, z1 - 0.95, -1], [SW + 2.6, z0 + 0.95, 1]]) {       // prize machines
    prop('white', x - 0.48, x + 0.48, 0, 0.85, z - 0.45, z + 0.45, { tint: [0.75, 0.2, 0.45] }); prop('white', x - 0.48, x + 0.48, 1.75, 1.95, z - 0.45, z + 0.45, { tint: [0.75, 0.2, 0.45] });
    signQuad(SIGN.arcade[2], V(x - 0.44 * dz, 0.87, z + dz * 0.44), V(0.88 * dz, 0, 0), V(0, 0.86, 0), 1.25); tube('white', x - 0.4, x + 0.4, 1.7, 1.74, z - 0.4, z + 0.4, 1.6);
    lamp(x, 1.3, z + dz * 1.0, '#ff9ad8', 1.2, 5); collideBox(x - 0.52, x + 0.52, z - 0.5, z + 0.5, 0, 2);
  }
  collideBox(SW + 4.85, SW + 6.57, 8.95, 20.35, 0, 1.8); collideBox(xb - 0.9, xb, z0 + 0.5, z1 - 0.5, 0, 1.8);     // each row of machines is one obstacle: no squeezing between them
  floorRect(SW - 0.01, xb - 0.02, z0 + 0.42, z1 - 0.42);
  rainCovers.push([SW, z0, SW + 13, z1, 3.9]);
  const FB = frame(SW + 13, 0, z0, '-z');                                                               // the flank on the avenue
  FB.quad('zakkyoB', 0.5, 12.5, 4.0, H, 0, Object.assign({ uo: 1 / 8, vo: 3 / 8, tint }, FAC)); FB.quad('concrete', 0, 0.5, 4.0, H, 0, { tint }); FB.quad('concrete', 12.5, 13, 4.0, H, 0, { tint });
  FB.sign(nextBill(), 6.5, 13.4, 9, 4.5, 0.22, { light: 1.1 }); FB.blade(nextBlade(), 12.5, 5.4, 5);
  ['wallPosters', 'shutterA', 'wallVent', 'stairDown'].forEach((k, i) => { const r = SHOP.special[k]; FB.quad('shops', 0.5 + i * 3, 3.5 + i * 3, 0, 3.75, 0.03, { uv: [r.u0, r.v0, r.u1, r.v1], su: 2, sv: 2 }); });
  FB.lamp(11, 1.8, 1.2, '#b06bff', 1.8, 7);
}

function buildShrineAlley() {                           // west side: a slot between two buildings opens on a pocket shrine
  block(-34, -21.5, 14, 26, 24, 'resi'); block(-34, -21.5, 38, 50, 30, 'resi'); block(-46, -32, 20, 44, 36, 'office');
  const FA = frame(-21.5, 0, 30.5, '+z'), FS = frame(-SW, 0, 33.3, '-z');
  for (const [F, list] of [[FA, [[2, 'wallPosters'], [9.5, 'wallVent']]], [FS, [[4, 'wallVent'], [11, 'wallPosters']]]]) {
    for (const [u, k] of list) { const r = SHOP.special[k]; F.quad('shops', u, u + 3, 0, 3.75, 0.03, { uv: [r.u0, r.v0, r.u1, r.v1], su: 2, sv: 2 }); }
    acUnit(F, 7, 2.6); acUnit(F, 13.5, 3.1); F.box('metal', 6, 6.09, 0, 9, 0.01, 0.1, { d: true }); F.box('metal', 15, 15.07, 0, 11, 0.01, 0.09, { d: true });
  }
  for (const x of [-9, -15]) { tube('warm', x - 0.12, x + 0.12, 2.7, 2.78, 30.52, 30.6, 1.7); lamp(x, 2.5, 31.4, '#ffd9a0', 1.5, 6.5); }
  lantern(-SW - 0.5, 2.7, 30.75, 'red', 1.2); lantern(-SW - 0.5, 2.7, 33.05, 'red', 1.2);
  // torii at the mouth of the court
  for (const z of [30.95, 32.85]) cyl('red', -23.4, 0, 3.0, z, 0.11, { seg: 8, solid: true });
  prop('red', -23.52, -23.28, 3.0, 3.16, 30.5, 33.3); prop('black', -23.56, -23.24, 3.16, 3.23, 30.45, 33.35); prop('red', -23.46, -23.34, 2.5, 2.62, 30.7, 33.1);
  // the shrine itself, its lanterns and its tree
  prop('concrete', -31.3, -29.3, 0, 0.5, 30.9, 33.1, { solid: true }); prop('wood', -31.0, -29.6, 0.5, 1.9, 31.25, 32.75);
  quad('wood', V(-29.1, 1.85, 33.2), V(0, 0, -2.4), V(-1.2, 0.8, 0), { su: 2, sv: 1, tint: [0.5, 0.45, 0.45] }); quad('wood', V(-31.5, 1.85, 30.8), V(0, 0, 2.4), V(1.2, 0.8, 0), { su: 2, sv: 1, tint: [0.5, 0.45, 0.45] });
  signQuad(SIGN.solid.warm, V(-29.59, 0.75, 32.3), V(0, 0, -0.6), V(0, 0.85, 0), 0.9); lamp(-28.9, 1.2, 32, '#ffd9a0', 1.3, 5.5);
  prop('wood', -29.25, -28.85, 0, 0.45, 31.6, 32.4, { solid: true });
  for (const z of [30.35, 33.65]) {
    cyl('concrete', -27.5, 0, 0.28, z, 0.24, { seg: 8, solid: true }); cyl('concrete', -27.5, 0.28, 1.0, z, 0.1, { seg: 6 });
    tube('warm', -27.63, -27.37, 1.02, 1.32, z - 0.13, z + 0.13, 1.4); cyl('concrete', -27.5, 1.32, 1.62, z, 0.36, { r1: 0.04, seg: 8 });
    lamp(-27.5, 1.2, z, '#ffc98a', 2.3, 7.5);
  }
  for (let x = -31.2; x < -22; x += 0.92) lantern(x, 2.55, 26.32, 'white');
  cyl('wood', -24.7, 0, 3.4, 36.1, 0.2, { seg: 7, solid: true, tint: [0.6, 0.5, 0.45] });
  for (const [x, y, z, r] of [[-24.7, 4.6, 36.1, 1.7], [-25.9, 3.9, 35.2, 1.25], [-23.7, 4.0, 36.7, 1.3], [-24.9, 5.5, 36.6, 1.15], [-25.4, 4.9, 37.0, 1.0], [-23.9, 5.0, 35.4, 0.95]]) {
    const g = new THREE.IcosahedronGeometry(r, 2), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const k = 1 + 0.2 * Math.sin(q.getX(i) * 6.1 + q.getY(i) * 4.3) * Math.cos(q.getZ(i) * 5.7 + x); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k * 0.82, q.getZ(i) * k); }
    addGeo('foliage', g.translate(x, y, z), { d: true, tint: [0.15, 0.23, 0.16] });
  }
  const FV = frame(-22.2, 0, 38, '-z'); vending(FV, 0.9, 2); vending(FV, 2.05, 0);
  // a cafe's board over the alley mouth
  signQuad(SIGN.board[7], V(-SW + 0.1, 3.0, 33.25), V(0, 0, -2.7), V(0, 0.675, 0), 1.4); prop('black', -SW + 0.04, -SW + 0.09, 2.96, 3.72, 30.5, 33.3, { d: true }); lamp(-SW + 1.2, 3.2, 31.9, '#ffb02e', 1.4, 6);
}

function buildDrinkingAlley() {                         // east side: a dead-end lane of bars the width of two umbrellas
  block(SW + 14, 33, -52, -40, 20, 'resi'); block(SW + 14, 33, -37.4, -26, 17, 'resi'); block(31.5, 41, -47, -31, 27, 'office');
  const FN = frame(SW, 0, -40, '+z'), FS = frame(31.5, 0, -37.4, '-z'), MW = 2.7, MH = 3.375;
  const sets = [['izakaya.door', 'bar.glass', 'norenBlue', 'wallPosters', 'izakaya.glass', 'stairDown', 'ramen.door', 'bar.glass', 'wallVent', 'izakaya.door'],
    ['bar.glass', 'norenRed', 'shutterC', 'izakaya.glass', 'bar.glass', 'izakaya.door', 'wallPosters', 'norenBlue', 'izakaya.glass', 'stairDown']];
  [FN, FS].forEach((F, s) => sets[s].forEach((name, i) => {
    const [a, b] = name.split('.'), r = b ? SHOP[a][b] : SHOP.special[a], u = 0.2 + i * MW, lit = !/wall|shutter/.test(name);
    F.quad('shops', u, u + MW, 0, MH, 0.03, { uv: [r.u0, r.v0, r.u1, r.v1], su: 2, sv: 2 });
    if (lit) { F.lamp(u + MW / 2, 1.6, 1.0, a === 'bar' || a === 'stairDown' ? '#b88cff' : '#ffc27a', 1.5, 6.5);
      if ((i + s) % 2) F.sign(nextMark(), u + MW / 2, 3.95, 0.78, 0.78, 0.1, { halo: 0.12, light: 0.7 });
      else for (let k = 0; k < 3; k++) { const p = F.pt(u + 0.6 + k * 0.75, 3.75, 0.32); lantern(p.x, p.y, p.z, k === 1 ? 'fest' : 'red', 0.9); } }
    if (chance(0.35)) acUnit(F, u + rr(0.6, 2), rr(4.6, 6));
  }));
  for (let x = SW + 0.6, i = 0; x < 30; x += 2.4, i++) {          // a zigzag of bare bulbs overhead
    const a = V(x, 4.5, i % 2 ? -37.45 : -39.95), b = V(x + 2.4, 4.5, i % 2 ? -39.95 : -37.45);
    cable(a, b, 0.35, 0.012);
    for (let k = 1; k < 5; k++) { const t = k / 5, p = a.clone().lerp(b, t); p.y -= 0.35 * 4 * t * (1 - t) + 0.07; tube('warm', p.x - 0.045, p.x + 0.045, p.y - 0.05, p.y + 0.05, p.z - 0.045, p.z + 0.045, 2.0, { d: true }); }
    if (i % 2 === 0) lamp(x + 1.2, 4.1, -38.7, '#ffd9a0', 1.1, 6);
  }
  for (const [x, z, n] of [[9.5, -39.7, 3], [17.2, -37.75, 2], [24.6, -39.7, 2]]) for (let k = 0; k < n; k++) prop('white', x - 0.23, x + 0.23, k * 0.31, k * 0.31 + 0.29, z - 0.17, z + 0.17, { d: true, tint: pick([[0.62, 0.48, 0.1], [0.55, 0.14, 0.1], [0.12, 0.22, 0.5]]) });
  const FE = frame(31.5, 0, -40, '-x'); vending(FE, 0.72, 2); vending(FE, 1.86, 1);
  // the lane's own sign over its mouth
  const e = SIGN.blade[1]; signQuad(e, V(SW - 0.12, 3.0, -39.95), V(0, 0, 0.62), V(0, 2.5, 0), 1.7); signQuad(SIGN.blade[5], V(SW - 0.12, 3.0, -38.05), V(0, 0, 0.62), V(0, 2.5, 0), 1.7);
  lamp(SW - 1.2, 4, -38.7, '#ffb02e', 2.2, 8);
}

function buildCatwalk() {                               // west side, z 44..70: steel stairs up to a walkway over the pavement
  stairs('metal', { x0: -SW, x1: -3.3, z0: 44.6, z1: 52, yLow: 0, yHigh: 4.4, axis: 'z', up: 1, n: 22, open: true });
  beam('metal', V(-3.3, 0.05, 44.6), V(-3.3, 4.45, 52), 0.12); beam('metal', V(-3.3, 1.05, 44.6), V(-3.3, 5.45, 52), 0.05, { d: true });
  for (let k = 0; k <= 5; k++) { const t = k / 5, z = lerp(44.6, 52, t), y = lerp(0, 4.4, t); prop('metal', -3.325, -3.275, y, y + 1.05, z - 0.025, z + 0.025, { d: true }); }
  collideBox(-3.34, -3.2, 44.4, 52.05, 0, 5.6);
  prop('corr', -SW, -3.3, 0, 4.28, 51.9, 52.0); collideBox(-SW, -3.3, 51.9, 52.0, 0, 3.9);          // nobody walks in under the stairs
  box('metal', -SW, -2.7, 4.28, 4.4, 52, 70, { faces: 'tbes', seg: 1.5, tint: [1.2, 1.2, 1.3] });
  floorRect(-SW, -2.7, 52, 70, 4.4);
  for (const z of [52.1, 58, 64, 69.9]) { cyl('metal', -2.78, 0, 4.28, z, 0.07, { seg: 6 }); collideCircle(-2.78, z, 0.1, 0, 4.2); beam('metal', V(-2.78, 3.6, z), V(-SW, 4.2, z), 0.05, { d: true }); }
  railing(-2.74, 52, -2.74, 70, 4.4); railing(-SW, 69.96, -2.74, 69.96, 4.4); railing(-3.3, 52.04, -2.74, 52.04, 4.4);
  const F = frame(-SW, 4.4, 70, '+x');                                                                  // doors and light at walkway level
  for (const [u, k] of [[3, 'bar'], [9, 'game'], [15, 'capsule']]) { const r = SHOP[k].door; F.quad('shops', u, u + 2.6, 0, 3.25, 0.03, { uv: [r.u0, r.v0, r.u1, r.v1], su: 2, sv: 2 }); F.lamp(u + 1.3, 1.6, 1.0, TRADES[k].light, 1.7, 7); }
  F.sign(SIGN.board[2], 4.3, 3.7, 2.6, 0.65, 0.1); F.sign(SIGN.board[17], 10.3, 3.7, 2.6, 0.65, 0.1); F.sign(SIGN.board[6], 16.3, 3.7, 2.6, 0.65, 0.1);
  vending(F, 7.4, 0);
  tube('cyan', -SW + 0.02, -SW + 0.07, 4.34, 4.39, 52, 70, 1.6, { d: true });
  rainCovers.push([-SW, 52, -2.7, 70, 4.28]);
  // the building's pavement-level signs, set by hand since the walkway hides most of its front
  const G = frame(-SW, 0, 70, '+x'); G.blade(SIGN.blade[8], 25.6, 9.5, 6); G.blade(SIGN.blade[28], 13, 10.5, 5); G.sign(SIGN.board[3], 24.7, 3.25, 2.2, 0.55, 0.14);
}

function buildPlaza() {                                 // the street ends in a small square under a very large screen
  building(frame(18, 0, 100, '-z'), 36, 16, 12, { kind: 'glassWall', trade: 'conbini', blades: 0, noRoofSign: true, noBoard: true, plain: true });
  building(frame(-14, 0, 100, '+x'), 16, 14, 8, { kind: 'office' }); building(frame(14, 0, 84, '-x'), 16, 14, 9, { kind: 'zakkyoB' });
  prop('black', -12.3, 12.3, 7.9, 19.6, 99.7, 99.98);                                                    // the screen's frame; the picture is drawn by the effects code
  lamp(0, 12, 95, '#c060ff', 9, 28); lamp(-8, 9, 96, '#3f6dff', 5, 20); lamp(8, 9, 96, '#ff2e88', 5, 20); lamp(0, 5, 92, '#9a7cff', 4, 16);
  // way down to the trains
  prop('concrete', 7, 7.2, 0, 1.1, 90, 96); prop('concrete', 10.8, 11, 0, 1.1, 90, 96); prop('concrete', 7, 11, 0, 1.1, 95.8, 96);
  signQuad(SIGN.solid.white, V(7.2, 0.03, 95.8), V(3.6, 0, 0), V(0, 0, -5.6), 0.55);
  for (const x of [7.1, 10.9]) prop('metal', x - 0.06, x + 0.06, 0, 3.1, 89.94, 90.06);
  prop('metal', 7, 11, 3.05, 3.15, 89.94, 90.06);
  signQuad(SIGN.special.subway, V(10.8, 2.3, 89.92), V(-3.6, 0, 0), V(0, 0.75, 0), 1.6); signQuad(SIGN.special.subway, V(7.2, 2.3, 90.08), V(3.6, 0, 0), V(0, 0.75, 0), 1.6);
  lamp(9, 1.4, 92, '#bfffe6', 3.2, 9); lamp(9, 2.6, 88.6, '#27d6a0', 1.8, 8);
  collideBox(6.9, 11.1, 89.8, 96.1);
  const FW = frame(-14, 0, 100, '+x'); vending(FW, 12.4, 0); vending(FW, 13.6, 1); vending(FW, 14.8, 2);
  for (const x of [-6, -1.5]) { prop('wood', x, x + 2.2, 0.42, 0.5, 92, 92.55, { tint: [1.2, 1.0, 0.8] }); prop('metal', x + 0.1, x + 0.2, 0, 0.42, 92.05, 92.5); prop('metal', x + 2.0, x + 2.1, 0, 0.42, 92.05, 92.5); collideBox(x, x + 2.2, 92, 92.55, 0, 0.6); }
}

function buildStreetDetail() {
  // poles down the east side, strung together, with a light on every other one
  const pz = [-80, -58, -34, -14, 14.5, 38, 60, 81];
  pz.forEach((z, i) => { utilityPole(SW - 0.4, z, i % 2 ? 0 : -1);
    if (i) { const z0 = pz[i - 1]; for (const dx of [-0.9, -0.3, 0.3, 0.9]) cable(V(SW - 0.4 + dx, 8.62, z0), V(SW - 0.4 + dx, 8.62, z), rr(0.5, 0.9)); for (const dx of [-0.7, 0.7]) cable(V(SW - 0.4 + dx, 7.82, z0), V(SW - 0.4 + dx, 7.82, z), rr(0.6, 1.1), 0.03); }
    for (let k = 0; k < 2; k++) cable(V(SW - 0.4, 7.4 - k * 0.5, z), V(-SW + 0.05, rr(5, 9), z + rr(-7, 7)), rr(0.3, 0.8), 0.014); });
  // strings of lanterns across the street
  for (const z of [-70, -47, 41, 76]) {
    cable(V(-SW, 5.9, z), V(SW, 5.9, z), 0.5, 0.012);
    for (let k = 1; k < 8; k++) { const t = k / 8; lantern(lerp(-SW, SW, t), 5.9 - 0.5 * 4 * t * (1 - t) - 0.26, z, k % 2 ? 'red' : 'fest'); }
  }
  // painted edge lines, worn; manholes that breathe steam
  for (const [a, b] of [[-84, -AV - 0.4], [AV + 0.4, 84]]) for (let z = a; z < b - 1; z += 5) for (const x of [-3.75, 3.6]) quad('paint', V(x, 0.015, z + 4.2), V(0.15, 0, 0), V(0, 0, -4.2), { su: 1, sv: 2, d: true });
  for (const [x, z] of [[1.2, -62], [-1.4, -31], [0.8, 27], [-1.0, 66], [9, 2.2]]) { addGeo('metal', new THREE.CircleGeometry(0.42, 14).rotateX(-PI / 2).translate(x, 0.014, z), { d: true, tint: [0.7, 0.7, 0.72] }); steamSpots.push([x, 0.1, z, 1.5]); }
  // rubbish put out for the morning
  for (const [x, z] of [[4.0, -57.2], [-4.1, -44], [4.1, 39.2], [-4.0, 21.5], [4.0, 61.3]]) for (let k = 0; k < 3; k++) addGeo('black', new THREE.IcosahedronGeometry(rr(0.24, 0.36), 1).scale(1, 0.75, 1).translate(x + rr(-0.25, 0.25), 0.2, z + k * 0.45), { d: true, tint: [1.6, 1.7, 2.0] });
}
