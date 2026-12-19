
// ===========================================================================
// Kit: walls cut into small quads (so baked light has vertices to live on), signs
// with their halos and lamps, and the street furniture that repeats.
// ===========================================================================

const SEG = 2.2;                                           // longest edge of a wall quad, in metres
const UP = V(0, 1, 0);

// A flat grid from p0 along eu and ev. UVs are in metres (plus an offset and scale), or an explicit rectangle.
function quad(mat, p0, eu, ev, o = {}) {
  const lu = eu.length(), lv = ev.length(), s = o.seg || SEG;
  const su = o.su || clamp(Math.ceil(lu / s), 1, 48), sv = o.sv || clamp(Math.ceil(lv / s), 1, 48);
  const n = new THREE.Vector3().crossVectors(eu, ev).normalize(), nv = (su + 1) * (sv + 1);
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [];
  const r = o.uv, us = o.us || 1, vs = o.vs || 1, uo = o.uo || 0, vo = o.vo || 0;
  for (let j = 0, k = 0; j <= sv; j++) for (let i = 0; i <= su; i++, k++) {
    const a = i / su, b = j / sv;
    pos[k * 3] = p0.x + eu.x * a + ev.x * b; pos[k * 3 + 1] = p0.y + eu.y * a + ev.y * b; pos[k * 3 + 2] = p0.z + eu.z * a + ev.z * b;
    nor[k * 3] = n.x; nor[k * 3 + 1] = n.y; nor[k * 3 + 2] = n.z;
    if (r) { uv[k * 2] = lerp(r[0], r[2], a); uv[k * 2 + 1] = lerp(r[1], r[3], b); } else { uv[k * 2] = uo + lu * a * us; uv[k * 2 + 1] = vo + lv * b * vs; }
  }
  for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) { const q = j * (su + 1) + i; idx.push(q, q + 1, q + su + 2, q, q + su + 2, q + su + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  addGeo(mat, g, { d: o.d, tint: o.tint, rawUV: !!r });
}
const uvOf = (e) => [e.u0, e.v0, e.u1, e.v1];

// Box of subdivided walls. o.faces picks sides: n(-z) s(+z) e(+x) w(-x) t(op) b(ottom).
function box(mat, x0, x1, y0, y1, z0, z1, o = {}) {
  const f = o.faces || 'nsewt', dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, q = (p, a, b, uo, vo) => quad(mat, p, a, b, Object.assign({ uo, vo }, o));
  if (f.includes('s')) q(V(x0, y0, z1), V(dx, 0, 0), V(0, dy, 0), x0, y0);
  if (f.includes('n')) q(V(x1, y0, z0), V(-dx, 0, 0), V(0, dy, 0), -x1, y0);
  if (f.includes('e')) q(V(x1, y0, z1), V(0, 0, -dz), V(0, dy, 0), -z1, y0);
  if (f.includes('w')) q(V(x0, y0, z0), V(0, 0, dz), V(0, dy, 0), z0, y0);
  if (f.includes('t')) q(V(x0, y1, z1), V(dx, 0, 0), V(0, 0, -dz), x0, -z1);
  if (f.includes('b')) q(V(x0, y0, z0), V(dx, 0, 0), V(0, 0, dz), x0, z0);
  if (o.solid) collideBox(x0, x1, z0, z1, y0, y1);
}
// Small object: a plain box with one quad a side.
function prop(mat, x0, x1, y0, y1, z0, z1, o = {}) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  addGeo(mat, g, o); if (o.solid) collideBox(x0, x1, z0, z1, y0, y1);
}
function cyl(mat, x, y0, y1, z, r, o = {}) {
  const g = new THREE.CylinderGeometry(o.r1 === undefined ? r : o.r1, r, y1 - y0, o.seg || 8); g.translate(x, (y0 + y1) / 2, z);
  addGeo(mat, g, o); if (o.solid) collideCircle(x, z, r + 0.05, y0, y1);
}

