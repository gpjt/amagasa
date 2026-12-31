
// ===========================================================================
// The figure a visitor from the network is drawn as: a dark coat with the hood
// up, a visor lit in their colour, and a rod that throws a dome of hard light
// in the same colour to keep the rain off. One instanced mesh of figures and
// one of domes, each figure lit from the same lamps as the walls around it.
// A figure's head, hood and visor and all, tips up and down with its
// visitor's view, so that the others can see where they are looking.
//
// The street has no people of its own. If it is to have any, they will be bots
// that connect to the server like anyone else (milestone 6 in the world-wide-wad repository's DESIGN.md).
// ===========================================================================

const VISITOR_MAX = 32;                                    // how many visitors from the network are drawn at once
let drawVisitors = () => 0;                                // set by buildPeople; draws the visitors in the list and says how many
// How high a figure's eyes are, at the middle size: its visor. A visitor sees from there (90-player.js), times the size their own
// figure is drawn at (60-visitors.js), so that two who face each other look each other in the visor. Move the visor and move this.
const EYES = 1.6;
// The head tips at the neck, as far as its visitor looks up or down, and no further than a neck goes. A visitor may look
// nearly straight up or down; past this the head stays where it is.
const NECK = 1.5, NECK_MOST = 0.6;                         // how high the neck is, in metres at the middle size; the most the head tips, in radians (34 degrees)
const COATS = [[0.022, 0.022, 0.03], [0.04, 0.032, 0.026], [0.02, 0.03, 0.045], [0.055, 0.055, 0.052], [0.06, 0.014, 0.014], [0.065, 0.058, 0.04], [0.03, 0.03, 0.03]];

// aPart: 0 coat and hood, 1 face, 3 legs and shaft, 4 visor, 5 the tip of the shaft
// aHead: 1 for what tips with the head (hood, face and visor), 0 for the rest
function figureGeometry() {                        // stands on y = 0, faces +z
  const parts = [], add = (g, part, head = 0) => { g.deleteAttribute('uv'); const n = g.attributes.position.count;
    g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1)); g.setAttribute('aHead', new THREE.BufferAttribute(new Float32Array(n).fill(head), 1)); parts.push(g); };
  add(new THREE.CylinderGeometry(0.165, 0.25, 1.14, 9).translate(0, 0.87, 0), 0);                       // coat, knee to shoulder
  add(new THREE.SphereGeometry(0.2, 9, 5).scale(1, 0.42, 0.74).translate(0, 1.43, 0), 0);               // shoulders
  add(new THREE.SphereGeometry(0.118, 9, 7).scale(1, 1.08, 1.05).translate(0, 1.6, -0.005), 0, 1);      // hood up against the rain
  add(new THREE.SphereGeometry(0.085, 8, 6).translate(0, 1.585, 0.055), 1, 1);                         // what shows of a face
  add(new THREE.BoxGeometry(0.15, 0.026, 0.03).translate(0, 1.605, 0.128), 4, 1);                      // a visor, lit or not
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.1, 0.32, 0.13).translate(sx * 0.075, 0.16, 0), 3);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 5).translate(0.12, 1.66, 0.05), 3);              // shaft
  add(new THREE.SphereGeometry(0.035, 6, 4).translate(0.12, 2.13, 0.05), 5);                            // its tip: where the dome of hard light is thrown from
  return mergeGeometries(parts, false);
}

