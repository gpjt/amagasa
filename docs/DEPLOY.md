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

**Not yet deployed: the gates' pictures as files** (17 December 2026).
Until that day the three views through the gates were written into the
page. They are now files in `static/pictures`, and this note has nginx
serve them. Nobody has yet had nginx serve a site's files: wwwad-core's
lines for it were written from nginx's documentation, and this site's
deployment is their first trial. "The first time: bringing the pictures
out of the page", near the end, is the order to do it in and what to
check at each step. Until that has been done, the rest of this note
says how the site is meant to be deployed, and not how it is.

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
   npm run build
   uv sync --project node_modules/wwwad-core/server --no-dev
   exit
   ```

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

   ```
   sudo chown root:wwwad /etc/wwwad/amagasa.env
   sudo chmod 640 /etc/wwwad/amagasa.env
   ```

3. **The service.**

   ```
   sudo cp /opt/amagasa/deploy/amagasa.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now amagasa
   sudo journalctl -u amagasa -n 20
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
   Nerathis at the back of the game arcade. Each shows the place beyond
   it: the palace by day, the moor in fog, Nerathis under the sea. A
   doorway of plain light is a gate whose picture did not come.
4. On a phone: walk, look, and open the chat.

## Updating

As `wwwad`, in `/opt/amagasa`:

```
sudo -u wwwad -H bash
cd /opt/amagasa
git pull
npm ci --omit=dev
npm run build
uv sync --project node_modules/wwwad-core/server --no-dev
exit
```

then:

```
sudo systemctl restart amagasa
```

`npm ci` empties `node_modules` and fills it again, which takes the
server's `.venv` with it; that is why `uv sync` is run every time, and
why the service is restarted afterwards. When only this site's own page
has changed (`package.json` and `place.json` untouched), `git pull` and
the build line are enough, with no restart: the server reads the page
from disk for each request.

A restart drops everyone here for a few seconds. Pages reconnect by
themselves and denizens rejoin without being asked.

To go back to an earlier build, do the same with
`git checkout <commit>` in place of `git pull`.

If `deploy/nginx.conf` or `deploy/amagasa.service` has changed, copy it
again as in steps 3 and 4.

## The first time: bringing the pictures out of the page

**Not yet done.** This is for a machine that already runs the street as
it was before 17 December 2026, with the pictures in the page. It is
"Updating" taken in three steps, with the site working after each, and
it is the first trial anywhere of nginx serving a site's files.

If a step goes wrong, the worst a visitor sees is a gate without its
picture: a doorway of plain light, which leads where it always did.

Each step says what the machine should answer. **Where it answers
something else, stop there and keep what it said.** The lines for nginx
were written from its documentation and have never been run; finding
out what they do on a real machine is the point. What is expected of
the site's own server was seen on a developer's machine on 17 December
2026.

### 1. The update, with the site's own server sending the pictures

Note which commit the machine has now, in case it is wanted again:

```
sudo -u wwwad git -C /opt/amagasa log --oneline -1
```

Then update: the commands of "Updating", as one line that stops at the
first of them to fail.

```
sudo -u wwwad -H bash -c "cd /opt/amagasa && git pull && npm ci --omit=dev && npm run build && uv sync --project node_modules/wwwad-core/server --no-dev"
```

```
sudo systemctl restart amagasa
sudo journalctl -u amagasa -n 20 --no-pager
```

(Between the build and the restart, a visitor who loads the page gets
gates without pictures: the new page asks for them, and the server
still running is the old one, which does not know them.)

The log should have this line, near the one about listening:

```
Amagasa Street: serving /static/pictures/ from /opt/amagasa/static/pictures
```

Ask the site's server itself for a picture:

```
curl -s -o /dev/null -D - http://127.0.0.1:8765/static/pictures/portal-palazzo.jpg
```

It should begin `HTTP/1.1 200 OK` and have among its lines
`Content-Type: image/jpeg`, `Content-Length: 30004` and
`Accept-Ranges: none`.

Ask nginx on this machine, which so far only passes the request on:

```
curl -s -o /dev/null -D - -H 'Host: amagasa.gpjt.dev' http://127.0.0.1/static/pictures/portal-palazzo.jpg
```

The same, with `Server:` now naming nginx. `Accept-Ranges: none` should
still be there; note it if it is not.

Then ask the site as the world sees it:

```
sudo -u wwwad -H bash -c "cd /opt/amagasa && node node_modules/wwwad-core/scripts/static.cjs check https://amagasa.gpjt.dev"
```

```
ok    https://amagasa.gpjt.dev/static/pictures/portal-hainmoor.jpg
      200, image/jpeg, 6828 bytes, the same as the file here; asked again with its label: 304 (not sent twice)
      sent by: (the outermost web server's name); it is sent whole or not at all
```

Look at the street in a browser: each gate should show the place
beyond it. This is the state to come back to if a later step fails.

