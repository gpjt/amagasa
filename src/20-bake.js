
// ===========================================================================
// Light. A lamp is a point of coloured light with a reach. Signs, shop windows,
// lanterns and street lights all add lamps as they are built; when the scenery is
// merged, each vertex adds up the lamps near it and keeps the result as its colour.
// ===========================================================================

const lamps = [];
const _lc = new THREE.Color();
function lamp(x, y, z, color, power = 1, reach = 9) {
  _lc.set(color); lamps.push({ x, y, z, r: _lc.r * power, g: _lc.g * power, b: _lc.b * power, reach });
}
const AMBIENT = [0.031, 0.031, 0.056];                      // what the overcast, city-lit sky gives every surface
const CELL = 6; let lampGrid = null;
function buildLampGrid() {
  lampGrid = new Map();
  for (const L of lamps) {
    const x0 = Math.floor((L.x - L.reach) / CELL), x1 = Math.floor((L.x + L.reach) / CELL), z0 = Math.floor((L.z - L.reach) / CELL), z1 = Math.floor((L.z + L.reach) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 4096 + j; let c = lampGrid.get(k); if (!c) lampGrid.set(k, c = []); c.push(L); }
  }
}
function lightAt(px, py, pz, nx, ny, nz, out) {
  const sky = 0.55 + 0.45 * ny, high = 1 + smoothstep(8, 40, py) * 0.5;
  let r = AMBIENT[0] * sky * high, g = AMBIENT[1] * sky * high, b = AMBIENT[2] * sky * high;
  const cell = lampGrid.get(Math.floor(px / CELL) * 4096 + Math.floor(pz / CELL));
  if (cell) for (let i = 0; i < cell.length; i++) {
    const L = cell[i], dx = L.x - px, dy = L.y - py, dz = L.z - pz, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= L.reach * L.reach) continue;
    const d = Math.sqrt(d2) + 1e-3, nl = nx === 0 && ny === 0 && nz === 0 ? 0.55 : (dx * nx + dy * ny + dz * nz) / d;      // no normal given: light from all sides
    if (nl <= 0.02) continue;
    const t = 1 - d / L.reach, a = 0.8 * t * t * (0.25 + 0.75 * nl) / (1 + d2 * 0.07);
    r += L.r * a; g += L.g * a; b += L.b * a;
  }
  out[0] = r; out[1] = g; out[2] = b;
}

