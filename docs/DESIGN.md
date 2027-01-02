# Amagasa Street

A backstreet on a rainy night, lit by its signs. The street runs under a
maglev viaduct to an avenue; off it are a noodle counter, a game arcade,
a shrine alley, a drinking alley and a market under the tracks; above it
a catwalk, skybridges and a big screen. Drones and a patrol craft pass
overhead, and koi swim in the air. Other visitors are hooded figures,
each under an umbrella of hard light in their own colour.

It is a World-wide WAD site. The project's decisions are recorded in
`DESIGN.md` of the `world-wide-wad` repository, by number; this note
is about this place only.

## Where it came from

The street was one of the project's first two scenes, written in a chat
session and published as a single page, then kept in `world-wide-wad`
(as `scenes/amagasa`). Presence and chat were built there in the street
first (milestone 1), then its portals, and the shared libraries were
drawn out of it and the other scenes. It was deployed from that
repository on 10 December 2026.

On 14 December 2026 it was moved here with its history, the last of the
three walking sites to get a repository of its own (decision 24; after
Hainmoor and the palace). It now takes the protocol client, the chat
box, the visitors code, the portal links and the server from
`wwwad-core`, and walking from `wwwad-walk`, both as git dependencies
pinned to a commit. The scene's own files did not change in the move,
apart from comments and two test hooks; its walking routes
(`test/routes.json`, `test/routes2.json`) pass unchanged.

## What the move showed

