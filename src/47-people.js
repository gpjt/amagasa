
// ===========================================================================
// People. Dark coats, hoods up. Some carry cloth umbrellas and some a rod that
// throws a dome of hard light instead; a good few look out through a lit visor.
// Some walk the street, some stand where the rain, a fire or a bowl of noodles
// has stopped them. Two instanced meshes of figures (with and without umbrella)
// and one of domes, each figure lit from the same lamps as the walls around it.
// ===========================================================================

const walkers = [], standing = [], sheltering = [];
const VISITOR_MAX = 32;                                    // how many visitors from the network are drawn at once
let drawVisitors = () => 0;                                // set by buildPeople; draws the visitors in the list and says how many
const COATS = [[0.022, 0.022, 0.03], [0.04, 0.032, 0.026], [0.02, 0.03, 0.045], [0.055, 0.055, 0.052], [0.06, 0.014, 0.014], [0.065, 0.058, 0.04], [0.03, 0.03, 0.03]];
const BROLLIES = [[0.34, 0.36, 0.38], [0.34, 0.36, 0.38], [0.025, 0.025, 0.03], [0.025, 0.025, 0.03], [0.34, 0.035, 0.03], [0.4, 0.3, 0.035], [0.04, 0.1, 0.34], [0.035, 0.27, 0.24], [0.4, 0.08, 0.2]];
const HARDLIGHT = ['#2ee6ff', '#ff2e88', '#b06bff', '#3dff8e', '#ffb02e', '#2ee6ff'].map((c) => new THREE.Color(c).toArray());
const VISORS = ['#2ee6ff', '#ff3a2e', '#3dff8e', '#ffb02e'].map((c) => new THREE.Color(c).toArray());

// aPart: 0 coat and hood, 1 face, 2 cloth canopy, 3 legs and shaft, 4 visor, 5 the tip of the shaft
function figureGeometry(umbrella) {                        // stands on y = 0, faces +z
  const parts = [], add = (g, part) => { g.deleteAttribute('uv'); g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(part), 1)); parts.push(g); };
  add(new THREE.CylinderGeometry(0.165, 0.25, 1.14, 9).translate(0, 0.87, 0), 0);                       // coat, knee to shoulder
  add(new THREE.SphereGeometry(0.2, 9, 5).scale(1, 0.42, 0.74).translate(0, 1.43, 0), 0);               // shoulders
  add(new THREE.SphereGeometry(0.118, 9, 7).scale(1, 1.08, 1.05).translate(0, 1.6, -0.005), 0);         // hood up against the rain
  add(new THREE.SphereGeometry(0.085, 8, 6).translate(0, 1.585, 0.055), 1);                            // what shows of a face
  add(new THREE.BoxGeometry(0.15, 0.026, 0.03).translate(0, 1.605, 0.128), 4);                         // a visor, lit or not
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.1, 0.32, 0.13).translate(sx * 0.075, 0.16, 0), 3);
  if (umbrella) {
    const top = new THREE.SphereGeometry(0.76, 14, 3, 0, TAU, 0, 0.92).translate(0.12, 1.36, 0.05), under = top.clone(), idx = under.index.array;       // a shallow dome, rim at head height plus a bit
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 2]; idx[i + 2] = t; }  // the same canopy seen from below
    const n = under.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    add(top, 2); add(under, 2);
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 5).translate(0.12, 1.66, 0.05), 3);              // shaft
    add(new THREE.SphereGeometry(0.035, 6, 4).translate(0.12, 2.13, 0.05), 5);                          // its tip: where a hard-light dome is thrown from
  }
  return mergeGeometries(parts, false);
}

