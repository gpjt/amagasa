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
runtime: lighting is baked into vertex colours. 17 custom shader
materials. Post-processing: bloom, a colour grade, FXAA or MSAA.

- `00-core.js` renderer, quality settings (`Q`), fog, camera, seeded
  random, and the list of files still on their way (`arriving`)
- `10-paint.js` sign atlas; Japanese signage with a Latin fallback (`HAS_JP`)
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
  drinking alley, to Nerathis against the back wall of the arcade.
  `GATES` holds each one's position, the way it faces, its colours and
  its link; one set of code draws them all, and names the destination as
  the visitor comes up. The view through each is a picture, asked for as
  the gate is made ("The views through the gates", below)
- `50-fx.js` sky, wet ground, rain, steam, train, koi, big screen, post
  chain
- `60-visitors.js` what core's visitors code needs to know about the
  street, with the hooks that stop walking while the chat box is open
  (the figure is in `47-people.js`)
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
  afterwards. After any such change, run `npm run test:walk` and look at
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
  (`#arrive=palazzo-gate`, `#arrive=hainmoor-gate`, `#arrive=nerathis-gate`).
  Those three places are left out of the Places menu (`OFF_MENU` in
  `src/90-player.js`), so that the gates are found by walking: decision
  25 in `world-wide-wad`'s design note, 14 December 2026. Until then the
  gate to the palace had no place of its own and shared "Catwalk".
  Renaming one of those three places breaks the way in from another
  site, which no test here can see.
- All signage is invented: no real brands.

## The views through the gates

Each gate shows the place it leads to: a small picture of that site's
scene, because code here cannot draw another site's scene. The three
are `portal-palazzo.jpg` (30 kB), `portal-hainmoor.jpg` (7 kB) and
`portal-nerathis.jpg` (21 kB), in `static/pictures/`.

**They are files beside the page, since 17 December 2026** (decision 30
in `world-wide-wad`'s design note; wwwad-core's `docs/STATIC.md` is the
account of such files). Until then the build wrote them into the page
as text, and the page was 413 kB; it is now 340 kB. `place.json` lists
the folder under `static`, with the name `pictures` and the address
`/static/pictures/`. The build writes that name and address into the
page (`build.mjs`), and `49-portal.js` asks for each picture by name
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
- The moor, in `gpjt/hainmoor`:

  ```
  npm run shot -- '{"w":216,"h":450,"shots":[{"out":"shots/portal_view_tall.jpg","ui":0,"walk":[-0.5,27],"yaw":0,"pitch":9}]}'
  ```

  and copy its `shots/portal_view_tall.jpg` over
  `static/pictures/portal-hainmoor.jpg` here.
- Nerathis, in `gpjt/nerathis`:

  ```
  node test/shot.cjs '{"out":"portal-view.jpg","w":328,"h":400,"at":[0,5.2,27],"yaw":0,"pitch":3,"t":3}'
  ```

  and copy its `shots/portal-view.jpg` over
  `static/pictures/portal-nerathis.jpg` here.

A replaced picture needs no build: the page holds only its name.

**Pictures of the street that others show** are made here. The one the
palace shows:

```
npm run shot -- '{"w":328,"h":400,"shots":[{"out":"shots/portal_view.jpg","ui":0,"walk":[0.8,30],"yaw":0,"pitch":14,"t":4}]}'
```

and the one in the doorway of `wwwad-site-template`'s courtyard:

```
npm run shot -- '{"w":320,"h":440,"shots":[{"out":"shots/portal_view_for_template.jpg","ui":0,"walk":[0.8,30],"yaw":0,"pitch":14,"t":4}]}'
```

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
- The Japanese signage is drawn only on a machine with a Japanese font;
  pass `"cfg": {"noJP": true}` to `npm run shot` to see the Latin wording.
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
  from disk, with the pictures beside it and without. **Not checked:** any of it on a real
  phone; nginx sending the pictures, which is how `docs/DEPLOY.md` has
  them deployed and which nobody has yet tried; a connection slow
  enough for a gate to be seen before its picture comes.

## Done since the move

1. This repository's build deployed in place of the one from
   `world-wide-wad` (14 December 2026).
2. The street removed from `world-wide-wad` the same day, with `walk/`,
   `client/`, `server/` and the tests there, which nothing used any
   more.
3. The views through the gates moved out of the page into
   `static/pictures/` (17 December 2026), the first of Giles's four
   sites to do so: decision 30 in `world-wide-wad`'s design note. Built
   and tested; not yet deployed.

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

1. Deploying the gates' pictures as files, with nginx sending them:
   `docs/DEPLOY.md`, "The first time". What that trial shows is to be
   written into wwwad-core's `docs/STATIC.md`, which still says of
   nginx "not tried".
2. With it, a second trial that Giles and Claude agreed on 17 December
   2026: nginx taking each reply whole from the site's server
   (`proxy_buffering`), in the same note. It concerns wwwad-core's file
   for nginx and every site on the machine, not this place.
