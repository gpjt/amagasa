// ===========================================================================
// The ways out of the street: gates of hard light. One stands at the north end
// of the catwalk, past the door of Snack Gekko, and leads to the palace; one
// closes the dead end of the drinking alley and leads to the moor; one is in
// the back wall of the game arcade, among the machines, and leads to Nerathis;
// one stands in the doorway of the shop with the mugs, across the avenue from
// the market under the tracks, and leads to the market town of Tallowwick; one
// stands in the doorway under the big screen, at the head of the square, and
// leads to the Interstice, the tower with a door to every place. All are the
// same street hardware in cyan around a field that falls away like a tunnel
// toward an arched doorway, and through the mist in that doorway the other
// place: a small picture of that scene. The pictures are files beside the
// page, in static/pictures (docs/DESIGN.md says where each comes from): each
// is asked for as its gate is made, and until it has come the doorway shows
// only the light of the place beyond. It stays so if the picture never comes.
// The palace's and the town's show daylight; the moor's shows fog, and some of it gets out; the Interstice's shows paper and ink.
// Lights run along the ground toward each.
//
// Walking into one navigates the browser to that site, as clicking a link
// would (wwwad-links.js in wwwad-core). The links are written once, here.
// ===========================================================================

// Where each portal leads is written here, as a link's address is written in a page: the other sites' real addresses. A page built
// on a developer's machine leads to them too. (Until 14 December 2026 a file of addresses, sites.json, was written into the page by
// the build, with ports on this machine by default; decision 26 in world-wide-wad's DESIGN.md.) A test can name others (portalHref).
const PORTAL_HREF = TEST && TEST.portalHref ? (typeof TEST.portalHref === 'string' ? { palazzo: TEST.portalHref } : TEST.portalHref) : {};
// A gate: the middle of its sill (x, y, z), the way a visitor walks into it (dx, dz), its opening (w by h), the colour of
// what comes through (glow for the lamps, day for the field; dim turns the lamps down, con raises the picture's contrast), how much mist is in the doorway, sill (below), and its link: label, href, where to arrive there, and the Place here that is just outside it.
const GATES = [
  { key: 'palazzo', x: -3.6, y: 4.4, z: 69.72, dx: 0, dz: 1, w: 1.24, h: 2.55, glow: '#ffd9a0', day: [1.0, 0.8, 0.52], mist: 0.6, gain: 0.72,       // across the walkway, just short of the railing at its end
    label: 'the Palazzo', href: PORTAL_HREF.palazzo || 'https://palazzo.gpjt.dev/', arrive: 'amagasa-door', back: 'Palazzo gate' },
  { key: 'hainmoor', x: 30.2, y: 0, z: -38.7, dx: 1, dz: 0, w: 1.24, h: 2.55, glow: '#cfdcdc', day: [0.5, 0.57, 0.57], mist: 0.55, gain: 0.8, con: 1.9, fill: 1.3, fog: true, signUp: 0.95, dim: 0.5,       // across the end of the drinking alley, in front of the machines on its back wall
    label: 'Hainmoor', href: PORTAL_HREF.hainmoor || 'https://hainmoor.gpjt.dev/', arrive: 'amagasa-gate', back: 'Hainmoor gate' },
  { key: 'nerathis', x: SW + 12.2, y: 0.02, z: 14.5, dx: 1, dz: 0, w: 1.24, h: 2.55, glow: '#8ff0e6', day: [0.3, 0.85, 0.8], mist: 0.45, gain: 0.95, blind: true, run: 4.4,       // against the back wall of the arcade, in a gap in its row of machines; blind: there is a wall behind it
    label: 'Nerathis', href: PORTAL_HREF.nerathis || 'https://nerathis.gpjt.dev/', arrive: 'amagasa-door', back: 'Nerathis gate' },
  { key: 'tallowwick', x: -16, y: 0, z: AV - 0.14, dx: 0, dz: 1, w: 1.24, h: 2.55, glow: '#ffe6a0', day: [1.0, 0.88, 0.56], mist: 0.42, gain: 0.8, con: 1.25, fill: 1.15, head: 3.36, blind: true, run: 5.2,       // in place of the door of the shop with the mugs, on the avenue wall opposite the market: the door is painted on that wall, 2.3 m wide and 3.26 m high, and fill and head are the plain panels that cover the rest of it
    label: 'Tallowwick', href: PORTAL_HREF.tallowwick || 'https://tallowwick.gpjt.dev/', arrive: 'amagasa-door', back: 'Tallowwick gate' },
  { key: 'interstice', x: 0, y: 0, z: 100 - 0.14, dx: 0, dz: 1, w: 1.24, h: 2.55, glow: '#f2e8cc', day: [0.95, 0.88, 0.7], mist: 0.3, gain: 0.85, fill: 1.15, head: 3.36, blind: true, run: 5.2, sill: 0.6,       // in place of the door under the big screen, in the middle of the wall at the head of the square: that door is painted on the wall too. sill: the square's floor stops 0.6 m short of the wall, so the gate lays its own
    label: 'the Interstice', href: PORTAL_HREF.interstice || 'https://interstice.gpjt.dev/', arrive: 'amagasa-door', back: 'Interstice gate' },
];
const GATE_PICTURE = { palazzo: 'portal-palazzo.jpg', hainmoor: 'portal-hainmoor.jpg', nerathis: 'portal-nerathis.jpg', tallowwick: 'portal-tallowwick.jpg', interstice: 'portal-interstice.jpg' };       // in static/pictures
for (const G of GATES) { G.ax = G.dz; G.az = -G.dx; }       // the way across the gate: toward the left of someone walking in

