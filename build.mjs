// Assemble the single-file page: src/*.js in name order, inlined into src/page.html.
import fs from 'node:fs';
import path from 'node:path';
import { sitesConstant } from '../../scripts/sites.mjs';
const root = path.dirname(new URL(import.meta.url).pathname);
const parts = fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js')).sort();
const shared = (...f) => fs.readFileSync(path.join(root, '..', '..', ...f), 'utf8');
const client = [['client', 'wwwad.js'], ['client', 'wwwad-chat.js'], ['client', 'wwwad-visitors.js'], ['client', 'wwwad-links.js'], ['walk', 'wwwad-walk.js']].map((f) => shared(...f)).join('\n');     // the shared code: client, chat box, visitors, portal links, and walking
// The view through the gate to the palace: a small picture of that scene, carried in the page. The palace is in a repository of its own
// since 14 December 2026 (the picture was made here before that). To remake it after the palace changes, in that repository:
//   node test/shot.cjs '{"w":216,"h":450,"shots":[{"out":"shots/portal_view.jpg","ui":0,"intro":0,"fov":40}]}'
// and copy its shots/portal_view.jpg over src/portal-palazzo.jpg here.
// The view through the gate to the moor is a picture rendered from that site, which is in a repository of its own since 13 December 2026
// (it was made here before that). To remake it after the moor changes, in that repository:
//   node test/shot.cjs '{"w":216,"h":450,"shots":[{"out":"shots/portal_view_tall.jpg","ui":0,"walk":[-0.5,27],"yaw":0,"pitch":9}]}'
// and copy its shots/portal_view_tall.jpg over src/portal-hainmoor.jpg here.
// The view through the portal to Nerathis is a picture rendered from that site, which is in a repository of its own. To remake it after Nerathis changes,
// in that repository:   node test/shot.cjs '{"out":"portal-view.jpg","w":328,"h":400,"at":[0,5.2,27],"yaw":0,"pitch":3,"t":3}'
// and copy its shots/portal-view.jpg over src/portal-nerathis.jpg here.
const data = (f) => `'data:image/jpeg;base64,${fs.readFileSync(path.join(root, 'src', f)).toString('base64')}'`;
const picture = `const PICTURE_PALAZZO = ${data('portal-palazzo.jpg')};\nconst PICTURE_HAINMOOR = ${data('portal-hainmoor.jpg')};\nconst PICTURE_NERATHIS = ${data('portal-nerathis.jpg')};`;
const code = [client, sitesConstant(), picture, ...parts.map((f) => fs.readFileSync(path.join(root, 'src', f), 'utf8'))].join('\n');
const page = fs.readFileSync(path.join(root, 'src', 'page.html'), 'utf8');
if (!page.includes('/*__CODE__*/')) throw new Error('placeholder missing');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'app.mjs'), code);                 // for `node --check`
fs.writeFileSync(path.join(root, 'dist', 'index.html'), page.replace('/*__CODE__*/', () => code));
console.log(`built dist/index.html from ${parts.length} parts and the shared code, ${(code.length / 1024).toFixed(1)} KB of script`);
