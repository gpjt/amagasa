
// ===========================================================================
// The way to the palace: a gate of hard light at the north end of the catwalk,
// past the door of Snack Gekko. Street hardware in cyan around a field that
// falls away like a tunnel toward an arched doorway, and through the mist in
// that doorway the palace itself, in daylight: a small picture of the other
// scene, built into the page (see build.mjs). Lights run along the walkway floor toward it.
//
// Walking into it navigates the browser to the palace's site, as clicking a
// link would (client/wwwad-links.js). The link is written once, here.
// ===========================================================================

const PORTAL = { x0: -4.22, x1: -2.98, y: 4.4, h: 2.55, z: 69.72 };       // the opening: across the walkway, just short of the railing at its end
// Where it leads. ":8766/" means "this host, port 8766": the palace served beside the street on one machine, which is how
// both are run for now (npm run serve). When the palace has an address of its own, write that here instead.
const PORTAL_LINK = { label: 'Palazzo', href: (TEST && TEST.portalHref) || ':8766/', arrive: 'amagasa-door' };       // out by the door that leads back here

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
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uSize: { value: new THREE.Vector2(w, h) }, uPic: { value: null }, uHas: { value: 0 } }]),
    vertexShader: /* glsl */`
      varying vec2 vUv;
      #include <common>
      #include <fog_pars_vertex>
      void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform vec2 uSize; uniform sampler2D uPic; uniform float uHas; varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>
      float hashP(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float mistP(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hashP(i), hashP(i + vec2(1.0, 0.0)), f.x), mix(hashP(i + vec2(0.0, 1.0)), hashP(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        vec2 p = (vUv - 0.5) * uSize, q = abs(vUv - 0.5) * 2.0;                 // p in metres from the middle; q is 0 in the middle and 1 at the frame
        float r = pow(pow(q.x, 4.0) + pow(q.y, 4.0), 0.25), far = 1.0 / max(r, 0.05);       // a square-shouldered tunnel: the middle is far away
        const vec3 cyan = vec3(0.18, 0.9, 1.0), violet = vec3(0.45, 0.25, 1.0), day = vec3(1.0, 0.8, 0.52);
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
        vec3 through = mix(day * 1.1, mix(pic * 0.72, day * 0.6, mist * 0.6), uHas);                                // until the picture has loaded, plain daylight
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
  const pic = new THREE.TextureLoader().load(PORTAL_PICTURE, () => { mat.uniforms.uHas.value = 1; });
  pic.colorSpace = THREE.SRGBColorSpace; mat.uniforms.uPic.value = pic;
  const gate = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(PI).translate((x0 + x1) / 2, y + h / 2, z), mat);       // faces down the walkway; seen from behind, from the plaza, it looks the same
  scene.add(gate);
}

// Called every frame while walking: say where the gate leads as the visitor comes up to it, and take them there when they walk in.
let portalLeaving = false, portalUrl;
function portalFrame() {
  if (portalLeaving) return;
  const { x0, x1, y, z } = PORTAL, ahead = z - P.z, onWalkway = Math.abs(P.gy - y) < 0.3 && P.x > x0 - 0.3 && P.x < x1 + 0.3;
  const door = $('door'), close = onWalkway && ahead < 6 && ahead > 0 && Math.cos(P.yaw) < -0.2;       // near it and facing it
  if (close !== door.classList.contains('on')) {
    if (portalUrl === undefined) portalUrl = wwwadPortalUrl(PORTAL_LINK.href, {});
    door.textContent = portalUrl ? 'To the ' + PORTAL_LINK.label + ' \u00b7 ' + portalUrl.host : 'The way to the ' + PORTAL_LINK.label + ' is closed';       // as a browser shows where a link goes
    door.classList.toggle('on', close);
  }
  if (onWalkway && ahead < 0.6 && ahead > -0.2 && P.x > x0 - 0.05 && P.x < x1 + 0.05) stepThrough();
}
function stepThrough() {
  const who = netIdentity(), url = wwwadPortalUrl(PORTAL_LINK.href, { arrive: PORTAL_LINK.arrive, name: who.name, colour: who.colour });
  if (!url) return;                                         // this page was opened from a file: there is no other site to go to
  portalLeaving = true;
  if (TEST) window.__dbg.portalTaken = url.href;
  if (TEST && !TEST.portals) return;                        // under test, only go when the test asks for it
  $('fade').classList.add('on');
  if (document.pointerLockElement) document.exitPointerLock();
  netLeave();
  setTimeout(() => location.assign(url.href), 280);
}
// Coming back with the browser's Back button can bring this page back exactly as it was left: faded out, at the gate.
addEventListener('pageshow', (e) => { if (e.persisted && portalLeaving) { portalLeaving = false; $('fade').classList.remove('on'); goTo(PLACES.findIndex((p) => p[0] === 'Catwalk')); } });
