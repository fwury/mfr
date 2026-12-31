// What the automatic rescuer knows: the answer to each call, and where each part of the body can be reached.
import { spotAt, areaKeys } from '../../src/regions.js';
import { HEAD_TO_TOE, RAPID, rapidLeft } from '../../src/sim.js';
import { aspirinOut, nitroOut, labelOut } from '../../src/rights.js';
import { CASES, wholeBody, snapshot, partOf, lookAt, GIVEN } from '../../src/debrief.js';
window.__lookAt = lookAt; window.__out = { aspirin: aspirinOut, nitro: nitroOut, label: labelOut }; window.__areaKeys = areaKeys; window.__rapidLeft = rapidLeft; window.__trauma = wholeBody; window.__toeList = HEAD_TO_TOE.flat(); window.__rapid = RAPID; window.__snap = snapshot;
window.__beside = () => new Proxy(window.__on.player, { set(t, k, v) { const S = window.__on.S; t[k] = k === 'x' && S.car && !S.out && S.walked ? Math.max(0.8, Math.abs(v)) : v; return true; } }); // on the door's side of a car, as anyone would be
window.__spot = async (key, want, skip = 0) => { // where on the skin you'd have to touch for this, from whichever side works
  const O = window.__on, T = window.__beside(), m = key.match(/^(.*?)([LR])?$/), c = window.__grid ??= (() => { const g = []; for (let y = 0.02; y < 1.76; y += 0.02) for (let x = -0.5; x <= 0.5; x += 0.02) for (const z of [0.14, 0.11, 0.08, 0.05, 0.02, -0.02, -0.06, -0.1]) { const s = spotAt([x, y, z]); g.push([[x, y, z], s.id, s.side, s.region]); } return g; })();
  const all = c.filter((g) => (g[1] === key || (m[2] && g[1] === m[1] && g[2] === m[2])) && (!want || g[3] === want)), step = Math.max(1, Math.floor(all.length / 90)), x0 = T.x, z0 = T.z, s = Math.sign(T.x) || 1;
  const pts = all.filter((_, i) => i % step === Math.floor(step / 2 + skip) % step), mid = O.patient.worldOf(all[0][3]);
  for (const [x, z] of [[x0, z0], [0.85 * s, mid.z], [-0.85 * s, mid.z], [0.3, mid.z - 0.9], [0.3, mid.z + 0.9]].slice(skip)) { T.x = x; T.z = z; T.kneel = !['stand', 'choke'].includes(O.S.pose); O.run(0.6); O.camera.updateMatrixWorld();
    for (const g of pts) { const p = O.patient.chartWorld(g[0]), l = O.locate(g[3], p); if (l.id === g[1] && (!m[2] || l.side === m[2]) && (!want || l.region === want)) return { p, region: l.region }; } }
  T.x = x0; T.z = z0; return null; };
window.__truth = (sit) => ({ ...CASES[sit.condition], form: (now, ev) => ({ age: sit.age, mech: CASES[sit.condition].mech, injuries: [...new Set([partOf(sit.wound?.region), partOf(sit.injury?.region), ...(sit.also ?? []).map((x) => partOf((x.wound ?? x.injury).region))].filter(Boolean))], response: now.loc, breathing: now.rr, pulse: now.hr, skin: now.skin, bp: now.bp?.join('/') ?? 'unknown', spo2: now.o2 ?? 'unknown', ...(sit.level === 'mfr' && { gcs: { A: 15, V: 12, P: 8, U: 3 }[now.loc] }), given: GIVEN.filter((g) => ev.some((e) => g[2].includes(e.id))).map((g) => g[0]), allergies: sit.facts.allergies, medications: sit.facts.medications, history: sit.facts.history }) });
