import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';

// ---------------------------------------------------------------------------
// Amagasa-dori: a walkable, entirely procedural backstreet on a rainy night.
// Units are metres. +Y is up; the street runs along Z, the avenue under the
// railway crosses it along X at z = 0.
//
// Nothing here is lit at run time. Every sign, shop window and lantern is entered
// in a list of lamps, and their light is worked out once per vertex when the page
// loads, so a phone only has to draw textures.
// ---------------------------------------------------------------------------

const TEST = window.__SCENE_TEST__ || null;           // set only by the headless test harness
const canvas = document.getElementById('view');
const TOUCH = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

const Q = {                                           // quality tier: phones get the lighter one
  maxPixelRatio: TOUCH ? 1.6 : 2,
  reflection: TOUCH ? 512 : 1024,
  rain: TOUCH ? 2400 : 4800,
  anisotropy: TOUCH ? 4 : 8,
  msaa: TOUCH ? 0 : 4,                              // on the off-screen target; phones go without
};
if (TEST) Object.assign(Q, { maxPixelRatio: 1, reflection: 512 }, TEST.q || {});

// --- small maths helpers ------------------------------------------------------
const PI = Math.PI, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261207);                    // one seeded stream: the street is the same on every visit
const rr = (a, b) => a + (b - a) * rand();
const ri = (a, b) => Math.floor(rr(a, b + 1));
const pick = (arr) => arr[(rand() * arr.length) | 0];
const chance = (p) => rand() < p;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// --- renderer, scene, camera ----------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
let pixelRatio = Math.min(window.devicePixelRatio || 1, Q.maxPixelRatio);
renderer.setPixelRatio(pixelRatio);

const scene = new THREE.Scene();
// The mist is light too. HAZE is its brightness before the tone curve, which is how the scene is
// normally drawn (off screen, then developed); HAZE_OUT is the same mist after the curve, for
// devices that have to draw straight to the screen.
const HAZE = new THREE.Color().setRGB(0.034, 0.024, 0.062);
const HAZE_OUT = (() => {
  const m1 = [0.59719, 0.35458, 0.04823, 0.07600, 0.90834, 0.01566, 0.02840, 0.13383, 0.83777], m2 = [1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602];
  const mul = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  let v = mul(m1, [HAZE.r, HAZE.g, HAZE.b].map((x) => x * renderer.toneMappingExposure / 0.6));
  v = mul(m2, v.map((x) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.4329510) + 0.238081)));
  return new THREE.Color().setRGB(clamp(v[0], 0, 1), clamp(v[1], 0, 1), clamp(v[2], 0, 1));
})();
scene.background = new THREE.Color(0x05050a);
scene.fog = new THREE.FogExp2(HAZE, 0.0105);

const camera = new THREE.PerspectiveCamera(62, 1, 0.12, 2600);
camera.rotation.order = 'YXZ';
camera.layers.enable(1);                              // layer 1 = small or see-through things the wet street does not mirror

const clockU = { value: 0 };                          // one shared time uniform for every animated shader

// Files that arrive after the page: the views through the gates (49-portal.js), which are pictures served beside it. One
// promise a file, settled when the file has come or been given up; none ever fails. The tool that takes pictures waits for
// them all (__dbg.loaded in 90-player.js), so that a picture shows the same thing each time.
const arriving = [];
