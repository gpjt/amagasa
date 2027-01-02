# Deploying Amagasa Street

How the street is put on the internet as `amagasa.gpjt.dev`. The general
account is `docs/DEPLOY.md` in `wwwad-core` (after `npm install`, in
`node_modules/wwwad-core/`): what a deployed site is, what the web
server in front must do, and how to set a machine up. This note is those
steps with this site's names.

Status: deployed. It has been at this address since 10 December 2026, at first built from
the `world-wide-wad` repository, where the project began. This
repository's build took over on 14 December 2026: Giles carried out the
swap by an earlier form of this note and reports that it all looked
solid. Which checks he ran is not recorded.

The note was rewritten on 14 December 2026 as how the site is deployed,
not how it was moved. **In this form it has not been followed from
nothing.** Its commands are the ones that were run. Step 4 is new: until
that day the machine's nginx had every site in one file, kept in
`world-wide-wad`. Giles installed this site's file and switched nginx to
include it the same day, and reports that it went smoothly.

Every deploy since is written down in "What has been deployed, and
when", after "Updating": what went out, how, what to look at
afterwards, and what Giles reported. The newest is the last there.

## What it is

| | |
|---|---|
| Address | `https://amagasa.gpjt.dev` |
| Folder | `/opt/amagasa` |
| Service | `amagasa`, from `deploy/amagasa.service` |
| Port | 8765, on `127.0.0.1` |
| Settings | `/etc/wwwad/amagasa.env` |
| nginx | `/etc/nginx/wwwad/amagasa.conf`, from `deploy/nginx.conf` |
| Pictures | `/opt/amagasa/static/pictures`, asked for at `/static/pictures/`. nginx serves them, and `WWWAD_SERVE_STATIC=no` in the settings tells the site's server not to |
| Bots | let in by the list in `/etc/wwwad/amagasa-bots.txt`, which `WWWAD_ALLOWED_BOTS` in the settings names |

It runs as the user `wwwad`. Its server is `wwwad-core`'s, which
`npm ci` fetches at the commit `package.json` names.

## Installing

On a machine set up as core's guide says ("Setting up the machine,
once").

1. **The code, the page and the server.**

   ```
   sudo git clone https://github.com/gpjt/amagasa.git /opt/amagasa
   sudo chown -R wwwad:wwwad /opt/amagasa
   ```

   Then as `wwwad`:

   ```
   sudo -u wwwad -H bash
   cd /opt/amagasa
   npm ci --omit=dev
   uv sync --project node_modules/wwwad-core/server --no-dev
   npm run build
   exit
   ```

   (`uv sync` before the build: the build prints a `NOTE` when the
   server has nothing installed to run from, and should have none to
   print.)

   (`.npmrc` here sets `allow-git=all`, which npm 12 needs before it
   will fetch a git dependency.)