### 2. nginx reads the pictures itself

Keep the file nginx has now, outside the folder it includes:

```
sudo cp /etc/nginx/wwwad/amagasa.conf /etc/nginx/amagasa.conf.before-pictures
```

Put in the new one:

```
sudo cp /opt/amagasa/deploy/nginx.conf /etc/nginx/wwwad/amagasa.conf
sudo nginx -t && sudo systemctl reload nginx
```

If `nginx -t` complains, nginx has not reloaded and is running as
before. But the file it complained of is in place and would stop the
next reload, for every site: note what it said, put the old file back
with the last two commands of "To go back" below, and stop.

Ask nginx for a picture, as in step 1:

```
curl -s -o /dev/null -D - -H 'Host: amagasa.gpjt.dev' http://127.0.0.1/static/pictures/portal-palazzo.jpg
```

It should begin `HTTP/1.1 200 OK` and have `Content-Type: image/jpeg`,
`Content-Length: 30004`, `Cache-Control: no-cache`,
`X-Content-Type-Options: nosniff`, an `ETag`, a `Last-Modified`, and
**`Accept-Ranges: bytes`**. That last line is the sign that nginx read
the file itself: the site's server says `none`.

- `Accept-Ranges: none`: the request is still being passed on to the
  site's server, and the new block is not in use.
- `403`: the user nginx runs as may not read the folder. This shows who
  may read each folder on the way to the file:

  ```
  namei -l /opt/amagasa/static/pictures/portal-palazzo.jpg
  ```

- `404`: nginx looked somewhere else. Its log says where:

  ```
  sudo tail -n 5 /var/log/nginx/error.log
  ```

Is what it sends the file?

```
curl -s -H 'Host: amagasa.gpjt.dev' http://127.0.0.1/static/pictures/portal-palazzo.jpg | cmp - /opt/amagasa/static/pictures/portal-palazzo.jpg && echo "the same as the file"
```

Then three things the block is meant to do, which take two files made
for the purpose and removed afterwards:

```
sudo -u wwwad sh -c 'echo trial > /opt/amagasa/static/pictures/.trial; echo trial > /opt/amagasa/static/pictures/trial.zzz'
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' -H 'Host: amagasa.gpjt.dev' http://127.0.0.1/static/pictures/.trial
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' -H 'Host: amagasa.gpjt.dev' http://127.0.0.1/static/pictures/trial.zzz
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' -H 'Host: amagasa.gpjt.dev' http://127.0.0.1/static/pictures/
sudo -u wwwad rm /opt/amagasa/static/pictures/.trial /opt/amagasa/static/pictures/trial.zzz
```

