import { test, before } from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises'; import * as THREE from 'three';
globalThis.fetch = async (u) => new Response(await readFile(new URL(`../${u}`, import.meta.url))); THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
const { Human, loadLibrary, loadLook } = await import('../src/body.js'), { makePerson } = await import('../src/people.js'), { KINDS } = await import('../src/motion.js'); before(() => loadLibrary('assets/people/'));
const DT = 1 / 60, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), build = async (age = 34, yaw = 0) => { const person = makePerson({ age, role: 'bystander' }); await loadLook(person.look); return new Human({ person, pose: 'stand', yaw, pos: [0, 0, 0] }); };
const run = (h, s, f) => { for (let t = 0; t < s; t += DT) { f?.(t); if (h.act) h.act.t += DT; h.update(DT); } }, joint = (h, n) => { h.group.updateMatrixWorld(true); return h.bone(n).getWorldPosition(V()); };
const palm = (h, k) => { const l = k.toLowerCase(), b = h.bone('hand_' + l), n = h.motion.N[k], p = joint(h, 'hand_' + l), q = b.getWorldQuaternion(new THREE.Quaternion()).multiply(h.fix[h.id['hand_' + l]].clone().invert()); return p.add(n.a0.clone().multiplyScalar(0.078).addScaledVector(n.n0, 0.022).multiplyScalar(h.scale).applyQuaternion(q)); };
const bones = (h) => h.bones.map((b) => b.getWorldPosition(V()));

