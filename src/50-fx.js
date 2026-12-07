
// ===========================================================================
// Weather and motion: the sky's glow, the wet street's mirror, rain, steam,
// a train overhead, hologram koi, distant air traffic, and the bloom on top.
// ===========================================================================

const animated = [];                                      // callbacks run every frame: (time, dt)
const pxScale = { value: 600 };                           // pixels per metre at one metre: sizes point sprites
let ground, rain, composer = null, bloomPass = null, fxaaPass = null, floatOK = false, mirrorEvery = TOUCH && !TEST ? 2 : 1;

function buildSky() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uNoise: { value: T.cloud }, uTime: clockU },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() { vDir = position; vec4 mv = modelViewMatrix * vec4(position, 0.0); gl_Position = projectionMatrix * vec4(mv.xyz, 1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uNoise; uniform float uTime; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir); float up = max(d.y, 0.0), az = atan(d.z, d.x);
        // no stars here: only the city's own light coming back off the cloud
        vec3 glow = mix(vec3(0.30, 0.06, 0.22), vec3(0.04, 0.16, 0.22), 0.5 + 0.5 * sin(az + 0.6));
        glow = mix(glow, vec3(0.36, 0.17, 0.05), 0.5 * (0.5 + 0.5 * sin(az * 2.0 - 1.1)));        // sodium smog
        vec3 col = mix(glow * 0.8, vec3(0.007, 0.009, 0.02), pow(up, 0.32));
        vec2 cuv = d.xz / (up + 0.2);
        float n = texture2D(uNoise, cuv * 0.07 + vec2(uTime * 0.004, 0.0)).r * 0.6 + texture2D(uNoise, cuv * 0.21 - vec2(0.0, uTime * 0.006)).r * 0.4;
        col += glow * smoothstep(0.36, 0.8, n) * (0.6 - 0.45 * up);
        col = mix(col, glow * 0.6, smoothstep(0.0, -0.05, d.y));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat); sky.frustumCulled = false; sky.renderOrder = -1000; scene.add(sky);
}