2. **Settings.** `/etc/wwwad/amagasa.env`:

   ```
   PORT=8765
   WWWAD_PUBLIC_URL=https://amagasa.gpjt.dev
   WWWAD_GOOGLE_CLIENT_ID=...
   WWWAD_GOOGLE_CLIENT_SECRET=...
   WWWAD_SESSION_SECRET=...
   WWWAD_ALLOWED_EMAILS=/etc/wwwad/allowed.txt
   WWWAD_SERVE_STATIC=no
   ```

   What the four above the last are, and where they come from, is in
   core's `docs/SIGN-IN-SETUP.md`. The last tells the site's server to
   leave the gates' pictures to nginx (step 4, and "The gates'
   pictures" below). The file is never put in a repository.

   **The site is open to everyone since 30 December 2026** ("What has
   been deployed, and when", below): on the machine the sixth line is
   now `WWWAD_BLOCKED_EMAILS=/etc/wwwad/blocked.txt`, a list of the
   addresses kept out, where the other was a list of those let in.
   A site has one or the other.

   ```
   sudo chown root:wwwad /etc/wwwad/amagasa.env
   sudo chmod 640 /etc/wwwad/amagasa.env
   ```

3. **The service.**

   ```
   sudo cp /opt/amagasa/deploy/amagasa.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now amagasa
   ```

   Give the server a few seconds, then read its log. (`systemctl`
   comes back as soon as the server has been started, before it has
   written anything: read in the same breath, the log stops at
   "Started".)

   ```
   sudo journalctl -u amagasa -n 20 --no-pager
   ```

   The log should say `listening on http://127.0.0.1:8765/` and should
   not carry the warning that no sign-in is set up. Of the pictures it
   should say:

   ```
   Amagasa Street: /static/pictures/ is not served from here (WWWAD_SERVE_STATIC is no): requests for it get 404 unless a web server in front serves /opt/amagasa/static/pictures
   ```

4. **nginx.**

   ```
   sudo cp /opt/amagasa/deploy/nginx.conf /etc/nginx/wwwad/amagasa.conf
   sudo nginx -t && sudo systemctl reload nginx
   ```

   The file passes every request on to the site's server, but for those
   under `/static/pictures/`, which nginx answers from the folder
   itself.

5. **Outside this machine.** The name `amagasa.gpjt.dev` must reach it over
   `https`, and the Google client whose keys are in the settings file
   must list this redirect address:

   ```
   https://amagasa.gpjt.dev/auth/google/callback
   ```

## The gates' pictures

The views through the three gates are pictures in `static/pictures`,
which `place.json` lists as the site's static files (wwwad-core's
`docs/STATIC.md` is the account of those). The page asks for each at
`/static/pictures/` once it has started. A gate whose picture does not
come shows the plain light of the place beyond, and leads there all the
same: the worst a mistake here can do is take the pictures away.

**Who sends them.** nginx: the `location /static/pictures/` block in
`deploy/nginx.conf` reads the folder itself. The site's server would
send them too, and `WWWAD_SERVE_STATIC=no` in its settings tells it not
to, so that a picture nginx fails to send shows as missing; otherwise
the server would quietly cover for nginx.

**To see who is sending them**, on the machine. The site's server,
asked on its own port, should refuse:

```
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8765/static/pictures/portal-palazzo.jpg
```

which prints `404`. nginx, asked itself, should send the picture:

```
curl -s -o /dev/null -D - -H 'Host: amagasa.gpjt.dev' http://127.0.0.1/static/pictures/portal-palazzo.jpg
```

which begins `HTTP/1.1 200 OK` and has `Content-Type: image/jpeg` and
`Accept-Ranges: bytes` among its lines. (The site's server says
`Accept-Ranges: none`: it sends a file whole or not at all.)

**To have the site's server send them instead**, if nginx's block gives
trouble. First the server:

```
sudo sed -i '/^WWWAD_SERVE_STATIC=/d' /etc/wwwad/amagasa.env
sudo systemctl restart amagasa
```

then take the `location /static/pictures/ { ... }` block out of nginx's
file for the site, leaving `location /`:

```
sudoedit /etc/nginx/wwwad/amagasa.conf
```

```
sudo nginx -t && sudo systemctl reload nginx
```

In that order no picture is missing at any moment. To hand them back
to nginx, the other way about: the block first, then the setting.

**When a picture is replaced**, `git pull` is all it takes: nginx reads
the file each time it is asked for, and browsers ask each time whether
theirs is still good. **When the list of folders in `place.json`
changes**, `deploy/nginx.conf` must change with it. In `/opt/amagasa`,
this prints the lines for it:

```
node node_modules/wwwad-core/scripts/static.cjs nginx
```

## Bots

