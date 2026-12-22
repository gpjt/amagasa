// Assemble the single-file page: wwwad-core's client code (the protocol client, the chat box, visitors, portal links), the
// walking library from wwwad-walk, then src/*.js in name order, inlined into src/page.html.
//
// The views through the gates are not in the page. They are files in static/pictures, served beside it: place.json lists that
// folder, and wwwad-core's docs/STATIC.md says how such files are served. What goes into the page is the folder's name and
// its address, so that the code can ask for a picture by name (wwwadStatic); the page cannot ask a server for them, since it
// must work with no server at all. Until 17 December 2026 the pictures were written into the page as text, nearly a fifth of
// its size. docs/DESIGN.md says where each comes from and how it is remade.
import fs from 'node:fs';
import path from 'node:path';
import staticFiles from 'wwwad-core/scripts/static.cjs';
const root = path.dirname(new URL(import.meta.url).pathname);
const parts = fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js')).sort();
const shared = (...f) => fs.readFileSync(path.join(root, 'node_modules', ...f), 'utf8');
const client = [['wwwad-core', 'client', 'wwwad.js'], ['wwwad-core', 'client', 'wwwad-chat.js'], ['wwwad-core', 'client', 'wwwad-visitors.js'], ['wwwad-core', 'client', 'wwwad-links.js'], ['wwwad-core', 'client', 'wwwad-icons.js'], ['wwwad-core', 'client', 'wwwad-voice.js'], ['wwwad-core', 'client', 'wwwad-sound.js'], ['wwwad-walk', 'wwwad-walk.js']].map((f) => shared(...f)).join('\n');
const names = staticFiles.source(path.join(root, 'place.json'));       // wwwadStatic, and the names place.json gives this site's folders of files
const code = [client, names, ...parts.map((f) => fs.readFileSync(path.join(root, 'src', f), 'utf8'))].join('\n');
const page = fs.readFileSync(path.join(root, 'src', 'page.html'), 'utf8');
if (!page.includes('/*__CODE__*/')) throw new Error('placeholder missing');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'app.mjs'), code);                 // for `node --check`
fs.writeFileSync(path.join(root, 'dist', 'index.html'), page.replace('/*__CODE__*/', () => code));
console.log(`built dist/index.html from ${parts.length} parts and the shared code, ${(code.length / 1024).toFixed(1)} KB of script`);