// --- the wet street ----------------------------------------------------------------------
const GROUND = {
  name: 'WetStreet',
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uStreet: { value: null }, uTime: { value: 0 } }]),
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix;
    varying vec4 vUv; varying vec3 vWorld; varying vec3 vLight;
    #include <common>
    #include <fog_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; vLight = color;
      vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform sampler2D uStreet; uniform float uTime;
    varying vec4 vUv; varying vec3 vWorld; varying vec3 vLight;
    #include <common>
    #include <fog_pars_fragment>
    float hash1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    vec2 ring(vec2 p, float t) {                            // one raindrop's spreading ring per cell
      vec2 c = floor(p), f = fract(p) - 0.5; float h = hash1(c);
      float life = fract(t * (0.55 + h * 0.5) + h * 9.0);
      vec2 d = f - (vec2(hash1(c + 3.1), hash1(c + 7.7)) - 0.5) * 0.5; float r = length(d);
      float w = sin((r - life * 0.42) * 46.0) * smoothstep(0.07, 0.0, abs(r - life * 0.42)) * (1.0 - life);
      return d / max(r, 0.001) * w;
    }
    void main() {
      vec2 p = vWorld.xz;
      vec4 s1 = texture2D(uStreet, p * 0.31), s2 = texture2D(uStreet, p * 0.047 + 0.31);
      float wet = smoothstep(0.50, 0.58, texture2D(uStreet, p * 0.083 + 0.31).g * 0.7 + s2.g * 0.3 + (s1.r - 0.5) * 0.06);          // 1 where water stands
      vec3 toEye = cameraPosition - vWorld; float dist = length(toEye); float graze = 1.0 - clamp(toEye.y / dist, 0.0, 1.0);
      vec2 rip = (ring(p * 1.6, uTime) + ring(p * 2.7 + 5.3, uTime * 1.3)) * wet * smoothstep(36.0, 5.0, dist);
      vec2 wob = texture2D(uStreet, p * 0.9 + vec2(uTime * 0.02, uTime * 0.013)).ba - 0.5;
      vec2 uv = vUv.xy / vUv.w + rip * 0.03 + wob * mix(0.022, 0.004, wet);
      // Rough wet asphalt drags each light out into a streak toward the eye; standing water keeps it sharp.
      float blur = 1.7;
      vec3 streak = texture2D(tDiffuse, uv, blur).rgb * 0.30 + texture2D(tDiffuse, uv + vec2(0.0, 0.013), blur + 0.4).rgb * 0.22
                  + texture2D(tDiffuse, uv + vec2(0.0, 0.032), blur + 0.9).rgb * 0.17 + texture2D(tDiffuse, uv + vec2(0.0, 0.062), blur + 1.4).rgb * 0.13
                  + texture2D(tDiffuse, uv - vec2(0.0, 0.012), blur + 0.4).rgb * 0.11 + texture2D(tDiffuse, uv - vec2(0.0, 0.030), blur + 0.9).rgb * 0.07;
      vec3 refl = mix(streak, texture2D(tDiffuse, uv).rgb, wet * 0.9);
      float oil = wet * smoothstep(0.56, 0.74, texture2D(uStreet, p * 0.19 + 0.53).a);
      refl *= mix(vec3(1.0), 0.5 + cos(6.2831 * (s1.b * 1.6 + graze * 2.2 + vec3(0.0, 0.33, 0.67))) * 0.5 + 0.35, oil * 0.55);
      float k = mix(0.5, 1.0, wet) * (0.08 + 0.92 * pow(graze, 2.4)) * mix(0.72, 1.0, s1.r);
      vec3 asphalt = vec3(0.034, 0.035, 0.041) * (0.25 + 1.5 * s1.r * s1.r) * mix(1.0, 0.3, wet);
      gl_FragColor = vec4(asphalt * vLight * 1.5 + refl * k, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
};
function buildGround() {                                  // call after the lamps are final: the asphalt's own light is baked too
  const pos = [], col = [], idx = [], out = [0, 0, 0];
  for (const [x0, x1, z0, z1] of groundPatches) {
    const step = Math.max(x1 - x0, z1 - z0) > 200 ? 1.6 : 1.1, nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step)), base = pos.length / 3;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); lightAt(x, 0, z, 0, 1, 0, out);
      pos.push(x, -z, 0); col.push(out[0], out[1], out[2]);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, d, a, d, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  ground = new Reflector(g, { textureWidth: Q.reflection, textureHeight: Q.reflection, clipBias: 0.003, multisample: 0, shader: GROUND });
  ground.rotation.x = -PI / 2; ground.frustumCulled = false;
  ground.material.vertexColors = true; ground.material.fog = true;
  ground.material.uniforms.uStreet.value = T.street; ground.material.uniforms.uTime = clockU;
  const rt = ground.getRenderTarget(); rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter;
  ground.getReflectionCamera(camera).layers.set(0);       // the mirror leaves out layer 1: rain, cables, clutter
  const draw = ground.onBeforeRender; let tick = 0;       // phones redraw the mirror every other frame
  ground.onBeforeRender = function (...args) {
    if (!floatOK || tick++ % mirrorEvery) return;
    const c = scene.fog.color; scene.fog.color = HAZE; draw.apply(this, args); scene.fog.color = c;       // the mirror is always drawn off screen
  };
  scene.add(ground);
}

