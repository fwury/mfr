// The opening as the game plays it: a video of everything up to the park, then the park itself, live, which turns into the menu without a cut. The video is made by tools/opening/render.mjs from tools/opening/scenes.js.
import * as THREE from 'three';
import { Human, loadLook } from './body.js'; import { makePerson } from './people.js';
import { Actor, cameraPath } from './opening.js'; import { T, SAID, HEARD, LENGTH } from './opening-script.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ---------- the park, and your own hands ---------- the game's own park, with the menu's camera waiting in it */
const YOU = { role: 'bystander', sex: 'female', age: 30, kin: 'latin', look: { clothes: [{ id: 'longsleeve_jeans', top: '#33475e', bottom: '#26374d' }, { id: 'runners' }, { id: 'gloves', top: '#3f63b5' }], hair: 'crop', glasses: null, height: 1.68, weight: 0.45 } };
export async function park(renderer, home) {
  const person = makePerson(YOU); await loadLook(person.look); const h = new Human({ person }), scene = home.scene, Q = new THREE.Quaternion(), base = V(); for (const o of h.group.children) if (o.isMesh && !h.cloth.includes(o) && o !== h.skin) o.visible = false;
  const out = (q) => ({ p: [0.24 * q, 1.020, 0.18], n: [0, -1, 0], f: [0, -0.3, 1], curl: 0.3 }), pull = (t, k) => { const q = k === 'L' ? 1 : -1, a = 'hand' + k, b = 'hand' + (k === 'L' ? 'R' : 'L'); return [{ t: t - 0.62, [a]: { p: [0.07 * q, 1.470, 0.4], n: [0.1 * q, 0.35, 1], f: [-0.5 * q, 1, 0.1], curl: 0.12, spread: 0.25 }, [b]: { p: [0.045 * q, 1.415, 0.385], n: [0.1 * q, 0.2, 1], f: [0.95 * q, 0.35, 0.1], curl: [0.7, 0.8, 0.9, 1], thumb: 0.8 } }, { t, hold: true, [a]: { p: [0.07 * q, 1.480, 0.4], n: [0.1 * q, 0.35, 1], f: [-0.45 * q, 1, 0.1], curl: 0.02, spread: 0.4 }, [b]: { p: [0.085 * q, 1.330, 0.37], n: [0.1 * q, 0.2, 1], f: [0.95 * q, 0.3, 0.1], curl: [0.7, 0.8, 0.9, 1], thumb: 0.8 } }, { t: t + 0.12, [b]: { p: [0.0, 1.300, 0.34], n: [0, 0.2, 1], f: [0.7 * q, 0.6, 0.1], curl: 0.3 } }]; };
  const me = new Actor(h, { seed: 2, keys: [{ t: 37, hips: [0, 0.92, 0], handL: out(1), handR: out(-1) }, { t: 45.35, handL: out(1), handR: out(-1) }, ...pull(T.gloves[0], 'L'), ...pull(T.gloves[1], 'R'), { t: 47.75, handL: { p: [0.13, 1.4, 0.42], n: [0.1, -0.2, -1], f: [-0.25, 1, 0.1], curl: 0.2, spread: 0.2 }, handR: { p: [-0.13, 1.4, 0.42], n: [-0.1, -0.2, -1], f: [0.25, 1, 0.1], curl: 0.2, spread: 0.2 } }, { t: 48.5, handL: { p: [0.2, 0.95, 0.3], n: [0, -1, 0], f: [-0.1, 0.2, 1], curl: 0.35 }, handR: { p: [-0.2, 0.95, 0.3], n: [0, -1, 0], f: [0.1, 0.2, 1], curl: 0.35 } }] });
  const path = cameraPath([{ t: T.park, p: [-16, 13, -30], look: [-6, 9, -8], fov: 54 }, { t: 44.1, p: [-5, 9.5, -16], look: [0, 2.5, 0], fov: 54 }, { t: 45.4, p: [3.6, 2.6, -3], look: [-1, 1.1, 3.5], fov: 56 }, { t: 46.2, p: [4.2, 1.6, 2.4], look: [-2.2, 0.95, 2.8], fov: 60 }], { hand: 0.4, seed: 3, v0: [5, -2, 9] });
  const shot = { grade() { home.light?.(); }, open: 0.01, from: T.park, to: LENGTH, path, people: [me], enter() { scene.add(h.group); }, dispose() { h.group.removeFromParent(); h.dispose(); }, set: { scene, get world() { return home.world(); } },
    tick(t, eye, ms = 0, d = 0) { home.tick ? home.tick(d) : home.world().tick(ms / 1000, d, null, eye); }, /* the game's own park goes on as it does behind the menu */
    update(t) { me.update(t); h.group.visible = t > 45.2 && t < 48.6; }, place(cam) { if (!h.group.visible) return; /* the body hangs from the camera: eyes where the lens is */ base.set(0, 1.56, 0.1); h.group.updateMatrix(); Q.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), PI)); const m = new THREE.Matrix4().compose(cam.position, Q, V(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-base.x, -base.y, -base.z)).multiply(h.group.matrix); m.decompose(h.group.position, h.group.quaternion, h.group.scale); h.group.updateMatrixWorld(true); } };
  return shot;
}