The street's server lets in the bots listed in
`/etc/wwwad/amagasa-bots.txt`, one `Name: key` line each
(wwwad-core's `docs/BOTS.md`); `WWWAD_ALLOWED_BOTS` in the settings file
names it, and the server rereads it when it changes. That file is all
this site has to do with a bot. A bot's code, service and deploy steps
are in its own repository, which also says how to add its line here.

On a machine where the setting is not yet there (it is on Giles's,
since 15 December 2026):

```
sudo touch /etc/wwwad/amagasa-bots.txt
sudo chown root:wwwad /etc/wwwad/amagasa-bots.txt
sudo chmod 640 /etc/wwwad/amagasa-bots.txt
echo "WWWAD_ALLOWED_BOTS=/etc/wwwad/amagasa-bots.txt" | sudo tee -a /etc/wwwad/amagasa.env > /dev/null
sudo systemctl restart amagasa
```

## Voice

`place.json` turns it on (`"voice": {"radius": 12}`); wwwad-core's
`docs/VOICE.md` is the owner's guide, with what it costs in bandwidth
and what each setting does. To turn it off, take that line out of
`place.json` in the repository and update as below: the buttons go
and the server hands out no voice connections.

A page that listens or speaks opens a second WebSocket, at `/voice`,
beside the ordinary one at `/ws`. `location /` in this site's nginx
file covers both, and how a WebSocket is passed on is set once for
every site, so nginx needs nothing: read in the files, and borne
out on 19 December 2026, when voice worked on the deployed site with
no change to nginx.

After the restart the service's log should have a line saying that
voice is on:

```
sudo journalctl -u amagasa -n 30 --no-pager | grep -i voice
```

It should read `voice is on: heard within 12 m, at most 4 voices to a
listener`. Then, in two browsers signed in as two people, standing
near each other, both joined in:

1. Each has a microphone at the top, with a line through it, beside
   the loudspeaker.
2. In both, press the loudspeaker. In one, press the microphone and
   say yes when the browser asks. Speak: the other should hear it.
   Use headphones on at least one if they are in the same room.
3. Walk one of them away: the voice should fade, and be gone by
   twelve metres.

**If the sound and a microphone are on and nothing is heard**, open the
browser's developer tools on the listening page, on its Network tab,
filtered to WebSockets (`WS`), and press the loudspeaker off and on. There
should be a second connection, to `/voice?ticket=...`, that stays
open. If it fails or closes at once, the trouble is between the
browser and the site's server, and `/voice` not being passed on as a
WebSocket is the first thing to suspect. If it stays open, the
trouble is in the page.

## Checking it

From anywhere:

```
curl -s -o /dev/null -D - https://amagasa.gpjt.dev/ | head -5          # 200, text/html
curl -s -o /dev/null -D - https://amagasa.gpjt.dev/auth/google/login | grep -i '^location'    # accounts.google.com, with redirect_uri=https%3A%2F%2Famagasa...
```

On the machine, from the site's folder (or on any machine with this
repository at the deployed commit, after `npm install`, with what
follows `&&`):

```
sudo -u wwwad -H bash -c "cd /opt/amagasa && node node_modules/wwwad-core/scripts/static.cjs check https://amagasa.gpjt.dev"
```

It asks the site for one of the gates' pictures, compares what comes
with the file on disk, and should print `ok`.

Then in a browser:

1. The page loads and you are walking on the street. If you were signed in
   and had joined in before, you are a denizen again without being asked.
2. See yourself from a second browser; say something.
3. Walk through each of the three portals, and come back through the
   portal that leads back from each site. They are not in the Places
   menu: the gate to the palace is at the far end of the catwalk, the
   one to Hainmoor at the end of the drinking alley, and the one to
   the Interstice in the doorway under the big screen. Each shows the
   place beyond it: the palace by day, the moor in fog, the Interstice
   in pen and ink. A
   doorway of plain light is a gate whose picture did not come.
4. On a phone: walk, look, and open the chat.

## Updating

There are two updates, and one question says which: **do the commits
being deployed touch `package.json` or `place.json`?** Look at that
and at nothing else. What a change is said to bring is no guide: a
pin that "brings only a test tool" still changes `package.json` (1
January 2027; "What has been deployed, and when"). In the
repository, with the commit the machine has:

