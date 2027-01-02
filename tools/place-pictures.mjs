// The pictures of the places, for the menu and the loading screen (assets/ui/places/), taken in the real game with its people, without the patient.
//   RAW=1 NOVOICES=1 OUT=/tmp/play node build.js
//   NODE_PATH=$(npm root -g) node tools/place-pictures.mjs /tmp/play                 all of them, as tools/place-pictures.json says
//   … tools/place-pictures.mjs /tmp/play park zoo                                    only these
//   TRY=/tmp/try … tools/place-pictures.mjs /tmp/play park                           small pictures from many sides, numbered, to choose from: try-park.jpg
//   OUT=/tmp/see …                                                                   somewhere else than assets/ui/places
// place-pictures.json, for each place: spot, time, weather, event, and cam: [[x, y, z], [look x, y, z], fov], in metres from where the patient would be.
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFile, writeFile, mkdir } from 'node:fs/promises'; import { join, extname, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), [dir, ...only] = process.argv.slice(2), JOBS = JSON.parse(await readFile(join(import.meta.dirname, 'place-pictures.json'))), TRY = process.env.TRY, OUT = process.env.OUT ?? 'assets/ui/places', W = 800, H = 450;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const srv = createServer(async (q, r) => { const u = normalize(q.url.split(/[?#]/)[0]), p = u === '/' ? '/index.html' : u; try { const b = await readFile(join(dir, p)); r.setHeader('content-type', TYPES[extname(p)] ?? 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end(); } }); await new Promise((r) => srv.listen(0, r));
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] }), page = await b.newPage({ viewport: TRY ? { width: 480, height: 270 } : { width: W * 2, height: H * 2 } }); page.setDefaultTimeout(90000);
page.on('pageerror', (e) => console.log('ERROR', e.message));
await page.addInitScript((q) => { try { localStorage.setItem('onscene.settings', JSON.stringify({ quality: q, byHand: true })); } catch {} }, TRY ? 'medium' : 'high');
await page.goto(`http://localhost:${srv.address().port}/#test`); await page.waitForFunction(() => window.__on && !document.getElementById('go').disabled); await mkdir(TRY ?? OUT, { recursive: true });
await page.evaluate(([W, H, small]) => { const G = __on; G.manual(true); document.getElementById('start').style.display = 'none'; document.getElementById('hud').style.display = 'none';
  let last = '', w = small ? 300 : W, h = small ? 169 : H; const big = document.createElement('canvas'), x = big.getContext('2d');
  window.set = async (id, j) => { let sit; for (let i = 0; i < 3000; i++) { const s = G.roll({ seed: (j.seed ?? 5) + i, level: 'sfa', want: { place: id, spot: j.spot, event: !!j.event } }); sit ??= s; if (s.place === id && (!j.spot || s.spot === j.spot) && (!j.event || !!s.event)) { sit = s; break; } } Object.assign(sit, { time: j.time, weather: j.weather, skill: null, parent: false, casualties: undefined }); sit.hazards = [];
    await G.stage(sit); const cold = !!G.PLACES[id].cold, k = cold || j.weather === 'snow' ? 'winter' : 'x'; if (k !== last) { last = k; await G.farCrowd({ place: id, cold, weather: j.weather }); await G.stage(sit); }
    G.S.running = true; G.run(0.6); G.patient.group.visible = false; for (const n of G.npcs) n.h.group.visible = !!j.people; for (const p of G.props) p.group.visible = false; const st = G.world.start; return { spot: sit.spot, start: [st.x, st.z].map((v) => +v.toFixed(1)), at: G.world.height(0, 0) }; };
  window.shot = (at, look, fov) => { const c = G.camera; c.position.set(...at); c.fov = fov; c.aspect = W / H; c.updateProjectionMatrix(); c.lookAt(...look); c.updateMatrixWorld(true); for (let i = 0; i < 2; i++) { G.world.tick(1 + i, 0.05, null, c.position); G.draw(); } return G.renderer.domElement; };
  window.one = (cam) => { big.width = w; big.height = h; x.imageSmoothingQuality = 'high'; x.drawImage(shot(...cam), 0, 0, w, h); return big.toDataURL('image/jpeg', 0.82).split(',')[1]; };
  window.many = (cams) => { big.width = w * 5; big.height = h * Math.ceil(cams.length / 5); x.fillStyle = '#fff'; x.font = 'bold 16px sans-serif'; cams.forEach((c, i) => { const X = (i % 5) * w, Y = Math.floor(i / 5) * h; x.drawImage(shot(...c), X, Y, w, h); x.strokeText(i, X + 6, Y + 18); x.fillText(i, X + 6, Y + 18); }); return big.toDataURL('image/jpeg', 0.8).split(',')[1]; };
}, [W, H, !!TRY]);
for (const id of only.length ? only : Object.keys(JOBS)) { const t = Date.now(), j = JOBS[id] ?? {}; try {
  const s = await page.evaluate(([id, j]) => set(id, j), [id, j]), y = s.at + 1.7, [sx, sz] = s.start, d = Math.hypot(sx, sz), u = [sx / d, sz / d];
  const around = (r, yy, out, fov) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = Math.atan2(sx, sz) + (i * Math.PI) / 4, q = [Math.sin(a), Math.cos(a)]; return out ? [[q[0] * r, yy, q[1] * r], [q[0] * 30, yy, q[1] * 30], fov] : [[q[0] * r, yy, q[1] * r], [0, s.at + 1.1, 0], fov]; });
  const cams = [[[sx, y, sz], [0, s.at + 1.2, 0], 62], [[sx + u[0] * 3, y + 1.2, sz + u[1] * 3], [0, s.at + 1.2, 0], 62], ...around(0.5, y, true, 68), ...around(6, s.at + 2.4, false, 62).slice(0, 8), [[sx, y, sz], [2 * sx, y, 2 * sz], 68], [[0, s.at + 4, 0], [-u[0] * 20, s.at + 1, -u[1] * 20], 68]];
  const use = TRY ? j.try ?? cams : j.cam; await writeFile(join(TRY ?? OUT, TRY ? `try-${id}.jpg` : `${id}.jpg`), Buffer.from(await page.evaluate(([c, many]) => (many ? window.many(c) : one(c)), [use, !!TRY]), 'base64')); if (TRY) await writeFile(join(TRY, `try-${id}.json`), JSON.stringify(use.map(([a, l, f]) => [a.map((v) => +v.toFixed(2)), l.map((v) => +v.toFixed(2)), f]))); console.log(id, ((Date.now() - t) / 1000).toFixed(1) + 's', JSON.stringify(s));
} catch (e) { console.log('FAILED', id, e.message.slice(0, 400)); } }
await b.close(); srv.close();
