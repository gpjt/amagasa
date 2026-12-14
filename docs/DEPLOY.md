# Deploying Amagasa Street

How this repository's build takes over `amagasa.gpjt.dev` from the one
that has run there since 10 December 2026, built from the
`world-wide-wad` repository.

Status: **carried out by Giles on 14 December 2026**, who reports that
it all looks solid. Which of the checks he ran is not recorded. One
thing found: reading a service's log needs `sudo` (now in step 2). What
the steps rested on when written: the same steps, with other names, were carried out by Giles
for Hainmoor and for the palace (`docs/DEPLOY.md` in those repositories;
confirmed on 13 and 14 December 2026), and worked. Step 1 here (install,
build, the server's start command) was rehearsed on a developer's
machine from a fresh clone, with no GitHub key and no sign-in settings.
The shape of the whole thing, and what each nginx must do, are in
`docs/DEPLOY.md` of `world-wide-wad`.

## What changes and what does not

- **Changes:** the street gets a folder of its own on the VM
  (`/opt/amagasa`) and a service of its own (`amagasa.service`), in
  place of the instance `wwwad@amagasa` that runs from `/opt/wwwad`. Its
  server becomes `wwwad-core`'s, fetched by `npm ci` into `node_modules`.
- **Does not change:** the name, the port (8765), nginx on the VM, the
  front nginx, the certificate, Google's redirect addresses, and the
  settings file `/etc/wwwad/amagasa.env`, which the new service reads as
  the old one did. The session secret and the place's name are the same,
  so people who are signed in stay signed in (read in core's `auth.py`:
  the cookie's name and signature depend on those two and nothing else).
- **For visitors:** the place is the same. Everyone on the street is
  dropped for a few seconds at the swap; pages reconnect by themselves
  and denizens rejoin without being asked.

## The swap

1. **The code, the page and the server.** On the VM:

   ```
   sudo git clone https://github.com/gpjt/amagasa.git /opt/amagasa
   sudo chown -R wwwad:wwwad /opt/amagasa
   ```

   Then as `wwwad`:

   ```
   sudo -u wwwad -H bash
   cd /opt/amagasa
   npm ci --omit=dev
   WWWAD_SITES=deploy/sites.json npm run build
   uv sync --project node_modules/wwwad-core/server --no-dev
   exit
   ```

   `npm ci` fetches `wwwad-core` and `wwwad-walk` from GitHub at the
   commits `package.json` names; both are public and no key is needed.
   (`.npmrc` here sets `allow-git=all`, which npm 12 needs before it will
   fetch a git dependency.) `WWWAD_SITES=deploy/sites.json` makes the
   portals lead to the real addresses. Nothing so far has touched the
   running site.

2. **The service.** As yourself:

   ```
   sudo cp /opt/amagasa/deploy/amagasa.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl disable --now wwwad@amagasa
   sudo systemctl enable --now amagasa
   sudo journalctl -u amagasa -n 20
   ```

   The two cannot run at once: they want the same port. The log should
   say `Amagasa Street: listening on http://127.0.0.1:8765/` and should not
   carry the warning that no sign-in is set up.

That is all: nginx already passes `amagasa.gpjt.dev` to port 8765.

## Checking it

From anywhere:

```
curl -s -o /dev/null -D - https://amagasa.gpjt.dev/ | head -5          # 200, text/html
curl -s https://amagasa.gpjt.dev/ | grep -c 'wwwad-core'               # not 0: this repository's build (the old page does not name that repository)
curl -s -o /dev/null -D - https://amagasa.gpjt.dev/auth/google/login | grep -i '^location'    # accounts.google.com, with redirect_uri=https%3A%2F%2Famagasa...
```

Then in a browser:

1. The page loads and you are walking on the street. If you were signed in
   and had joined in before, you are a denizen again without being asked.
2. See yourself from a second browser; say something.
3. Walk through each of the three portals (Places has an entry by each:
   "Catwalk", "Hainmoor gate", "Nerathis gate"), and come back
   through the portal that leads back from each site.
4. On a phone: walk, look, and open the chat.

## Going back

This worked only until `/opt/wwwad` was next updated: the street was
taken out of `world-wide-wad` on 14 December 2026, and a `git pull`
there removes the old build's files. Until then:

```
sudo systemctl disable --now amagasa
sudo systemctl enable --now wwwad@amagasa
```

After it, going back means an earlier commit of this repository
("Updating", below, with `git checkout <commit>` in place of `git pull`).

## Afterwards, in `/opt/wwwad`

The street was the last site served from `/opt/wwwad`. No service runs
from that folder now, and `wwwad@.service` has no instance left; how to
clear what is left over is in `docs/DEPLOY.md` of `world-wide-wad`. The
folder stays: the VM's nginx configuration is still that repository's
`deploy/nginx.conf`.

## Updating

As `wwwad`, in `/opt/amagasa`:

```
git pull
npm ci --omit=dev
WWWAD_SITES=deploy/sites.json npm run build
uv sync --project node_modules/wwwad-core/server --no-dev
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
