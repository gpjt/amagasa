// Assemble the single-file page: src/*.js in name order, inlined into src/page.html.
import fs from 'node:fs';
import path from 'node:path';
const root = path.dirname(new URL(import.meta.url).pathname);
const parts = fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js')).sort();
const client = ['wwwad.js', 'wwwad-chat.js', 'wwwad-visitors.js', 'wwwad-links.js'].map((f) => fs.readFileSync(path.join(root, '..', '..', 'client', f), 'utf8')).join('\n');     // the shared client, chat box and portal links
// The view through the gate to the palace: a small picture of that scene, carried in the page. To remake it after the palace changes:
//   cd scenes/palazzo/test && node shot.cjs '{"w":216,"h":450,"shots":[{"out":"shots/portal_view.jpg","ui":0,"intro":0,"fov":40}]}'
// and copy shots/portal_view.jpg over src/portal-palazzo.jpg here.
// The view through the gate to the moor is made the same way. To remake it after the moor changes:
//   cd scenes/hainmoor/test && node shot.cjs '{"w":216,"h":450,"shots":[{"out":"shots/portal_view_tall.jpg","ui":0,"walk":[-0.5,27],"yaw":0,"pitch":9}]}'
// and copy shots/portal_view_tall.jpg over src/portal-hainmoor.jpg here.
const data = (f) => `'data:image/jpeg;base64,${fs.readFileSync(path.join(root, 'src', f)).toString('base64')}'`;
const picture = `const PICTURE_PALAZZO = ${data('portal-palazzo.jpg')};\nconst PICTURE_HAINMOOR = ${data('portal-hainmoor.jpg')};`;
const code = [client, picture, ...parts.map((f) => fs.readFileSync(path.join(root, 'src', f), 'utf8'))].join('\n');
const page = fs.readFileSync(path.join(root, 'src', 'page.html'), 'utf8');
if (!page.includes('/*__CODE__*/')) throw new Error('placeholder missing');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'app.mjs'), code);                 // for `node --check`
fs.writeFileSync(path.join(root, 'dist', 'index.html'), page.replace('/*__CODE__*/', () => code));
console.log(`built dist/index.html from ${parts.length} parts and the client, ${(code.length / 1024).toFixed(1)} KB of script`);
