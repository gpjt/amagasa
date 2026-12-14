// Assemble the single-file page: wwwad-core's client code (the protocol client, the chat box, visitors, portal links), the
// walking library from wwwad-walk, then src/*.js in name order, inlined into src/page.html.
import fs from 'node:fs';
import path from 'node:path';
const root = path.dirname(new URL(import.meta.url).pathname);
const parts = fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js')).sort();
const shared = (...f) => fs.readFileSync(path.join(root, 'node_modules', ...f), 'utf8');
const client = [['wwwad-core', 'client', 'wwwad.js'], ['wwwad-core', 'client', 'wwwad-chat.js'], ['wwwad-core', 'client', 'wwwad-visitors.js'], ['wwwad-core', 'client', 'wwwad-links.js'], ['wwwad-walk', 'wwwad-walk.js']].map((f) => shared(...f)).join('\n');
// Where the portals lead: sites.json (each site on its own port of this machine) unless WWWAD_SITES names another file,
// as `WWWAD_SITES=deploy/sites.json npm run build` does for the deployed addresses. ":8766/" means "the host this page came from, port 8766".
const sitesFile = path.resolve(root, process.env.WWWAD_SITES || 'sites.json'), sites = JSON.parse(fs.readFileSync(sitesFile, 'utf8'));
for (const name of ['palazzo', 'hainmoor', 'nerathis']) if (typeof sites[name] !== 'string' || !/^(:\d{1,5}\/|https:\/\/[a-z0-9.-]+(:\d{1,5})?\/)$/.test(sites[name])) throw new Error(`${sitesFile}: "${name}" must be like ":8766/" or "https://example.org/"`);
const sitesConstant = () => `const WWWAD_SITES = ${JSON.stringify(sites)};       // where the portals lead: see build.mjs`;
// The views through the gates: small pictures of the other places, carried in the page, because code here cannot draw another site's scene.
// Each is rendered from that site's scene, in its own repository. The view through the gate to the palace: to remake it after the palace changes, in that repository:
//   node test/shot.cjs '{"w":216,"h":450,"shots":[{"out":"shots/portal_view.jpg","ui":0,"intro":0,"fov":40}]}'
// and copy its shots/portal_view.jpg over src/portal-palazzo.jpg here.
// The view through the gate to the moor: to remake it after the moor changes, in that repository:
//   node test/shot.cjs '{"w":216,"h":450,"shots":[{"out":"shots/portal_view_tall.jpg","ui":0,"walk":[-0.5,27],"yaw":0,"pitch":9}]}'
// and copy its shots/portal_view_tall.jpg over src/portal-hainmoor.jpg here.
// The view through the gate to Nerathis: to remake it after Nerathis changes, in that repository:   node test/shot.cjs '{"out":"portal-view.jpg","w":328,"h":400,"at":[0,5.2,27],"yaw":0,"pitch":3,"t":3}'
// and copy its shots/portal-view.jpg over src/portal-nerathis.jpg here.
// The picture of the street that the palace shows is made here:
//   node test/shot.cjs '{"w":328,"h":400,"shots":[{"out":"shots/portal_view.jpg","ui":0,"walk":[0.8,30],"yaw":0,"pitch":14,"t":4}]}'
const data = (f) => `'data:image/jpeg;base64,${fs.readFileSync(path.join(root, 'src', f)).toString('base64')}'`;
const picture = `const PICTURE_PALAZZO = ${data('portal-palazzo.jpg')};\nconst PICTURE_HAINMOOR = ${data('portal-hainmoor.jpg')};\nconst PICTURE_NERATHIS = ${data('portal-nerathis.jpg')};`;
const code = [client, sitesConstant(), picture, ...parts.map((f) => fs.readFileSync(path.join(root, 'src', f), 'utf8'))].join('\n');
const page = fs.readFileSync(path.join(root, 'src', 'page.html'), 'utf8');
if (!page.includes('/*__CODE__*/')) throw new Error('placeholder missing');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'app.mjs'), code);                 // for `node --check`
fs.writeFileSync(path.join(root, 'dist', 'index.html'), page.replace('/*__CODE__*/', () => code));
console.log(`built dist/index.html from ${parts.length} parts and the shared code, ${(code.length / 1024).toFixed(1)} KB of script`);
