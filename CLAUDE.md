# Amagasa Street

A rain-wet neon backstreet at night: a World-wide WAD site, built on
`wwwad-core` and `wwwad-walk`. Read `docs/DESIGN.md` before changing
anything: it says what the place is, how it is built, and what to know
before editing it. The project's wider decisions are in `DESIGN.md`
of the `world-wide-wad` repository (decision 24 is why this repository
exists); the protocol is `node_modules/wwwad-core/docs/PROTOCOL.md`.

## State of the repo

- The scene is one of the project's first two. It was kept in
  `world-wide-wad` and moved here with its history on 14 December 2026,
  the last of the walking sites to move. Nothing about the place changed
  in the move: the same street, the same walking routes. What
  changed is where the shared code comes from (`node_modules`) and that
  the tests are this repository's own.
- `src/*.js` the scene, joined in name order; `src/page.html` the page.
  `build.mjs` joins wwwad-core's client files, wwwad-walk and the scene
  into `dist/index.html`. `place.json` is what the server is told about
  the place. `npm run serve` runs wwwad-core's server (its `scripts/serve.cjs`).
- `static/pictures/`: the views through the three gates. They are files
  served beside the page, not part of it (since 17 December 2026;
  wwwad-core's `docs/STATIC.md`). `place.json` lists the folder under
  `static`, and the page asks for each picture by name (`wwwadStatic`)
  once it has started. `docs/DESIGN.md`, "The views through the gates",
  says how the gates use them and how each picture is remade.
- If the Places change (`PLACES` in `src/90-player.js`), change
  `place.json` too: the server uses that list to tell a menu jump from an
  impossible move. The portal test checks that the two agree.
- `test/`: `site.cjs` says what the shared test tools need to know
  about this site (its name, its test flag, where to stand, its
  portals); `routes.json` and `routes2.json` are its walking routes;
  `gates.json` and `gates-without.json` check and picture the gates
  with their pictures and with the pictures withheld. `robust.cjs`, the
  quality ladder, a resize and the sound button, is this site's own
  test.
  The tools themselves are in `node_modules`: wwwad-core's `test/tools/`
  (`prod`, `fail`, `shot`) and wwwad-walk's (`prod`, `live`, `presence`,
  `portal`), each with a `docs/TESTING.md` beside it that says what they
  need of the page. Until 14 December 2026 this repository had its own
  copies. A fix to a tool is made in its library, and this site pinned
  to the new commit.
- Nothing about a bot is here (decision 29 in `world-wide-wad`'s design
  note). A bot has a repository of its own, and what lets it in is a
  line in the list of bots on the machine. Do not add bot code, service
  files or tests to this repository.
- `docs/DEPLOY.md`, `deploy/amagasa.service` and `deploy/nginx.conf` (this
  site's part of the web server's configuration): how it is deployed at
  `amagasa.gpjt.dev`.
- Deployed from this repository by Giles on 14 December 2026, who
  reports that it all looks solid. The copy in `world-wide-wad` was then
  removed; this is the only one. The tests run in headless Chromium
  only.
- The gates' pictures as files were built here and deployed by Giles
  on 17 December 2026, with nginx serving them: the first time nginx
  had served a site's files by wwwad-core's lines. `docs/DEPLOY.md`
  has the record of it, and of nginx's `proxy_buffering` being turned
  on for the machine the same day.
- **Voice chat** (19 and 20 December 2026; `docs/DESIGN.md`, "Voice:
  a first cut" and "The sound controls"). `place.json` turns it on
  with a radius of 12 m. The voice code and the controls (the
  loudspeaker switch and its menu, the microphone's switch, the
  notices, what a browser remembers) began here and are
  wwwad-core's since 21 December 2026: `client/wwwad-voice.js` and
  `client/wwwad-sound.js` there. Change them there, not here. The
  pictures on all five buttons at the top are core's
  `client/wwwad-icons.js` (22 December); the pin and full-screen
  buttons themselves are this page's, worked by the walking library.
  `src/90-player.js` tells them of the street (positions, the rain,
  the reverb), and `src/page.html` gives them two empty elements.
  `test/voice.cjs` checks them here in two headless browsers. The
  controls were designed point by point with Giles: change how they
  behave only at his word. The voice code's numbers (reverb, the far
  ear) are his, by ear, "a starting point": change them only to
  numbers he gives. **The microphone is never turned on without a
  press in this visit.** Deployed on 19 December and tried by two
  people, a desktop and an iPhone: heard both ways.