test('every act plays, stays finite, keeps joints within reach and never jumps', async () => {
  for (const age of [34, 10]) { const h = await build(age, 0.4); run(h, 0.5); h.group.updateMatrixWorld(true); let was = bones(h);
    for (const kind of [...Object.keys(KINDS), null, 'nonsense']) { const K = KINDS[kind], y = K?.kneel ? 0.2 : 1.2; h.act = kind && { kind, at: V(Math.sin(0.4) * 0.55, y, Math.cos(0.4) * 0.55), at2: null, side: 'L', t: 0 }; let worst = 0;
      run(h, 1.6, () => { h.group.updateMatrixWorld(true); const now = bones(h); now.forEach((p, i) => { assert.ok(Number.isFinite(p.x + p.y + p.z), `${kind} ${h.names[i]}`); worst = Math.max(worst, p.distanceTo(was[i])); }); was = now; }); assert.ok(worst < 0.14, `${kind} at ${age}: a joint moved ${worst.toFixed(3)} m in a frame`); assert.ok(Math.min(...was.map((p) => p.y)) > -0.05, `${kind}: under the ground`); } h.dispose(); }
});
test('the hands are on the place they work at, and only holding the head looks like it', async () => {
  const h = await build(), at = V(0, 0.2, 0.55), poses = {};
  for (const kind of ['holdHead', 'press', 'cpr', 'seal', 'cuff', 'pads', 'jaw', 'dress', 'pulse', 'binder', 'collar', 'comfort']) { h.act = { kind, at, side: 'L', t: 0 }; run(h, 2.4); const d = ['L', 'R'].map((k) => palm(h, k).distanceTo(at)); assert.ok(Math.min(...d) < 0.19, `${kind}: ${d.map((x) => x.toFixed(2))}`); if (!/pulse|comfort/.test(kind)) assert.ok(Math.max(...d) < 0.24, `${kind}: ${d.map((x) => x.toFixed(2))}`); poses[kind] = h.bones.filter((b, i) => /arm|hand/.test(h.names[i])).map((b) => b.quaternion.clone()); }
  for (const k in poses) if (!/holdHead|jaw/.test(k)) assert.ok(Math.max(...poses[k].map((q, i) => q.angleTo(poses.holdHead[i]))) > 0.25, `${k} looks like holding the head`);
  h.act = { kind: 'cpr', at, t: 0, beat: 0 }; run(h, 2); const up = palm(h, 'R').y; h.act.beat = 1; run(h, 0.3); assert.ok(up - palm(h, 'R').y > 0.035, 'compressions follow the beat'); for (const s of ['l', 'r']) { const [a, b, c] = ['upperarm_', 'lowerarm_', 'hand_'].map((n) => joint(h, n + s)); assert.ok(b.clone().sub(a).angleTo(c.clone().sub(b)) < 0.6, 'elbows all but straight'); } h.dispose();
});
test('a wave keeps the elbow bent and the shoulder where it belongs', async () => {
  const h = await build(); h.act = { kind: 'wave', at: V(0, 1.6, 5), t: 0 }; run(h, 0.6); const l = h.motion.hand.toLowerCase(), m = l === 'l' ? 1 : -1;
  run(h, 2, () => { const [s, e, w] = ['upperarm_', 'lowerarm_', 'hand_'].map((n) => joint(h, n + l)), a = e.clone().sub(s).angleTo(w.clone().sub(e)); assert.ok(a > 0.35 && a < 2.5, `elbow ${a}`); assert.ok(w.y > s.y, 'hand up'); assert.ok((e.x - s.x) * m > 0, 'elbow outwards'); assert.ok(e.z - s.z > -0.1 && e.y < s.y + 0.16, 'elbow not behind or above the shoulder'); }); h.dispose();
});
test('feet stay planted while they walk and run, and they stop on two feet', async () => {
  for (const v of [0.8, 1.3, 3.0]) { const h = await build(34, 0); run(h, 0.3); let slid = 0, on = 0, n = 0, was = null; run(h, 3, (t) => { h.pos.z += v * DT; if (t < 0.8) return; const now = {}; for (const s of ['l', 'r']) now[s] = joint(h, 'ball_' + s); if (was) { n++; for (const s of ['l', 'r']) { const S = s.toUpperCase(), f = h.motion.feet[S]; if (!f.swing) { slid += Math.hypot(now[s].x - was[s].x, now[s].z - was[s].z); on++; } } } was = now; });
    assert.ok(on / n > (v < 2 ? 1 : 0.5) && slid / on < 0.25 * v * DT, `at ${v} m/s feet slide ${(slid / on / DT).toFixed(3)} m/s`); run(h, 1.5); assert.ok(Object.values(h.motion.feet).every((f) => f.lift < 0.005 && !f.step)); const p = h.motion.feet; assert.ok(Math.abs(p.L.p.distanceTo(p.R.p)) < 0.5); assert.ok(p.L.p.clone().add(p.R.p).multiplyScalar(0.5).distanceTo(V(h.pos.x, 0, h.pos.z)) < 0.2, 'stands over the feet'); h.dispose(); }
});
test('getting down takes time and one knee goes first; old poses and grips still win when nothing is asked', async () => {
  const h = await build(); run(h, 0.4); const y0 = joint(h, 'pelvis').y; h.act = { kind: 'press', at: V(0, 0.2, 0.5), t: 0 }; let split = 0; const knees = () => { split = Math.max(split, Math.abs(joint(h, 'calf_l').y - joint(h, 'calf_r').y)); }; run(h, 0.3, knees); const y1 = joint(h, 'pelvis').y; assert.ok(y1 > 0.5 * y0, 'not down at once'); run(h, 1.2, knees); assert.ok(split > 0.06, `${split}`); assert.ok(joint(h, 'pelvis').y < 0.72 * y0); h.act = null; run(h, 2); assert.ok(joint(h, 'pelvis').y > 0.93 * y0);
  h.over.upperarm_l = [0, 0, 1]; h.update(DT); assert.equal(h.motion.on, false); h.over = {}; h.update(DT); assert.equal(h.motion.on, true); const p = new Human({ person: { ...h.person, role: 'patient' } }); p.update(DT); if (!p.life) assert.ok(!p.motion, 'never the patient'); h.dispose(); p.dispose();
});
test('a worried hand at the mouth keeps the elbow down', async () => {
  for (let i = 0; i < 8; i++) { const h = await build(24 + i * 7); h.act = { kind: 'worry', at: V(0, 0.3, 2), t: 0 }; run(h, 1.2); const l = h.motion.hand.toLowerCase(); run(h, 1, () => { const s = joint(h, 'upperarm_' + l), e = joint(h, 'lowerarm_' + l); assert.ok(s.y - e.y > 0.1, `elbow only ${(s.y - e.y).toFixed(2)} m under the shoulder`); }); h.dispose(); }
});