// The frames, their lights and their signs. Runs before the lights are baked, so each gate lights the ground around it.
function planPortal() { GATES.forEach(planGate); }
function planGate(G) {
  const { y, w, h, glow } = G, hw = w / 2, steel = { tint: [1.6, 1.6, 1.9] };
  // u: metres to the left of the middle of the gate; v: up from its sill; n: beyond its plane (negative is in front of it)
  const at = (u, v, n) => V(G.x + u * G.ax + n * G.dx, y + v, G.z + u * G.az + n * G.dz);
  const span = (u0, u1, v0, v1, n0, n1) => { const a = at(u0, v0, n0), b = at(u1, v1, n1); return [Math.min(a.x, b.x), Math.max(a.x, b.x), a.y, b.y, Math.min(a.z, b.z), Math.max(a.z, b.z)]; };
  const solid = (u0, u1, v1) => { const s = span(u0, u1, 0, v1, -0.13, 0.13); collideBox(s[0], s[1], s[4], s[5], y, y + v1); };
  for (const [a, b, inner] of [[-hw - 0.18, -hw, -hw], [hw, hw + 0.18, hw]]) {                           // two pylons, each with a line of light down its inner edge
    prop('black', ...span(a, b, 0, h + 0.22, -0.13, 0.13), steel); solid(a, b, h);
    tube('cyan', ...span(inner - 0.02, inner + 0.02, 0.08, h, -0.15, -0.11), 2.0, { d: true });
    prop('black', ...span(a - 0.03, b + 0.03, 0, 0.16, -0.2, 0.16), { d: true, tint: [1.2, 1.2, 1.5] });
    for (const v of [0.7, 1.4, 2.1]) led(at((a + b) / 2, v, -0.135), 'cyan', 0, 0.02);
  }
  prop('black', ...span(-hw - 0.18, hw + 0.18, h, h + 0.22, -0.13, 0.13), steel);                         // lintel
  tube('cyan', ...span(-hw, hw, h - 0.02, h + 0.02, -0.15, -0.11), 2.0, { d: true });
  for (const u of [-hw + 0.1, 0, hw - 0.1]) led(at(u, h + 0.11, -0.135), 'cyan', u === 0 ? 1 : 0, 0.025);
  if (G.fill) {                                                                                           // where the way is wider than the gate, plain panels close the rest
    const back = G.head ? 0.13 : 0.05;                                                                    // a gate set in a wall has panels that reach back to it, so that nothing behind them shows from the side
    for (const s of [-1, 1]) { prop('black', ...span(s * (hw + 0.18), s * G.fill, 0, h + 0.22, -0.05, back), { tint: [1.1, 1.1, 1.35] }); solid(Math.min(s * (hw + 0.18), s * G.fill), Math.max(s * (hw + 0.18), s * G.fill), h); }
    if (G.head) prop('black', ...span(-G.fill, G.fill, h + 0.22, G.head, -0.05, back), { tint: [1.1, 1.1, 1.35] });                    // and one above, up to the height head, behind the sign
  }
  if (G.sill) { const s = span(-G.fill, G.fill, 0, 0, -G.sill, 0.14); floorRect(s[0], s[1], s[4], s[5], y); }       // floor up to the wall, as wide as the panels, where the ground a visitor can walk on stops short of the gate
  hologram(SIGN.holo[G.key], at(hw + 0.2, h + 0.34 + (G.signUp || 0), -0.14), V(-(w + 0.4) * G.ax, 0, -(w + 0.4) * G.az), V(0, (w + 0.4) / 4, 0), { both: true, glitch: 0.4, gain: 1.7 });       // where it goes
  const c1 = at(0, 1.5, -0.9), c2 = at(0, 1.4, 1.2); const dim = G.dim || 1; lamp(c1.x, c1.y, c1.z, glow, 2.4 * dim, 6.5); if (!G.blind) lamp(c2.x, c2.y, c2.z, glow, 1.2 * dim, 6);        // the light that comes through
  haloQuad(at(0, h / 2, -0.05), V(3.4 * G.ax, 0, 3.4 * G.az), V(0, 4.2, 0), new THREE.Color(glow), 0.16 * dim);
  for (const u of [-hw + 0.02, hw - 0.02]) runner(at(u, 0.012, -(G.run || 7.2)), at(u, 0.012, -0.2), 0.07, UP, { color: glow, count: 9, speed: 0.32, len: 0.3, gain: 1.9, d: true });       // this way
  if (G.fog) for (const [u, n, s] of [[-0.3, -0.35, 1.0], [0.35, -0.6, 0.9], [0, -1.5, 1.1]]) { const p = at(u, 0.05, n); steamSpots.push([p.x, p.y, p.z, s]); }       // the moor's fog, creeping out along the ground
}