1. **It went as the other two did.** Core's client files and
   `wwwad-walk` replaced the copies in `world-wide-wad` with nothing in
   `src/` having to change. (Shown by this repository's tests.)
2. **The test tools were copied a fifth time**, from the palace's, with
   names, settings and positions changed, and `robust.cjs`, which only
   the street has. Giles, 13 December 2026: the duplication is to be
   addressed now that the street has moved; how is recorded as open in
   `world-wide-wad`'s design note.
3. **The portal test checks this side only**, with plain web servers
   standing in for the other three sites. No test anywhere walks a
   browser from one real site into another.

**Since then (14 December 2026):** the copied test tools are gone from
this repository. They are shared: wwwad-core's `test/tools/` and
wwwad-walk's, run from `node_modules` and told about this site by
`test/site.cjs`. The checks are the ones the copies made, by name, apart
from two in the published-page test that were each split in two. What
the tools need of a page is now written down, in each library's
`docs/TESTING.md`.

## The files

Test flag `window.__SCENE_TEST__`; served on port 8765. No lights at
runtime: lighting is baked into vertex colours. Nearly everything is
drawn by a shader material of the street's own: one is made in 18
places in `src/` (counted on 1 January 2027; this note said 17
materials until then, and some of the 18 make more than one).
Post-processing: bloom, a colour grade, FXAA or MSAA.

- `00-core.js` renderer, quality settings (`Q`), fog, camera, seeded
  random, and the list of files still on their way (`arriving`)
- `10-paint.js` sign atlas; the signs' three fetched typefaces (`fetchLettering`), with the device's own Japanese font and then Latin wording as fallbacks (`HAS_JP`)
- `12-surfaces.js` surface textures, facade painter, shop-front atlas
- `20-bake.js` the lighting model and shaders; `colliders`, `floors`
- `30-kit.js` the building kit: quads, boxes, signs, cables, holograms
- `40-city.js` street grid, buildings, towers; calls the place builders
- `45-places.js` avenue and maglev viaduct, noodle bar, arcade, shrine
  alley, drinking alley, catwalk, plaza
- `46-future.js` rooftop clutter, skybridges, market, holograms
- `47-people.js` the instanced figure a visitor is drawn as (the street
  has no people of its own)
- `48-flyers.js` drones and a patrol craft with searchlights
- `49-portal.js` the three gates of hard light: to the palace at the
  north end of the catwalk, to Hainmoor across the dead end of the
  drinking alley, to the Interstice in the doorway under the big
  screen.
  `GATES` holds each one's position, the way it faces, its colours and
  its link; one set of code draws them all, and names the destination as
  the visitor comes up. The view through each is a picture, asked for as
  the gate is made ("The views through the gates", below)
- `50-fx.js` sky, wet ground, rain, steam, train, koi, big screen, post
  chain
- `55-tour.js` tours: views for Giles to look at, opened by the
  page's address ("Done since the move", 18)
- `60-visitors.js` what core's visitors code needs to know about the
  street, with the hooks that stop walking while the chat box is open
  (the figure is in `47-people.js`)
- voice chat and the sound controls are not here: they are
  wwwad-core's `client/wwwad-voice.js` and `client/wwwad-sound.js`,
  which began here as `62-voice.js` and `64-sound.js` ("Voice: a
  first cut" and "The sound controls", below). `90-player.js` tells
  them of the street: where people are, the rain, the reverb
- `90-player.js` the places, what wwwad-walk needs to know about the
  street (its ground rule: floors only), then sound, the quality tuner,
  the frame loop, start-up and the tests' hooks

Beside `src/`, `static/pictures/` holds the three views through the
gates. They are not built into the page: the server sends them.

## Things to know before editing it

- **There are no lights.** Each sign, window and lantern calls
  `lamp(x, y, z, colour, power, reach)`. When geometry is merged,
  `lightAt` bakes those lamps into vertex colours. Adding a bright thing
  without a lamp leaves its surroundings dark; adding geometry after
  `flushBatches()` leaves it unlit.
- **Layout is seeded random** (`rand`, seed 20261207). Adding or
  removing a call that draws from it re-rolls everything placed
  afterwards. More draws from it than one would think: every lit
  panel (`signGeo`) and every tube of light takes one for its
  flicker. Something added in the middle of the build can be given
  its own (`phase` on a sign; "The gate to Nerathis" has a case).
  After any such change, run `npm run test:walk` and look at
  every Place. Other visitors draw nothing from it and are not
  colliders, so layout and routes are the same with or without them.
- **Where there is no floor you cannot walk.** `colliders` holds boxes
  and posts; `floors` holds walkable surfaces, whose height may be a
  function for ramps and stairs.
- **Layer 1 is detail** that the wet-street mirror skips.
- **The page tunes itself.** `giveUp()` sheds quality in steps when
  frames are slow: pixel ratio, MSAA, FXAA, mirror refresh rate, bloom.
  `test/robust.cjs` walks down the whole ladder.
- **Fallbacks exist** for no float render targets, no Japanese font, and
  WebGL or the library failing to load (`window.__fail`).
- The koi path and the drone loops are hand-tuned to avoid each other
  and the signs.
- **The portal pictures are renderings of the other sites' scenes**,
  kept as files beside the page: "The views through the gates", below,
  says how the gates use them and how each is remade.
- **A gate names the place it leads back to** (`back` in `GATES`), and
  each other site's portal here asks for that place by name
  (`#arrive=palazzo-gate`, `#arrive=hainmoor-gate`,
  `#arrive=interstice-gate`; each read in that site's source on 1
  January 2027). A name the street does not have puts the visitor
  at "The street" (`walker.startPlace` in `90-player.js`), as an
  old link asking for "Tallowwick gate" or "Nerathis gate" would.
  Those three places are left out of the Places menu (`OFF_MENU` in
  `src/90-player.js`), so that the gates are found by walking: decision
  25 in `world-wide-wad`'s design note, 14 December 2026. Until then the
  gate to the palace had no place of its own and shared "Catwalk".
  Renaming one of those three places, or "The street", breaks the way in from another
  site, which no test here can see.
- All signage is invented: no real brands.

## The views through the gates

Each gate shows the place it leads to: a small picture of that site's
scene, because code here cannot draw another site's scene. The three
are `portal-palazzo.jpg` (30 kB), `portal-hainmoor.jpg` (15 kB) and
`portal-interstice.jpg` (57 kB: a pen drawing, all fine lines, which
does not pack down as the others do), in `static/pictures/`.

**They are files beside the page, since 17 December 2026** (decision 30
in `world-wide-wad`'s design note; wwwad-core's `docs/STATIC.md` is the
account of such files). Until then the build wrote them into the page
as text, and the page was 413 kB; without them it was 340 kB. (It is
502 kB on 1 January 2027, 227 kB of that the shared code, which has
gained voice, the sound controls and much else since.) `place.json`
lists the folder under `static`, with the name `pictures` and the
address `/static/pictures/`. The build writes that name and address
into the page (`build.mjs`), and `49-portal.js` asks for each picture by name
(`wwwadStatic('pictures', ...)`) as it makes the gate. The gates
themselves are drawn exactly as before.

- **A gate does not wait for its picture.** The place starts without
  them. Until a picture has come, and for good if it never does, the
  doorway shows the plain light of the place beyond (`uHas` in the
  gate's shader), and the gate leads there all the same.
- **Everything in `static/pictures/` is public**, sent to anyone who
  asks. Put nothing there that is not meant to be published.
- **A picture's name is in two places**: the file's own, and
  `GATE_PICTURE` in `49-portal.js`. A name that matches no file fails
  `npm test`: the shared tools count a file the page asked for and did
  not get as a failure.
- **Opened from disk, with no server, the gates have no pictures.** A
  browser will not give a page opened from disk a picture to draw a 3D
  scene with (seen in Chromium, which refuses it as a request to
  another origin, whether or not the file is there). The place is
  otherwise the same. While the pictures were in the page this did not
  arise. Giles, 17 December 2026: opening the page from a file is an
  edge case that need not be supported, there being no other people
  and no sign-in that way either.
- **The tests' hooks.** `__dbg.loaded()` settles when every picture has
  come or been given up, and says which came; `__dbg.gates()` says
  which gates are showing theirs. `test/gates.json` requires all three
  and pictures each gate; `test/gates-without.json` has the tools
  withhold the files, requires none, and takes the same pictures
  (`npm run test:pictures`). `test/robust.cjs` waits for `loaded()`
  before it first counts textures.
- **Who sends them** is a matter for whoever deploys: the site's own
  server by default, and nginx as `docs/DEPLOY.md` has it.

**Where each picture comes from.** Each is rendered from the other
site's scene, in that site's repository, and copied here. These are the
commands as they were recorded when each was made; they have not been
run again since.

- The palace, in `gpjt/palazzo`:

  ```
  npm run shot -- '{"w":216,"h":450,"shots":[{"out":"shots/portal_view.jpg","ui":0,"intro":0,"fov":40}]}'
  ```

  and copy its `shots/portal_view.jpg` over
  `static/pictures/portal-palazzo.jpg` here.
- The moor, in `gpjt/hainmoor` (remade on 22 December 2026 at its
  commit `ed5df1a`, in a copy of that repository, so as to leave
  nothing behind in a repository another session keeps):

  ```
  npm run shot -- '{"w":216,"h":450,"shots":[{"out":"shots/portal_view_tall.jpg","ui":0,"walk":[0.4,11.5],"yaw":352,"pitch":6,"part":0.4,"clock":1205,"t":4}]}'
  ```

  and copy its `shots/portal_view_tall.jpg` over
  `static/pictures/portal-hainmoor.jpg` here. The moor was made
  again from 20 December 2026 (a ring of stones in fog that parts
  and shuts, drawn as a watercolour), and its own notes say that
  each site showing it through a door needs its picture remade.
  This one is from "The ring" there, looking at the two tall
  stones, with the fog held two fifths open (`"part":0.4`). With
  the fog shut, which is how the moor mostly is, the stones were
  all but lost behind the mist this gate adds of its own: both were
  tried in the gate and looked at (`shots/gate_hainmoor.png`).
  Nothing in `49-portal.js` changed: the gate's mist and contrast
  are as they were set for the old picture, which was as pale.
  Until then the picture was of the first moor, a henge with
  lintels, taken from `"walk":[-0.5,27],"yaw":0,"pitch":9`.
  Deployed by Giles on 22 December 2026, who looked at the gate
  there: "they look great".
- The Interstice, in `gpjt/interstice` (made on 18 December 2026 at
  its commit `f801e06`, in a copy of that repository, so as to leave
  nothing behind in a repository another session keeps):

  ```
  npm run shot -- '{"w":216,"h":450,"shots":[{"out":"shots/portal_view.jpg","ui":0,"place":5,"pitch":7,"fov":44,"t":3}]}'
  ```

  (`npm run shot` builds first there) and copy its
  `shots/portal_view.jpg` over `static/pictures/portal-interstice.jpg`
  here. Place 5 there is "Amagasa door", just inside its door to this
  street: the picture looks across the well of the tower to the far
  wall, where its door to Tallowwick is, which is the patch of colour
  in the middle.

A replaced picture needs no build: the page holds only its name.

**Pictures of the street that others show** are made here. The one the
palace and Hainmoor both show (their two files, each
`static/pictures/portal-amagasa.jpg`, were the same byte for byte in
the checkouts beside this one on 1 January 2027):

```
npm run shot -- '{"w":328,"h":400,"shots":[{"out":"shots/portal_view.jpg","ui":0,"walk":[0.8,30],"yaw":0,"pitch":14,"t":4}]}'
```

and the one that stood in the doorway of `wwwad-site-template`'s
courtyard until 19 December 2026, when that doorway was given to the
Interstice (kept here as the record; nothing shows it now):

```
npm run shot -- '{"w":320,"h":440,"shots":[{"out":"shots/portal_view_for_template.jpg","ui":0,"walk":[0.8,30],"yaw":0,"pitch":14,"t":4}]}'
```

The Interstice shows the street through its door too, but not by a
picture made here: it paints one of its own, which is not a likeness
(`tools/amagasa-picture.cjs` there; its `docs/DESIGN.md` says why).
A change to the street means nothing to remake for it.

## The gate to the Interstice

Added on 18 December 2026. The Interstice (`gpjt/interstice`; decision
31 in `world-wide-wad`'s design note) is the project's hub: a tower
with a door to every site, so that a site with one portal, to it, is
joined to all the rest. It had a door to this street already; this is
the way back.

- **Where.** Giles chose the spot: the door under the big screen, in
  the middle of the wall at the head of the square, the one with the
  green 営業中 sign. The gate's sill is at (0, 99.86), and a visitor
  walks north into it. From "Big screen" in the Places menu it is
  straight ahead, past the bench.
- **That door is paint, not geometry.** A building's shop front is
  one textured panel a module (`building` in `40-city.js`), and the
  door is the middle one, from -1.5 to 1.5: a painted door 2.3 m wide
  and 3.26 m high. Nothing of the wall was changed. The gate stands
  0.14 m in front of it, and plain dark panels cover the rest of the
  painted door and its sign: one each side (`fill`, as the gate to the
  moor has) and one above, behind the gate's own sign (`head`). They
  reach back to the wall, so that no edge of the door shows from the
  side. The hazard stripe above is as it was.
- **The square's floor stopped short of the wall.** A visitor could
  come no nearer that wall than 0.93 m (`floorRect(-14, 14, 84, 99.4)`
  in `40-city.js`; Giles, walking up to the door, was stopped at
  99.1), and a gate takes whoever comes within 0.6 m of it. So this
  gate lays a floor of its own (`sill` in `GATES`, new with this
  gate): 2.3 m wide, as wide as the panels, from the square's edge to
  the wall. The rest of the square's edge is where it was. It makes a
  shallow recess: someone pressing along the wall inside it is stopped
  at its end and steps back to go on, as at any corner.
- **It is the same gate as the others**: the same frame, field and
  size, a sign that says 狭間 INTERSTICE beside a flight of stairs,
  a light the colour of paper, and lights along the ground toward it
  that stop short of the bench.
- **The place "Interstice gate"** is 2.4 m in front of it, facing back
  down the street, and is left out of the Places menu like the other
  gates'. `place.json` lists it. The Interstice's door asked for
  "The street" as built, and asks for `interstice-gate` since that
  site's change of 19 December 2026.
- **It asks the Interstice for `amagasa-door`**, the place there that
  is just inside its door to this street.
- **The seeded layout.** A gate draws from the stream (its light tubes
  and its sign), and the gates are the last things the city builds, so
  nothing that stands on the street moves when one is added or taken
  away. What the effects code draws afterwards is re-rolled
  (`50-fx.js`): where each raindrop falls, the timing of each puff of
  steam, and the distant air traffic. "What has and has not been
  checked" says how that was checked.

## The gate to Tallowwick

**The street had one from 17 to 18 December 2026, and has none now.**
Tallowwick (`gpjt/tallowwick`, a market town, built by Giles with
another coding agent) had a portal to this street from the day it was
made, and the gate was the way back. It stood in the doorway of the
shop with the mugs in its window, on the avenue wall across from the
market under the tracks, its sill at (-16, 6.36), with a place
"Tallowwick gate" 2.4 m in front of it. It was deployed on 17
December, and Giles went through it and back.

Giles had it taken out on 18 December 2026, when the gate to the
Interstice was built and before that was deployed. The reason, as
Giles confirmed that day: the way to Tallowwick is now through the
Interstice, which has a door to it. That is what the Interstice is
for (decision 31: the number of portals needed to join every site to
every other was becoming unwieldy).

- **What went:** the gate (its line in `GATES`), its sign, its
  picture `portal-tallowwick.jpg`, the place "Tallowwick gate" (from
  `PLACES`, `OFF_MENU` and `place.json`), and its entries in the
  tests. The shop's painted door, which the gate's panels had
  covered, shows again; it was never changed.
- **What stayed:** `head`, the panel above a gate set in a wall,
  which that gate brought and the gate to the Interstice uses. And
  its three walking routes at that wall (one in `test/routes.json`,
  two in `test/routes2.json`): they pass as recorded without the
  gate, which shows the wall is walked as it was, and they go on
  guarding it.
- **Tallowwick's portal to this street went too**, by that site's
  own change: its one portal leads to the Interstice (read in its
  source on 1 January 2027).

## The gate to Nerathis

**The street had one from 12 to 19 December 2026, and has none now.**
It stood against the back wall of the game arcade, in a gap made for
it in the back row of machines, with a place "Nerathis gate" in front
of it; Nerathis's portal to the street was in the northern opening of
its tower, the Light.

Giles had both taken out when Nerathis got its portal to the
Interstice: the Light's opening was given to the palace (whose door
to Nerathis stands in its lake, so that way meets water at both
ends), which left this gate with nothing leading back to it. The way
between the street and Nerathis is now through the Interstice.

- **What went:** the gate (its line in `GATES`), its sign, its
  picture `portal-nerathis.jpg`, the place "Nerathis gate" (from
  `PLACES`, `OFF_MENU` and `place.json`), and its entries in the
  tests.
- **The two machines are back in the row**, and the row is one
  obstacle again, as it was before 12 December (`buildArcade` in
  `45-places.js`).
- **They draw nothing from the seeded stream.** A machine draws three
  times: once for the colour of its body, and once for the flicker of
  each of its two lit panels. Taking the two out on 12 December took
  six draws out of the stream; putting them back as ordinary machines
  would have put six in, and re-rolled what is built after the
  arcade. So these two are given their colour and their flicker
  (`fixed` in `cabinet`, `phase` in `signGeo`). **This was got wrong
  first**: given only their colours, they still drew four times, and
  the comparison of vertices below showed a mesh elsewhere 48
  vertices short. No route failed, so the routes alone would not have
  caught it.
- **`run`, a gate's shorter line of lights, has no user now**; it is
  left in `planGate`, as `head` was.
- **The picture of the street that Nerathis showed** is no longer
  shown there. The palace and Hainmoor still show it.

## Voice: a first cut

Built on 19 December 2026, as the first page to speak the voice part
of the protocol (milestone 8, and decision 32, in `world-wide-wad`'s
design note; `VOICE.md` there has the measurements and the trials on
real devices that the figures below come from; wwwad-core's
`docs/PROTOCOL.md`, "Voice", is what the server does). Giles asked for
something to play with, **ugly on purpose so that nobody takes it for
finished**, with the questions of design put off. It is to be worked
over here, then tried in a second site, and only then made into
something sites share.

`place.json` turns voice on for the street: `"voice": {"radius": 12}`,
so a voice carries twelve metres. The radius is a first guess.

**What a visitor saw, on 19 and 20 December 2026.** A denizen had a
yellow bar at the top with buttons in capitals, SEND MIC VOICE CHAT
and LISTEN TO VOICE CHAT, and later TUNE SOUND, which opened a panel
of numbers to be tuned by ear. They were ugly on purpose and are
gone: "The sound controls", below, took their place on 20 December.
What follows in this section, how voice works and what was tried, is
as it stands.

**The voice code and the sound controls are wwwad-core's now** (21
December 2026): `client/wwwad-voice.js` and `client/wwwad-sound.js`
there, with its `docs/VOICE.md` as the guide. They began here as
`src/62-voice.js` and `src/64-sound.js`, went to Nerathis as a second
site, and then to core, which was the order Giles set. What follows
is kept as the record of how they came to be as they are; where it
names those two files, read core's. What is still this site's: the
rain and its level, the reverb's numbers and the radius, where the
box sits (`src/page.html`), and the pin and full-screen buttons,
whose pictures and round look are core's too since 22 December
(`client/wwwad-icons.js`: `wwwadIcon`, called in `90-player.js`). The
controls now make their own buttons and bring their own styles, as
the chat box does, taking colours from the same variables; the
street's page gives them two empty elements, `#sound` and
`#soundBox`. Which side a voice is on is now worked out from the
view's right-hand side in three dimensions, where it was the way the
view looks along the ground. Nothing a visitor meets was meant to
change, and what their browser remembered carries over.

**How it works** (`src/62-voice.js`, which is given the connection
and where people are, draws nothing, and knows nothing else of the
street):

- A voice connection, the second WebSocket, is open while the
  visitor is listening or speaking, and asked for again whenever it drops.
- **Sending.** The microphone is opened with the browser's echo
  cancelling, noise suppression and automatic gain all on, and is kept
  open while SEND is on. It is cut into pieces of 20 ms and each is
  packed as Opus at 24 kbit/s by the browser's own encoder. A gate
  sends only the pieces in which the visitor is speaking: those louder
  than ten decibels over the room's own level, which it follows (a
  phone turns a quiet room up a long way, so no fixed level would do),
  with the three pieces before the first loud one and half a second
  after the last, so that words are not clipped.
- **Listening.** Each speaker has a decoder of their own. Their sound
  is played 120 ms behind its arrival, further behind for a while
  after it has run dry, and what arrives in a pile after a stall is
  thrown away. A pause in someone's speech is played as the same
  pause.
- **Volume** is full within a metre and a half and falls evenly to
  nothing at the radius, measured in a straight line with height
  counted, as the server measures it (since 21 December 2026; see
  "Height counts", below). Until then both measured along the
  ground, and someone on the catwalk was heard by someone under it
  as if from beside them. Neither the server nor this knows of
  floors or walls.
- **Which side** (added later on 19 December 2026, at Giles's word:
  "A speaker's voice should come from the side where the speaker
  is"). Someone to the right of the way the view is looking is
  heard at full volume in the right ear and less in the left, down
  to three tenths for someone square to the side. It is never all
  in one ear, and nobody is made louder by it: only the far ear is
  made quieter. Someone straight ahead sounds the same as someone
  straight behind. Nearer than about a metre and a half the effect
  eases off to nothing, since two people on one spot have no side.
  The three figures are guesses. The street tells the voice code
  which way the view looks (`facing`); a site that does not gets
  every voice in the middle. On one loudspeaker, where the two ears
  are added together, someone to the side comes out a little
  quieter than someone ahead.
  Tried by Giles the same evening, on headphones, speaking into his
  phone: "That worked well". Kept as a possible later addition, not
  built: a delay of under a millisecond to the far ear, the other
  cue ears use for direction. (It was built the next day after
  all, as a tick box in the tuning panel, off unless ticked.)
- **Reverb** (built 20 December 2026; Giles: "it would be nice to
  add... Different scenes will want different amounts"). The place
  answers a voice. One echo is shared by every voice a listener
  hears; it is made in the page from noise that dies away, not from
  a recording of a real room (his choice, with a recording left as
  a later option for a site that wants a sound of its own). It
  comes from all round, the same whichever side the speaker is on,
  so it narrows the difference between the ears a little. **A
  far-off voice is more echo and less voice** (his choice): the
  echo fades with distance more slowly than the voice does, and
  both are gone at the edge of earshot, where the server stops
  sending. **One setting for the whole street** (his choice); not
  yet different under the railway. It is all the listening page's
  doing: nothing of it is in the protocol or the server, and a site
  says how much its place echoes in what it passes the voice code
  (`tune`).
- **The numbers were tuned by ear, in a panel** (Giles's idea, 20
  December 2026: "I can play around until I have something I'm
  happy with, and give you all of the numbers in one go"). The panel
  became the "Advanced" part of the sound menu, which is "Tuning"
  since 2 January 2027 and shown only at `?sound=tune` ("The sound
  controls", below). **The values
  everyone gets are Giles's, by ear on 20 December 2026, "a starting
  point"**: he found it hard to judge while both talking and
  listening, and means to tweak them. Reverb: amount 0.15, length
  1.1 s, brightness 2,200 Hz, starting after 15 ms, fading with
  distance at 0.25 (so it carries a long way); these are the
  street's own, in `90-player.js`. The far ear: volume 0.3, and the
  delay on, at 1 ms; these are in the voice code, for any site.
- **The street's own sound** (the rain) is a separate thing, and
  neither is turned down for the other. On 19
  December 2026 Giles found a voice from his phone "too low in the
  mix" on his desktop with the rain on: audible, but the speaker had
  to speak up. What was done about it, at his word: **the rain is
  four fifths as loud as it was** (and since 20 December three
  fifths of that again, below), always, since it was "pretty loud
  anyway, regardless of the voice chat". Tried first and taken out:
  turning the rain down under a voice and back up in the silences
  (deployed for an hour; "very distracting"), and playing voices
  twice as loud (never deployed; their loudness "felt about right as
  it was").
- **A known limit, accepted by Giles: with the microphone open and
  no headphones, keep the street's sound off.** With the rain coming
  out of a phone's loudspeaker while its microphone was open, the
  sound went "kind of underwatery" (19 December 2026). The likely
  cause, not looked into, is the browser working to take the rain
  out of what the microphone hears. Giles: "There is no need for us
  to go through contortions to make things work with the sound on
  loudspeaker." Nothing is built for it, and the page does not yet
  say so to a visitor.
- **Someone who stops being a denizen** (they leave, or the server
  goes away) has their microphone let go at that moment (Giles: "I
  imagine that is what they would want"), and its button goes. When
  they are a denizen again a notice offers to turn it back on: it is
  never turned on for them. Listening is only a wish and takes up
  again by itself. The first version waited fifteen seconds before
  letting the microphone go, so as to ride out a restart.

**Checked** (`test/voice.cjs`, two headless Chromiums, each with a
sound file for a microphone; the controls it presses are the ones in
"The sound controls"): the listener is sent the speaker's voice,
plays it, and what comes out is not silence; silence is not sent;
the speaker is sent nothing of their own; out of earshot nothing
arrives, and back in earshot it does; a voice is louder in the ear
on its speaker's side, in the other ear when the listener turns
round, and even when she is straight ahead; with no reverb there is
silence after a voice and with a long one there is not; the far
ear's volume at nothing puts a voice all in one ear. **No test can
say how any of it sounds.**

**Put to Giles and left until it has been used** (19 December 2026:
"Let's wait until we've tried it in anger"). To be asked again:

1. Each button works without the other: sending without listening,
   and listening without sending. **Answered on 20 December 2026**,
   in "The sound controls": listening needs no microphone, but
   turning the microphone on turns the sound on.
2. Volume is measured along the ground, as the server measures
   earshot, so that someone on the catwalk is heard by someone
   standing under it. **Answered on 21 December 2026**: height
   counts, on the server and here ("Height counts", below).
3. The page's code is one file that knows nothing of the street, so
   that it can be lifted out for the second site.

**Tried by two people, once** (19 December 2026, the evening it was
deployed). Giles on his desktop and a second person on an iPhone (Safari), in
the next room, neither with headphones, spoke through the deployed
site: each heard the
other, and Giles reports that "it worked really well". So the second
connection passes through nginx as the ordinary one does, with no
change to it, and an iPhone can both send and play. The delay was
noticeable. Giles suspects that is only because, in adjoining rooms,
each heard the other's voice through the wall as well as through the
page, and any delay is plain when both are heard. **How long the
delay is has not been measured**; by the figures in the page it
should be a quarter of a second or so (an estimate: 20 ms to fill a
message, 120 ms played behind, and what the two devices and the
network add).

Not recorded from that trial: whether the street's own sound was on,
and whether the iPhone turned its sound down or sent it to the
earpiece when its microphone opened.

**Tried by Giles alone, the same evening**: his phone and his
desktop in one room, the desktop on loudspeakers, without
headphones. Walking away made the voice quieter, and he reports that
the change in volume with distance "worked well". He heard an echo,
as expected when the page's sound and his own voice are in the same
room, and there was no howl. Then with headphones on the desktop:
the delay "isn't so bad", the edge of earshot is smooth going out
and coming back, and the starts and ends of words were not cut. Two
things about the street's own sound came of it, both above: a voice
too low against the rain, and the underwatery sound.
With the rain at four fifths, Giles reports the mix "has the right
balance". He also sneezed into the phone, and it did not come out
painfully loud at the desktop. Nothing in this page limits loudness:
that was the phone's own handling of its microphone and the
automatic gain the page asks the browser for, and a voice is never
played louder than it arrives.

**Tried by two people again, with the sound controls** (20 December
2026): Giles on his desktop and a second person on an iPhone, in
Safari. "It worked really well!" **One fault: on the iPhone his
voice did not get quieter as he walked away.** He stood beside her
and backed off, counting; she heard him at one loudness all the way
until he passed the radius and the server stopped sending, at
voices 100% and at 200%. So the iPhone knew where he was (the
server's cut depends on it) and the page's own turning-down was not
happening there. The same code had turned a voice down properly in
Chrome the day before.

What was done, the same day: the page had been asking the browser,
for every 20 ms of sound, to glide each volume to its new value
(`setTargetAtTime`). It now sets each volume outright, easing it
itself (`ease` in `62-voice.js`). **Why that should cure it is a
likely story, not a finding**: WebKit has a report that several such
requests at different times behave unpredictably (found by a web
search on the day, not read through, and not reproduced: there is no
iPhone to test on here). The test now measures what comes out of a
page at four and a half metres and at ten, in Chrome, where it was
never wrong. Under "Advanced" in the sound menu ("Tuning" since 2
January 2027, shown only at `?sound=tune`) a line now says what
the page is doing with the nearest voice ("10.2 m away, played at
17% for distance, to the left"), so that on the next try what is
heard can be set beside what the page means. **Tried again by Giles
the same day, who reports that "that all worked nicely".** The street's rain is still turned up and down by
gliding (`rainTo` in `90-player.js`), less often; whether its slider
works on the iPhone has not been asked.

**The rain was made quieter again** after that trial (20 December
2026): to three fifths of where it stood, so 48% of the original.
Giles: "otherwise people have to shout over it -- which would be
actually pretty realistic in-world, but is too annoying". That level
is the street's own mix, 100% on the rain's slider.

**Height counts** (21 December 2026). Porting voice to Nerathis,
where people swim, showed that one setting in the place file,
`height_counts`, did two jobs on the server: whether the speed check
measures a move up and down, and whether earshot does. Giles's
decision: earshot is a straight line in every place, and the setting
is about the speed check only (now `max_speed_counts_height`; this
site leaves it out, as before, since stairs are the ground's
business). Of this street: "The fade from the catwalk is realistic
and I think would work well." So the page's fade counts height too
(`volume` in `62-voice.js`), and the site moved to the core that
measures earshot so. The catwalk is 4.4 m up: someone on it is
heard from the pavement beneath at about seven tenths, where they
were at full. The voice test stands one of its two on the catwalk
and checks the distance and the level. Giles deployed it the same
day and tried the catwalk: "the street works well now."

**Still not tried**: Firefox, Safari on a Mac, two people speaking
at once, more than two people, a poor connection, and the two far
enough apart to hear only the page.

## The sound controls

Designed with Giles on 20 December 2026, over an afternoon of
proposals and answers, and built that day. They take the place of
the three buttons of words the street had at the top (Places, Sound
off, Full screen) and of the ugly buttons of the first cut of voice.
As built, `src/64-sound.js` was the code and the buttons' pictures
and looks were in `src/page.html`. **Neither is here now**: the code
is wwwad-core's `client/wwwad-sound.js` since 21 December 2026 and
the pictures its `client/wwwad-icons.js` since the 22nd ("Voice: a
first cut", above). What follows is how they behave, which did not
change in the move.

**Four pictures at the top**, drawn here "as standard as possible"
(Giles: "They are very standardised things, and while we don't want
to use someone else's copyrighted assets, we can certainly create
our own that will be instantly recognisable"), from left to right
in the order he chose once he had seen them: a loudspeaker with an
arrow beside it, a microphone, a pin for Places, and corner arrows
for full screen, which point inward while the page is full screen.
The microphone and the loudspeaker have a line through them when
off. Each says what it is to a screen reader and on hover.

**The loudspeaker is a switch.** On is the street's own mix: the
rain and, for a denizen, the voices of the people nearby, with
nothing more to press. It was first agreed as a menu with two
sliders, voices at nothing until raised; Giles then saw that "we're
essentially asking our users to do their own mix", and made it a
switch with the mix behind it. So anyone with sound on hears voices,
and someone who speaks is likely to be heard.

**The arrow beside it opens the mix**, and can be pressed only
while the sound is on ("I don't think anyone could get a sensible
mix 'blind' anyway"):

- A slider for the rain and one for voices, each a percentage of
  the street's mix, from nothing to 200%. Giles on a ceiling at
  100%: "no... Let people make things sound horrible if they want.
  They can always reset it. That will also make it easier for me
  (and other site owners) to tweak things in the future." Voices at
  nothing means not listening: the voice connection closes.
- "Reset the mix" puts those two back to 100%.
- **"Tuning", shown only when the page's address ends
  `?sound=tune`** (wwwad-core `c8f8e23`, 2 January 2027; until then
  it was "Advanced", and in every denizen's menu). It holds the
  voice code's numbers (the far ear's volume and delay, and the
  reverb's five), with "Reset tuning", which puts those back to the
  street's own, and "Copy settings as JSON", which copies every
  setting as it stands, changed or not, for whoever is tuning a
  site to write into its code. The same text is shown under the
  button, for a browser that will not copy. These are how Giles
  sets the street up by ear, and no visitor's preference: at the
  plain address the menu holds the two sliders and their reset.
  **Signing in comes back to the plain address, so he signs in and
  joins in first, and then opens
  `https://amagasa.gpjt.dev/?sound=tune`**; and he copies the
  settings before leaving the page, since nothing keeps them.
- A watcher, who has no voice, gets the rain's slider and its reset
  and nothing else.

**The microphone is a switch**, there only for a denizen, off on
every arrival. Pressing it makes the browser ask. It glows while the
visitor's voice is actually going out, so that "am I being heard?"
has an answer. **Turning it on turns the sound on too**, if it was
off or voices were at nothing, and a notice says so ("Microphone on.
Sound turned on too, so you can hear replies."): someone speaking
who cannot hear the answer has made a mistake. Turning the sound off
afterwards with the microphone on is allowed.

**What a browser remembers**, for this site: whether the sound was
on, and whichever of the two sliders the visitor moved, and only
that, so that a setting they never touched follows the street when
its own value changes. Giles: "The more we can remember, the
better." **The numbers under "Tuning" are not remembered** (since 2
January 2027): they last until the page is closed or loaded again,
and what a browser held of them from before is dropped when it next
loads the page, so that a visitor who once moved one hears the
street's own from then on. A
first visit starts with the sound off, "to avoid annoyance for
people given a direct link". A browser will not play anything before
the first press or key, so remembered sound starts then.

**The microphone is never turned on from memory.** Giles asked
whether it could be, for the sake of walking through gates with
someone while talking, and it was decided against: it would go live
without any act in this visit, perhaps somewhere else than last
time. Nor can one site tell the next that it was on, since that
would travel in a link and anyone can write a link (his own
conclusion: "no way that could not easily be faked"). In its place:
if it was on last time, a notice on arriving says "Your microphone
is off. It was on last time you were here." with a button, "Turn it
on", and goes after fifteen seconds. The same after a connection is
lost and comes back. Since the sound is remembered, someone coming
through a gate hears their friend again at their first press, and
one more press has them speaking.

**Notices** come one at a time, under the buttons, and go after a
few seconds: those above, a microphone refused, a browser that
cannot do it.

**Checked** (`test/voice.cjs`): a watcher has no microphone button
and an arrow that cannot be pressed; the sound switch plays the rain
at the street's level; a watcher's menu has only the rain; a press
elsewhere, or Escape, closes the menu; a browser remembers the
sound being on across signing in, and then listens with nothing more
pressed; the microphone glows while a voice goes out; the rain's
slider halves the rain; "Tuning" is there at `?sound=tune`, for a
visitor who joined in and then opened that address, and is not there
at the plain address; only a slider that was moved is kept, none of
the numbers under "Tuning" is, and numbers an earlier page kept are
dropped; the JSON
has everything; each reset resets its own part; voices at nothing
closes the voice connection; the microphone turns the sound on, and
turns voices up, and says so each time; after the page is loaded
again the microphone is off and the notice's button turns it on;
ceasing to be a denizen lets the microphone go at once. Pictures of
both sizes of screen were looked at.

**Not checked**: any of it by a person, on any device. Whether the
pictures are recognised. Whether sliders can be worked with a thumb
without turning the view. A browser that refuses the microphone
(the tests' browsers always say yes).

**Left for later**, as agreed: showing who is speaking; the same
controls in the other sites, each of which has its own three
buttons; whether "Advanced" should stay once the numbers have
settled (Giles is "less sure"). That last was settled in the shared
code on 2 January 2027: it stays, as "Tuning", for the owner alone.

## What has and has not been checked

- Since the move, in headless Chromium only (14 December 2026): the page
  loads at desktop and phone sizes with real input, says what is wrong
  when it cannot start, its quality ladder and fallbacks work, its
  walking routes end where they did, two browsers see and hear each
  other through core's server, and the three portals take their links.
- Before the move, built from `world-wide-wad`: Giles reported that the
  scene runs well on his phone, and has walked between the deployed
  sites, this one among them, from a desktop and a phone; friends have
  joined him there, one on an iPhone. That was a sanity check, not
  exhaustive.
- The route expectations are a recording of what the scene did on 7
  December 2026. Nothing states the intent, so they guard against change
  but do not prove that every blocked leg was meant to be blocked.
- The Japanese signage is in the three fetched typefaces ("Done since
  the move", 25), or in the machine's own Japanese font if those do
  not come; pass `"cfg": {"noJP": true}` to `npm run shot` to see the
  Latin wording of a machine with neither.
- Never measured: frame rate on any particular device.

- Deployed from this repository: Giles swapped the services by
  `docs/DEPLOY.md` on 14 December 2026 and reports that it all looks
  solid. What he looked at, and on which devices, is not recorded.
- The gates' pictures as files (17 December 2026), in headless Chromium
  only, at wwwad-core `004041f`. The whole suite passes, with two new
  specs for the gates and a new check, from the shared tools, that the
  place starts with every static file withheld. With the film grain
  turned off, pictures of the gates from the source as it was (built
  against the same wwwad-core) and as it is are the same in every
  pixel (four views, 900 by 600). Each gate was looked at with its
  picture, at desktop and phone sizes, and without it, at desktop
  size. The page was loaded from wwwad-core's real server sending the
  pictures, and from the same server told not to: the gates then show
  plain light and nothing in the page fails. A picture was asked of
  the server as `npm run serve` starts it. And the page was opened
  from disk, with the pictures beside it and without.
- The same, deployed (17 December 2026), with nginx sending the
  pictures: Giles saw all three gates showing theirs on a desktop and
  on a phone, and a headless browser on another machine got them from
  the public address. `docs/DEPLOY.md` has what was checked of nginx.
  **Not checked:** a connection slow enough for a gate to be seen
  before its picture comes.
- The gate to Tallowwick (17 December 2026), in headless Chromium
  only, at wwwad-core `d974173`. The whole suite passes, with the gate
  added to the gates' two specs, three new walking routes (straight in
  to the wall; to the gate from the market; along the wall past it,
  which it does not block), and the shared portal test's five checks
  for it. Every route that was there before ends where it did. The
  gate was looked at from in front, from both sides, from the market,
  from where a visitor arrives, at a phone's size, and without its
  picture. Pictures of all twelve places from before and after were
  compared: the three looked at closely (the big screen, the shrine
  alley and the far end of the market) differ only in where the rain
  falls, and the other nine were compared by number only, which cannot
  tell rain from anything else.
- The same, deployed (`471c7b2`, 17 December 2026, by the ordinary
  update, with nothing to change in nginx): Giles went through the
  gate to the real Tallowwick and back, and reports that it all works
  and looks as it should, on a phone and on a desktop. Coming
  back, he was put at "The street" and not by the gate, as expected:
  Tallowwick's portal then asked for that place. It was changed in
  `gpjt/tallowwick` (`0314d65`), and Giles reports on 18 December
  2026 that it is done and working; Tallowwick's public page asks for
  `tallowwick-gate`. From another machine, the evening the gate was
  deployed: this street's public page was the one built from
  `471c7b2`, and a headless browser got all four pictures, the new one
  sent by nginx like the rest.
- Moved to wwwad-core `73d34c3` and wwwad-walk `787e097` (18 December
  2026), which change the test tools and nothing a visitor meets: a
  picture is taken with every fade run to its end, and the quick page
  test checks each place's height against `place.json`. The whole
  suite passes. The routes are as they were: the street walks them
  with its own `__dbg.route`, which does not report the height a walk
  set off from as the other sites' routes now do. The gate to
  Tallowwick's picture was looked at: no boot log, no fade. Not
  deployed: the page built now differs from the one on the web only in
  comments and in what a function that tests call reports.

- Voice, a first cut (19 December 2026), in headless Chromium only,
  at wwwad-core `1b399b4`, to which the street moved for it: that
  core has the server's side of voice and the client's asking for
  it. The whole suite passes from a clean install, with
  `test/voice.cjs` added to it ("Voice: a first cut", above, says
  what that does and does not show). Deployed by Giles that evening,
  and tried by two people ("Voice: a first cut").

- The gate to the Interstice (18 December 2026), in headless Chromium
  only, at wwwad-core `73d34c3`. The whole suite passes, with the gate
  added to the gates' two specs, four new walking routes (straight
  in; to the gate from "Big screen", round the bench; along the wall
  past it on the line a visitor could walk before, which it does not
  block; into a corner of its recess and out again), and the shared
  portal test's checks for it. Every route that was there before ends
  where it did. The gate was looked at from in front, from both
  sides, from "Big screen", from where a visitor arrives, at a phone's
  size, and without its picture.
  **That nothing else moved** was checked by number: every vertex of
  every mesh in the scene, outside a box round the gate, was compared
  between the commit before and this one. 59 of 61 meshes are the
  same; the two that differ are the rain and one set of points drawn
  by the effects code, as expected. There are four more colliders
  (two pylons, two panels), one more floor and one more lamp.
  **Not checked:** the real way through, which needs this deployed;
  a phone in the hand.
- The gate to Tallowwick taken out (18 December 2026), the same way.
  The whole suite passes with it gone from the gates' two specs and
  the portal test. Every walking route passes as recorded, the three
  at the wall it stood against among them; nothing was re-recorded.
  The same comparison of vertices, with the box round that gate: 59
  of 62 meshes are the same, the gate's own field is gone, and the
  other two are the rain and the effects' points again. They are back
  exactly as they were when the street last had four gates, since
  each gate draws the same amount from the stream. Four fewer
  colliders and one fewer lamp. The shop's door was looked at, from in
  front, and the gate to the Interstice again.

- The gate to Nerathis taken out (19 December 2026), in headless
  Chromium only. The whole suite passes, with three gates in the
  gates' two specs and in the portal test. Every walking route passes as recorded; nothing
  was re-recorded. A walk into the middle of the back row stops at
  the machines, and a walk along the row passes. The comparison of
  vertices, with the box round that gate: 58 of 61 meshes are the
  same, the gate's own field is gone, and the other two are the rain
  and the effects' points. Two colliders fewer by the gate (its
  pylons), two more by the machines, and the back row's three boxes
  made one. The back
  row was looked at from in front, with the picture from before
  beside it: the same machines either side, and two where the gate
  was. **Not checked:** a phone in the hand.

## Done since the move

1. This repository's build deployed in place of the one from
   `world-wide-wad` (14 December 2026).
2. The street removed from `world-wide-wad` the same day, with `walk/`,
   `client/`, `server/` and the tests there, which nothing used any
   more.
3. The views through the gates moved out of the page into
   `static/pictures/` (17 December 2026), the first of Giles's four
   sites to do so: decision 30 in `world-wide-wad`'s design note.
   Deployed the same day, with nginx serving the pictures
   (`docs/DEPLOY.md` has the record).
4. A fourth gate, to Tallowwick (17 December 2026): "The gate to
   Tallowwick", above. With it the site moved to wwwad-core `d974173`.
   Deployed the same day.
5. A gate to the Interstice (18 December 2026): "The gate to the
   Interstice", above.
6. The gate to Tallowwick taken out again the same day: "The gate to
   Tallowwick", above.
7. The gate to Nerathis taken out (19 December 2026): "The gate to
   Nerathis", above. The street has three gates.
8. The walking hint lifted on a screen narrower than 700 px (22
   December 2026; `src/page.html`, `bottom: 126px`), where the chat's
   newest lines used to lie across it on a phone. Found by the agent
   that keeps Hainmoor, in that site, and the same in every site with
   the hint at the bottom; Giles thought it worth curing. Looked at in
   the voice test's phone pictures: the hint is clear of the line
   "One other person is here." Deployed by Giles on 22 December 2026.
9. Moved to wwwad-core `2d7a06a` and wwwad-walk `d1e4746` (22
   December 2026), by the site template's entry for a copy that
   already has voice ("22 December 2026, later: the owner's mix" in
   its `CHANGES.md`). In that core a site can say how loud its own
   sound and people's voices are for a visitor who has touched
   nothing (`mix`, given to `wwwadSound`; core's `docs/VOICE.md`,
   "How loud to make it: the mix"). **The street gives none, and
   needs none**: Giles's mix here is the rain at `RAIN` in
   `src/90-player.js`, turned down in the street's own code, with
   voices at full, and the guide keeps that as a way of doing it.
   So nothing in `src/` changed. If he tunes it again in the sound
   menu (at `?sound=tune`, since 2 January 2027) and gives what "Copy settings as JSON" copies, that goes in
   whole as `mix` and `tune`, and `RAIN` stays as it is: the copied
   figure for the rain is a share of what the code plays. The
   walking library's change is a refusal in words that this site
   cannot meet (it gives no `alsoButtons`). The whole suite passes
   on the new pins with no test changed, the street's own voice
   test included, which checks what the menu copies. The phone's
   menu was looked at (`shots/sound_phone_menu.jpg`): it opens
   under the buttons and clear of the street's name. Deployed by
   Giles on 22 December 2026.
10. **A click on the view no longer takes hold of the mouse** (22
   December 2026, at Giles's word: "It's never helpful, I've only
   ever engaged it accidentally"). It was the walking library's
   doing: a plain click asked the browser for pointer lock, and the
   mouse then looked around with no button held until Escape. Now
   the mouse looks around only while a button is held. Moved to
   wwwad-walk `ebac33f` for it; core is as it was. The hint loses
   "(or click to hold the view)". In `src/`, two calls that let
   the mouse go, on leaving by a portal (`49-portal.js`) and on
   opening the chat (`60-visitors.js`), came out: nothing holds it.
   The whole suite passes on the new pin; the walking library's
   test of the published page now checks that a click does not take
   the mouse. Deployed by Giles on 22 December 2026, who looked at
   it there and found it right.
11. **Moved to wwwad-core `39b4d7e` for a fault in voice** (23
   December 2026): someone who turned their microphone off and on again was not
   heard again by anyone who had heard them before, until some
   twenty-two minutes after they first turned it on. Found on 23
   December 2026 by a new test in core, of four people speaking at
   once, and cured there in one line of the shared voice code
   (core's `client/wwwad-voice.js`, `play()`). Nothing in
   `src/` changed, and nothing but that is different for a
   visitor. The whole suite passes on the new pin with no test
   changed. No test here has a microphone turned off and on with a
   listener by: that is core's, where the fault was seen and then
   seen gone. Deployed by Giles on 23 December 2026, who checked it
   there and found it working.
12. **The arrow keys look; moved to the newest of both shared
   libraries** (29 December 2026): wwwad-walk `a6aa1fd`, where W,
   A, S and D walk and the four arrow keys look, as dragging does
   (the up and down arrows walked until then; a visitor asked, and
   Giles agreed), and wwwad-core `081245f`, which has all that core
   gained since the 23rd: what a wall may do to a voice, and
   avatars of a visitor's own. **The street uses neither of
   those**: its place file does not say `"avatars": true`, so
   nobody is offered one and the server takes none, and it gives
   the voice code no walls. Giles: only the palace has avatars for
   now. Nothing in `src/` changed. For a visitor the differences
   are the keys, the hint ("W A S D to walk, arrows or drag to
   look"), and in the box for joining in a tick for showing their
   position and "Cancel" where it said "Not now". The whole suite
   passes on the new pins with no test changed. Deployed by Giles,
   who reported on 30 December 2026 that he had tried it there and
   found all of it right.
13. **The microphone stays on across a change of name or colour;
   moved to the newest of both shared libraries** (30 December
   2026): wwwad-core `6f94661` and wwwad-walk `59b59ac`. Found by
   Giles in a long talk by voice on the 29th: changing what he was
   seen as turned his microphone off, and it had to be turned on
   again. Core now keeps it open across a change the visitor has
   just made themselves, for eight seconds at the most. The same
   commits carry the view from an avatar's eyes, which **the
   street does not use**: it takes no avatars, its own figures
   are of a height, and with nothing asked of it the walking
   library walks as it did. Nothing in `src/` changed, and the
   whole suite passes on the new pins with no test changed.
   Deployed with 14. (**Wrong in one thing**, as 14 found: the
   street's figures are not all of a height.)
14. **A visitor sees from the visor of their own figure** (30
   December 2026): moved to wwwad-core `01b5c9c`. Giles, of the
   deployed sites: a gaze that misses is seen at once, so two who
   face each other must each see the other looking at them. Each
   visitor's figure here is drawn at a size of its own (`v.s` and
   `v.tall` in `drawVisitors`, which core makes from the id of
   their stay), from 9 per cent shorter than the middle to 8 per
   cent taller, and every view was from 1.66 m, above most of
   their visors. Now `EYES` in `src/47-people.js` is the visor's
   height at the middle size, 1.6 m; core tells the page how its
   own visitor's figure is drawn (`worn` in `src/60-visitors.js`),
   and the view is at `EYES` times that size, from 1.46 m to
   1.73 m. Before joining in, and for a watcher, it is 1.6 m. So
   most views are a little lower than they were. A change of
   name or colour is a new stay with a new size, and the view
   may shift a little with it. The line is the site template's
   whole, avatars and all, though the street takes none.
   `test/voice.cjs`, which has two visitors who are in, checks
   that each sees from 1.6 m times the size the other's page
   draws them at; with the line taken out it fails, both views
   at 1.6 m against figures 3 per cent taller and 4 per cent
   shorter. The whole suite passes; no walking route was
   re-recorded. Looked at with three visitors of three sizes,
   two facing each other and one to the side: the taller sees
   the other's visor a little below the middle of the view, the
   shorter a little above it, and from the side their two
   heights can be told apart. Deployed by Giles on 30 December
   2026 and tried with a second person: both checks passed, the
   gaze and the microphone across a change of colour. **Found
   by him:** nobody can see whether another is looking up or
   down. The figure does not show it, and the page does not send
   it (`me` in `src/60-visitors.js` gives the heading alone). On
   his list for every site (`world-wide-wad`'s design note,
   "Open questions for Giles").
15. **Moved to wwwad-core `55b4e5f`: the site may be opened to
   everyone** (30 December 2026). Giles means to write about the
   project in public, so a list of friends will no longer do: core
   lets a site keep a list of those kept out in its place, with
   anyone else who signs in with Google let in (decision 21's
   addendum in `world-wide-wad`'s design note). Which list a site
   has is a line of its settings on the machine, so nothing here
   says: `docs/DEPLOY.md` has the two commands, to be run after the
   update. For a visitor the one difference before then is the
   wording when an account is turned away. The server's log now has
   the address beside the name on each arrival. Nothing in `src/`
   changed, and the whole suite passes on the new pin with no test
   changed. Deployed by Giles on 30 December 2026 and
   opened that day, with the list of those kept out empty. Tried by
   him with the real Google: an account that was on no list signed in
   and joined; an address put in the list was turned away; and the log
   gave the address behind a name. **The site is open to anyone with a
   Google account.**
16. **Moved to wwwad-core `0ff39b7`: a "Privacy" link** (30
    December 2026). With the site open to strangers, its server's log
    holds their email addresses, and nothing on the site said so.
    Giles wrote a privacy page for the seven sites he runs
    (`https://wwwad.gpjt.dev/privacy.html`, from `gpjt/wwwad.gpjt.dev`),
    and core's visitors code now takes a page's address and shows a
    "Privacy" link last in the row of buttons at the foot of the
    page: one line where this site calls `wwwadVisitors`. A
    watcher sees it beside "Sign in with Google"; someone who has
    joined in sees it after Chat, the count of watchers and You
    (Giles, that evening: people expect to find a thing in the
    same place, so it does not go when they join in, as it did at
    first, nor move into the You panel). Looked at in pictures at
    a phone's width and a desktop's, as a watcher and as someone
    joined in with one watcher there: in the site's own panel
    colours, and the four fit one row at 390 pixels. The whole
    suite passes with no test changed. **That page says what this site
    keeps, logs and sends: a change here to any of it is a change
    there** (core's `docs/PRIVACY.md` has the shared part). This
    site's own share of it: it fetches three.js from jsDelivr and
    its fonts from Google. What a bot let in here does with what
    it is sent is that bot's own, and the page names each. Deployed by
    Giles on 31 December 2026 and tried on a desktop and a phone:
    right.
17. **A figure's head tips with its visitor's view** (31 December
    2026). Giles, trying the street the day before, found it
    "another site where you can't see the pitch of someone's gaze":
    the page told the shared code which way a visitor faced and
    not how far up or down they looked. It now sends that too (the
    fifth number of `me` in `src/60-visitors.js`; the protocol
    always carried it, so nothing changed on the server), and
    each figure's hood, face and visor tip about the neck as far
    as its visitor looks (`aHead` and `aPitch` in
    `src/47-people.js`, a turn in the vertex shader), up to 34
    degrees either way: a visitor may look nearly straight up or
    down, and past a neck's reach the head stays. The visor is
    what shows it, from in front and from the side. Looked at in
    pictures from both, at seven angles. `test/voice.cjs`, which
    has two visitors who are in, checks that the second page is
    told and tips the head as far, and stops at the limit. The
    view is still from 1.6 m whichever way the head tips. Deployed
    by Giles on 31 December 2026 and tried: right.
18. **Tours for Giles to look at** (1 January 2027). Giles would
    have every site's agent answer "give it a go" with links to
    views of the thing, and build it in for good only once he has
    looked (`world-wide-wad`'s design note, "Tours for the owner
    to look at"). Taken from the site template's entries of 31
    December 2026 and 1 January 2027 in its `CHANGES.md`.
    `?tour=street` after the page's address opens the page alone,
    with no connection for presence, chat or voice, at the first
    of six views, with a bar at the foot to step through them:
    where a visitor arrives (`?tour=street.street`), the noodle
    counter (`.counter`), the big screen (`.screen`), the gate to
    the Interstice under it (`.interstice`), the gate to the moor
    (`.moor`) and the gate to the palace, on the catwalk
    (`.palace`). `src/55-tour.js` is the template's file with the
    street's stops, numbered to come before the file that starts
    the visitors code, which reads `tour` as the page loads;
    `CLAUDE.md` has the rule and the section, "Showing the owner".
    **One thing here the steps did not foresee**: a stop may bring
    the view nearer (the camera's `zoom`), and the rain's drops
    are sized from the view by a number worked out in `resize()`.
    That number takes the zoom now, and the tour sets a zoom
    through `resize()`, or drops in a view brought twice as near
    would have been drawn half the size they should be. No stop
    of the street's asks for a nearer view yet; the test takes
    one to check it (`shots/tour_screen_near.jpg`). `npm run
    test:tour` passes (16 and 2 checks): the bar, the stops, the
    address following the stop with the rest of it kept, the page
    loaded again at a stop and opening there, a named shot moving
    the bar, a nearer view and the drops with it, and at a
    phone's shape a bar that fits. It opens the page at a real
    address, as a link does. The thirteen pictures were looked
    at: each gate is in its view, clear of the bar, at both
    shapes. Giles looked at the tour from a served working copy
    that day, found it good, and deployed it (`docs/DEPLOY.md`).
    **No site needs a tour of itself** (Giles, the same day): the
    six stops were made while the template's steps still asked
    for a tour of the whole place. They stay, as views to send
    him links to; a new one is made when there is something to
    show, and not otherwise.
19. **Moved to wwwad-walk `6ef3ccb` and wwwad-core `e7389ac`** (1
    January 2027). Core's part is the shot tool that the tour's
    tests use. The walking library's: it kept the browser's number
    for the touch on the joystick, and for the one that looks,
    and took a number below zero as no touch at all. An iPhone's
    numbers are reported to be large and sometimes negative, and
    there a second thumb on one side took over from the first.
    Found by reading, after two visitors could not swim in
    Nerathis on their iPhones on 31 December 2026: that place's
    own code asked the same question where it stopped them
    moving, and its cure was confirmed on one of the phones.
    Nobody has reported the fault here. Nothing in `src/` changed
    for it; `npm run test:page` has the check, in the walking
    library's tool. The whole suite passes (exit 0) on both pins
    with the tours in.
20. **Moved to wwwad-core `47b8c79`: one site's browser tests at
    a time** (1 January 2027). A test tool alone: the first
    browser a test process starts waits for its turn on the
    machine, so that this site's tests and another's, started by
    agents that know nothing of each other, do not run together
    (core's `docs/TESTING.md`, "The tools"). Nothing a visitor
    meets changed, and nothing is to be deployed for it.
    `npm run test:tour` passes on the pin. This is the site
    template's entry "1 January 2027, later: one site's browser
    tests at a time", the newest in its `CHANGES.md` that day and
    **the last one taken**. The street's own two tests
    (`test/robust.cjs`, `test/voice.cjs`) start their browsers
    with core's `launch()`, as that entry asks, and so take their
    turn. The whole suite passed on it that evening, run by the
    street's new keeper: eleven minutes, with one wait for the
    Interstice's tests.
21. **The build checks what it is built from** (1 January 2027,
    at Giles's word, after the street was found deployed with no
    `.venv` for its server: `docs/DEPLOY.md`, "What has been
    deployed, and when"). `build.mjs` refuses, before it writes
    anything, when a shared library in `node_modules` is not at
    the commit `package.json` names (read from npm's own note of
    what it installed, `node_modules/.package-lock.json`): a `git
    pull` that moved a pin, built without `npm ci`, would
    otherwise make a page with the old shared code in it and say
    nothing. And it prints a `NOTE`, without failing, when
    `node_modules/wwwad-core/server/.venv` is not there: `npm ci`
    takes it away, and a deployed server then cannot start again.
    It is a note and not a refusal because a fresh copy on a
    developer's machine has none until `npm run serve` or a test
    makes it. **The first check alone would not have caught what
    happened here**, where `npm ci` was run and `uv sync` was
    not; the note would have. Tried by hand in four cases: as it
    is (built, and the page the same as the live one byte for
    byte), a pin changed in `package.json` (refused, nothing
    written), the `.venv` moved aside (built, with the note), and
    npm's note moved aside (refused). `test/build.cjs` does the
    same four since later that night (22, below). Offered to the site template's keeper through Giles,
    who took both blocks into the template (`6da3c1f`), the
    palace and Nerathis the same night. From that keeper, and
    right (seen in the street's own "Updating", where the build
    came before `uv sync`): in that order the note would print on
    every whole update, just after `npm ci` had taken the `.venv`
    away, and teach its reader to pass over it. `docs/DEPLOY.md`
    now has `uv sync` first, so that a note on the machine is
    always a fault, and the whole update on one line that
    restarts only if all before it worked.
    **The site template's entries read that night**, both above
    the last one taken (20): "at the day's end: the build checks
    what it is built from", which is this, and the street has
    all it asks; and "last: `AGENTS.md` cut to a third", about a
    coding agent that reads only the first 32,768 bytes of a
    project's instructions. **It does not bear on the street**
    (Giles, that night): the agent with the limit is Codex, which
    does not read `CLAUDE.md`, and the street is kept with Claude
    Code. Nothing was split, and the template's check of the
    file's size was not taken.
22. **A test of the build's checks; the palace gate's picture is
    of the palace gate** (1 January 2027, night, both at Giles's
    word). `test/build.cjs` (`npm run test:build`, and part of
    `npm test`) builds four copies of the site, each in a folder
    of its own with the shared libraries reached by links, so
    that nothing in the real `node_modules` is moved: as it
    should be (built, no note, and the page the same byte for
    byte as the one built here); a pin in `package.json` that is
    not what is installed (refused, nothing written, the library
    and both commits named); no `.venv` (built, with the note
    and its `uv sync` line); and npm's note of what it installed
    missing (refused). No browser, and a few seconds. Run
    against the build as it was before the checks, six of its
    nine checks fail.
    **Looking at the pictures the suite takes found one wrong.**
    `shots/gate_palazzo.png` and its twin without the view were
    of the gate to the Interstice: the two specs
    (`test/gates.json`, `test/gates-without.json`) stood the
    camera at place 11, which was "Palazzo gate" while the
    street had its gates to Tallowwick and Nerathis and has been
    "Interstice gate" since 19 December 2026. Now place 10. What
    the specs assert never depended on it (that each gate has
    its picture, or has none), so the test passed all along: it
    was the picture, which is there to be looked at, that nobody
    had looked at since. The palace gate was looked at with its
    view and without. **A place numbered in a spec moves when a
    place before it is taken out**. No other spec numbers one;
    `test/voice.cjs` uses places 0 and 1, which nothing comes
    before. About fifty other
    pictures from the suite's run of 1 January were looked at,
    on sheets and the doubtful ones whole, and nothing else was
    found wrong. One to know of: the presence test's picture of
    the You panel (`shots/presence_desktop_you.jpg`) is taken
    while the page's starting log is still fading, so the log
    shows in it. That is when the shared tool takes it, not a
    fault in the page as far as can be told from the picture.

23. **Moved to wwwad-core `c8f8e23`: the voice numbers are the
    owner's "Tuning", shown only at `?sound=tune`** (2 January
    2027; the site template's entry of that name, **the last one
    taken**; the entry below it, "the build checks what it is
    built from", is the street's own guard come back, and there
    was nothing in it to take). What changed is in "The sound
    controls", above, and is all in the shared code: nothing in
    `src/` changed. `test/voice.cjs` did. Ben, who works the
    menu in that test, now opens the page again at `?sound=tune`
    once both have joined in, and walks back to his spot from
    the start of the street in steps the server allows; the test
    no longer opens the section by hand, since it is open when
    it is there at all; and four checks are new (he is a denizen
    again at that address; Ada at the plain address has no
    "Tuning"; none of the numbers is kept; numbers kept by an
    earlier page are dropped and the street's own used).
    `npm run test:voice` does not build the page: after a pin
    moves, build first, or it tests the page from before.
    The entry's rule for the instructions file is in
    `CLAUDE.md`, "Owner preferences": deploy commands are given
    only once what they deploy is pushed.

24. **The boards say each announcement in Japanese and then in
    English** (2 January 2027, with Giles, by the links of
    "Showing the owner"). It came of the brief (`docs/BRIEF.md`):
    the quarter is full of people from elsewhere, and the boards
    are the one place where the world is told in words. First
    the whole line in one language and then the other; Giles
    asked for them mixed, "the acid rain ph warning in Japanese,
    the English, then the next one in the same order. That would
    make it more engaging", and then for the three prices to be
    three pairs, since as one they "drag a bit". "Agreed, that
    works." `?tour=look.ticker` shows the pink board under the
    big screen, brought nearer, and `?tour=look.ticker2` the
    amber one on the viaduct. The line's picture (`T.ticker` in
    `src/10-paint.js`) is twice as wide as it was and holds
    twice the line, and the boards' shader (`TICKER_FRAG` in
    `src/20-bake.js`) reads it so: letters are the size they
    were, and a board's speed still means what it meant. **The
    wording is the old wording**, and is to be written again for
    the world of the brief. On a device with no Japanese font
    the line is in English alone, as before.
    **Two trials are in the repository with it**, each marked in
    the code, to be kept or taken out when what they are for is
    settled. The tour `look` (`src/55-tour.js`): the eleven
    views that the brief's account of the look was written from,
    and the two of the ticker. And `jp=off` in the address
    (`src/10-paint.js`), which draws the street as a device with
    no Japanese font does, so that it can be looked at on a
    device that has one: `?tour=look&jp=off`. Giles looked at
    the street that way and would not have "the feel of the
    place ... change wildly based on what the user happens to
    have installed": a font of the street's own is next.
    Run on it: `npm run check`, `npm run test:tour` and
    `npm run test:page`, all passing. The whole suite was not.

25. **The signs are lettered in three hands, fetched for every
    visitor** (2 January 2027, with Giles, by links). Until now
    a sign was in Japanese only where the device had a Japanese
    font, and in Latin wording elsewhere: Giles had been seeing
    an English street on his desktop and a Japanese one on his
    phone. Looking at the two side by side (`jp=off`), he would
    not have "the feel of the place ... change wildly based on
    what the user happens to have installed", and "a dependency
    on Google Fonts is fine for now". A first trial fetched one
    plain face, and only for a device with none; trying
    typefaces by link then showed that the face changes the
    street's character, and that one face for every sign looks
    wrong whichever it is. He agreed to choosing them on
    purpose, the same for everybody, and of the result: "the
    font variation brings it to life."
    **The three** (`LETTERING` in `src/10-paint.js`), after the
    brief's "three layers of sign, each in its own hand":
    the old shops in a brush hand, Yuji Syuku (`JPM`: the signs
    that were mincho, and the lanterns and cloths); the everyday
    shops in a rounded gothic, M PLUS Rounded 1c (`JP`); the
    companies and the authorities in a heavy plain gothic, Noto
    Sans JP (`JPC`: the four big names, the billboards, the big
    screen, the warnings, the boards). The newcomers'
    hand-painted English is a fourth hand, and there are no
    such signs yet. All three are under the SIL Open Font
    License as Google Fonts gives them (from the keeper's
    memory of that service, not read in each font's own
    licence).
    **How.** `fetchLettering` is awaited in `main()` before the
    signs are lettered, since they are lettered once. It asks
    Google Fonts for each face with the characters wanted, which
    are every Japanese character in the page's own code, so that
    the list cannot fall behind the signs; one file comes back
    for each, and each is made a font of the page's own name
    ("Amagasa old", "Amagasa shop", "Amagasa co") that answers
    to any weight, so that a browser does not thicken a brush
    hand. Without all three in four seconds, or at all, the
    signs are in the device's own fonts, and in Latin wording
    if it has none: the page still works alone.
    **What it costs**, measured in a headless Chromium here:
    three files of 107, 59 and 46 kB, and about 0.3 seconds
    before the signs are lettered, for every visitor.
    **The privacy page** already says the street fetches fonts
    from Google Fonts. The new requests carry the list of
    characters and nothing of the visitor.
    **For trying things**, in the address, marked as trials in
    the code: `jp=own` is the device's own fonts, `jp=off` no
    Japanese at all, and `old=`, `shop=` and `co=` each name
    another Google Fonts face for a layer
    (`?tour=look.up&old=Zen+Antique`). `?tour=look.up` is the
    view it was judged from.
    **Checked**: `test/robust.cjs` checks that the three faces
    were fetched and the signs are in Japanese, and with
    `NO_FONTS=1` that none came, the signs are in the device's
    own Japanese and the page has no errors. The whole suite
    passes.
    **The picture of this street that the palace and Hainmoor
    show** is of the signs as they were. Giles: those pictures
    "are more representative than precise, so I don't think we
    need to worry too much about those". Nothing was remade.

## Bots

This repository holds nothing about a bot (decision 29 in
`world-wide-wad`'s design note, 15 December 2026). A bot is a visitor
like any other: nothing in `src/` knows about one, it is drawn as a
visitor is, umbrella and all, and core's page code puts **BOT** beside
its name. `dress` and `draw` are told `bot: true` if the street should
ever draw bots differently. What lets a bot in is a line in the list of
bots on the machine the street runs on, which is the owner's to keep.

From 14 to 15 December 2026 this repository had wwwad-core's echo bot
behind the noodle counter, with a service file, deploy steps and a test
(`test/bot.cjs`) of its own: the project's first bot (milestone 6).
They were removed on 15 December 2026, when Ivo (`gpjt/ivo-bot`) took
its place at the counter from his own repository. Nothing here tests
that the spot a bot is told to stand on still makes sense on the
street; decision 29 accepted that.

## Open

**What Giles has queued for every site is not kept here.** It is the
project's, in "Open questions for Giles" in `world-wide-wad`'s design
note, which the shared code's keeper writes; this section holds what
is the street's own. Agreed on 1 January 2027 by Giles, that keeper
and the street's. The street's part of each such thing reaches its
keeper as an entry in the site template's `CHANGES.md` that Giles
asks them to take, and **none is to be started without his word**.

Five stood here until that day, written in at the handover so that
the new keeper would know what was coming. They are named so that
they can be found there:

- "You, as others see you": a visitor shown their own figure.
- Avatars of a visitor's own (milestone 9).
- Whether the microphone comes back on by itself when a visitor
  returns.
- On an iPhone in the street's rain, static and a second of silence
  at each press of the microphone (a friend of Giles's, 29 December
  2026). Nothing is to be tried or measured here for now: he asked
  that it be left until he had tried more.
- A reference to Dowland's "Flow my tears" and to koi in each site
  Giles builds, tentative. If he decides on it, what the street's is
  will be his and the street's keeper's to settle, since it is the
  street's own content. The street has its koi. (He has since
  decided it for the street: 2, below.)

The street's own, none of it pressing:

1. The tests run in headless Chromium only. Giles, 1 January 2027:
   Firefox on Linux is "confirmed working OK". Safari on a Mac has
   not been tried by anyone.
2. **Dowland's "Flow my tears", somewhere on the street and not
   prominent** (queued by Giles, 2 January 2027: "each of my sites
   should have two (non prominent) things: koi carp and dowland's
   flow my tears. We have the koi. Let's queue up some way of
   adding the music. Maybe a locale-appropriate adaptation? It
   does feel like the right mood for the population"). Not
   started, and how is not chosen. What is known before it is:
   the song is of 1600 and anyone's to play, but a recording is
   somebody's, so the notes are written out here and played by the
   page, as the rain is made by the page (`rainSound` in
   `src/90-player.js`); it is a sound of the street's own, so
   where it sits in the mix and under which slider is Giles's to
   say ("The sound controls"); and the song's own words begin
   with tears falling and an exile mourning, which is the
   quarter's people (`docs/BRIEF.md`). Ways put to him that day:
   a radio on a mender's bench, thin and plucked, heard from a
   few steps; the station's departure tune, when there is a
   station; someone playing at the memorial.
   **The notes are already written out**, Giles pointed out the
   same day: the Interstice sings the song as a far-off chant,
   and its `src/70-sound.js` holds the tune as twelve phrases
   and the lowest part under it (read there on 2 January 2027).
   That file says the tune was read from a modern edition and
   the phrases given by him, and that the lowest part is thinned
   and unchecked. So the street can take the tune's notes from
   there, and makes its own sound with them: the Interstice's is
   a slow choir, which is that place's and not this one's.

Answered since, and kept here for a while as the record:

- The whole update on one line (`docs/DEPLOY.md`, "Updating") was
  first run as written on 2 January 2027, for core `c8f8e23`, and
  ended in `active`.
- Chat between two signed-in visitors with nginx's `proxy_buffering`
  on, which the machine has had since 17 December 2026. Giles, 1
  January 2027: he met a friend on the street "a few evenings ago"
  and they chatted for some time (`docs/DEPLOY.md`, "nginx taking
  each reply whole").
- Ivo was on a core of 15 December 2026 while the street's server
  moved many times. On 1 January 2027 he was moved to the street's
  core of that day, `47b8c79`, the new keeper's first change as
  Giles had set it, and deployed the same evening (`ivo-bot`'s
  notes have it). The street moved on to `c8f8e23` the next day;
  the bot template had no entry for it, and he was left.