```
git diff --stat <deployed commit> HEAD -- package.json place.json
```

**Neither is touched: the short update.** `git pull` and the build,
with no restart: the server reads the page from disk for each
request.

```
sudo -u wwwad -H bash -c "cd /opt/amagasa && git pull && npm run build"
```

**Either is touched: the whole update**, on one line. It restarts
only if every step before it worked and the server's program is
there, and should end by printing `active`:

```
sudo -u wwwad -H bash -c "cd /opt/amagasa && git pull && npm ci --omit=dev && uv sync --project node_modules/wwwad-core/server --no-dev && npm run build && ls -l node_modules/wwwad-core/server/.venv/bin/wwwad-server" && sudo systemctl restart amagasa && sleep 5 && systemctl is-active amagasa
```

`npm ci` empties `node_modules` and fills it again, which takes the
server's `.venv` with it; that is why `uv sync` follows it every
time, and why the service is restarted afterwards. **Never the one
without the other**: a site left with no `.venv` runs on from memory
and cannot start again, and nothing shows it (it happened here on 1
January 2027). If the line stops before the restart, the server that
was running is still running: leave it, and find out why.

The build helps, since that day. It refuses to build when
`node_modules` does not hold the commits `package.json` names, which
is what the short update meets after a pin has moved: the cure is
the whole update. And it prints a `NOTE` when the server has no
`.venv`. `uv sync` comes before the build in the line above so that
a `NOTE` on this machine is never routine: **it is always a fault**,
and means `uv sync` before anything else.

A restart drops everyone here for a few seconds. Pages reconnect by
themselves and denizens rejoin without being asked.

To go back to an earlier build, do the whole update with
`git checkout <commit>` in place of `git pull`.

If `deploy/nginx.conf` or `deploy/amagasa.service` has changed, copy it
again as in steps 3 and 4.

## What has been deployed, and when

Oldest first; a new one goes at the end, once Giles says it is done
and what he looked at. Until 1 January 2027 these stood at the top of
this note. The one of 30 December 2026 that opens the site to
everyone has commands that are still the way to do it, and to undo
it.

**The gates' pictures are files beside the page since 17 December
2026, and nginx serves them.** Until that day they were written into
the page. Giles brought them out on the deployed site that day, by the
steps this note then had, with Claude checking the public side from
another machine. It was the first time nginx had served a site's files
by wwwad-core's lines, and each thing those lines are meant to do was
checked: "How the pictures were brought out of the page", near the
end, is the record. "Installing", as it stands with those pieces in
it, has not been followed from nothing.

A fourth picture, for the gate to Tallowwick, went out the same
evening by "Updating" alone: nginx serves the folder, so a new file in
it needs nothing done to nginx. On 18 December 2026 that gate was
taken out and one to the Interstice built, so one picture goes and
another comes, the same way.

**Voice chat, a first cut, goes out by "Updating"** (built 19
December 2026; `docs/DESIGN.md`, "Voice: a first cut"). It needs the
whole update with the restart, since `package.json` and `place.json`
both change. Nothing in nginx's file or the settings changes. "Voice",
below, says what to look for. Giles deployed it that evening by
those steps, and two people spoke through it, a desktop and an
iPhone, each hearing the other. So `/voice` passes through this
machine's nginx with nothing changed.

**Height counts in how far a voice carries, from `wwwad-core`
`1040bec`** (21 December 2026; `docs/DESIGN.md`, "Height counts").
The server and the page change together, so it needs the whole
update with the restart. To see it: one person on the catwalk and
one on the pavement under it. The one above should sound clearly
quieter than when they stand side by side, where before they were
at full. Giles deployed it that day and reports that it works well.

