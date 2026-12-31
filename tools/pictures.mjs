// Saves the pictures used by the interface. Run after: VIEW=items OUT=/tmp/items node build.js
//   node tools/pictures.mjs /tmp/items            the bag's items, to assets/ui/items/
//   node tools/pictures.mjs /tmp/items opa npa    only these ones
import { createServer } from 'node:http'; import { readFile, writeFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), [dir, ...only] = process.argv.slice(2);
const srv = createServer(async (q, r) => { try { const p = q.url.split('?')[0]; r.end(await readFile(dir + (p === '/' ? '/index.html' : p))); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.ready); await p.evaluate(() => V.init());
const ids = await p.evaluate(() => V.ids), odd = only.filter((id) => !ids.includes(id)); if (odd.length) console.log('No such picture:', odd.join(', '));
for (const id of ids) if (!only.length || only.includes(id)) await writeFile(`assets/ui/items/${id}.webp`, Buffer.from((await p.evaluate((id) => V.shot(id), id)).split(',')[1], 'base64'));
await b.close(); srv.close();
