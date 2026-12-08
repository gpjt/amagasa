
// ===========================================================================
// Other visitors. The shared client (client/wwwad.js) talks to this site's
// server; this file turns what it reports into figures under umbrellas, a name
// over each head, and the shared chat box (client/wwwad-chat.js). If there is
// no server, none of this shows and the street is walked alone.
//
// Names and chat are untrusted text. They reach the page only through
// textContent, after wwwadCleanName, and a colour only through wwwadCleanColour.
// ===========================================================================

const SWATCHES = ['#2ee6ff', '#ff2e88', '#b06bff', '#3dff8e', '#ffb02e', '#f5f0e4'];
const visitors = new Map();                                // id -> what we draw for one other person
const net = { client: null, chat: null, state: 'closed', present: false, wantIn: false, name: '', colour: SWATCHES[0], drawn: 0 };

const NET_URL = (() => {                                   // ws(s)://this-host/ws, from the meta tag; null means single-player
  if (TEST && TEST.server !== undefined) return TEST.server || null;
  const m = document.querySelector('meta[name="wwwad-server"]');
  if (!m || !m.content || !/^https?:$/.test(location.protocol)) return null;
  const u = new URL(m.content, location.href); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
  return u.href;
})();

const remember = (key, value) => { try { if (value === undefined) return localStorage.getItem(key); localStorage.setItem(key, value); } catch (err) { /* private mode: nothing is kept */ } return null; };

