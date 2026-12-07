
// ===========================================================================
// Things that fly: courier drones working the street and the alleys, and one
// patrol craft that cruises above the roofs with two searchlights on the
// ground. All of them are instances of two small meshes, lit like the people.
// ===========================================================================

const CRAFT_VERT = /* glsl */`
  attribute float aGlow;                                   // 0: bodywork, lit by the street; 1: a steady lamp; 2: a lamp that blinks
  uniform float uTime;
  varying vec3 vCol;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vec3 light = instanceColor / (1.0 + 0.4 * max(instanceColor.r, max(instanceColor.g, instanceColor.b)));
    mat4 mv = modelViewMatrix * instanceMatrix;
    vec4 mvPosition = mv * vec4(position, 1.0);
    float up = 0.6 + 0.4 * normalize(mat3(instanceMatrix) * normal).y;
    float blink = step(0.6, fract(uTime * 1.3 + position.x * 0.9 + float(gl_InstanceID) * 0.37));
    vCol = aGlow < 0.5 ? color * (light * up + 0.004) : color * (aGlow > 1.5 ? blink : 1.0) * 2.6;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const CRAFT_FRAG = /* glsl */`
  varying vec3 vCol;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    gl_FragColor = vec4(vCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
// A shaft of light in the rain: brightest seen along its length, fading toward the ground.
const SHAFT_VERT = /* glsl */`
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main() {
    vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalMatrix * normal; vV = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const SHAFT_FRAG = /* glsl */`
  uniform vec3 uColor;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main() {
    float soft = pow(abs(dot(normalize(vN), normalize(vV))), 1.6), along = 0.14 + 0.86 * vUv.y * vUv.y;
    gl_FragColor = vec4(uColor * soft * along * smoothstep(1.5, 9.0, length(vV)), 1.0);       // thin air, close to: no wall of grey when the eye is in the beam
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function craftGeometry(big) {                              // nose toward +z
  const parts = [], add = (g, col, glow = 0) => { g.deleteAttribute('uv'); const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new Float32Array(n).fill(glow);
    for (let i = 0; i < n; i++) c.set(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(a, 1)); parts.push(g); };
  const k = big ? 4.2 : 1, dark = [0.045, 0.047, 0.055], grey = [0.11, 0.115, 0.13];
  add(new THREE.BoxGeometry(0.42 * k, 0.13 * k, 0.56 * k), dark);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(new THREE.BoxGeometry(0.34 * k, 0.03 * k, 0.05 * k).rotateY(-sx * sz * 0.78).translate(sx * 0.19 * k, 0.02 * k, sz * 0.2 * k), grey);       // arm
    add(new THREE.CylinderGeometry(0.19 * k, 0.19 * k, 0.05 * k, 10, 1, true).translate(sx * 0.34 * k, 0.07 * k, sz * 0.34 * k), grey);            // rotor guard
    add(new THREE.CylinderGeometry(0.17 * k, 0.17 * k, 0.012 * k, 10).translate(sx * 0.34 * k, 0.075 * k, sz * 0.34 * k), [0.02, 0.02, 0.025]);    // the blur of the rotor
  }
  add(new THREE.BoxGeometry(0.05 * k, 0.04 * k, 0.05 * k).translate(-0.2 * k, 0, 0.1 * k), [1, 0.1, 0.06], 2);      // port, red
  add(new THREE.BoxGeometry(0.05 * k, 0.04 * k, 0.05 * k).translate(0.2 * k, 0, 0.1 * k), [0.1, 1, 0.3], 2);        // starboard, green
  add(new THREE.BoxGeometry(0.16 * k, 0.03 * k, 0.03 * k).translate(0, 0.01 * k, 0.285 * k), [0.9, 0.95, 1], 1);    // nose light
  if (big) {
    add(new THREE.BoxGeometry(1.2, 0.5, 1.5).translate(0, -0.42, 0.1), dark);                                                         // the pod slung beneath
    add(new THREE.BoxGeometry(1.0, 0.07, 0.07).translate(0, 0.33, -0.4), [1, 0.1, 0.06], 2); add(new THREE.BoxGeometry(1.0, 0.07, 0.07).translate(0, 0.33, 0.4), [0.2, 0.35, 1], 2);      // the bars that say whose it is
    for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.17, 0.2, 0.2, 8).translate(sx * 0.45, -0.72, 0.6), [0.95, 0.97, 1], 1);   // searchlight housings
    add(new THREE.BoxGeometry(1.6, 0.03, 0.04).translate(0, -0.2, -1.18), [0.2, 0.9, 1], 1);                                           // a strip of cyan across the tail
  } else {
    add(new THREE.BoxGeometry(0.3, 0.24, 0.32).translate(0, -0.19, 0), [0.26, 0.19, 0.11]);                 // the parcel
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 8).translate(0, -0.075, 0.2), [0.75, 0.95, 1], 1);     // a lamp to see the doorstep by
  }
  return mergeGeometries(parts, false);
}