/* ---------- the film ---------- */
/** What covers each change of place. */
const CUTS = [{ t: T.queen, melt: 0.5, zoom: 0.3 }, { t: T.site, color: '#ffffff', before: 0.34, after: 0.5 }, { t: T.food, melt: 0.45, zoom: 0.16 }, { t: T.crash, melt: 0.6, zoom: 0.1 }, { t: T.again, melt: 0.3, zoom: 0.35 }, { t: T.park, melt: 0.8, zoom: 0.14 }];
/** For people who ask for less movement: the same scenes from cameras that hardly move, one after another. at: moments of the real flight to stand at, from when. */
const CALM = [[0, 2.2], [7, 8.5], [9.6, 10.6], [12.2, 13], [14.4, 15.6], [18, 20.6], [22.2, 22.6], [25, 27], [T.food, 29.7], [32.45, 34.65], [37, 37.9], [T.again, 40.5], [41.3, 42.2], [43, 46.6]];
/** Puts the shots in order, with the captions and what covers each change of place. reel: the video, when the game plays it. */
export function film(shots, { calm = false, reel = null } = {}) {
  const captions = [...SAID.map((s) => [s.t - 0.05, s.t + Math.max(1.4, s.text.length / 17 + 0.5), s.text]), ...HEARD].sort((a, b) => a[0] - b[0]); captions.forEach((q, i) => { const n = captions[i + 1]; if (n) q[1] = Math.min(q[1], n[0]); });
  const f = { length: LENGTH, shots: shots.sort((a, b) => a.from - b.from), reel, captions, cuts: CUTS, black: [[0, 1], [0.9, 0]], menu: T.menu, handover: [45.3, 47.6] };
  if (calm) { for (const s of shots) { const real = s.path; if (!real) continue; s.path = (t, out) => { let k = CALM[0]; for (const q of CALM) if (t >= q[0]) k = q; return real(clamp(k[1] + (t - k[0]) * 0.04, s.from, s.to), out); }; } f.cuts = [...CUTS.map((q) => (q.melt ? { ...q, zoom: 0, melt: 0.6 } : q)), ...CALM.filter(([t]) => !CUTS.some((q) => Math.abs(q.t - t) < 0.1) && t).map(([t]) => ({ t, melt: 0.5, zoom: 0 }))]; f.handover = [46.9, 47]; f.cuts.push({ t: 46.95, before: 0.3, after: 0.35 }); }
  if (reel) Object.assign(f, { black: [], cuts: f.cuts.filter((c) => c.t >= reel.end) }); // what comes before is in the video already
  return f;
}
