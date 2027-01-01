// ===========================================================================
// Other visitors. The shared code (wwwad-visitors.js in wwwad-core) keeps the list of
// who is here, their names over their heads and the chat box; this file tells
// it about the street. The figures under umbrellas are drawn by drawVisitors
// in 47-people.js. If there is no server, none of this shows and the street is
// walked alone.
// ===========================================================================

// --- everything else ---------------------------------------------------------------
// Who is here, their names and what they say, the name box and the chat: the shared code in wwwad-visitors.js in wwwad-core.
const net = wwwadVisitors({
  url: tour ? null : TEST && TEST.server !== undefined ? TEST.server || null : wwwadServerUrl(),       // a tour is walked alone (55-tour.js); a test can name a server, or say there is none
  camera, view: canvas, headHeight: 2.36,
  me: () => [P.x, P.gy, P.z, P.yaw, P.pitch],              // where this visitor is, and the way they look: round, and up or down
  draw: (list) => drawVisitors(list),
  dress(v, n) { v.rgb = new THREE.Color(v.colour).toArray(); v.coat = COATS[n % COATS.length]; },       // the umbrella's colour as the shaders want it, and a coat (47-people.js)
  ...((el) => ({ labels: el('labels'), who: el('who'), nameBox: el('name'), swatchRow: el('swatches'), chat: el('chat') }))((id) => document.getElementById(id)),       // the page's elements
  privacy: 'https://wwwad.gpjt.dev/privacy.html',          // what these sites keep, log and send: a "Privacy" link, last in the row of buttons
  chatOptions: { buttonClass: 'chip',
    onOpen() { keys.clear(); closePlaces(); },      // stop walking while typing
    onClose(byUser) { if (byUser) canvas.focus({ preventScroll: true }); } },                                      // and hand the keys back to walking afterwards
  onJoin() { standAside(); },
  // The view is at the eyes of the figure the others see. Each visitor's figure is drawn at a size of its own (v.s and v.tall, in
  // drawVisitors), and core says here what this visitor's is. The street takes no avatars, so `figure` is null; the line is the
  // site template's whole, for the day it does.
  worn: (figure, drawn) => walker.setBody(figure ? { eye: figure.eyes, fore: figure.fore, aft: figure.aft } : { eye: EYES * drawn.s * drawn.tall }),
  onStatus() { walker.refreshHint(); },                    // while there is a server, the hint says how to chat
});

// With a server answering, do not put an arrival on top of someone: if anyone is within a metre, step up to a metre aside, onto floor that can be stood on.
function standAside() {
  if (!net.joined || (net.state !== 'open' && !net.present)) return;       // a watcher has no body to be in anyone's way
  if (![...net.visitors.values()].some((v) => Math.hypot(v.person.p[0] - P.x, v.person.p[2] - P.z) < 1 && Math.abs(v.person.p[1] - P.gy) < 2)) return;       // and only if someone is standing here already
  for (let tries = 0; tries < 10; tries++) {
    const a = Math.random() * TAU, r = 0.4 + Math.random() * 0.6, [x, z] = resolve(P.x + Math.cos(a) * r, P.z + Math.sin(a) * r, P.gy), g = standAt(x, z, P.gy);
    if (g !== null && Math.abs(g - P.gy) < 0.3 && Math.hypot(x - P.x, z - P.z) < 1.2) { P.x = x; P.z = z; P.gy = P.y = g; return; }
  }
}