// --- light-emitting pieces ------------------------------------------------------------
function signGeo(e, p0, eu, ev, gain = 1.6, flick = 0, phase) {       // phase: where in its flicker the sign starts, drawn from the seeded stream unless given
  const g = new THREE.BufferGeometry(), P = [p0, p0.clone().add(eu), p0.clone().add(eu).add(ev), p0.clone().add(ev)];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([e.u0, e.v0, e.u1, e.v0, e.u1, e.v1, e.u0, e.v1], 2));
  const ph = phase === undefined ? rand() : phase; g.setAttribute('aFx', new THREE.Float32BufferAttribute([gain, ph, flick, gain, ph, flick, gain, ph, flick, gain, ph, flick], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); return g;
}
const signQuad = (e, p0, eu, ev, gain, flick, o) => addGeo('sign', signGeo(e, p0, eu, ev, gain, flick, o ? o.phase : undefined), o);
function haloQuad(c, eu, ev, color, k = 0.2, o) {          // soft additive glow centred on c, spanning eu by ev
  const g = new THREE.BufferGeometry(), a = c.clone().addScaledVector(eu, -0.5).addScaledVector(ev, -0.5), P = [a, a.clone().add(eu), a.clone().add(eu).add(ev), a.clone().add(ev)];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  const col = []; for (let i = 0; i < 4; i++) col.push(color.r * k, color.g * k, color.b * k);
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); addGeo('halo', g, o);
}
function lantern(x, y, z, kind = 'red', s = 1) {
  const e = SIGN.lantern[kind], g = new THREE.SphereGeometry(0.17 * s, 8, 6); g.scale(1, 1.28, 1); g.translate(x, y, z);
  const uv = g.attributes.uv, n = uv.count, fx = new Float32Array(n * 3), ph = rand();
  for (let i = 0; i < n; i++) { uv.setXY(i, lerp(e.u0, e.u1, uv.getX(i)), lerp(e.v0, e.v1, uv.getY(i))); fx[i * 3] = 1.55; fx[i * 3 + 1] = ph; }
  g.setAttribute('aFx', new THREE.BufferAttribute(fx, 3)); addGeo('sign', g, { d: true });
  haloQuad(V(x, y, z), V(0.95 * s, 0, 0), V(0, 0.95 * s, 0), e.col, 0.3, { d: true }); haloQuad(V(x, y, z), V(0, 0, 0.95 * s), V(0, 0.95 * s, 0), e.col, 0.3, { d: true });
  lamp(x, y - 0.1, z, e.col, 0.55, 5.5);
}
// A bar of plain light: fluorescent tubes, LED strips, lamp heads.
function tube(kind, x0, x1, y0, y1, z0, z1, gain = 1.8, o) {
  const e = SIGN.solid[kind], g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const uv = g.attributes.uv, n = uv.count, fx = new Float32Array(n * 3), ph = rand();
  for (let i = 0; i < n; i++) { uv.setXY(i, (e.u0 + e.u1) / 2, (e.v0 + e.v1) / 2); fx[i * 3] = gain; fx[i * 3 + 1] = ph; fx[i * 3 + 2] = o && o.flick ? 1 : 0; }
  g.setAttribute('aFx', new THREE.BufferAttribute(fx, 3)); addGeo('sign', g, o);
  return e;
}

