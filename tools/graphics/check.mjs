import { game } from './lib.mjs'; import { mkdirSync } from 'node:fs'; const [dir, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const g = await game(dir, { quality: 'high', w: 960, h: 540, crowd: false }), { page } = g;
const stage = (place, spot, time) => page.evaluate(async ([place, spot, time]) => { const O = __on, sit = O.roll({ seed: 5, level: 'sfa', want: { condition: 'faint', place, spot, fixed: true } }); Object.assign(sit, { time, weather: time === 'indoor' ? 'indoor' : 'clear' }); __seed(9); await O.stage(sit); O.S.running = true; O.run(4); document.getElementById('hud').style.visibility = 'hidden'; O.draw(); }, [place, spot, time]);
await stage('park', 'plaza', 'day');
for (const q of ['low', 'medium', 'high', 'ultra']) {
  const r = await page.evaluate((q) => { const O = __on; O.view.set(q, true); O.draw(); O.draw(); const gl = O.view.renderer.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < 4; i++) { O.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return { q, ms: Math.round((performance.now() - t) / 4), w: gl.drawingBufferWidth, h: gl.drawingBufferHeight, ...O.info() }; }, q);
  console.log(JSON.stringify(r)); await page.screenshot({ path: `${out}/q-${q}.jpg`, type: 'jpeg', quality: 90 });
}
await page.evaluate(() => __on.view.set('high', true));
for (let i = 0; i < 2; i++) for (const [p, s, t] of [['park', 'plaza', 'day'], ['arena', 'lobby', 'indoor'], ['street', 'road', 'evening'], ['concert', 'field', 'night'], ['waterfront', 'sand', 'morning'], ['winter', 'hill', 'day']]) { await stage(p, s, t); console.log(p, JSON.stringify(await page.evaluate(() => { const { geometries, textures, calls } = __on.info(); return { geometries, textures, calls }; }))); }
await stage('street', 'sidewalk', 'day');
for (const [k, d] of [['a', 0], ['b', 12], ['c', 14]]) { await page.evaluate((d) => { const O = __on, c = O.camera, n = O.npcs[0].h.pos; O.run(d); c.position.set(n.x * 0.25 + 0.6, 1.5, n.z * 0.25 + 0.6); c.lookAt(n.x, 1.1, n.z); c.updateMatrixWorld(); O.draw(); O.draw(); }, d); await page.screenshot({ path: `${out}/npc-${k}.jpg`, type: 'jpeg', quality: 90 }); }
await g.close();
