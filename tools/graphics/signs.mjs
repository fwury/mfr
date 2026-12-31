// node signs.mjs <dist> <out> [place]
import { game } from './lib.mjs'; import { mkdirSync } from 'node:fs';
const [dir, out, place = 'arena', spot = 'lobby', time = 'indoor'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const g = await game(dir, { quality: process.env.Q ?? 'high', w: 640, h: 480, crowd: false }), { page } = g;
const ALL = [
  ['00-normal', 'face', {}], ['01-pale', 'face', { u: { uPale: 1 } }], ['02-cyan', 'face', { u: { uCyan: 1 } }], ['03-flush', 'face', { u: { uFlush: 1 } }], ['04-sweat', 'face', { u: { uWet: 1 } }], ['05-palewet', 'face', { u: { uPale: 0.7, uWet: 0.8 } }], ['06-cyanhand', 'hand', { u: { uCyan: 1 } }],
  ['07-facemarks', 'face', { marks: [['graze', [-0.03, 1.59, 0.137], 0.024], ['bruise', [0.055, 1.515, 0.118], 0.024], ['blood', [0.01, 1.504, 0.157], 0.0055, [0.036, 1.479, 0.133]]] }],
  ['08-hives', 'chest', { marks: [['hives', [0.112, 1.31, 0.08], 0.075], ['hives', [-0.045, 1.4, 0.05], 0.04], ['hives', [-0.05, 1.25, 0.14], 0.07]] }],
  ['09-bruise', 'chest', { marks: [['bruise', [0.112, 1.3, 0.085], 0.045], ['yellow', [-0.1, 1.3, 0.09], 0.04], ['fresh', [0, 1.33, 0.1], 0.03], ['cut', [-0.05, 1.27, 0.12], 0.03], ['scar', [0.05, 1.33, 0.1], 0.04]] }],
  ['10-burn', 'arm', { marks: [['burn', [0.365, 1.13, 0.115], 0.04]] }], ['11-heatburn', 'arm', { mark: 'burn' }], ['12-fracture', 'arm', { inj: 'fracture' }], ['13-swelling', 'arm', { inj: 'sprain' }],
  ['14-wound', 'arm', { wound: 0.05 }], ['15-pupils', 'eyes', { pup: [0.05, 1.1] }], ['16-hole', 'chest', { marks: [['hole', [0.112, 1.31, 0.08], 0.018]] }], ['17-jvd', 'neck', { vein: 1 }],
];
await page.evaluate(async ([place, spot, time, SX]) => { const O = __on, S = O.S; S.set.level = 'sfa'; const sit = O.roll({ seed: 3, level: 'sfa', want: { condition: 'faint', place, spot, fixed: true } }); Object.assign(sit, { time, weather: time === 'indoor' ? 'indoor' : 'clear', pose: 'supine', sex: 'male', age: 40, look: null }); __seed(SX); await O.stage(sit); S.running = true; O.player.x = 5; O.player.z = 5; O.run(1.5); document.getElementById('hud').style.visibility = 'hidden'; }, [place, spot, time, +(process.env.SX ?? 77)]);
for (const [n, where, o] of ALL) {
  await page.evaluate(([where, o]) => { const O = __on, p = O.patient, u = p.u, c = O.camera, kinds = ['fresh', 'bruise', 'yellow', 'graze', 'puncture', 'burn', 'cut', 'hives', 'needle', 'patch', 'scar', 'clear', 'pink', 'blood', 'soot', 'hole', 'bone'];
    for (const r of ['chest', 'shoulderL', 'upperArmL', 'forearmL', 'shoulderR', 'abdomen']) p.setExposed(r, 1); p.lidTarget = 0; p.setSigns({ pale: 0, cyan: 0, wet: 0, flush: 0 }); p.hasWound = false; p.woundR = 0; p.setInjury(null); p.setMark(null); p.vein = o.vein ?? 0; p.pupilL = o.pup?.[0]; p.pupilR = o.pup?.[1]; p.pupil = 0.4;
    p.setSeen({ marks: (o.marks ?? []).map(([kind, at, r, to]) => ({ kind, at, r, k: 1, to })) }, kinds); const pt = p.surface('forearmL'); if (o.mark) p.setMark({ kind: o.mark, pt }); if (o.inj) p.setInjury({ kind: o.inj, region: 'forearmL', rest: pt.rest }); if (o.wound) { p.setWound(pt); p.hasWound = true; p.woundR = o.wound; }
    p.lids = 0; for (let i = 0; i < 30; i++) { p.blinkAt = 1e9; p.time = 1; p.update(0.05); } for (const k of ['uPale', 'uCyan', 'uWet', 'uFlush']) u[k].value = o.u?.[k] ?? 0; p.group.updateMatrixWorld(true);
    const at = { face: p.mark('eyes').lerp(p.mark('mouth'), 0.5), eyes: p.mark('eyes'), neck: p.mark('carotidL'), hand: p.worldOf('handL'), arm: p.worldOf('forearmL'), chest: p.mark('sternum') }[where], d = { face: 0.5, eyes: 0.2, hand: 0.42, arm: 0.5, chest: 0.75, neck: 0.35 }[where]; if (where === 'chest') at.z -= 0.08; c.position.set(at.x + d * 0.35, at.y + d * 0.92, at.z + d * 0.25); c.lookAt(at); const f = c.fov; c.fov = 38; c.updateProjectionMatrix(); c.updateMatrixWorld(); O.draw(); O.draw(); c.fov = f; }, [where, o]);
  await page.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 92 });
}
await g.close();