const PEOPLE_VERT = /* glsl */`
  attribute float aPart; attribute vec3 aCoat; attribute vec3 aUmb; attribute vec3 aVis;      // coat, hard-light and visor colours
  attribute float aHead; attribute float aPitch;             // whether this point is of the head; how far this figure's head is tipped up, in radians
  varying vec3 vCol;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vec3 p = position, nrm = normal;
    if (aHead > 0.5) {                                     // tip the head about the neck: the figure faces +z, so looking up carries the visor up and back
      float c = cos(aPitch), s = sin(aPitch); vec2 q = p.yz - vec2(${NECK.toFixed(3)}, 0.0);
      p.yz = vec2(q.x * c + q.y * s, q.y * c - q.x * s) + vec2(${NECK.toFixed(3)}, 0.0);
      nrm.yz = vec2(nrm.y * c + nrm.z * s, nrm.z * c - nrm.y * s);
    }
    vec3 alb = aPart < 0.5 ? aCoat : (aPart < 1.5 ? vec3(0.09, 0.065, 0.055) : vec3(0.02));
    vec3 light = instanceColor / (1.0 + 0.55 * max(instanceColor.r, max(instanceColor.g, instanceColor.b)));       // people stay darker than the walls behind them
    mat4 mv = modelViewMatrix * instanceMatrix;
    vec4 mvPosition = mv * vec4(p, 1.0);
    vec3 n = normalize(mat3(mv) * nrm), v = normalize(-mvPosition.xyz);
    float rim = pow(1.0 - abs(dot(n, v)), 2.5), up = 0.62 + 0.38 * normalize(mat3(instanceMatrix) * nrm).y;
    vCol = light * (alb * up + rim * 0.05);                // neon catches the edge of a wet coat
    if (aPart > 3.5 && aPart < 4.5) vCol = max(vCol, aVis * 2.2);
    if (aPart > 4.5) vCol = aUmb * 2.4;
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

// Build the meshes: spare figures, none drawn until someone comes. Runs after the lights are baked, because each figure reads its light from them.
// Visitors are not colliders and draw nothing from the seeded random, so the street is laid out the same with or without them.
function buildPeople() {
  const mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), vertexShader: PEOPLE_VERT, fragmentShader: PEOPLE_FRAG, fog: true });
  const domeMat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]), vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, fog: true,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide });
  domeMat.uniforms.uTime = clockU;
  const out = [0, 0, 0], M = new THREE.Matrix4(), R = new THREE.Quaternion(), S = V(1, 1, 1), at = V(0, 0, 0), C = new THREE.Color();
  const figures = new THREE.InstancedMesh(figureGeometry(), mat, VISITOR_MAX), domes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.86, 18, 4, 0, TAU, 0, 0.92).translate(0.12, 1.31, 0.05), domeMat, VISITOR_MAX);
  for (const name of ['aCoat', 'aUmb', 'aVis']) figures.geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(VISITOR_MAX * 3), 3));
  figures.geometry.setAttribute('aPitch', new THREE.InstancedBufferAttribute(new Float32Array(VISITOR_MAX), 1));
  figures.name = 'visitors';                               // for a test to find
  const ga = figures.geometry.attributes;
  for (const mesh of [figures, domes]) { mesh.setColorAt(0, C.setRGB(0, 0, 0)); mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh); }
  domes.renderOrder = 6;
  drawVisitors = (list) => {
    const n = Math.min(list.length, VISITOR_MAX);
    for (let i = 0; i < n; i++) {
      const v = list[i];
      M.compose(at.set(v.x, v.y + v.bob, v.z), R.setFromAxisAngle(UP, v.yaw + PI), S.set(v.s, v.s * v.tall, v.s));       // a figure faces +z; a visitor's heading is the way their camera looks, which is -z
      figures.setMatrixAt(i, M); domes.setMatrixAt(i, M);
      lightAt(v.x, v.y + 1.2, v.z, 0, 0, 0, out); figures.setColorAt(i, C.setRGB(out[0], out[1], out[2]));               // the light that falls where they stand
      domes.setColorAt(i, C.setRGB(v.rgb[0], v.rgb[1], v.rgb[2]));
      ga.aCoat.setXYZ(i, v.coat[0], v.coat[1], v.coat[2]); ga.aUmb.setXYZ(i, v.rgb[0], v.rgb[1], v.rgb[2]); ga.aVis.setXYZ(i, v.rgb[0], v.rgb[1], v.rgb[2]);
      ga.aPitch.setX(i, Math.max(-NECK_MOST, Math.min(NECK_MOST, v.pitch || 0)));       // the head tips with their view, as far as a neck goes
    }
    figures.count = domes.count = n;
    if (n) { figures.instanceMatrix.needsUpdate = figures.instanceColor.needsUpdate = domes.instanceMatrix.needsUpdate = domes.instanceColor.needsUpdate = ga.aCoat.needsUpdate = ga.aUmb.needsUpdate = ga.aVis.needsUpdate = ga.aPitch.needsUpdate = true; }
    return n;
  };
}
