// Pictures of the real game, set up exactly as you ask, for checking graphics work.
//   RAW=1 OUT=/tmp/play node build.js
//   NODE_PATH=$(npm root -g) node tools/shots.mjs /tmp/play /tmp/out shots.js      SIZE=960x600 by default
// shots.js holds a list of [name, code]. The code runs in the page before each picture, with:
//   G      everything the #test page offers          cam(at, look, fov)   where to look from
//   call   (await) set up a call: { condition, place, seed, level, loc, time, weather, want }       run(secs)  let time pass
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { join, normalize, extname, resolve } from 'node:path'; import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'), [dir, out, list] = process.argv.slice(2), [w, h] = (process.env.SIZE ?? '960x600').split('x').map(Number);
const shots = (await import(resolve(list))).default;
const TYPES = { '.html': 'text/html', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const srv = createServer(async (q, r) => { const p = normalize(q.url.split('?')[0]); try { const f = p === '/' ? '/index.html' : p; const b = await readFile(join(dir, f)); r.setHeader('content-type', TYPES[extname(f)] ?? 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end(); } }); await new Promise((r) => srv.listen(0, r));
const roll = (await build({ stdin: { contents: "import { roll } from './src/situations.js'; window.__roll = roll;", resolveDir: process.cwd() }, bundle: true, format: 'iife', write: false })).outputFiles[0].text;
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] }), page = await b.newPage({ viewport: { width: w, height: h } });
page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => /error|warn/.test(m.type()) && console.log(m.type().toUpperCase(), m.text().slice(0, 1500)));
await page.goto(`http://localhost:${srv.address().port}/#test`); await page.waitForFunction(() => window.__on && !document.getElementById('go').disabled, null, { timeout: 90000 });
await page.evaluate(() => { __on.manual(true); }); await page.click('#ground'); await page.addScriptTag({ content: roll }); await mkdir(out, { recursive: true });
await page.evaluate(([w, h]) => { window.G = __on; let view = null, warm = 0; window.cam = (at, look, fov = 40) => (view = { at, look, fov });
  window.run = (s) => G.run(s); window.call = async (want) => { const { seed = 5, level = 'sfa', ...rest } = want; await G.newCall({ again: __roll({ seed, level, want: { event: false, ...rest } }) }); document.getElementById('ready').click(); G.manual(true); };
  window.snap = () => { const c = G.camera; c.updateMatrixWorld(); G.patient.group.updateMatrixWorld(true); if (view) { c.position.set(...view.at); c.fov = view.fov; c.updateProjectionMatrix(); c.lookAt(...view.look); c.updateMatrixWorld(true); G.world.tick(1, 0, null, c.position); } for (const m of ['hud']) document.getElementById(m).style.display = 'none'; G.view.resize(); c.aspect = w / h; c.updateProjectionMatrix(); G.draw(); if (warm++ < 1) for (let i = 0; i < 2; i++) G.draw(); return G.renderer.domElement.toDataURL('image/png').split(',')[1]; }; }, [w, h]);
for (const [name, code] of shots) { const t = Date.now(); try { const png = await page.evaluate(`(async () => { ${code}; return snap(); })()`); await writeFile(join(out, name + '.png'), Buffer.from(png, 'base64')); console.log(name, ((Date.now() - t) / 1000).toFixed(1) + 's'); } catch (e) { console.log('FAILED', name, e.message.slice(0, 600)); } }
await b.close(); srv.close();
