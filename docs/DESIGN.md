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

- `00-core.js` renderer, quality settings (`Q`), fog, camera, seeded random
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
  the visitor comes up
- `50-fx.js` sky, wet ground, rain, steam, train, koi, big screen, post
  chain
- `60-visitors.js` what core's visitors code needs to know about the
  street, with the hooks that stop walking while the chat box is open
  (the figure is in `47-people.js`)
- `90-player.js` the places, what wwwad-walk needs to know about the
  street (its ground rule: floors only), then sound, the quality tuner,
  the frame loop, start-up and the tests' hooks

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
- **The portal pictures are renderings of the other sites' scenes**
  (`build.mjs` says where each comes from and how it is remade, and how
  the picture of the street that the palace shows is made here).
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

## Done since the move

1. This repository's build deployed in place of the one from
   `world-wide-wad` (14 December 2026).
2. The street removed from `world-wide-wad` the same day, with `walk/`,
   `client/`, `server/` and the tests there, which nothing used any
   more.

## The bot

**To move out of this repository** (decision 29 in `world-wide-wad`'s
design note, 15 December 2026): a site's repository holds nothing about
a bot. The service file, the deploy steps and `test/bot.cjs` stay here
only until a bot's repository exists to take them. Add nothing more
about bots here.

Since 14 December 2026 the street has a bot: wwwad-core's echo bot,
standing behind the counter of the noodle bar at (-5.9, 0, -17.5),
facing the street. It repeats what is said by anyone within 4.5 m, which
takes in the stools and the "Noodle counter" place and stops short of
the middle of the street, and what is said to it by name from anywhere.
It is the project's first bot (milestone 6; decision 27 in
`world-wide-wad`'s design note), put here to show what one is.

- Nothing in `src/` knows about it. It is a visitor like any other, and
  is drawn as one, umbrella and all, though it stands under a roof.
  Giles, 15 December 2026: left so until avatars are thought about
  ("Someday, maybe" in `world-wide-wad`'s design note).
  Core's page code puts **BOT** beside its name. `dress` and `draw` are
  told `bot: true` if the street should ever draw bots differently.
- Its settings are the `ExecStart` line of
  `deploy/amagasa-echo.service`, and `test/bot.cjs` reads that line, so
  what is tested is what is deployed. Its name and key are not in this
  repository: the owner sets them on the machine (`docs/DEPLOY.md`).
- It stands on the kitchen floor, where visitors cannot walk: the
  counter's collider keeps them out. The server does not know about
  walls, so nothing but the service file keeps the bot there.
- Friends talking to each other at the counter will be repeated by it.
  That is what an echo bot does; a bot with more sense is for later.

## Open

Nothing at present.