**The voice code and the buttons' pictures come from `wwwad-core`
`4e7830c`** (22 December 2026): the site keeps no copy of either. It
goes out by "Updating", the whole of it with the restart, since
`package.json` changes. Nothing in nginx's file, the settings or
`place.json` changes, and nothing a visitor meets is meant to: the
buttons, the menu, the rain and what a browser remembered should be
as they were. Worth a look after: the five buttons at the top right,
the sound menu, and a voice from one side. Giles deployed it on 22
December 2026.

**Moved to `wwwad-core` `2d7a06a` and `wwwad-walk` `d1e4746`** (22
December 2026, later; `docs/DESIGN.md`, "Done since the move", 9). It
goes out by "Updating", the whole of it, since `package.json`
changes. Only the page's shared code is different, and nothing a
visitor meets is meant to change: the rain and voices are as loud as
they were, the sliders read as they did, and what a browser
remembered is kept. The walking hint on a phone (8 in that list)
goes out with it. Deployed by Giles on 22 December 2026.

**A click no longer takes hold of the mouse; moved to `wwwad-walk`
`ebac33f`** (22 December 2026, last; `docs/DESIGN.md`, "Done since
the move", 10). It goes out by "Updating", the whole of it, since
`package.json` changes. Only the page is different. Worth a look
after, on a desktop: a click on the view does nothing but give it
the keyboard, a drag looks around, and the hint says nothing of
holding the view. Deployed by Giles on 22 December 2026, and right.

**Moved to `wwwad-core` `39b4d7e`: a microphone turned off and on is
heard again** (23 December 2026; `docs/DESIGN.md`, "Done since the
move", 11). It goes out by "Updating", the whole of it, since
`package.json` changes. Only the page's shared code is different.
Worth trying after, with a second person: turn the microphone off
and on, and be heard again. Deployed by Giles on 23 December 2026,
who checked it and found it working.

**The arrow keys look; moved to `wwwad-walk` `a6aa1fd` and
`wwwad-core` `081245f`** (29 December 2026; `docs/DESIGN.md`, "Done
since the move", 12). It goes out by "Updating", the whole of it,
with the restart: the server's code is newer too, and the server
and the page go together. No avatars here: the place file does not
ask for them. Worth a look after, on a desktop: W, A, S and D walk,
the four arrows look, and the hint says so; and voice with a second
person, as before. Deployed by Giles, who reported on 30 December
2026 that he had tried it and found all of it right.

**The microphone stays on across a change of name or colour; moved
to `wwwad-core` `6f94661` and `wwwad-walk` `59b59ac`** (30 December
2026; `docs/DESIGN.md`, "Done since the move", 13). It goes out by
"Updating", the whole of it, with the restart. Worth trying after,
with a second person: with the microphone on, open You, change the
name or the colour, press Change, and go on talking; the other
should hear you again within a second or two, with nothing pressed.
Walking should be as it was. Deployed with the next.

**A visitor sees from the visor of their own figure; moved to
`wwwad-core` `01b5c9c`** (30 December 2026; `docs/DESIGN.md`, "Done
since the move", 14). It goes out by "Updating", the whole of it,
with the restart, and takes the entry above with it. Worth trying
after, with a second person: stand facing each other a couple of
metres apart and look at each other's visors. Each should see the
other's visor near the middle of the view, a little above or below
it by their difference in height, and neither should seem to look
over the other's head. Deployed by Giles on 30 December 2026 and
tried: right.

**Moved to `wwwad-core` `55b4e5f`: the site may be opened to everyone**
(30 December 2026; `docs/DESIGN.md`, "Done since the move", 15). It
goes out by "Updating", the whole of it, with the restart, and
comes up as it was: friends only. Opening it is a change to the
settings, made
**after** the update and not before, since the older server does not
start with the new line. Once for the machine, an empty list of those
kept out:

```
sudo touch /etc/wwwad/blocked.txt && sudo chown root:wwwad /etc/wwwad/blocked.txt && sudo chmod 640 /etc/wwwad/blocked.txt
```

Then for this site, the one line of its settings changed, and a
restart:

```
sudo sed -i 's|^WWWAD_ALLOWED_EMAILS=.*|WWWAD_BLOCKED_EMAILS=/etc/wwwad/blocked.txt|' /etc/wwwad/amagasa.env && sudo systemctl restart amagasa
```

To see that it took (this prints the name of a file and nobody's
address):

```
sudo journalctl -u amagasa -n 30 --no-pager | grep "may join in"
```

It should say that anyone with a Google account may join in, but for
those listed in `/etc/wwwad/blocked.txt`. To go back to friends only:

```
sudo sed -i 's|^WWWAD_BLOCKED_EMAILS=.*|WWWAD_ALLOWED_EMAILS=/etc/wwwad/allowed.txt|' /etc/wwwad/amagasa.env && sudo systemctl restart amagasa
```

Keeping someone out, and finding the address behind a name, is in
core's `docs/SIGN-IN-SETUP.md`, "Keeping someone out of an open
site". Deployed by Giles on 30 December 2026, and the site opened
that day: he joined with a Google account that was on no list,
was turned away with an address in the list of those kept out, and
found whose account a name was by the log.

**Moved to `wwwad-core` `0ff39b7`: a "Privacy" link in the row of
buttons** (30 December 2026; `docs/DESIGN.md`,
"Done since the move", 16). The page alone changed, so
`git pull` and the build line are enough, with no restart
("Updating"). To check it: open the site in a window that is not
signed in. "Privacy" should stand to the right of "Sign in with
Google", and lead to `https://wwwad.gpjt.dev/privacy.html` in a tab
of its own. Sign in and join in: it should still be there, last in
the row after Chat, the count of watchers (when someone is watching)
and You, and on a phone the four should fit one row. It goes while
the You panel or the box for typing chat is open. Deployed by Giles
on 31 December 2026 and tried on a desktop and a phone: right.

**Heads that tip with a visitor's view** (31 December 2026;
`docs/DESIGN.md`, "Done since the move", 17). The page alone
changed, so `git pull` and the build line are enough, with no
restart ("Updating"). To check it, with two people who have joined
in, or one person in two windows signed in as two accounts: one
looks up and then down, and the other should see
the hood and its lit visor tip up and down with them, from in front
and from the side. Looking straight up or down, the head stops
about a third of the way. Deployed by Giles on 31 December 2026
and tried: right.

**Tours; moved to `wwwad-walk` `6ef3ccb` and `wwwad-core`
`e7389ac`** (1 January 2027; `docs/DESIGN.md`, "Done since the
move", 18 and 19). The page alone changed (core's part is a test
tool), so `git pull` and the build line are enough, with no restart
("Updating"). To check it, put `?tour=street` after the site's
address: the page should open where a visitor arrives, with a bar
at the foot, nobody else there and no way to sign in, and the
arrows should step through six views. Load the page again at any
of them: it should open at the same one. And on an iPhone, if one
is to hand: walk with the left thumb held on the joystick and tap
the left of the screen with another finger. The joystick should
stay under the thumb. Deployed by Giles on 1 January 2027, after he
had looked at the tour from a served working copy.

**That entry was wrong, and it left the site unable to start again.**
It says the short update was enough. But the commit moved both pins
in `package.json`, and the page is built from `node_modules`, which
`git pull` does not change: "Updating" has the rule, and the entry
broke it. Found that evening by the street's new keeper, from the
live page having the walking library's new code in it, and shown on
the machine by Giles: `node_modules` was at the new pins, so `npm ci`
had been run; the server's `.venv`, which `npm ci` takes away, was
not there; and the service had last started on 30 December. The
server was running from memory, and would not have come back from a
restart or a reboot. Nothing a visitor met was wrong meanwhile. The
cure is the entry after next. The palace's and Nerathis's notes had
the same sentence for their tours, and their keeper was told through
Giles.

**Notes and a comment, by the street's new keeper** (1 January 2027,
evening; commit `e414343`). Nothing a visitor meets was meant to
change, and nothing did: `git pull` and the build line ("Updating"),
with no restart. The page at the public address was fetched before
and after and compared with the page built from that commit: the
same, byte for byte, both times. The service file's comment changed
in the repository; the installed copy was left as it was. Deployed
by Giles that evening: "done with the expected results". **The
machine's `node_modules` was not touched**, so it held the core of
the tours' entry while `package.json` named `47b8c79`: the two differ
in test tools alone.

**The server's `.venv` put back; the build now checks** (1 January
2027, later that evening). For what the second entry above found,
Giles was given the whole of "Updating" in two parts: the files,
ending with a look that the server's program is there, and only
then the restart. Seen since, in a listing he ran: the machine has
`node_modules/wwwad-core/server/.venv/bin/wwwad-server` again, made
at 22:09. The page, a gate's picture and the sign-in's redirect
answered from outside afterwards, the page the same byte for byte.
Then the restart, by Giles: `systemctl is-active` said `active`
five seconds after it. From outside after that: the page the same
again, core's `static.cjs check` said `ok`, the sign-in led to
Google, and a WebSocket opened at `/ws`. So the server starts from
what is on disk.

**The build's checks, on the machine** (1 January 2027, last; commit
`21a4a9b`). `build.mjs` and notes alone, so `git pull` and the build
line, with no restart. It was the checks' first run there: Giles
reports the expected line, `built dist/index.html from 15 parts and
the shared code`, with no `NOTE` and no refusal. The page fetched
from outside afterwards was the same again, byte for byte.