// --- facades -------------------------------------------------------------------------
// A frame is a facade's own coordinates: u runs left to right as seen from outside,
// v is height, n is distance out from the wall.
const FACE_ANG = { '+z': 0, '-z': PI, '+x': PI / 2, '-x': -PI / 2 };
const bladeLog = [];                                       // where every vertical sign hangs: {x, z, y0, y1}
function frame(x, y, z, face) {
  const ang = FACE_ANG[face], c = Math.round(Math.cos(ang)), s = Math.round(Math.sin(ang));
  const F = { face, U: V(c, 0, -s), N: V(s, 0, c) };
  F.pt = (u, v, n = 0) => V(x + u * c + n * s, y + v, z - u * s + n * c);
  F.quad = (mat, u0, u1, v0, v1, n, o) => quad(mat, F.pt(u0, v0, n), F.U.clone().multiplyScalar(u1 - u0), V(0, v1 - v0, 0), o);
  F.box = (mat, u0, u1, v0, v1, n0, n1, o) => {
    const a = F.pt(u0, v0, n0), b = F.pt(u1, v1, n1);
    prop(mat, Math.min(a.x, b.x), Math.max(a.x, b.x), a.y, b.y, Math.min(a.z, b.z), Math.max(a.z, b.z), o);
  };
  F.lamp = (u, v, n, color, power, reach) => { const p = F.pt(u, v, n); lamp(p.x, p.y, p.z, color, power, reach); };
  // Sign flat against the wall, with backing box, halo and the light it throws.
  F.sign = (e, uc, vc, w, h, n = 0.14, o = {}) => {
    signQuad(e, F.pt(uc - w / 2, vc - h / 2, n), F.U.clone().multiplyScalar(w), V(0, h, 0), o.gain || e.gain || 1.7, o.flick || 0, o);
    if (!o.bare) F.box('black', uc - w / 2 - 0.05, uc + w / 2 + 0.05, vc - h / 2 - 0.05, vc + h / 2 + 0.05, 0, n - 0.01, { d: true });
    const m = 0.5 + Math.min(w, h) * 0.45;
    haloQuad(F.pt(uc, vc, n + 0.05), F.U.clone().multiplyScalar(w + m * 2), V(0, h + m * 2, 0), e.col, o.halo || 0.16);
    F.lamp(uc, vc, n + 0.9, e.col, e.power * clamp(w * h * 0.6, 0.7, 5) * (o.light || 1), 6 + Math.sqrt(w * h) * 2.4);
  };
  // Vertical sign standing out from the wall, readable from both directions along the street.
  F.blade = (e, u, v0, h, o = {}) => {
    const w = h * e.asp, n0 = 0.3, t = 0.2, g = o.gain || e.gain || 1.7, fl = o.flick || 0;
    { const q = F.pt(u, v0, n0); bladeLog.push({ x: q.x, z: q.z, y0: v0 + y, y1: v0 + y + h }); }
    signQuad(e, F.pt(u + t / 2, v0, n0 + w), F.N.clone().multiplyScalar(-w), V(0, h, 0), g, fl);
    signQuad(e, F.pt(u - t / 2, v0, n0), F.N.clone().multiplyScalar(w), V(0, h, 0), g, fl);
    F.box('black', u - t / 2 + 0.012, u + t / 2 - 0.012, v0 - 0.05, v0 + h + 0.05, n0 - 0.04, n0 + w + 0.04);
    F.box('black', u - 0.03, u + 0.03, v0 + h * 0.2, v0 + h * 0.2 + 0.06, 0, n0, { d: true }); F.box('black', u - 0.03, u + 0.03, v0 + h * 0.8, v0 + h * 0.8 + 0.06, 0, n0, { d: true });
    const m = 0.5 + h * 0.16;
    for (const sgn of [1, -1]) {
      haloQuad(F.pt(u + sgn * (t / 2 + 0.05), v0 + h / 2, n0 + w / 2), F.N.clone().multiplyScalar(w + m * 2), V(0, h + m * 2, 0), e.col, 0.15);
      const k = Math.max(1, Math.round(h / 2.6));
      for (let i = 0; i < k; i++) F.lamp(u + sgn * 0.8, v0 + h * (i + 0.5) / k, n0 + w / 2, e.col, e.power * 1.5, 9.5);
    }
  };
  return F;
}