const PEOPLE_VERT = /* glsl */`
  attribute float aPart; attribute vec3 aCoat; attribute vec3 aUmb; attribute vec4 aVis;      // aVis: visor colour, and 1 if the umbrella is hard light
  varying vec3 vCol;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vec3 p = position;
    if (aPart > 1.5 && aPart < 2.5 && aVis.w > 0.5) p = vec3(0.12, 2.1, 0.05);              // no cloth on a hard-light umbrella
    vec3 alb = aPart < 0.5 ? aCoat : (aPart < 1.5 ? vec3(0.09, 0.065, 0.055) : (aPart < 2.5 ? aUmb : vec3(0.02)));
    vec3 light = instanceColor / (1.0 + 0.55 * max(instanceColor.r, max(instanceColor.g, instanceColor.b)));       // people stay darker than the walls behind them
    mat4 mv = modelViewMatrix * instanceMatrix;
    vec4 mvPosition = mv * vec4(p, 1.0);
    vec3 n = normalize(mat3(mv) * normal), v = normalize(-mvPosition.xyz);
    float rim = pow(1.0 - abs(dot(n, v)), 2.5), up = 0.62 + 0.38 * normalize(mat3(instanceMatrix) * normal).y;
    vCol = light * (alb * up + rim * 0.05);                // neon catches the edge of a wet coat
    if (aPart > 3.5 && aPart < 4.5) vCol = max(vCol, aVis.rgb * 2.2);
    if (aPart > 4.5 && aVis.w > 0.5) vCol = aUmb * 2.4;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const PEOPLE_FRAG = /* glsl */`
  varying vec3 vCol;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    gl_FragColor = vec4(vCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
// A dome of hard light: a honeycomb of field lines, brighter at the edge, sparking where the rain lands on it.
const DOME_VERT = /* glsl */`
  varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vCol;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vUv = uv; vCol = instanceColor;
    mat4 mv = modelViewMatrix * instanceMatrix;
    vec4 mvPosition = mv * vec4(position, 1.0);
    vN = mat3(mv) * normal; vV = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const DOME_FRAG = /* glsl */`
  uniform float uTime;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vCol;
  #include <common>
  #include <fog_pars_fragment>
  float hashD(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float comb(vec2 p) { p.x *= 1.1547; p.y += mod(floor(p.x), 2.0) * 0.5; p = abs(fract(p) - 0.5); return abs(max(p.x * 1.5 + p.y, p.y * 2.0) - 1.0); }
  void main() {
    float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
    vec2 g = vec2(vUv.x * 30.0, vUv.y * 7.0);
    float line = smoothstep(0.14, 0.02, comb(g)) * smoothstep(1.0, 0.75, vUv.y);
    float spark = step(0.988, hashD(floor(g * 1.5) + floor(uTime * 14.0) * 7.0));
    float edge = smoothstep(0.1, 0.0, vUv.y);
    vec3 c = vCol * (0.07 + 0.42 * rim + 0.4 * line + 1.6 * spark + 0.9 * edge);
    #ifdef USE_FOG
      c *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth) * smoothstep(0.15, 0.9, vFogDepth);
    #endif
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// Decide who stands where. Runs before the lights are baked, so a lit phone can count as a lamp.
function planPeople() {
  const blockedAt = (x, z, y) => colliders.some((c) => !(c.y1 < y + 0.2 || c.y0 > y + 1.7) && (c.r !== undefined ? Math.hypot(x - c.cx, z - c.cz) < c.r + 0.34 : x > c.x0 - 0.34 && x < c.x1 + 0.34 && z > c.z0 - 0.34 && z < c.z1 + 0.34));
  const who = (list, x, z, yawDeg, o = {}) => {
    const y = o.y || 0, brolly = list !== sheltering;
    if (!o.seat && !o.fixed && blockedAt(x, z, y)) for (const [dx, dz] of [[0, 0.7], [0, -0.7], [0, 1.4], [0, -1.4], [0.5, 0], [-0.5, 0], [0, 2.1], [0, -2.1]]) if (!blockedAt(x + dx, z + dz, y)) { x += dx; z += dz; break; }      // something was put here first: step aside
    const hard = brolly && !o.umb && chance(0.42);
    const f = { x, y, z, yaw: yawDeg * PI / 180, s: rr(0.94, 1.04), tall: rr(0.95, 1.06), coat: pick(COATS), umb: hard ? pick(HARDLIGHT) : (o.umb || pick(BROLLIES)), hard, vis: chance(0.38) ? pick(VISORS) : [0, 0, 0], bob: 0 };
    list.push(f); if (!o.seat) collideCircle(f.x, f.z, 0.3, y, y + 1.9); return f;
  };
  who(standing, -3.3, 90.4, 8); who(standing, -2.3, 91.0, -6, { umb: BROLLIES[4] });                    // watching the big screen
  who(standing, -28.0, 32.0, -90, { umb: BROLLIES[2] });                                                // at the shrine
  who(standing, 14.6, -38.2, 180); who(standing, 22.9, -39.2, 10, { umb: BROLLIES[5] });                // outside the bars
  who(standing, -3.4, 8.3, 180); who(standing, 3.1, -8.4, 0);                                           // waiting at the crossing out of habit
  who(standing, -3.1, 66.2, 62, { y: 4.4, fixed: true });                                               // on the catwalk, watching the street
  const r = who(standing, 3.25, 31.6, -100);                                                            // reading a phone under a sign
  tube('white', r.x - 0.2, r.x - 0.19, 1.2, 1.32, r.z - 0.07, r.z, 1.4, { d: true }); lamp(r.x - 0.1, 1.45, r.z - 0.03, '#cfe4ff', 0.35, 2.2);
  for (const z of [-19.6, -15.7]) who(sheltering, -SW + 0.9, z, -90, { y: -0.36, seat: true });         // at the noodle counter
  who(sheltering, SW + 11.05, 10.9, 90, { fixed: true }); who(sheltering, SW + 4.4, 15.4, 90, { fixed: true }); who(sheltering, SW + 6.95, 12.4, -90, { fixed: true });       // feeding coins to the arcade
  who(sheltering, 13.6, -1.7, -40);                                                                     // keeping dry under the railway
  for (const [list, x, z, yaw, o] of extraPeople) who(list === 'standing' ? standing : sheltering, x, z, yaw, Object.assign({ fixed: true }, o));       // stallholders, and whoever the fire has gathered
  const lanes = [-1.9, 1.7, -1.0, 2.4, -0.3, -1.5, 2.0, -0.6, 1.4, -1.2, 2.2, 1.8];                     // none down the line a visitor starts on
  lanes.forEach((x, i) => {
    let z = -76 + i * 14.6 + rr(-3, 3); if (Math.abs(z - 58) < 7) z += z < 58 ? -8 : 8;                 // and nobody right where the visitor first stands
    const hard = chance(0.42);
    const w = { lane: x, x, y: 0, z, dir: i % 2 ? 1 : -1, speed: rr(1.0, 1.45), v: 0, wait: 0, ph: rand() * 6, s: rr(0.94, 1.04), tall: rr(0.95, 1.06), coat: pick(COATS), umb: hard ? pick(HARDLIGHT) : pick(BROLLIES), hard, vis: chance(0.38) ? pick(VISORS) : [0, 0, 0], bob: 0,
      col: { cx: x, cz: z, r: 0.27, y0: -1, y1: 2 } };
    w.yaw = w.dir > 0 ? 0 : PI; colliders.push(w.col); walkers.push(w);
  });
}

// Build the meshes. Runs after the lights are baked, because each figure reads its light from them.
function buildPeople() {
  const mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), vertexShader: PEOPLE_VERT, fragmentShader: PEOPLE_FRAG, fog: true });
  const domeMat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]), vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, fog: true,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide });
  domeMat.uniforms.uTime = clockU;
  const out = [0, 0, 0], M = new THREE.Matrix4(), R = new THREE.Quaternion(), S = V(1, 1, 1), at = V(0, 0, 0), C = new THREE.Color();
  const withBrolly = standing.concat(walkers), hardOnes = withBrolly.filter((f) => f.hard);
  const domes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.86, 18, 4, 0, TAU, 0, 0.92).translate(0.12, 1.31, 0.05), domeMat, Math.max(1, hardOnes.length));
  domes.count = hardOnes.length; domes.frustumCulled = false; domes.renderOrder = 6; scene.add(domes);
  domes.setColorAt(0, C.setRGB(0, 0, 0)); hardOnes.forEach((f, i) => { f.dome = i; domes.setColorAt(i, C.setRGB(f.umb[0], f.umb[1], f.umb[2])); });
  const place = (f) => {                                   // write one figure's place and the light that falls there
    M.compose(at.set(f.x, f.y + f.bob, f.z), R.setFromAxisAngle(UP, f.yaw), S.set(f.s, f.s * f.tall, f.s)); f.mesh.setMatrixAt(f.i, M);
    if (f.dome !== undefined) domes.setMatrixAt(f.dome, M);
    lightAt(f.x, f.y + 1.2, f.z, 0, 0, 0, out); f.mesh.setColorAt(f.i, C.setRGB(out[0], out[1], out[2]));
  };
  const make = (umbrella, list) => {
    const mesh = new THREE.InstancedMesh(figureGeometry(umbrella), mat, list.length), coat = new Float32Array(list.length * 3), umb = new Float32Array(list.length * 3), vis = new Float32Array(list.length * 4);
    list.forEach((f, i) => { coat.set(f.coat, i * 3); umb.set(f.umb, i * 3); vis.set([f.vis[0], f.vis[1], f.vis[2], f.hard ? 1 : 0], i * 4); f.i = i; f.mesh = mesh; place(f); });
    mesh.geometry.setAttribute('aCoat', new THREE.InstancedBufferAttribute(coat, 3)); mesh.geometry.setAttribute('aUmb', new THREE.InstancedBufferAttribute(umb, 3)); mesh.geometry.setAttribute('aVis', new THREE.InstancedBufferAttribute(vis, 4));
    mesh.frustumCulled = false; scene.add(mesh); return mesh;
  };
  const brollies = make(true, withBrolly); make(false, sheltering);
  // Visitors who arrive over the network: spare figures under hard-light umbrellas of their own colour, none drawn until someone comes.
  // They are not colliders and draw nothing from the seeded random, so the street is laid out the same with or without them.
  const pool = Array.from({ length: VISITOR_MAX }, () => ({ x: 0, y: -99, z: 0, yaw: 0, s: 1, tall: 1, coat: COATS[0], umb: [0, 0, 0], hard: true, vis: [0, 0, 0], bob: 0 }));
  const guests = make(true, pool), guestDomes = new THREE.InstancedMesh(domes.geometry, domeMat, VISITOR_MAX), ga = guests.geometry.attributes;
  guestDomes.frustumCulled = false; guestDomes.renderOrder = 6; guestDomes.setColorAt(0, C.setRGB(0, 0, 0)); scene.add(guestDomes); guests.count = guestDomes.count = 0;
  drawVisitors = (list) => {
    const n = Math.min(list.length, VISITOR_MAX);
    for (let i = 0; i < n; i++) {
      const v = list[i], f = pool[i];
      f.x = v.x; f.y = v.y; f.z = v.z; f.yaw = v.yaw + PI; f.bob = v.bob; f.s = v.s; f.tall = v.tall; place(f);       // a figure faces +z; a visitor's heading is the way their camera looks, which is -z
      guestDomes.setMatrixAt(i, M); guestDomes.setColorAt(i, C.setRGB(v.rgb[0], v.rgb[1], v.rgb[2]));
      ga.aCoat.setXYZ(i, v.coat[0], v.coat[1], v.coat[2]); ga.aUmb.setXYZ(i, v.rgb[0], v.rgb[1], v.rgb[2]); ga.aVis.setXYZW(i, v.rgb[0], v.rgb[1], v.rgb[2], 1);
    }
    guests.count = guestDomes.count = n;
    if (n) { guests.instanceMatrix.needsUpdate = guests.instanceColor.needsUpdate = guestDomes.instanceMatrix.needsUpdate = guestDomes.instanceColor.needsUpdate = ga.aCoat.needsUpdate = ga.aUmb.needsUpdate = ga.aVis.needsUpdate = true; }
    return n;
  };
  animated.push((time, dt) => {
    for (const w of walkers) {
      const dx = P.x - w.x, dz = P.z - w.z, blocked = mode === 'walk' && dx * dx + dz * dz < 2.9 && dz * w.dir > -0.2;     // someone in the way: stop, as one does
      w.v += ((w.wait > 0 || blocked ? 0 : w.speed) - w.v) * Math.min(1, dt * 4);
      if (w.wait > 0) { w.wait -= dt; if (w.wait <= 0) w.dir = -w.dir; }
      w.z += w.dir * w.v * dt; w.ph += w.v * dt * 3.4;
      if (w.wait <= 0 && ((w.dir > 0 && w.z > 91) || (w.dir < 0 && w.z < -81.6))) w.wait = w.dir > 0 ? 4 + (w.ph % 7) : 2 + (w.ph % 3);       // a look at the screen, or at the fence, then back
      const want = w.dir > 0 ? 0 : PI; let d = want - w.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); w.yaw += d * Math.min(1, dt * 2.5);
      w.x = w.lane + Math.sin(w.ph * 0.5) * 0.03; w.bob = Math.abs(Math.sin(w.ph)) * 0.02 * w.v / w.speed;
      w.col.cx = w.x; w.col.cz = w.z; place(w);
    }
    brollies.instanceMatrix.needsUpdate = true; brollies.instanceColor.needsUpdate = true; domes.instanceMatrix.needsUpdate = true;
  });
}
