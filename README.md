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
the Palazzo Lariano, Hainmoor and the Interstice, the tower with a
door to every site, and each of those has a portal here. Nerathis and
Tallowwick are reached through the Interstice. Since 17 December 2026
the views through its gates are pictures served beside the page, where
they used to be written into it, and nginx serves them on the deployed
site.

Since then: visitors who have joined in can talk by voice, heard
within twelve metres (19 December 2026; the voice code and the sound
controls began here and are wwwad-core's now). The site is open to
anyone with a Google account (30 December 2026), and links to the
privacy page the project's sites share. A visitor sees from the visor
of their own figure, and its head tips as they look up and down. A bot,
Ivo, stands at the noodle counter; he has a repository of his own
([ivo-bot](https://github.com/gpjt/ivo-bot)), and no code of his is
here. `?tour=street` after the page's address opens it alone at the
first of six views, for its owner to look at work by (1 January 2027).

See `docs/DESIGN.md`; `docs/DEPLOY.md` is how it is deployed, at
`amagasa.gpjt.dev`.

## Commands

```
npm install
npx playwright install chromium     # once, for the tests; or set CHROME_PATH
npm run check                       # build + syntax check
npm run smoke                       # check, then one quick headless look at the page
npm test                            # check, then every test (about eleven minutes)
npm run serve                       # build, then serve it on http://127.0.0.1:8765/
npm run shot -- '{"shots":[{"out":"shots/look.jpg","place":1}]}'     # a picture, to be looked at (build first)
```

`npm test` is `test:build`, `test:page`, `test:walk`, `test:pictures`,
`test:presence`, `test:portal`, `test:voice` and `test:tour` in turn,
and each can be run alone. The browser tests wait for any other
site's that are running on the same machine, and say whose.

`npm install` fetches wwwad-core and wwwad-walk from GitHub. The server
(in wwwad-core) needs `uv` (https://docs.astral.sh/uv/). After a
`git pull` that changes `package.json`, run `npm install` before
building.

The portals lead to the other sites' real addresses, which are written
in the source as a link's is in a page; so do those of a page built on
a developer's machine.

The page is built to `dist/index.html`, one file. Beside it go three
pictures, the views through the gates (`static/pictures/`, which
`place.json` lists): the page asks for them once it has started, and
`npm run serve` sends them. The page works alone. Opened from disk with
no server it is the same place, empty of other people, and its gates
show plain light where the pictures would be: a browser will not give a
page opened from disk a picture to draw a scene with (seen in
Chromium).

The signs are lettered in three typefaces that the page fetches from
Google Fonts. If those do not come, they are in the device's own
Japanese font, and in Latin letters if it has none. To test that
fallback in Japanese the machine needs a Japanese font (any of the
Noto CJK JP, Hiragino, Yu or IPA families; check with
`fc-list :lang=ja`).

## Licence

Apache 2.0; see `LICENSE`.