// --- street furniture -------------------------------------------------------------------
function cable(a, b, sag = 0.6, r = 0.022) {
  const pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); }
  addGeo('black', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, r, 3, false), { d: true });
}
function vending(F, u, kind = 0) {                         // stands against a wall, facing out
  const e = SIGN.vend[kind % SIGN.vend.length], w = 1.0, h = 1.86, d = 0.72;
  F.box(['white', 'red', 'black'][kind % 3], u - w / 2, u + w / 2, 0, h, 0.02, d);
  signQuad(e, F.pt(u - w / 2 + 0.04, 0.05, d + 0.012), F.U.clone().multiplyScalar(w - 0.08), V(0, h - 0.1, 0), 1.35);
  haloQuad(F.pt(u, h * 0.55, d + 0.06), F.U.clone().multiplyScalar(2.6), V(0, 3.0, 0), e.col, 0.1);
  F.lamp(u, 1.1, d + 1.0, e.col, 2.6, 7.5);
  const a = F.pt(u - w / 2, 0, 0), b = F.pt(u + w / 2, h, d); collideBox(Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z), a.y, b.y);
}
function acUnit(F, u, v) {
  F.box('white', u - 0.4, u + 0.4, v, v + 0.56, 0.04, 0.36, { d: true, tint: [0.7, 0.7, 0.68] });
  F.box('black', u - 0.3, u + 0.12, v + 0.08, v + 0.48, 0.36, 0.37, { d: true });
}
function standSign(x, z, e, yaw = 0) {                     // small lit box on the pavement
  const hw = 0.36, c = Math.cos(yaw), s = Math.sin(yaw), U = V(c, 0, -s), N = V(s, 0, c);
  prop('black', x - 0.4, x + 0.4, 0.34, 1.16, z - 0.4, z + 0.4, { d: true }); prop('black', x - 0.05, x + 0.05, 0, 0.34, z - 0.05, z + 0.05, { d: true });
  for (const sg of [1, -1]) signQuad(e, V(x, 0.39, z).addScaledVector(U, -hw * sg).addScaledVector(N, 0.405 * sg), U.clone().multiplyScalar(hw * 2 * sg), V(0, 0.72, 0), Math.min(1.5, e.gain || 1.5));
  lamp(x + N.x * 0.9, 0.8, z + N.z * 0.9, e.col, 1.1, 5.5); lamp(x - N.x * 0.9, 0.8, z - N.z * 0.9, e.col, 1.1, 5.5);
  collideCircle(x, z, 0.45, 0, 1.4);
}
// Square-section member between two points: stair rails, braces, shrine timbers.
function beam(mat, a, b, t = 0.06, o) {
  const d = b.clone().sub(a), len = d.length(), g = new THREE.BoxGeometry(t, t, len);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  addGeo(mat, g, o);
}
function utilityPole(x, z, lampSide = 0) {
  cyl('concrete', x, 0, 9.4, z, 0.15, { r1: 0.11, seg: 7, solid: true });
  prop('metal', x - 1.0, x + 1.0, 8.5, 8.6, z - 0.05, z + 0.05, { d: true }); prop('metal', x - 0.8, x + 0.8, 7.7, 7.8, z - 0.05, z + 0.05, { d: true });
  cyl('metal', x + 0.42, 6.4, 7.3, z, 0.26, { seg: 8, d: true, tint: [1.4, 1.4, 1.45] }); prop('metal', x + 0.1, x + 0.42, 6.9, 7.0, z - 0.04, z + 0.04, { d: true });
  if (lampSide) {                                           // street light on an arm over the roadway
    const ax = x + lampSide * 1.5; prop('metal', Math.min(x, ax), Math.max(x, ax), 6.0, 6.08, z - 0.04, z + 0.04, { d: true });
    const e = tube('sodium', ax - 0.28, ax + 0.28, 5.86, 5.94, z - 0.14, z + 0.14, 2.6);
    lamp(ax, 5.6, z, e.col, 5.5, 13); haloQuad(V(ax, 5.8, z), V(2.4, 0, 0), V(0, 2.4, 0), e.col, 0.22); haloQuad(V(ax, 5.8, z), V(0, 0, 2.4), V(0, 2.4, 0), e.col, 0.22);
  }
}
function railing(x0, z0, x1, z1, y, h = 1.05) {             // steel handrail; axis-aligned in plan
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.3));
  const bar = (a, b, w) => alongX ? prop('metal', Math.min(x0, x1), Math.max(x0, x1), y + a, y + b, z0 - w, z0 + w, { d: true }) : prop('metal', x0 - w, x0 + w, y + a, y + b, Math.min(z0, z1), Math.max(z0, z1), { d: true });
  bar(h - 0.05, h, 0.03); bar(h * 0.5 - 0.02, h * 0.5 + 0.02, 0.02); bar(0.08, 0.12, 0.02);
  for (let i = 0; i <= n; i++) { const t = i / n, px = lerp(x0, x1, t), pz = lerp(z0, z1, t); prop('metal', px - 0.025, px + 0.025, y, y + h, pz - 0.025, pz + 0.025, { d: true }); }
  const p = 0.12; collideBox(Math.min(x0, x1) - (alongX ? 0 : p), Math.max(x0, x1) + (alongX ? 0 : p), Math.min(z0, z1) - (alongX ? p : 0), Math.max(z0, z1) + (alongX ? p : 0), y, y + h + 0.2);
}
// Flight of steps with the ramp the walker follows. o: {x0,x1,z0,z1,yLow,yHigh,axis,up,n}
function stairs(mat, o) {
  const n = o.n, rise = (o.yHigh - o.yLow) / n, ax = o.axis === 'x', a0 = ax ? o.x0 : o.z0, a1 = ax ? o.x1 : o.z1, tread = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const lo = o.up > 0 ? a0 + i * tread : a1 - (i + 1) * tread, top = o.yLow + (i + 1) * rise, bot = o.open ? top - 0.07 : o.yLow;
    if (ax) prop(mat, lo, lo + tread, bot, top, o.z0, o.z1); else prop(mat, o.x0, o.x1, bot, top, lo, lo + tread);
  }
  floors.push({ x0: o.x0, x1: o.x1, z0: o.z0, z1: o.z1, y: (x, z) => { const t = clamp(((ax ? x : z) - a0) / (a1 - a0), 0, 1); return lerp(o.yLow, o.yHigh, o.up > 0 ? t : 1 - t); } });
}