The three in the middle should print `404`, then
`200 application/octet-stream`, then `403` (the type after `404` and
`403` does not matter). That is: a name that starts with a dot is
refused though the file is there; an ending nginx does not know is sent
as plain bytes, which a browser will not show; and a folder's address
lists nothing. (The site's server says 404 for a folder, nginx 403.)

### 3. The site's server is told to leave them alone

```
printf '\nWWWAD_SERVE_STATIC=no\n' | sudo tee -a /etc/wwwad/amagasa.env > /dev/null
sudo systemctl restart amagasa
sudo journalctl -u amagasa -n 20 --no-pager
```

The log should now say:

```
Amagasa Street: /static/pictures/ is not served from here (WWWAD_SERVE_STATIC is no): requests for it get 404 unless a web server in front serves /opt/amagasa/static/pictures
```

The site's server, asked on its own port, should refuse:

```
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8765/static/pictures/portal-palazzo.jpg
```

That prints `404`. And the site as the world sees it should have its
pictures still:

```
sudo -u wwwad -H bash -c "cd /opt/amagasa && node node_modules/wwwad-core/scripts/static.cjs check https://amagasa.gpjt.dev"
```

`ok` as before, and the last line should now end
`part of it can be asked for`. A picture that arrives while the site's
server refuses it was sent by nginx: that is the proof, more than the
wording of the last line, which whatever is in front of nginx may
change.

### 4. Look at it

In a browser, on a desktop and on a phone, with the page loaded afresh:

1. Each gate shows the place beyond it: the palace by day at the far
   end of the catwalk, the moor in fog at the end of the drinking
   alley, Nerathis under the sea at the back of the arcade.
2. Walk through one and come back.
3. Say something from a second browser.

On the desktop, the browser's network panel should list the three
pictures with status 200, or 304 on a later visit, and type
`image/jpeg`.

### To go back

From step 2 or step 3 to the state after step 1, with the site's own
server sending the pictures:

```
sudo sed -i '/^WWWAD_SERVE_STATIC=/d' /etc/wwwad/amagasa.env
sudo systemctl restart amagasa
sudo cp /etc/nginx/amagasa.conf.before-pictures /etc/nginx/wwwad/amagasa.conf
sudo nginx -t && sudo systemctl reload nginx
```

To the site as it was before step 1, with the pictures in the page:
"Updating", with `git checkout` and the commit noted at the start in
place of `git pull`. Nothing else has to be undone for that: the old
page asks for no files, and the old server does not read the new
setting.

### When it is done

This section is to be cut down to a record of what happened, and
wwwad-core's `docs/STATIC.md`, which says of nginx "not tried", brought
up to date with it.

## A second trial: nginx taking each reply whole

**Not yet done, and the pictures do not need it.** It changes
`/etc/nginx/nginx.conf`, which is wwwad-core's `deploy/nginx.conf` and
governs every site on the machine. It is written here because Giles
and Claude agreed on 17 December 2026 to try it when the first site
moved its pictures. What it shows is to go into core.

**What it is about.** A site's server has ten seconds to hand over a
reply (core's `docs/STATIC.md`, "What the server is not good at").
Core's file for nginx sets `proxy_buffering off`, so nginx takes a
reply from the server only as fast as the visitor takes it from nginx,
and a slow visitor asking for a big file would be cut off at ten
seconds. With it on, which is nginx's own default, "nginx receives a
response from the proxied server as soon as possible" (its
documentation), keeps it in memory or in a temporary file, and feeds
the visitor itself. The line was put in so that chat would be passed on
as it came. nginx's guide to WebSockets leaves the setting at its
default, so chat probably does not need it; the documentation does not
say either way, which is why this is a trial.

**For this site it changes nothing that can be seen.** Once nginx has
the pictures, the server sends only the page, 340 kB, and the machine's
own buffers take that from it at once whatever nginx does. The setting
matters to a site whose server sends files of several megabytes through
nginx. So there are two things to find out: that nothing breaks, and,
for whoever wants to see it, that it does what it says ("The
measurement", which has to be done at one particular moment).

### Turning it on

Where nginx will keep a reply that does not fit in memory, and who may
write there (the folder should belong to the user nginx runs as, `http`
on Arch):

```
sudo ls -ld "$(nginx -V 2>&1 | tr ' ' '\n' | sed -n 's/^--http-proxy-temp-path=//p')"
```

Keep the file as it is, change the one line, and see that it changed:

```
sudo cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.before-buffering
sudo sed -i 's/^\( *\)proxy_buffering off;/\1proxy_buffering on;/' /etc/nginx/nginx.conf
grep -n 'proxy_buffering' /etc/nginx/nginx.conf
sudo nginx -t && sudo systemctl reload nginx
```

The `grep` should print one line, `proxy_buffering on;`.

At once, is the page still whole? It is too big for nginx to keep in
memory with its settings as they are, so it now goes by way of that
folder:

```
curl -s -H 'Host: amagasa.gpjt.dev' http://127.0.0.1/ | cmp - /opt/amagasa/dist/index.html && echo "the page, whole"
```

If it does not print `the page, whole`, go back now, with the two
commands under "Turning it off", and then look at what nginx said:

```
sudo tail -n 20 /var/log/nginx/error.log
```

Then in browsers, with each page loaded afresh (a connection opened
before the reload keeps the old setting):

1. Two browsers on the street: what one says appears in the other at
   once, both ways, and each sees the other walk as smoothly as before.
2. Sign out and sign in again.
3. The same quick look at one other site, since the setting is theirs
   too.

### Turning it off

```
sudo cp /etc/nginx/nginx.conf.before-buffering /etc/nginx/nginx.conf
sudo nginx -t && sudo systemctl reload nginx
```

### The measurement

Only for whoever wants to see the difference. It needs a big file that
the site's server sends through nginx, so it can only be made while the
server is still the one sending the pictures: **between steps 1 and 2
of the first trial**, or when the next site moves its pictures. Then
the order is: the file, the slow request with the setting off, "Turning
it on", the slow request again, and the file removed.

A file of 30 MB, made for the purpose:

```
sudo -u wwwad sh -c 'head -c 30000000 /dev/urandom > /opt/amagasa/static/pictures/trial-big.bin'
```

Ask nginx for it at 500 kB a second, which takes a minute if it all
comes:

```
curl -s -o /dev/null --limit-rate 500k -H 'Host: amagasa.gpjt.dev' -w '%{http_code}, %{size_download} bytes in %{time_total}s, exit %{exitcode}\n' http://127.0.0.1/static/pictures/trial-big.bin
```

With the setting off it is expected to stop short: fewer than 30000000
bytes and `exit 18`. That is a forecast. What was measured, on a
developer's machine on 17 December 2026 with the same command put to
the site's server itself and no nginx:
`200, 10337305 bytes in 20.015664s, exit 18`. With the setting on it
should all come: `200, 30000000 bytes` in about a minute, `exit 0`.

Remove the file:

```
sudo -u wwwad rm /opt/amagasa/static/pictures/trial-big.bin
```

While it is there anyone may fetch it, and the server's log has a line
about its size the first time it is sent.
