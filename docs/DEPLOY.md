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

## What it is

| | |
|---|---|
| Address | `https://amagasa.gpjt.dev` |
| Folder | `/opt/amagasa` |
| Service | `amagasa`, from `deploy/amagasa.service` |
| Port | 8765, on `127.0.0.1` |
| Settings | `/etc/wwwad/amagasa.env` |
| nginx | `/etc/nginx/wwwad/amagasa.conf`, from `deploy/nginx.conf` |
| Bot | service `amagasa-echo`, from `deploy/amagasa-echo.service`; key in `/etc/wwwad/amagasa-echo.env`; listed in `/etc/wwwad/amagasa-bots.txt` |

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
   ```

   What the last four are, and where they come from, is in core's
   `docs/SIGN-IN-SETUP.md`. The file is never put in a repository.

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
   not carry the warning that no sign-in is set up.

4. **nginx.**

   ```
   sudo cp /opt/amagasa/deploy/nginx.conf /etc/nginx/wwwad/amagasa.conf
   sudo nginx -t && sudo systemctl reload nginx
   ```

5. **Outside this machine.** The name `amagasa.gpjt.dev` must reach it over
   `https`, and the Google client whose keys are in the settings file
   must list this redirect address:

   ```
   https://amagasa.gpjt.dev/auth/google/callback
   ```

## The bot

A bot stands behind the counter of the noodle bar and repeats what is
said to it: wwwad-core's echo bot (`docs/BOTS.md` there), run as a
service of its own, `amagasa-echo`. Added on 14 December 2026. **These
steps have not been carried out.** What they rest on: `test/bot.cjs`
here starts the bot with the settings in the service file, against the
real server, and talks to it; nothing has tried the service itself.

1. **A key, and the name the bot goes by.** This makes a key and writes
   it to the two files that need it, without showing it. Change `Echo`
   to whatever the bot should be called (24 characters at most):

   ```
   KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
   echo "Echo: $KEY" | sudo tee /etc/wwwad/amagasa-bots.txt > /dev/null
   echo "WWWAD_BOT_KEY=$KEY" | sudo tee /etc/wwwad/amagasa-echo.env > /dev/null
   unset KEY
   sudo chown root:wwwad /etc/wwwad/amagasa-bots.txt /etc/wwwad/amagasa-echo.env
   sudo chmod 640 /etc/wwwad/amagasa-bots.txt /etc/wwwad/amagasa-echo.env
   ```

2. **Tell the street's server where its list of bots is**, and restart
   it (after "Updating", below, if this is the first time: the server
   must be the one that knows about bots):

   ```
   echo "WWWAD_ALLOWED_BOTS=/etc/wwwad/amagasa-bots.txt" | sudo tee -a /etc/wwwad/amagasa.env > /dev/null
   sudo systemctl restart amagasa
   sudo journalctl -u amagasa -n 5
   ```

   The log should say that bots are let in by the keys in that file.

3. **The bot's service.**

   ```
   sudo cp /opt/amagasa/deploy/amagasa-echo.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now amagasa-echo
   sudo journalctl -u amagasa-echo -n 5
   ```

   The log should say `Echo is standing at -5.9, 0, -17.5`, with
   whatever name was chosen.

Then in a browser: Places, "Noodle counter". A figure stands behind the
counter with **BOT** beside its name. Signed in and joined, say
something: it repeats it, with your name in front. From further off,
begin with its name: "Echo, hello".

To rename it, change the name in `/etc/wwwad/amagasa-bots.txt` and
restart the bot (`sudo systemctl restart amagasa-echo`). To take it
away: `sudo systemctl disable --now amagasa-echo`.

## Checking it

From anywhere:

```
curl -s -o /dev/null -D - https://amagasa.gpjt.dev/ | head -5          # 200, text/html
curl -s -o /dev/null -D - https://amagasa.gpjt.dev/auth/google/login | grep -i '^location'    # accounts.google.com, with redirect_uri=https%3A%2F%2Famagasa...
```

Then in a browser:

1. The page loads and you are walking on the street. If you were signed in
   and had joined in before, you are a denizen again without being asked.
2. See yourself from a second browser; say something.
3. Walk through each of the three portals, and come back through the
   portal that leads back from each site. They are not in the Places
   menu: the gate to the palace is at the far end of the catwalk, the
   one to Hainmoor at the end of the drinking alley, and the one to
   Nerathis at the back of the game arcade.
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
again as in steps 3 and 4. After an update that changed `package.json`
or `deploy/amagasa-echo.service`, restart the bot too, so that it runs
the new code:

```
sudo cp /opt/amagasa/deploy/amagasa-echo.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl restart amagasa-echo
```