**Core `c8f8e23`: "Tuning", shown only at `?sound=tune`** (2 January
2027; commit `cfdfed3`). `package.json` changed, so the whole update,
and the first time it was run as the one line in "Updating": Giles
reports that it printed `active`. The page fetched from outside
afterwards was the page built from that commit, byte for byte. Tried
by Giles, signed in and joined in with the sound on, each point
"confirmed": at the plain address the menu has no "Advanced" and no
"Tuning"; at `?sound=tune` it has "Tuning", open, with its controls,
"Reset tuning" and "Copy settings as JSON"; a number moved there is
back at the street's own after the page is loaded again. On his
phone the menu at that address is longer than the screen: "I needed
to scroll, but I could get all of the way down."

## How the pictures were brought out of the page

A record, 17 December 2026. The machine ran the street with its
pictures in the page (commit `04295d7`); nginx on it is 1.30.9, with a
second nginx (1.28.2) on the way in from outside, ending TLS. Giles ran
the commands; Claude asked the public address from another machine
after each step, with wwwad-core's `check` and a headless browser. The
site worked after every step.

1. **The update, with the site's own server sending the pictures.**
   "Updating", then asked three ways. The server on its own port: 200,
   `image/jpeg`, 30004 bytes, `Accept-Ranges: none`. nginx on the
   machine, passing it on: the same, the server's label and
   `Accept-Ranges: none` still there. From outside: the same again,
   `check` said `ok` and "it is sent whole or not at all", and a
   browser's three gates had their pictures.