// --- materials ----------------------------------------------------------------------
// Surface: texture times baked light; texels with cut alpha glow on their own.
const SURF_VERT = /* glsl */`
  varying vec2 vUv; varying vec3 vLight;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vUv = uv; vLight = color;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const SURF_FRAG = /* glsl */`
  uniform sampler2D map; uniform float uGlow; uniform vec3 uTint;
  varying vec2 vUv; varying vec3 vLight;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    vec4 t = texture2D(map, vUv);
    #ifdef CUTOUT
      if (t.a < 0.5) discard;
      vec3 col = t.rgb * uTint * vLight;
    #else
      float self = 1.0 - smoothstep(0.55, 0.9, t.a);
      vec3 col = mix(t.rgb * uTint * vLight, t.rgb * uGlow, self);
    #endif
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
// Sign: a piece of the light atlas at a given brightness, with an optional flicker.
const SIGN_VERT = /* glsl */`
  attribute vec3 aFx;                                      // gain, flicker phase, flicker depth
  uniform float uTime;
  varying vec2 vUv; varying float vGain;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    float s = sin(uTime * 21.0 + aFx.y * 40.0) * sin(uTime * 6.7 + aFx.y * 13.0) * sin(uTime * 1.3 + aFx.y * 5.0);
    vGain = aFx.x * (1.0 - aFx.z * step(0.42, s) * 0.8);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const SIGN_FRAG = /* glsl */`
  uniform sampler2D map;
  varying vec2 vUv; varying float vGain;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    gl_FragColor = vec4(texture2D(map, vUv).rgb * vGain, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
// Halo: a soft additive glow. Mist only dims it, and it fades out when the eye is almost inside it.
const HALO_VERT = /* glsl */`
  varying vec2 vUv; varying vec3 vCol;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vUv = uv; vCol = color;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const HALO_FRAG = /* glsl */`
  uniform sampler2D map;
  varying vec2 vUv; varying vec3 vCol;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    vec3 c = texture2D(map, vUv).rgb * vCol;
    #ifdef USE_FOG
      c *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth) * smoothstep(0.25, 1.8, vFogDepth);
    #endif
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// Hologram: a piece of the light atlas hung in the air. Scan lines crawl up it, rows tear sideways now and then,
// and every so often the projector drops out for an instant. It can turn about its own centre.
const HOLO_VERT = /* glsl */`
  attribute vec4 aRect; attribute vec4 aFx2; attribute vec3 aC;      // atlas rectangle; gain, phase, glitch, spin; centre
  uniform float uTime;
  varying vec2 vUv; varying vec4 vRect; varying vec4 vFx; varying vec3 vCol; varying vec3 vW;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vUv = uv; vRect = aRect; vFx = aFx2; vCol = color;
    vec3 p = position;
    if (aFx2.w != 0.0) { vec3 q = p - aC; float a = uTime * 0.7 * aFx2.w + aFx2.y * 6.2831, c = cos(a), s = sin(a); p = aC + vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z); }
    p.y += sin(uTime * 0.9 + aFx2.y * 6.2831) * 0.04;
    vW = p;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const HOLO_FRAG = /* glsl */`
  uniform sampler2D map; uniform float uTime;
  varying vec2 vUv; varying vec4 vRect; varying vec4 vFx; varying vec3 vCol; varying vec3 vW;
  #include <common>
  #include <fog_pars_fragment>
  float hashH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 lv = (vUv - vRect.xy) / (vRect.zw - vRect.xy);
    float row = floor(lv.y * 26.0), tick = floor(uTime * 8.0 + vFx.y * 31.0);
    float torn = step(1.0 - 0.035 * vFx.z, hashH(vec2(row, tick)));
    vec2 uv = vUv; uv.x += torn * (hashH(vec2(tick, row)) - 0.5) * 0.3 * (vRect.z - vRect.x);
    uv = clamp(uv, vRect.xy + 0.0008, vRect.zw - 0.0008);
    vec3 c = texture2D(map, uv).rgb;
    float scan = 0.8 + 0.2 * sin(vW.y * 40.0 + (vW.x + vW.z) * 6.0 - uTime * 7.0);
    float fl = 0.88 + 0.12 * sin(uTime * 23.0 + vFx.y * 40.0) * sin(uTime * 3.1 + vFx.y * 9.0);
    float live = mix(0.2, 1.0, step(0.03 * vFx.z, hashH(vec2(floor(uTime * 3.0), vFx.y * 77.0))));
    c *= vCol * vFx.x * scan * fl * live;
    #ifdef USE_FOG
      c *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth) * smoothstep(0.2, 1.2, vFogDepth);
    #endif
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// Ticker: a board of LEDs with a line of text running across it, one lamp at a time.
const TICKER_VERT = /* glsl */`
  attribute vec4 aT;                                       // share of the text on show, speed, start, brightness
  varying vec2 vUv; varying vec4 vT; varying vec3 vCol;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vUv = uv; vT = aT; vCol = color;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const TICKER_FRAG = /* glsl */`
  uniform sampler2D map; uniform float uTime;
  varying vec2 vUv; varying vec4 vT; varying vec3 vCol;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    vec2 cells = vec2(1280.0, 20.0), uv = vec2((vUv.x * vT.x + floor(uTime * vT.y * 640.0) / 640.0 + vT.z) * 0.5, vUv.y);   // the picture holds the line twice over (10-paint.js): once round is two lines
    vec2 q = (floor(uv * cells) + 0.5) / cells, f = fract(uv * cells) - 0.5;
    float on = texture2D(map, q).r, lampShape = smoothstep(0.5, 0.2, length(f));
    lampShape = mix(lampShape, 0.5, smoothstep(0.35, 1.0, fwidth(uv.x * cells.x)));        // too far away to see single lamps: an even glow
    gl_FragColor = vec4(vCol * (on * lampShape * vT.w + 0.012), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
// Runner: dashes of light chasing along a strip (pods under a deck, a climber on a cable). Beam: a searchlight that sweeps.
const RUNNER_VERT = /* glsl */`
  attribute vec4 aT;                                       // dashes along the strip, speed, dash length, brightness
  varying vec2 vUv; varying vec4 vT; varying vec3 vCol;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vUv = uv; vT = aT; vCol = color;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const RUNNER_FRAG = /* glsl */`
  uniform float uTime;
  varying vec2 vUv; varying vec4 vT; varying vec3 vCol;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    float d = fract(vUv.x * vT.x - uTime * vT.y), dash = smoothstep(0.0, 0.04, d) * smoothstep(vT.z, vT.z * 0.55, d);
    vec3 c = vCol * (dash + 0.07) * vT.w * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
    #ifdef USE_FOG
      c *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #endif
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const BEAM_VERT = /* glsl */`
  attribute vec3 aP; attribute vec3 aA;                    // pivot; start angle, turning speed, lean
  uniform float uTime;
  varying vec2 vUv; varying vec3 vCol;
  void main() {
    vUv = uv; vCol = color;
    vec3 q = position - aP; float tl = aA.z + 0.12 * sin(uTime * 0.21 + aA.x), az = aA.x + uTime * aA.y, ct = cos(tl), st = sin(tl), ca = cos(az), sa = sin(az);
    q = vec3(q.x, q.y * ct - q.z * st, q.y * st + q.z * ct);
    q = vec3(q.x * ca + q.z * sa, q.y, -q.x * sa + q.z * ca);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(aP + q, 1.0);
  }`;
const BEAM_FRAG = /* glsl */`
  varying vec2 vUv; varying vec3 vCol;
  void main() {
    float a = pow(1.0 - vUv.y, 1.5) * smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x);
    gl_FragColor = vec4(vCol * a, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const MAT = {};
function surf(map, o = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, uGlow: { value: o.glow || 1.5 }, uTint: { value: new THREE.Color(o.tint || 0xffffff) } }]),
    vertexShader: SURF_VERT, fragmentShader: SURF_FRAG, vertexColors: true, fog: true, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    defines: o.cut ? { CUTOUT: '' } : {},
  });
  m.uniforms.map.value = map; m.userData = { lit: true, tile: o.tile || 1 };
  return m;
}
function buildMaterials() {
  MAT.concrete = surf(T.concrete, { tile: TILE.concrete });
  MAT.dark = surf(T.concrete, { tile: TILE.concrete, tint: 0x6a6a72 });
  MAT.tile = surf(T.tile, { tile: TILE.tile });
  MAT.metal = surf(T.metal, { tile: TILE.metal, tint: 0x5a5d66 });
  MAT.black = surf(T.metal, { tile: TILE.metal, tint: 0x24252b });
  MAT.white = surf(T.metal, { tile: TILE.metal, tint: 0xe6e6e0 });
  MAT.red = surf(T.metal, { tile: TILE.metal, tint: 0xd03a26 });
  MAT.corr = surf(T.corr, { tile: TILE.corr, tint: 0x8a8f96 });
  MAT.wood = surf(T.wood, { tile: TILE.wood });
  MAT.carpet = surf(T.carpet, { tile: TILE.carpet });
  MAT.foliage = surf(T.foliage, { tile: TILE.foliage });
  for (const k of ['zakkyoA', 'zakkyoB', 'resi', 'office', 'glassWall', 'capsule']) MAT[k] = surf(T[k], { tile: 1, glow: 1.0 });
  MAT.shops = surf(T.shops, { glow: 1.0 });
  MAT.paint = surf(T.paint, { tile: TILE.paint, cut: true, tint: 0xb9b9b2 });
  MAT.noren = surf(T.noren, { cut: true, double: true });
  MAT.sign = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, uTime: { value: 0 } }]),
    vertexShader: SIGN_VERT, fragmentShader: SIGN_FRAG, fog: true,
  });
  MAT.sign.uniforms.map.value = T.signs; MAT.sign.uniforms.uTime = clockU; MAT.sign.userData = { lit: false, keep: ['position', 'uv', 'aFx'] };
  MAT.signFar = MAT.sign.clone(); MAT.signFar.fog = false; MAT.signFar.uniforms.map.value = T.signs; MAT.signFar.uniforms.uTime = clockU; MAT.signFar.userData = MAT.sign.userData;
  // Far towers stand outside the fog; their own shader fades them into the sky glow instead.
  MAT.tower = new THREE.ShaderMaterial({
    uniforms: { map: { value: T.tower }, uHaze: { value: new THREE.Color(0x2a1c44) } },
    vertexShader: 'attribute float aH; varying vec2 vUv; varying float vH; void main(){ vUv = uv; vH = aH; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 uHaze; varying vec2 vUv; varying float vH;\n void main(){ vec3 c = texture2D(map, vUv).rgb * 1.5 + vec3(0.004, 0.005, 0.011); gl_FragColor = vec4(mix(c, uHaze, vH), 1.0);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }',
  });
  MAT.tower.userData = { lit: false, keep: ['position', 'uv', 'aH'] };
  MAT.halo = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]),
    vertexShader: HALO_VERT, fragmentShader: HALO_FRAG, vertexColors: true, fog: true,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide,
  });
  MAT.halo.uniforms.map.value = T.glow; MAT.halo.userData = { lit: false };
  const glowing = (vertexShader, fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial(Object.assign({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, uniforms]), vertexShader, fragmentShader, vertexColors: true, fog: true,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }, o));
  MAT.holo = glowing(HOLO_VERT, HOLO_FRAG, { map: { value: null }, uTime: { value: 0 } });
  MAT.holo.uniforms.map.value = T.signs; MAT.holo.uniforms.uTime = clockU; MAT.holo.userData = { lit: false, keep: ['position', 'uv', 'color', 'aRect', 'aFx2', 'aC'] };
  MAT.ticker = glowing(TICKER_VERT, TICKER_FRAG, { map: { value: null }, uTime: { value: 0 } }, { blending: THREE.NormalBlending, depthWrite: true, transparent: false });
  MAT.ticker.uniforms.map.value = T.ticker; MAT.ticker.uniforms.uTime = clockU; MAT.ticker.userData = { lit: false, keep: ['position', 'uv', 'color', 'aT'] };
  MAT.runner = glowing(RUNNER_VERT, RUNNER_FRAG, { uTime: { value: 0 } }, { side: THREE.DoubleSide });
  MAT.runner.uniforms.uTime = clockU; MAT.runner.userData = { lit: false, keep: ['position', 'uv', 'color', 'aT'] };
  MAT.runnerFar = MAT.runner.clone(); MAT.runnerFar.fog = false; MAT.runnerFar.uniforms.uTime = clockU; MAT.runnerFar.userData = MAT.runner.userData;
  MAT.beam = new THREE.ShaderMaterial({ uniforms: { uTime: clockU }, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide });
  MAT.beam.userData = { lit: false, keep: ['position', 'uv', 'color', 'aP', 'aA'] };
}

// --- batches ---------------------------------------------------------------------------
const batches = new Map();
const colliders = [];          // boxes {x0,x1,z0,z1,y0,y1} and posts {cx,cz,r,y0,y1} the walker cannot pass
const floors = [];             // walkable surfaces {x0,x1,z0,z1,y | y(x,z), in?(x,z)}
const collideBox = (x0, x1, z0, z1, y0 = -1, y1 = 4) => colliders.push({ x0, x1, z0, z1, y0, y1 });
const collideCircle = (cx, cz, r, y0 = -1, y1 = 4) => colliders.push({ cx, cz, r, y0, y1 });
const floorRect = (x0, x1, z0, z1, y = 0) => floors.push({ x0, x1, z0, z1, y });

// o.d: detail (not mirrored in the wet street); o.tint: [r,g,b] multiplied into the baked light
function addGeo(mat, geo, o) {
  if (!geo.index) { const n = geo.attributes.position.count, idx = new Array(n); for (let i = 0; i < n; i++) idx[i] = i; geo.setIndex(idx); }
  const lit = MAT[mat].userData.lit, keep = lit ? ['position', 'normal', 'uv', 'tint'] : (MAT[mat].userData.keep || ['position', 'uv', 'color']);
  for (const k of Object.keys(geo.attributes)) if (!keep.includes(k)) geo.deleteAttribute(k);
  const n = geo.attributes.position.count;
  if (lit) {
    const t = o && o.tint ? o.tint : null, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = t ? t[0] : 1; a[i * 3 + 1] = t ? t[1] : 1; a[i * 3 + 2] = t ? t[2] : 1; }
    geo.setAttribute('tint', new THREE.BufferAttribute(a, 3));
    const tile = MAT[mat].userData.tile;
    if (tile !== 1 && !(o && o.rawUV)) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile); }
  }
  const key = mat + (o && o.d ? '|d' : '');
  let b = batches.get(key); if (!b) batches.set(key, b = []);
  b.push(geo); return geo;
}
function flushBatches() {
  buildLampGrid();
  const out = [0, 0, 0];
  for (const [key, geos] of batches) {
    const [name, flag] = key.split('|'), mat = MAT[name];
    const g = mergeGeometries(geos, false); geos.forEach((x) => x.dispose());
    if (!g) { console.warn('could not merge batch', key); continue; }
    if (mat.userData.lit) {
      const p = g.attributes.position, nrm = g.attributes.normal, tint = g.attributes.tint, col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        lightAt(p.getX(i), p.getY(i), p.getZ(i), nrm.getX(i), nrm.getY(i), nrm.getZ(i), out);
        col[i * 3] = out[0] * tint.getX(i); col[i * 3 + 1] = out[1] * tint.getY(i); col[i * 3 + 2] = out[2] * tint.getZ(i);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('tint'); g.deleteAttribute('normal');
    }
    const mesh = new THREE.Mesh(g, mat);
    if (flag === 'd') mesh.layers.set(1);
    if (mat.transparent) mesh.renderOrder = name === 'beam' ? 2 : 4;
    mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; scene.add(mesh);
  }
  batches.clear();
}