function buildFlyers() {
  const mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]), vertexShader: CRAFT_VERT, fragmentShader: CRAFT_FRAG, vertexColors: true, fog: true });
  mat.uniforms.uTime = clockU;
  const loop = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])), true, 'catmullrom', 0.5);
  const street = loop([[1.7, 7.6, 74], [1.7, 8.2, 30], [1.7, 6.4, 9], [1.6, 5.3, 0], [1.7, 6.6, -9], [1.7, 8.0, -40], [1.4, 7.6, -76], [-0.2, 8.4, -80], [-1.7, 7.8, -74], [-1.7, 8.1, -40], [-1.7, 6.5, -9], [-1.6, 5.3, 0], [-1.7, 6.4, 9], [-1.7, 8.0, 34], [-1.6, 7.4, 76], [0, 8.2, 80.5]]);
  const fleet = [
    { path: street, speed: 7.2, at: 0.08 }, { path: street, speed: 7.2, at: 0.57 },
    { path: loop([[6, 6.3, 88], [5, 6.0, 96], [-4, 6.4, 97.5], [-7, 6.1, 91], [-2, 6.5, 85.5]]), speed: 3.2, at: 0 },                                   // loitering over the plaza
    { path: loop([[-25.5, 6.2, 28.4], [-29, 5.9, 29.6], [-29.6, 6.3, 32.6], [-26.5, 6.0, 33.4], [-23.6, 6.4, 31]]), speed: 1.7, at: 0.3 },             // keeping an eye on the shrine
    { path: loop([[7, 6.4, -38.4], [18, 6.8, -38.9], [28.5, 6.3, -38.5], [28.8, 6.7, -39.0], [18, 6.5, -38.3], [7.2, 6.9, -39.0]]), speed: 3.6, at: 0.5 },   // up and down the drinking alley
  ];
  const drones = new THREE.InstancedMesh(craftGeometry(false), mat, fleet.length), patrol = new THREE.InstancedMesh(craftGeometry(true), mat, 1);
  for (const m of [drones, patrol]) { m.frustumCulled = false; scene.add(m); }
  const beat = loop([[0, 33, 74], [0.5, 34, 30], [-0.5, 33, -20], [0, 34, -72], [26, 47, -96], [52, 52, -40], [56, 50, 30], [34, 46, 86]]);            // up the street between the rooftops, home behind them
  // pools of light on the ground under each drone and at the end of each searchlight: one small mesh, moved every frame
  const nPool = fleet.length + 2, pos = new Float32Array(nPool * 12), uv = new Float32Array(nPool * 8), col = new Float32Array(nPool * 12), idx = [];
  for (let i = 0; i < nPool; i++) { uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); const c = i < fleet.length ? [0.1, 0.16, 0.2] : [0.5, 0.56, 0.66]; for (let k = 0; k < 4; k++) col.set(c, i * 12 + k * 3); idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); pg.setIndex(idx);
  const pools = new THREE.Mesh(pg, MAT.halo); pools.frustumCulled = false; pools.layers.set(1); pools.renderOrder = 3; scene.add(pools);
  const pool = (i, x, z, r) => pos.set([x - r, 0.04, z - r, x + r, 0.04, z - r, x + r, 0.04, z + r, x - r, 0.04, z + r], i * 12);
  // the patrol's two shafts
  const shaftMat = new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(0.2, 0.235, 0.29) } }, vertexShader: SHAFT_VERT, fragmentShader: SHAFT_FRAG, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide });
  const shaftGeo = new THREE.ConeGeometry(1, 1, 14, 1, true).translate(0, -0.5, 0);                       // apex at the lamp, opening downward
  const shafts = [0, 1].map(() => { const m = new THREE.Mesh(shaftGeo, shaftMat); m.frustumCulled = false; m.layers.set(1); m.renderOrder = 5; scene.add(m); return m; });
  const M = new THREE.Matrix4(), R = new THREE.Quaternion(), S = V(1, 1, 1), at = V(0, 0, 0), tan = V(0, 0, 1), C = new THREE.Color(), out = [0, 0, 0], down = V(0, -1, 0), aim = V(0, -1, 0), lampAt = V(0, 0, 0);
  const fly = (mesh, i, path, u, bob) => {
    path.getPointAt(u, at); path.getTangentAt(u, tan); at.y += bob;
    const yaw = Math.atan2(tan.x, tan.z); M.compose(at, R.setFromAxisAngle(UP, yaw), S.set(1, 1, 1)); mesh.setMatrixAt(i, M);
    lightAt(at.x, at.y, at.z, 0, 0, 0, out); mesh.setColorAt(i, C.setRGB(out[0], out[1], out[2]));
    return yaw;
  };
  animated.push((time) => {
    fleet.forEach((d, i) => { const len = d.len || (d.len = d.path.getLength()); fly(drones, i, d.path, (d.at + time * d.speed / len) % 1, Math.sin(time * 2.3 + i * 1.7) * 0.08); pool(i, at.x, at.z, 0.9 + at.y * 0.09); });
    const len = beat.len || (beat.len = beat.getLength()), yaw = fly(patrol, 0, beat, (0.02 + time * 5.2 / len) % 1, Math.sin(time * 0.7) * 0.25), px = at.x, py = at.y, pz = at.z;
    [-1, 1].forEach((s, k) => {                            // each lamp quarters the ground ahead in its own slow figure
      const sw = yaw + s * 0.5 + Math.sin(time * 0.43 + k * 2.1) * 0.7, tilt = 0.5 + 0.22 * Math.sin(time * 0.31 + k * 1.3);
      aim.set(Math.sin(sw) * Math.sin(tilt), -Math.cos(tilt), Math.cos(sw) * Math.sin(tilt));
      lampAt.set(px + Math.cos(yaw) * s * 0.45 + Math.sin(yaw) * 0.6, py - 0.82, pz - Math.sin(yaw) * s * 0.45 + Math.cos(yaw) * 0.6);
      const reach = lampAt.y / -aim.y, m = shafts[k];
      m.position.copy(lampAt); m.quaternion.setFromUnitVectors(down, aim); m.scale.set(reach * 0.075, reach, reach * 0.075); m.updateMatrix(); m.matrixAutoUpdate = false; m.matrixWorldNeedsUpdate = true;
      pool(fleet.length + k, lampAt.x + aim.x * reach, lampAt.z + aim.z * reach, reach * 0.11);
    });
    pg.attributes.position.needsUpdate = true;
    drones.instanceMatrix.needsUpdate = true; drones.instanceColor.needsUpdate = true; patrol.instanceMatrix.needsUpdate = true; patrol.instanceColor.needsUpdate = true;
  });
}
