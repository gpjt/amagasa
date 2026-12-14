// The street's bot, as deployed: wwwad-core's real server and its echo bot, started with the settings in
// deploy/amagasa-echo.service, and one signed-in browser at the noodle counter. This site's own test.
const fs = require('fs');
const path = require('path');
const { site, launch, serveLibrary, watch, checker } = require('wwwad-core/test/tools/browser.cjs');
const { startServer, asUser } = require('wwwad-core/test/server.cjs');
const { settings, run } = require('wwwad-core/bots/echo.cjs');

const SITE = site(), KEY = 'a-key-for-the-bot-in-the-streets-own-test', NAME = 'Noodle cook';

// The bot's settings, from the line that starts it when deployed, with this test's server in place of the real one.
function deployed(url) {
  const unit = fs.readFileSync(path.join(SITE.dir, 'deploy', 'amagasa-echo.service'), 'utf8');
  const line = /^ExecStart=\S+ \S+echo\.cjs (.*)$/m.exec(unit);
  if (!line) throw new Error('no ExecStart line for echo.cjs in deploy/amagasa-echo.service');
  const args = line[1].match(/"[^"]*"|\S+/g).map((a) => a.replace(/^"|"$/g, ''));
  args[args.indexOf('--url') + 1] = url;
  return settings(args, { WWWAD_BOT_KEY: KEY });
}

(async () => {
  const { check, finish } = checker();
  const server = await startServer({ place: SITE.place, page: SITE.page, bots: { [NAME]: KEY } });
  const o = deployed(server.ws), bot = run(o, () => {});
  const browser = await launch();
  const context = await browser.newContext({ viewport: { width: 1000, height: 640 } });
  await asUser(context, 'ada@example.com');
  const page = await context.newPage(), errs = [];
  watch(page, errs);
  await page.addInitScript(([flag, quick]) => { window[flag] = Object.assign({ manual: false }, quick); }, [SITE.flag, SITE.quick]);
  await serveLibrary(page);
  const until = (js, arg) => page.waitForFunction(js, arg, { timeout: 30000 }).then(() => true, () => false);
  const loaded = () => page.waitForFunction('window.__ready === true', null, { timeout: 120000 });

  console.log('--- watching');
  await page.goto(server.http + '#arrive=noodle-counter'); await loaded();
  check('a watcher at the noodle counter sees a figure marked as a bot, and not its name', (await until(() => !!document.querySelector('#labels .wwwad-bot'))) && !(await page.evaluate(() => document.querySelector('#labels').textContent)).includes('cook'), await page.evaluate(() => document.querySelector('#labels').textContent));

  console.log('--- joined in');
  await page.click('#chat .wwwad-join'); await loaded();    // to the stand-in for Google, and back
  await page.waitForSelector('#who:not([hidden]) .wwwad-go', { timeout: 30000 }); await page.fill('#name', 'Ada'); await page.click('#who .wwwad-go');
  await until('document.body.dataset.net === "on"');
  await until((name) => [...document.querySelectorAll('#labels .wwwad-name')].some((n) => n.firstChild.textContent === name), NAME);
  const them = await page.evaluate(() => ({ others: window.__dbg.visitors(), me: [window.__dbg.P.x, window.__dbg.P.z], floor: window.__dbg.floorAt(-5.9, -17.5, 2) }));
  const cook = them.others.find((v) => v.name === NAME);
  check('the bot is there under the name the list gives it, where the service file puts it', !!cook && cook.shown && JSON.stringify(cook.at) === JSON.stringify(o.at), them.others);
  check('that is behind the counter, on the kitchen floor or within a step of it', cook && cook.at[0] < -5.0 && cook.at[0] > -6.9 && cook.at[2] > -22 && cook.at[2] < -13 && Math.abs(cook.at[1]) < 0.1, cook && cook.at);
  check('someone who jumps to "Noodle counter" is near enough for it to answer', Math.hypot(them.me[0] - o.at[0], them.me[1] - o.at[2]) <= o.near, { me: them.me, near: o.near });
  await page.screenshot({ path: path.join(SITE.shots, 'bot.jpg'), type: 'jpeg', quality: 88 });

  console.log('--- talking to it');
  await page.focus('#view'); await page.keyboard.press('Enter'); await page.keyboard.type('one bowl of ramen, please'); await page.keyboard.press('Enter');
  const lines = () => page.evaluate(() => [...document.querySelectorAll('#chat .wwwad-line')].map((l) => [...l.childNodes].map((n) => n.textContent)));
  check('it answers, and its line in the chat is marked BOT', (await until(() => !!document.querySelector('#chat .wwwad-line .wwwad-bot'))) && JSON.stringify((await lines()).at(-1)) === JSON.stringify([NAME, 'BOT', 'Ada: one bowl of ramen, please']), await lines());
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(SITE.shots, 'bot_answer.jpg'), type: 'jpeg', quality: 88 });

  check('no page errors or warnings', errs.length === 0, errs);
  bot.close(); await browser.close(); await server.stop();
  finish();
})().catch((err) => { console.error(err); process.exit(1); });
