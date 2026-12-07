
// ===========================================================================
// The way to the palace: a gate of hard light at the north end of the catwalk,
// past the door of Snack Gekko. Street hardware in cyan around a field that
// falls away like a tunnel toward an arched doorway of warm daylight, which is
// what is on the other side. Lights run along the walkway floor toward it.
//
// For now it is only something to look at: walking into it does nothing yet.
// ===========================================================================

const PORTAL = { x0: -4.22, x1: -2.98, y: 4.4, h: 2.55, z: 69.72 };       // the opening: across the walkway, just short of the railing at its end

// The frame, its lights and its sign. Runs before the lights are baked, so the gate lights the walkway around it.
function planPortal() {
  const { x0, x1, y, h, z } = PORTAL, mid = (x0 + x1) / 2, steel = { tint: [1.6, 1.6, 1.9] }, daylight = '#ffd9a0';
  for (const [a, b, inner] of [[x0 - 0.18, x0, x0], [x1, x1 + 0.18, x1]]) {                              // two pylons, each with a line of light down its inner edge
    prop('black', a, b, y, y + h + 0.22, z - 0.13, z + 0.13, steel); collideBox(a, b, z - 0.13, z + 0.13, y, y + h);
    tube('cyan', inner - 0.02, inner + 0.02, y + 0.08, y + h, z - 0.15, z - 0.11, 2.0, { d: true });
    prop('black', a - 0.03, b + 0.03, y, y + 0.16, z - 0.2, z + 0.16, { d: true, tint: [1.2, 1.2, 1.5] });
    for (const v of [0.7, 1.4, 2.1]) led(V((a + b) / 2, y + v, z - 0.135), 'cyan', 0, 0.02);
  }
  prop('black', x0 - 0.18, x1 + 0.18, y + h, y + h + 0.22, z - 0.13, z + 0.13, steel);                   // lintel
  tube('cyan', x0, x1, y + h - 0.02, y + h + 0.02, z - 0.15, z - 0.11, 2.0, { d: true });
  for (const x of [x0 + 0.1, mid, x1 - 0.1]) led(V(x, y + h + 0.11, z - 0.135), 'cyan', x === mid ? 1 : 0, 0.025);
  hologram(SIGN.holo.palazzo, V(x1 + 0.2, y + h + 0.34, z - 0.14), V(-(x1 - x0 + 0.4), 0, 0), V(0, (x1 - x0 + 0.4) / 4, 0), { both: true, glitch: 0.4, gain: 1.7 });       // where it goes
  lamp(mid, y + 1.5, z - 0.9, daylight, 2.4, 6.5); lamp(mid, y + 1.4, z + 1.2, daylight, 1.2, 6);        // the light that comes through
  haloQuad(V(mid, y + h / 2, z - 0.05), V(3.4, 0, 0), V(0, 4.2, 0), new THREE.Color(daylight), 0.16);
  for (const x of [x0 + 0.02, x1 - 0.02]) runner(V(x, y + 0.012, z - 7.2), V(x, y + 0.012, z - 0.2), 0.07, UP, { color: daylight, count: 9, speed: 0.32, len: 0.3, gain: 1.9, d: true });       // this way
}

// The field in the gate. Runs with the other effects, after the bake.
function buildPortal() {
  const { x0, x1, y, h, z } = PORTAL, w = x1 - x0;
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uSize: { value: new THREE.Vector2(w, h) } }]),
    vertexShader: /* glsl */`
      varying vec2 vUv;
      #include <common>
      #include <fog_pars_vertex>
      void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform vec2 uSize; varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>
      float hashP(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 p = (vUv - 0.5) * uSize, q = abs(vUv - 0.5) * 2.0;                 // p in metres from the middle; q is 0 in the middle and 1 at the frame
        float r = pow(pow(q.x, 4.0) + pow(q.y, 4.0), 0.25), far = 1.0 / max(r, 0.05);       // a square-shouldered tunnel: the middle is far away
        const vec3 cyan = vec3(0.18, 0.9, 1.0), violet = vec3(0.45, 0.25, 1.0), day = vec3(1.0, 0.8, 0.52);
        vec3 col = mix(vec3(0.03, 0.012, 0.07), vec3(0.004, 0.003, 0.012), smoothstep(1.0, 0.2, r));
        float ring = fract(far * 2.2 - uTime * 0.5);                             // hoops of light that fall away from you, one after another
        col += mix(day, mix(violet, cyan, smoothstep(0.5, 1.0, r)), smoothstep(0.2, 0.6, r)) * smoothstep(0.0, 0.06, ring) * smoothstep(0.34, 0.06, ring) * (0.1 + 0.75 * r) * smoothstep(0.16, 0.3, r);
        float spoke = floor((atan(p.y, p.x) / 6.2832 + 0.5) * 40.0), id = hashP(vec2(spoke, 3.0));
        float dash = fract(far * 0.3 - uTime * (0.5 + id) + id * 7.0);          // sparks drawn in along the walls of it
        col += cyan * step(0.74, id) * smoothstep(0.12, 0.0, dash) * smoothstep(0.12, 0.5, r) * 0.9;
        vec2 d = p - vec2(0.0, -0.12); float half_ = 0.2;                         // the far end: an arched doorway with daylight in it
        float sd = d.y > 0.12 ? length(d - vec2(0.0, 0.12)) - half_ : max(abs(d.x) - half_, -0.42 - d.y);
        float flick = 0.93 + 0.07 * sin(uTime * 1.7) * sin(uTime * 2.9 + 1.0);
        float bars = 0.86 + 0.14 * smoothstep(0.35, 0.5, abs(fract(d.x / half_ * 1.5 + 0.5) - 0.5));       // a colonnade, perhaps, against the light
        col += day * (smoothstep(0.012, -0.012, sd) * 1.25 * bars + exp(-max(sd, 0.0) * 9.0) * 0.22) * flick;
        col += day * exp(-max(sd, 0.0) * 2.2) * 0.05;
        col += cyan * (smoothstep(0.93, 1.0, r) * 0.6 + step(0.992, hashP(floor(vUv * vec2(26.0, 54.0)) + floor(uTime * 12.0) * 5.0)) * 1.3);       // the edge of the field, and rain sparking on it
        gl_FragColor = vec4(col * 1.25, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    fog: true, side: THREE.DoubleSide,
  });
  mat.uniforms.uTime = clockU;
  const gate = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(PI).translate((x0 + x1) / 2, y + h / 2, z), mat);       // faces down the walkway; seen from behind, from the plaza, it looks the same
  scene.add(gate);
}