- A gate to the Interstice (the hub: decision 31 in
  `world-wide-wad`'s design note) was built on 18 December 2026, in
  the doorway under the big screen (`docs/DESIGN.md`, "The gate to the
  Interstice"). The Interstice's door to this street has sent visitors
  to "The street"; it is that site's to change to "Interstice gate".
- The street had a gate to Tallowwick from 17 to 18 December 2026,
  deployed and working. Giles had it taken out on 18 December, before
  the gate to the Interstice was deployed: the way to Tallowwick is
  now through the Interstice (`docs/DESIGN.md`, "The gate to
  Tallowwick"). Tallowwick's portal to this street asks for
  "Tallowwick gate", a place that is gone, so its visitors arrive at
  "The street".
- The gate to Nerathis, at the back of the game arcade since 12
  December 2026, was taken out on 19 December, when Nerathis's portal
  to this street was given to the palace: that way too is now through
  the Interstice (`docs/DESIGN.md`, "The gate to Nerathis"). The two
  arcade machines it had displaced are back, built so as to draw
  nothing from the seeded stream. The street has three gates: to the
  palace, to Hainmoor and to the Interstice.

## Commands

```
npm run check       # build + syntax check
npm test            # check, then test:page, test:walk, test:pictures, test:presence, test:portal
npm run serve       # http://127.0.0.1:8765/
npm run shot -- '{"shots":[{"out":"shots/look.jpg","place":1}]}'     # a picture, to be looked at
```

The tests assert: a failed check prints `FAIL` and the exit code is 1.
They check behaviour, not appearance, so pictures still have to be looked
at. Run browser tests one at a time: several software-rendered browsers
at once make screenshots time out. They need a network connection for the
page's web fonts (`NO_FONTS=1` tests the fallback instead).

`test/routes.json` and `test/routes2.json` hold the expected end point of
every leg of the walking routes. They were recorded from the scene as it
stood on 7 December 2026, not written from design intent. If a
deliberate change to geometry moves them, check the new routes by eye
and then re-record with `RECORD=all npm run shot -- <file>`, which
rewrites every expectation in the file: look at each one it changes
(`git diff test/`). For a route just added, `RECORD=new npm run shot
-- <file>` records only the entries that have no expectation, and
writes nothing if one that has fails. (`RECORD=1`, the old way, is
refused since wwwad-core `73d34c3`.) Never re-record just to make a
failure go away. (The street's routes are walked by its own
`__dbg.route`, leg by leg, and do not carry the `y0` that the other
sites' routes have.)

The tests also want a Japanese system font (`fc-list :lang=ja`): the
street paints its signs in Japanese only when the device has one, and
without one the Japanese signage goes untested.

## Rules for working here

- **Look at what you build.** A 3D scene cannot be reviewed by reading
  code. After any visual change, render pictures with `npm run shot` and
  view them. After any change to geometry or colliders, run
  `npm run test:walk`.
- **The page works alone.** With the server unreachable it must still
  load and be walkable, empty of other people.
- **A file beside the page may come late, or never.** The place starts
  without the gates' pictures, and a gate without its picture shows
  plain light and still leads where it leads. Keep it so for any file
  added to `static/`. After changing how such a file is used, run
  `npm run test:pictures` and look at its pictures, with and without.
- **Everything in a folder that `place.json` lists is public**, sent to
  anyone who asks. Put nothing in `static/` that is not meant to be
  published. If the list changes, `deploy/nginx.conf` must change with
  it (`docs/DEPLOY.md`, "The gates' pictures").
- **What is shared lives in its own repository.** Presence, chat, portal
  links and the server are `wwwad-core`'s; walking is `wwwad-walk`'s.
  Change them there, test them there, then pin this site to the new
  commit: `npm install "git+https://github.com/gpjt/<repo>.git#<commit>"`
  (editing the commit in `package.json` and running `npm install` keeps
  the old one, because the lock file still names it). Do not keep a
  private copy here. Rendering code is this site's own.
- **Names and chat are untrusted text.** Never put them into `innerHTML`,
  a shader or a URL without escaping. Use `wwwadCleanName`,
  `wwwadCleanText` and `wwwadCleanColour` from core.
- **Keys and people's addresses never go in the repo.** Do not ask Giles
  to paste a secret into a conversation.
- **A change to the protocol is a design decision**, made in core and
  raised with Giles first.
- No real brands, people or copied artwork. At present, textures
  are painted in code; a picture of our own (a photograph Giles took,
  say) may be used where it is the better way (decision 17). The three
  pictures in `static/pictures/` are the views through the gates,
  rendered from the other sites' own scenes; `docs/DESIGN.md` says how
  each is remade.
- One required runtime dependency: three.js 0.185.1 from jsDelivr. The
  web font (Zen Maru Gothic, from Google Fonts) is optional: the page
  must work and look acceptable without it.
- Phones matter as much as desktops. Test touch as well as keyboard and
  mouse.

## Owner preferences

- Giles reviews design decisions. If a change contradicts the design
  note, stop and raise it; do not quietly redesign.
- Say what a claim rests on: read in the source, shown by a test,
  documented, or only plausible.
- Commit or push only when asked. Commit directly to `main`.
