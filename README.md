# Amagasa Street

A rain-wet neon backstreet at night: an avenue under a maglev viaduct, a
noodle counter, a game arcade, a shrine alley, a drinking alley, a market
under the tracks and a catwalk above it all. It is a World-wide WAD site:
an ordinary web page that draws its own 3D scene, with a shared protocol
for seeing other visitors, and portals that are plain links. It is built
on [wwwad-core](https://github.com/gpjt/wwwad-core) (presence, chat,
portal links, the server) and
[wwwad-walk](https://github.com/gpjt/wwwad-walk) (walking).

## Status

One of the project's first two scenes, written in a chat session and
published as a single page; it was then kept in the `world-wide-wad`
repository, where presence and chat were first built in it, and deployed
from there at `amagasa.gpjt.dev` on 10 December 2026. On 14 December
2026 it was moved here, with its history, and rebuilt on wwwad-core and
wwwad-walk; the place itself is unchanged. Three portals lead out, to
the Palazzo Lariano, Hainmoor and Nerathis, and each of those has a
portal here. See `docs/DESIGN.md`; `docs/DEPLOY.md` is how this
repository's build took the old one's place on the server, which Giles
did on 14 December 2026; the copy in `world-wide-wad` has since been
removed.

## Commands

```
npm install
npx playwright install chromium     # once, for the tests; or set CHROME_PATH
npm run check                       # build + syntax check
npm run smoke                       # check, then one quick headless look at the page
npm test                            # check, then every test (about five minutes)
npm run serve                       # build, then serve it on http://127.0.0.1:8765/
```

`npm install` fetches wwwad-core and wwwad-walk from GitHub. The server
(in wwwad-core) needs `uv` (https://docs.astral.sh/uv/). After a
`git pull` that changes `package.json`, run `npm install` before
building.

`npm run build` writes the portals for sites on ports of this machine
(the palace on 8766, the moor on 8767, Nerathis on 8768);
`WWWAD_SITES=deploy/sites.json npm run build` writes the deployed
addresses. The page is built to `dist/index.html`, one file that works
alone: opened with no server it is the same place, empty of other people.

The signs are painted in Japanese when the device has a Japanese font
and in Latin letters otherwise. To test the Japanese signage the machine
needs one (any of the Noto CJK JP, Hiragino, Yu or IPA families; check
with `fc-list :lang=ja`).

## Licence

Apache 2.0; see `LICENSE`.