// The field in each gate. Runs with the other effects, after the bake.
function buildPortal() { GATES.forEach(buildGate); }
function buildGate(G) {
  const { y, w, h } = G;
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uSize: { value: new THREE.Vector2(w, h) }, uPic: { value: null }, uHas: { value: 0 }, uDay: { value: new THREE.Vector3(...G.day) }, uMist: { value: G.mist }, uGain: { value: G.gain }, uCon: { value: G.con || 1 } }]),
    vertexShader: /* glsl */`
      varying vec2 vUv;
      #include <common>
      #include <fog_pars_vertex>
      void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform vec2 uSize; uniform sampler2D uPic; uniform float uHas; uniform vec3 uDay; uniform float uMist; uniform float uGain; uniform float uCon; varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>
      float hashP(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float mistP(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hashP(i), hashP(i + vec2(1.0, 0.0)), f.x), mix(hashP(i + vec2(0.0, 1.0)), hashP(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        vec2 p = (vUv - 0.5) * uSize, q = abs(vUv - 0.5) * 2.0;                 // p in metres from the middle; q is 0 in the middle and 1 at the frame
        float r = pow(pow(q.x, 4.0) + pow(q.y, 4.0), 0.25), far = 1.0 / max(r, 0.05);       // a square-shouldered tunnel: the middle is far away
        const vec3 cyan = vec3(0.18, 0.9, 1.0), violet = vec3(0.45, 0.25, 1.0); vec3 day = uDay;       // the colour of the light that comes through
        vec3 col = mix(vec3(0.03, 0.012, 0.07), vec3(0.004, 0.003, 0.012), smoothstep(1.0, 0.2, r));
        float ring = fract(far * 2.2 - uTime * 0.5);                             // hoops of light that fall away from you, one after another
        col += mix(day, mix(violet, cyan, smoothstep(0.5, 1.0, r)), smoothstep(0.2, 0.6, r)) * smoothstep(0.0, 0.06, ring) * smoothstep(0.34, 0.06, ring) * (0.1 + 0.75 * r) * smoothstep(0.3, 0.5, r);
        float spoke = floor((atan(p.y, p.x) / 6.2832 + 0.5) * 40.0), id = hashP(vec2(spoke, 3.0));
        float dash = fract(far * 0.3 - uTime * (0.5 + id) + id * 7.0);          // sparks drawn in along the walls of it
        col += cyan * step(0.74, id) * smoothstep(0.12, 0.0, dash) * smoothstep(0.3, 0.6, r) * 0.9;
        vec2 d = p - vec2(0.0, -0.1); const vec2 arch = vec2(0.36, 0.75);          // the far end: an arched doorway, 0.72 m by 1.5 m, and the palace through it
        float sd = d.y > arch.y - arch.x ? length(d - vec2(0.0, arch.y - arch.x)) - arch.x : max(abs(d.x) - arch.x, -arch.y - d.y);
        float flick = 0.93 + 0.07 * sin(uTime * 1.7) * sin(uTime * 2.9 + 1.0), inside = smoothstep(0.02, -0.07, sd);
        vec2 ripple = vec2(sin(d.y * 9.0 + uTime * 1.3), cos(d.x * 11.0 + uTime * 1.1)) * 0.004;                      // the picture swims a little
        vec3 pic = texture2D(uPic, clamp((d + arch) / (2.0 * arch) + ripple, 0.004, 0.996)).rgb;
        float mist = mistP(d * 3.2 + vec2(uTime * 0.09, -uTime * 0.14)) * 0.6 + mistP(d * 7.0 - vec2(uTime * 0.2, uTime * 0.05)) * 0.4;       // mist drifting across the doorway,
        mist = clamp(mist * mist * 0.7 + smoothstep(-0.22, 0.0, sd) * 0.7, 0.0, 1.0);                                        // thickest round its edge
        pic = clamp((pic - 0.5) * uCon + 0.5, 0.0, 1.0);                                                                // a picture of fog is flat: uCon draws what is in it out again
        vec3 through = mix(day * 1.1, mix(pic * uGain, day * 0.6, mist * uMist), uHas);                                // until the picture has loaded, only its light
        col = mix(col, through * flick, inside);
        col += day * (exp(-max(sd, 0.0) * 9.0) * 0.16 + exp(-max(sd, 0.0) * 2.2) * 0.04) * step(0.0, sd) * flick;                      // and the glow of it on the tunnel
        col += cyan * (smoothstep(0.93, 1.0, r) * 0.6 + step(0.992, hashP(floor(vUv * vec2(26.0, 54.0)) + floor(uTime * 12.0) * 5.0)) * 1.3);       // the edge of the field, and rain sparking on it
        gl_FragColor = vec4(col * 1.25, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    fog: true, side: THREE.DoubleSide,
  });
  mat.uniforms.uTime = clockU;
  // The view through it. wwwadStatic (wwwad-core) gives the picture's address from the name place.json gives its folder. The
  // picture is asked for now and shown when it comes (uHas); a picture that never comes is no error, and the gate works without.
  const address = wwwadStatic('pictures', GATE_PICTURE[G.key]);
  arriving.push(new Promise((settled) => {
    const pic = new THREE.TextureLoader().load(address, () => { mat.uniforms.uHas.value = 1; settled(true); }, undefined, () => settled(false));
    pic.colorSpace = THREE.SRGBColorSpace; mat.uniforms.uPic.value = pic;
  }));
  G.field = mat;       // kept for the tests, which ask whether each gate has its picture
  const gate = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(Math.atan2(-G.dx, -G.dz)).translate(G.x, y + h / 2, G.z), mat);       // faces whoever walks up to it; seen from behind it looks the same
  scene.add(gate);
}

// Called every frame while walking: say where a gate leads as the visitor comes up to it, and take them there when they walk in.
function portalFrame() {
  if (portalWays.leaving) return;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);       // the way the visitor is facing
  let near = null, through = null;
  for (const G of GATES) {
    const rx = P.x - G.x, rz = P.z - G.z, ahead = -(rx * G.dx + rz * G.dz), aside = Math.abs(rx * G.ax + rz * G.az);       // ahead: how far short of the gate
    if (Math.abs(P.gy - G.y) > 0.3 || aside > G.w / 2 + 0.3) continue;
    if (ahead < 6 && ahead > 0 && fx * G.dx + fz * G.dz > 0.2) near = G;       // near it and facing it
    if (ahead < 0.6 && ahead > -0.2 && aside < G.w / 2 + 0.05) through = G;
  }
  portalWays.frame(near, through);
}
// What happens on walking in is the shared code's (wwwad-links.js in wwwad-core); this is what it needs from the street.
const portalWays = wwwadPortals({
  sign: document.getElementById('door'),
  identity: () => net.identity(),
  onStep(portal, url) { if (TEST) window.__dbg.portalTaken = url.href; return !(TEST && !TEST.portals); },       // under test, only go when the test asks for it
  onLeave() { $('fade').classList.add('on'); if (document.pointerLockElement) document.exitPointerLock(); net.leave(); },
  onReturn(portal) { $('fade').classList.remove('on'); goTo(PLACES.findIndex((p) => p[0] === portal.back)); },
});