2. **nginx reads the pictures itself.** The old file for the site was
   kept as `/etc/nginx/amagasa.conf.before-pictures` and
   `deploy/nginx.conf` put in. `nginx -t` passed. Asked for a picture,
   nginx on the machine then answered with a label of its own and
   `Accept-Ranges: bytes`, with `Cache-Control: no-cache` and
   `X-Content-Type-Options: nosniff`, and what it sent was the file.
   With two files put in the folder for the purpose and then removed: a
   name starting with a dot got 404 though the file was there; an
   ending nginx does not know went as `application/octet-stream`; the
   folder's own address got 403. From outside: the first 100 bytes of a
   picture could be asked for (206), and `check` said `ok`, 304 when
   asked again, and "part of it can be asked for".
3. **The site's server told to leave them alone.**
   `WWWAD_SERVE_STATIC=no` added to the settings and the server
   restarted. Its log said so, it answered 404 on its own port, and
   from outside the pictures still came: sent by nginx, then, and by
   nothing else.
4. **Looked at.** Giles: all three gates showing their pictures, on a
   desktop and on a phone.

One thing went otherwise than written: **the log was read too soon.**
The note had the restart and `journalctl` in one block; pasted
together, the log stopped at systemd's "Started", with nothing yet
from the server, and the line about the pictures looked to be missing.
It was there a second later. The two are in blocks of their own now,
under "Installing". Every line for nginx did what its documentation
says.