// --- people coming and going -------------------------------------------------------
function visitorJoin(person) {
  if (visitors.has(person.id)) return;
  const n = typeof person.id === 'number' ? Math.abs(person.id | 0) : [...String(person.id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const name = wwwadCleanName(person.appearance.name), colour = wwwadCleanColour(person.appearance.colour);
  const el = document.createElement('div'), say = document.createElement('span'), nm = document.createElement('span');
  el.className = 'tag'; el.style.setProperty('--c', colour); el.style.display = 'none'; say.className = 'say'; nm.className = 'nm'; nm.textContent = name;
  el.append(say, nm); $('labels').appendChild(el);
  visitors.set(person.id, { id: person.id, person, name, colour, rgb: new THREE.Color(colour).toArray(), coat: COATS[n % COATS.length], s: 0.95 + (n * 7 % 9) / 100, tall: 0.96 + (n * 5 % 10) / 100,
    x: person.p[0], y: person.p[1], z: person.p[2], yaw: person.yaw * PI / 180, bob: 0, ph: 0, el, say, sayUntil: 0 });
}
function visitorLeave(person) {
  const v = visitors.get(person.id); if (!v) return;
  v.el.remove(); visitors.delete(person.id);
  if (!visitors.size) net.drawn = drawVisitors([]);
}
function visitorSays({ person, text, mine }) {             // the chat box logs it; here it also goes over the speaker's head for a while
  const v = mine ? null : visitors.get(person.id);
  if (v) { v.say.textContent = wwwadCleanText(text, WWWAD_SAY_LENGTH); v.sayUntil = clock + 7; }
}

// Called every frame while walking: tell the server where we are, ease everyone else toward where they were last seen, and place their names.
const _head = new THREE.Vector3(), _eye = new THREE.Vector3();
const TAG_METRES = 0.13, TAG_PX = 12.5;                     // a name is lettered 13 cm high in the street, which makes a short one about as wide as its owner's shoulders; 12.5 px is its size in the CSS
function visitorsFrame(dt) {
  if (!net.client) return;
  if (net.present) net.client.move([P.x, P.gy, P.z], P.yaw * 180 / PI);
  if (!visitors.size) return;
  const k = dt > 0 ? 1 - Math.exp(-dt * 10) : 1, w = canvas.clientWidth, h = canvas.clientHeight, list = [];
  camera.updateMatrixWorld();
  for (const v of visitors.values()) {
    const t = v.person.p, dx = t[0] - v.x, dz = t[2] - v.z, d = Math.hypot(dx, dz), far = d > 6;     // further than that is a jump to another place, not a walk
    const e = far ? 1 : k;
    v.x += dx * e; v.z += dz * e; v.y += (t[1] - v.y) * e;
    let turn_ = v.person.yaw * PI / 180 - v.yaw; turn_ = Math.atan2(Math.sin(turn_), Math.cos(turn_)); v.yaw += turn_ * e;
    const speed = far || dt <= 0 ? 0 : Math.min(6, d * k / dt);
    v.ph += speed * dt * 3.4; v.bob = Math.abs(Math.sin(v.ph)) * 0.02 * Math.min(1, speed / 1.2);
    list.push(v);
    if (v.sayUntil && clock > v.sayUntil) { v.say.textContent = ''; v.sayUntil = 0; }
    const dist = Math.hypot(v.x - camera.position.x, v.y + 1.6 - camera.position.y, v.z - camera.position.z);
    _head.set(v.x, v.y + 2.36 * v.s * v.tall, v.z);
    const depth = -_eye.copy(_head).applyMatrix4(camera.matrixWorldInverse).z, pxPerMetre = camera.projectionMatrix.elements[5] * h / 2 / Math.max(depth, 0.1);
    const size = clamp(TAG_METRES * pxPerMetre / TAG_PX, 0.8, 2.6);                               // to scale with the figure, but never too small to read nor so big it fills the view
    _head.project(camera);
    const shown = dist < 45 && _head.z < 1 && Math.abs(_head.x) < 1.15 && Math.abs(_head.y) < 1.3;
    v.el.style.display = shown ? '' : 'none';
    if (shown) { v.el.style.opacity = clamp((45 - dist) / 20, 0, 1).toFixed(2); v.el.style.transform = `translate(${((_head.x + 1) * w / 2).toFixed(1)}px, ${((1 - _head.y) * h / 2).toFixed(1)}px) translate(-50%, -100%) scale(${size.toFixed(3)})`; }
  }
  net.drawn = drawVisitors(list);
}

// --- arriving and leaving ourselves ------------------------------------------------
// With a server answering, do not put every arrival on exactly the same spot: step up to a metre aside, onto floor that can be stood on.
function standAside() {
  if (net.state !== 'open' && !net.present) return;
  for (let tries = 0; tries < 10; tries++) {
    const a = Math.random() * TAU, r = 0.4 + Math.random() * 0.6, [x, z] = resolve(P.x + Math.cos(a) * r, P.z + Math.sin(a) * r, P.gy), g = standAt(x, z, P.gy);
    if (g !== null && Math.abs(g - P.gy) < 0.3 && Math.hypot(x - P.x, z - P.z) < 1.2) { P.x = x; P.z = z; P.gy = P.y = g; return; }
  }
}
// Who the visitor is, to hand on to the next site through a portal: the name they are known by here, or the one they last typed.
function netIdentity() { return { name: net.wantIn ? net.name : wwwadCleanText($('name').value, WWWAD_NAME_LENGTH), colour: net.colour }; }
// Who they were at the site they walked here from (already cleaned by wwwadArrival).
function netArrive(arrival) {
  if (arrival.name) $('name').value = arrival.name;
  if (arrival.colour) { net.colour = arrival.colour; for (const b of $('swatches').children) b.setAttribute('aria-checked', String(b.dataset.colour === arrival.colour)); }
}
function netEnter() {
  if (!net.client || net.wantIn) return;
  net.wantIn = true;
  net.name = wwwadCleanText($('name').value, WWWAD_NAME_LENGTH) || 'Guest ' + (100 + Math.floor(Math.random() * 900));
  remember('wwwad.name', wwwadCleanText($('name').value, WWWAD_NAME_LENGTH)); remember('wwwad.colour', net.colour);
  net.client.enter({ name: net.name, colour: net.colour }, { p: [+P.x.toFixed(2), +P.gy.toFixed(2), +P.z.toFixed(2)], yaw: +(P.yaw * 180 / PI).toFixed(1) });
}
function netLeave() {
  if (!net.client || !net.wantIn) return;
  net.wantIn = false;
  net.client.leave();
}

function bindNet() {
  // the name box and the umbrella colours on the title card
  const box = $('name'), row = $('swatches');
  box.value = wwwadCleanText(remember('wwwad.name') || '', WWWAD_NAME_LENGTH);
  const kept = remember('wwwad.colour'); net.colour = wwwadCleanColour(kept, 'none') !== 'none' ? wwwadCleanColour(kept) : SWATCHES[Math.floor(Math.random() * SWATCHES.length)];
  SWATCHES.forEach((c, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', 'Colour ' + (i + 1)); b.style.setProperty('--c', c); b.dataset.colour = c;
    b.setAttribute('aria-checked', String(c === net.colour));
    b.addEventListener('click', () => { net.colour = c; for (const o of row.children) o.setAttribute('aria-checked', String(o === b)); });
    row.appendChild(b);
  });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !$('enter').disabled) { e.preventDefault(); box.blur(); $('enter').click(); } });

  if (!NET_URL) return;
  net.client = wwwadConnect({ url: NET_URL });
  net.chat = wwwadChat({ client: net.client, container: $('chat'), buttonClass: 'chip',
    onOpen() { keys.clear(); closePlaces(); if (document.pointerLockElement) document.exitPointerLock(); },      // stop walking and free the mouse while typing
    onClose(byUser) { if (byUser) canvas.focus({ preventScroll: true }); } });                                      // and hand the keys back to walking afterwards
  net.client.on('status', ({ state }) => {
    net.state = state; net.present = state === 'present';
    document.body.dataset.net = net.present ? 'on' : 'off';
    if (state === 'open' || state === 'present') $('who').hidden = false;       // there is a server: offer a name
    if (state === 'closed') { $('who').hidden = true; net.drawn = drawVisitors([]); }
    if (net.present && !TOUCH && !hintGone) $('hint').textContent = 'W A S D or arrows to walk, drag to look (or click to hold the view), Shift to hurry, Enter to chat';
  });
  net.client.on('join', visitorJoin);
  net.client.on('leave', visitorLeave);
  net.client.on('say', visitorSays);
}