// --- parts for the newer layers of the city ------------------------------------------------------
const _qa = new THREE.Quaternion();
function pipe(mat, a, b, r, o = {}) {                      // round member between two points, open at the ends
  const d = b.clone().sub(a), len = d.length(), g = new THREE.CylinderGeometry(r, r, len, o.seg || 7, o.cuts || Math.max(1, Math.round(len / 3)), true);
  g.applyQuaternion(_qa.setFromUnitVectors(UP, d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  addGeo(mat, g, o);
}
function slab(mat, a, b, w, h, o = {}) {                   // level box girder from a to b: w across, h deep
  const d = b.clone().sub(a), len = d.length(), z = d.clone().normalize(), x = new THREE.Vector3().crossVectors(UP, z).normalize();
  const g = new THREE.BoxGeometry(w, h, len, 1, 1, o.cuts || Math.max(1, Math.round(len / 6)));
  g.applyMatrix4(new THREE.Matrix4().makeBasis(x, UP, z).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2));
  addGeo(mat, g, o);
}
function tubeAB(kind, a, b, t = 0.06, gain = 1.8, o) {     // a bar of plain light between two points
  const e = SIGN.solid[kind], d = b.clone().sub(a), len = d.length(), g = new THREE.BoxGeometry(t, t, len);
  g.applyQuaternion(_qa.setFromUnitVectors(V(0, 0, 1), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  const uv = g.attributes.uv, n = uv.count, fx = new Float32Array(n * 3), ph = rand();
  for (let i = 0; i < n; i++) { uv.setXY(i, (e.u0 + e.u1) / 2, (e.v0 + e.v1) / 2); fx[i * 3] = gain; fx[i * 3 + 1] = ph; fx[i * 3 + 2] = o && o.flick ? 1 : 0; }
  g.setAttribute('aFx', new THREE.BufferAttribute(fx, 3)); addGeo(o && o.far ? 'signFar' : 'sign', g, o);
  return e;
}
const led = (p, kind = 'red', flick = 0, s = 0.03) => tube(kind, p.x - s, p.x + s, p.y - s, p.y + s, p.z - s, p.z + s, 2.6, { flick, d: true });      // a status light
// A scrolling LED board on the rectangle p0, eu, ev. o: {color, speed, gain, start}
function ticker(p0, eu, ev, o = {}) {
  const g = new THREE.BufferGeometry(), P = [p0, p0.clone().add(eu), p0.clone().add(eu).add(ev), p0.clone().add(ev)], c = new THREE.Color(o.color || INK.amb);
  const span = eu.length() / ev.length() / 32, t = [span, o.speed === undefined ? 0.05 : o.speed, o.start === undefined ? rand() : o.start, o.gain || 2.2];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setAttribute('aT', new THREE.Float32BufferAttribute([...t, ...t, ...t, ...t], 4)); g.setAttribute('color', new THREE.Float32BufferAttribute([c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); addGeo('ticker', g, o);
}
// A hologram: atlas entry e projected on the rectangle p0, eu, ev. o: {gain, tint, glitch, spin, both, mat}
function hologram(e, p0, eu, ev, o = {}) {
  const c = new THREE.Color(o.tint || 0xffffff), ctr = p0.clone().addScaledVector(eu, 0.5).addScaledVector(ev, 0.5), fx = [o.gain || e.gain || 1.4, rand(), o.glitch === undefined ? 1 : o.glitch, o.spin || 0];
  const one = (q0, u) => { const g = new THREE.BufferGeometry(), P = [q0, q0.clone().add(u), q0.clone().add(u).add(ev), q0.clone().add(ev)];
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((p) => [p.x, p.y, p.z]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([e.u0, e.v0, e.u1, e.v0, e.u1, e.v1, e.u0, e.v1], 2));
    const rect = [], f = [], cc = [], col = []; for (let i = 0; i < 4; i++) { rect.push(e.u0, e.v0, e.u1, e.v1); f.push(...fx); cc.push(ctr.x, ctr.y, ctr.z); col.push(c.r, c.g, c.b); }
    g.setAttribute('aRect', new THREE.Float32BufferAttribute(rect, 4)); g.setAttribute('aFx2', new THREE.Float32BufferAttribute(f, 4));
    g.setAttribute('aC', new THREE.Float32BufferAttribute(cc, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex([0, 1, 2, 0, 2, 3]); addGeo('holo', g, o); };
  one(p0, eu); if (o.both) one(p0.clone().add(eu), eu.clone().negate());
}
// A strip of running lights from a to b, w wide, facing the direction `face`. o: {color, count, speed, len, gain, far}
function runner(a, b, w, face, o = {}) {
  const d = b.clone().sub(a), side = new THREE.Vector3().crossVectors(face, d).normalize().multiplyScalar(w / 2), c = new THREE.Color(o.color || INK.cyan);
  const g = new THREE.BufferGeometry(), P = [a.clone().sub(side), b.clone().sub(side), b.clone().add(side), a.clone().add(side)], t = [o.count || 6, o.speed || 0.2, o.len || 0.2, o.gain || 2];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((p) => [p.x, p.y, p.z]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setAttribute('aT', new THREE.Float32BufferAttribute([...t, ...t, ...t, ...t], 4)); g.setAttribute('color', new THREE.Float32BufferAttribute([c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); addGeo(o.far ? 'runnerFar' : 'runner', g, o);
}
// A searchlight: two crossed sheets of light rising from p, len long, sweeping round. o: {color, speed, lean, w0, w1, gain}
function searchlight(p, len, o = {}) {
  const c = new THREE.Color(o.color || 0xbfd8ff).multiplyScalar(o.gain || 0.5), w0 = o.w0 || 5, w1 = o.w1 || 50, ph = rand() * TAU, a = [ph, o.speed || 0.12, o.lean || 0.7];
  for (const turn of [0, 1]) {
    const g = new THREE.BufferGeometry(), X = turn ? V(0, 0, 1) : V(1, 0, 0), P = [X.clone().multiplyScalar(-w0 / 2), X.clone().multiplyScalar(w0 / 2), X.clone().multiplyScalar(w1 / 2).setY(len), X.clone().multiplyScalar(-w1 / 2).setY(len)].map((q) => q.add(p));
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((q) => [q.x, q.y, q.z]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    const pv = [], aa = [], col = []; for (let i = 0; i < 4; i++) { pv.push(p.x, p.y, p.z); aa.push(...a); col.push(c.r, c.g, c.b); }
    g.setAttribute('aP', new THREE.Float32BufferAttribute(pv, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(aa, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex([0, 1, 2, 0, 2, 3]); addGeo('beam', g);
  }
}