Not checked there: a link in the folder that leads out of it (nginx
follows one unless told not to); what nginx does with headers added at
an outer level, there being none.

To go back to the site's own server sending the pictures: "The gates'
pictures", above.

## nginx taking each reply whole

Also 17 December 2026, and about the whole machine: `proxy_buffering`
in `/etc/nginx/nginx.conf`, which comes from wwwad-core's
`deploy/nginx.conf`. That file then turned it off, so that nginx took a
reply from a site's server only as fast as the visitor took it; the
server gives a reply ten seconds to go (core's `docs/STATIC.md`, "What
the server is not good at"). On, which is nginx's own default, nginx
takes each reply as fast as the server gives it and feeds the visitor
itself. Giles and Claude had agreed to try it on when the first site
moved its pictures.

**It is on, on this machine**, since that day: the one line changed,
the file as it was kept as `/etc/nginx/nginx.conf.before-buffering`.
Core's file has since dropped the line (wwwad-core `d974173`), which
comes to the same thing: on is nginx's default. What was seen with it
on:

- The folder nginx keeps a long reply in (`/var/lib/nginx/proxy`)
  belongs to the user nginx runs as. The street's page, which is too
  big for nginx's memory and goes by way of that folder, came whole,
  asked of nginx on the machine and from outside, compressed and not.
- From outside, the other four sites on the machine each sent a whole
  page, and a WebSocket opened to two of them got the server's first
  message within a few milliseconds of opening.
- Giles: the gates' pictures still there on a desktop and a phone.
- Giles, later the same evening: signing out and in works.
- Chat between two signed-in visitors with it on: not reported at
  the time. Giles, 1 January 2027: he and a friend met on the street
  "a few evenings ago" and chatted for some time.

On this site nothing can be seen to change either way: its server now
sends only the page, 340 kB then and 502 kB on 1 January 2027, which
the machine's own buffers take from it at once whatever nginx does.
The setting matters where a site's server sends files of several
megabytes through nginx.

To turn it off again:

```
sudo cp /etc/nginx/nginx.conf.before-buffering /etc/nginx/nginx.conf
sudo nginx -t && sudo systemctl reload nginx
```

**Not measured: what it does for a slow visitor and a big file.** That
needs a big file which a site's server sends through nginx, so it can
only be done on a site whose server is still the one sending its
files: when the next site moves its pictures, between its update and
nginx taking the folder over. There, with the setting off and then on
(and that site's own name and folder in place of these):

```
sudo -u wwwad sh -c 'head -c 30000000 /dev/urandom > /opt/amagasa/static/pictures/trial-big.bin'
```

```
curl -s -o /dev/null --limit-rate 500k -H 'Host: amagasa.gpjt.dev' -w '%{http_code}, %{size_download} bytes in %{time_total}s, exit %{exitcode}\n' http://127.0.0.1/static/pictures/trial-big.bin
```

```
sudo -u wwwad rm /opt/amagasa/static/pictures/trial-big.bin
```

Off, it is expected to stop short (`exit 18`); on, to come whole in
about a minute. Measured on a developer's machine with no nginx, the
same request put to a site's server itself:
`200, 10337305 bytes in 20.015664s, exit 18`.