function buildRain() {
  const n = Q.rain, pos = new Float32Array(n * 6), end = new Float32Array(n * 2), rnd = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const x = rand(), y = rand(), z = rand(), r = rand(); pos.set([x, y, z, x, y, z], i * 6); end[i * 2 + 1] = 1; rnd[i * 2] = rnd[i * 2 + 1] = r; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1)); g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
  const cov = [], covH = []; for (let i = 0; i < 6; i++) { const c = rainCovers[i] || [0, 0, 0, 0, -1]; cov.push(new THREE.Vector4(c[0], c[1], c[2], c[3])); covH.push(c[4]); }
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: clockU, uCam: { value: camera.position }, uCover: { value: cov }, uCoverH: { value: covH } },
    vertexShader: /* glsl */`
      uniform float uTime; uniform vec3 uCam; uniform vec4 uCover[6]; uniform float uCoverH[6];
      attribute float aEnd; attribute float aRnd; varying float vA;
      void main() {
        vec3 size = vec3(30.0, 20.0, 30.0), p = position * size;
        p.y = mod(p.y - uTime * (14.0 + aRnd * 7.0), size.y) + uCam.y - 6.0;
        p.xz = mod(p.xz - uCam.xz + size.xz * 0.5, size.xz) - size.xz * 0.5 + uCam.xz;        // the box follows the eye; the drops stay put in the world
        float under = 0.0;
        for (int i = 0; i < 6; i++) { vec4 r = uCover[i]; if (p.x > r.x && p.x < r.z && p.z > r.y && p.z < r.w && p.y < uCoverH[i]) under = 1.0; }
        if (p.y < 0.0) under = 1.0;
        p.y += aEnd * (0.5 + aRnd * 0.5); p.x += aEnd * 0.04;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        vA = (0.2 + 0.3 * aRnd) * (1.0 - aEnd * 0.6) * smoothstep(0.3, 2.0, -mv.z);
        gl_Position = under > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying float vA;
      void main() {
        gl_FragColor = vec4(vec3(0.55, 0.66, 0.92) * vA, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  rain = new THREE.LineSegments(g, mat); rain.frustumCulled = false; rain.layers.set(1); rain.renderOrder = 6; scene.add(rain);
}

function buildPoints() {
  // steam: a few soft puffs rising and thinning over each vent and pot
  {
    const per = 8, n = steamSpots.length * per, pos = new Float32Array(n * 3), ap = new Float32Array(n * 3);
    steamSpots.forEach((s, i) => { for (let k = 0; k < per; k++) { const j = i * per + k; pos.set([s[0], s[1], s[2]], j * 3); ap.set([k / per + rand() * 0.1, s[3], rand()], j * 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aP', new THREE.BufferAttribute(ap, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: clockU, uScale: pxScale },
      vertexShader: /* glsl */`
        uniform float uTime; uniform float uScale; attribute vec3 aP; varying float vA;
        void main() {
          float life = fract(uTime * 0.17 * (0.7 + aP.z * 0.6) + aP.x);
          vec3 p = position + vec3(sin(aP.z * 40.0 + life * 3.0) * 0.4 * life, life * 2.8 * aP.y, cos(aP.z * 17.0 + life * 2.0) * 0.4 * life);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = min((0.45 + 1.7 * life) * aP.y * uScale / -mv.z, 260.0);
          vA = sin(life * 3.14159) * 0.2 * smoothstep(0.4, 2.0, -mv.z);
        }`,
      fragmentShader: /* glsl */`
        varying float vA;
        void main() {
          float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(vec3(0.62, 0.6, 0.72) * a * a * vA, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.layers.set(1); pts.renderOrder = 5; scene.add(pts);
  }
  // far lights: beacons on the towers, and craft crossing the sky in two lanes
  {
    const list = farLights.map((f) => ({ p: [f[0], f[1], f[2]], v: [0, 0, 0], c: [f[3], f[4], f[5]], ph: [f[6], 1] }));
    // traffic: lanes of craft, each lane all one way: head lamps on one, tail lamps on the next
    for (const [ang, y, off, n, sp, c] of [[0.35, 165, -140, 9, 55, [1, 0.95, 0.85]], [3.49, 215, 190, 9, 60, [1, 0.25, 0.2]], [0.06, 118, -170, 16, 42, [1, 0.93, 0.8]], [3.2, 132, -196, 16, 46, [1, 0.2, 0.16]],
      [1.2, 105, 210, 14, 38, [1, 0.9, 0.75]], [4.34, 150, 250, 12, 50, [1, 0.22, 0.18]]]) {
      const dir = [Math.cos(ang), 0, Math.sin(ang)], L = 1500 / sp;
      for (let i = 0; i < n; i++) { const side = off + rr(-9, 9); list.push({ p: [-dir[2] * side, y + rr(-5, 5), dir[0] * side], v: dir.map((d) => d * sp), c, ph: [(i + rand() * 0.6) / n, L] }); }
    }
    const n = list.length, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), col = new Float32Array(n * 3), ph = new Float32Array(n * 2);
    list.forEach((l, i) => { pos.set(l.p, i * 3); vel.set(l.v, i * 3); col.set(l.c, i * 3); ph.set(l.ph, i * 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aVel', new THREE.BufferAttribute(vel, 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 2));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: clockU, uScale: pxScale },
      vertexShader: /* glsl */`
        uniform float uTime; uniform float uScale; attribute vec3 aVel; attribute vec3 aCol; attribute vec2 aPh; varying vec3 vC;
        void main() {
          float moving = step(0.001, dot(aVel, aVel));
          vec3 p = position + aVel * (mod(uTime + aPh.x * aPh.y, aPh.y) - aPh.y * 0.5);
          float blink = mix(step(0.55, fract(uTime * 0.55 + aPh.x)), 0.75 + 0.25 * step(0.5, fract(uTime * 1.6 + aPh.x)), moving);
          vC = aCol * blink * 2.2;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(2.6 * uScale / -mv.z, 2.0, 7.0);
        }`,
      fragmentShader: /* glsl */`
        varying vec3 vC;
        void main() {
          float a = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(vC * a, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  }
}

function buildTrain() {                                   // two maglev sets, one each way, floating over the guideway on a line of cyan
  const cars = 5, L = 16, gap = 0.35, total = cars * (L + gap), body = [], lit = [];
  for (let c = 0; c < cars; c++) {
    const x0 = c * (L + gap) - total / 2;
    body.push(new THREE.BoxGeometry(L, 2.7, 2.8).translate(x0 + L / 2, 10.15, 0));
    for (const s of [1, -1]) {
      const p0 = s > 0 ? V(x0 + 0.6, 9.9, 1.41) : V(x0 + L - 0.6, 9.9, -1.41), eu = V(s * (L - 1.2), 0, 0);
      lit.push(signGeo(SIGN.train, p0, eu, V(0, 0.95, 0), 1.5));
      lit.push(signGeo(SIGN.solid.cyan, p0.clone().setY(8.74), eu, V(0, 0.07, 0), 2.6), signGeo(SIGN.solid.pink, p0.clone().setY(11.3), eu, V(0, 0.04, 0), 1.8));       // underglow, and a line along the roof
    }
  }
  body.push(new THREE.BoxGeometry(1.6, 1.5, 2.2).translate(total / 2 + 0.5, 9.6, 0), new THREE.BoxGeometry(1.6, 1.5, 2.2).translate(-total / 2 - 0.5, 9.6, 0));      // a blunt nose at each end
  lit.push(signGeo(SIGN.solid.white, V(total / 2 + 1.32, 9.3, 1.0), V(0, 0, -2.0), V(0, 0.16, 0), 3.2), signGeo(SIGN.solid.red, V(-total / 2 - 1.32, 9.3, -1.0), V(0, 0, 2.0), V(0, 0.16, 0), 2.4));
  const bodyG = mergeGeometries(body, false), litG = mergeGeometries(lit, false), dark = new THREE.MeshBasicMaterial({ color: 0x0c0e13, fog: true });
  for (const dir of [1, -1]) {
    const t = new THREE.Group(); t.add(new THREE.Mesh(bodyG, dark), new THREE.Mesh(litG, MAT.sign));
    t.children.forEach((m) => { m.frustumCulled = false; });
    t.position.z = dir * 1.45; if (dir < 0) t.rotation.y = PI; scene.add(t);
    animated.push((time) => { const p = ((time + (dir > 0 ? 5 : 18)) % 26) / 26; t.visible = p < 0.48; if (t.visible) t.position.x = dir * lerp(-190, 190, p / 0.48); });
  }
}

// Fire: two crossed sheets of flame over each drum, drawn from scrolling noise.
function buildFlames() {
  if (!flames.length) return;
  const pos = [], uv = [], ph = [], idx = [];
  flames.forEach(([x, y, z, s], i) => { for (const turn of [0, 1]) { const b = pos.length / 3, dx = turn ? 0 : 0.34 * s, dz = turn ? 0.34 * s : 0;
    pos.push(x - dx, y, z - dz, x + dx, y, z + dz, x + dx, y + 1.0 * s, z + dz, x - dx, y + 1.0 * s, z - dz); uv.push(0, 0, 1, 0, 1, 1, 0, 1); ph.push(i + turn * 0.37, i + turn * 0.37, i + turn * 0.37, i + turn * 0.37); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(ph, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uNoise: { value: T.cloud }, uTime: clockU },
    vertexShader: /* glsl */`attribute float aPh; varying vec2 vUv; varying float vPh; void main() { vUv = uv; vPh = aPh; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying float vPh;
      void main() {
        float n = texture2D(uNoise, vec2(vUv.x * 0.5 + vPh * 0.31, vUv.y * 0.45 - uTime * 0.85)).r, n2 = texture2D(uNoise, vec2(vUv.x * 1.2 - vPh * 0.17, vUv.y * 0.9 - uTime * 1.5)).r;
        float body = (1.0 - vUv.y) * (1.0 - pow(abs(vUv.x - 0.5) * 2.0, 2.0)), f = smoothstep(0.34, 0.9, body * (0.5 + n * 0.95 + n2 * 0.45));
        gl_FragColor = vec4(mix(vec3(1.0, 0.22, 0.02), vec3(1.0, 0.8, 0.32), f) * f * 2.0, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
}

function buildKoi() {                                     // two hologram carp swim out of the big screen, up the street and home over the roofs
  const geo = new THREE.PlaneGeometry(11, 3.44, 28, 1);
  const path = new THREE.CatmullRomCurve3([V(0, 13.8, 99), V(0, 13.4, 78), V(0, 14.5, 40), V(0.4, 18.6, 4), V(-0.4, 17, -40), V(0, 17, -82), V(22, 44, -118), V(52, 78, -60), V(58, 84, 10), V(44, 50, 70), V(34, 44, 122), V(5, 17, 107)], true, 'catmullrom', 0.5);
  [[0xffffff, 0], [0x7fe8ff, 0.47]].forEach(([tint, off], i) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: T.koi }, uTime: clockU, uTint: { value: new THREE.Color(tint) }, uPh: { value: i * 2.1 } },
      vertexShader: /* glsl */`
        uniform float uTime; uniform float uPh; varying vec2 vUv;
        void main() { vUv = uv; vec3 p = position; float tail = 1.0 - uv.x;
          p.y += sin(uv.x * 7.0 - uTime * 3.2 + uPh) * (0.08 + 0.9 * tail * tail);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: /* glsl */`
        uniform sampler2D map; uniform vec3 uTint; uniform float uTime; varying vec2 vUv;
        void main() {
          vec3 c = texture2D(map, vUv).rgb; float scan = 0.72 + 0.28 * sin(vUv.x * 520.0 - uTime * 6.0), fl = 0.9 + 0.1 * sin(uTime * 31.0);
          gl_FragColor = vec4(c * uTint * scan * fl * 1.25, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
    });
    const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 7; scene.add(m);
    const X = V(1, 0, 0), L = V(0, 0, 1), N = V(0, 1, 0), at = V(0, 0, 0);
    animated.push((time) => {                              // nose along the path, belly to the street
      const u = (time / 110 + off) % 1; path.getTangentAt(u, X); L.crossVectors(UP, X).normalize(); N.crossVectors(X, L);
      m.matrix.makeBasis(X, L, N).setPosition(path.getPointAt(u, at)); m.matrixWorldNeedsUpdate = true;
    });
  });
}

function buildScreen() {                                  // the big screen over the plaza cycles three advertisements
  const [a, b, c] = SIGN.screen.map((e) => new THREE.Vector4(e.u0, e.v0, e.u1, e.v1));
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, uTime: { value: 0 }, uA: { value: a }, uB: { value: b }, uC: { value: c } }]),
    vertexShader: /* glsl */`
      varying vec2 vUv;
      #include <common>
      #include <fog_pars_vertex>
      void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map; uniform float uTime; uniform vec4 uA; uniform vec4 uB; uniform vec4 uC; varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        float t = uTime / 8.0, k = floor(mod(t, 3.0)), f = fract(t);
        vec4 ra = k < 0.5 ? uA : (k < 1.5 ? uB : uC), rb = k < 0.5 ? uB : (k < 1.5 ? uC : uA);
        float w = smoothstep(0.88, 1.0, f);                                   // the last moments of each slot wipe to the next
        vec2 uv = vUv; uv.x += (step(0.5, fract(vUv.y * 9.0 + uTime * 3.0)) - 0.5) * 0.12 * w * (1.0 - w);
        uv = clamp(uv, 0.002, 0.998);
        float edge = step(vUv.x + sin(vUv.y * 40.0 + uTime * 20.0) * 0.02, w * 1.06 - 0.03);
        vec3 col = mix(texture2D(map, mix(ra.xy, ra.zw, uv)).rgb, texture2D(map, mix(rb.xy, rb.zw, uv)).rgb, edge);
        vec2 px = fract(vUv * vec2(200.0, 93.0));
        col *= (0.8 + 0.2 * smoothstep(0.5, 0.15, max(abs(px.x - 0.5), abs(px.y - 0.5)))) * (0.96 + 0.04 * sin(uTime * 50.0)) * 1.75;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    fog: true,
  });
  mat.uniforms.map.value = T.signs; mat.uniforms.uTime = clockU;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(24, 11.2), mat); m.position.set(0, 13.75, 99.66); m.rotation.y = PI; scene.add(m);
}

// The scene is drawn off screen in floating point, bright things are given their glow, and the
// result is developed (tone curve, sRGB) on its way to the screen. Without float targets the
// page draws straight to the screen instead, and does without the glow and the mirror.
// The last pass develops the picture (tone curve, sRGB) and grades it on the way: colours part company a little toward
// the corners, dim things go grey-green and grubby while bright things keep their colour, and the edges fall off.
const GRADE_FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D tDiffuse;
  #include <tonemapping_pars_fragment>
  #include <colorspace_pars_fragment>
  varying vec2 vUv;
  void main() {
    vec2 d = vUv - 0.5; float k = dot(d, d) * 0.0045;
    vec3 c = vec3(texture2D(tDiffuse, vUv + d * k).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * k).b);
    #ifdef ACES_FILMIC_TONE_MAPPING
      c = ACESFilmicToneMapping(c);
    #endif
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), peak = max(c.r, max(c.g, c.b));
    c = mix(vec3(l), c, mix(0.76, 1.08, smoothstep(0.12, 0.7, peak)));
    c += vec3(0.0004, 0.0032, 0.0042) * (1.0 - smoothstep(0.0, 0.18, l));
    c *= mix(vec3(1.0), vec3(1.04, 1.0, 0.94), smoothstep(0.45, 1.0, l));
    c *= 1.0 - 0.3 * smoothstep(0.25, 0.75, dot(d, d) * 2.0);
    gl_FragColor = vec4(c, 1.0);
    #ifdef SRGB_TRANSFER
      gl_FragColor = sRGBTransferOETF(gl_FragColor);
    #endif
  }`;
function buildPost() {
  const gl = renderer.getContext();
  floatOK = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  if (!floatOK || (TEST && TEST.noPost)) { scene.fog.color = HAZE_OUT; return; }
  let samples = 0;
  if (Q.msaa) { try { const s = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES); if (s && s.length && s[0] >= Q.msaa) samples = Q.msaa; } catch (err) { /* stay at 0 */ } }
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples }));
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(size.clone(), 0.26, 0.45, 0.8);
  // Stock bloom passes whole pixels by luminance, which floods from big lit windows and ignores red and blue tubes.
  // This one judges by the strongest channel and lets through only the part above the threshold.
  bloomPass.materialHighPassFilter.fragmentShader = /* glsl */`
    uniform sampler2D tDiffuse; uniform float luminosityThreshold; varying vec2 vUv;
    void main() {
      vec3 c = min(texture2D(tDiffuse, vUv).rgb, vec3(8.0));
      float v = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * max(v - luminosityThreshold, 0.0) / max(v, 1e-4), 1.0);
    }`;
  bloomPass.materialHighPassFilter.needsUpdate = true;
  if (TEST && TEST.bloom) [bloomPass.strength, bloomPass.radius, bloomPass.threshold] = TEST.bloom;
  bloomPass.enabled = !(TEST && TEST.noBloom);
  composer.addPass(bloomPass);
  const develop = new OutputPass(); develop.material.fragmentShader = GRADE_FRAG; develop.material.needsUpdate = true; composer.addPass(develop);
  if (!samples && !(TEST && TEST.noFxaa)) { fxaaPass = new FXAAPass(); composer.addPass(fxaaPass); }      // where the target cannot be multisampled, smooth edges afterwards instead
}
function setMsaa(n) {                                      // changing the sample count means rebuilding the targets
  if (!composer) return;
  for (const rt of [composer.renderTarget1, composer.renderTarget2]) if (rt.samples !== n) { rt.samples = n; rt.dispose(); }
}
