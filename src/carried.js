// Equipment somebody is bringing: h.carry = ['bag', 'oxygen', 'aed', 'board', 'ked', 'chair'] (any of them) or null. Drawn by Motion, for anyone who isn't the patient.
// The board goes under the left arm and the KED on the back. The rest go in the hands, then over the shoulder when the hands are full.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { kitBag, aedUnit } from './park.js';
import { longBoard, stairChair } from './evacgear.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MAKE = { bag: () => kitBag('bag'), oxygen: () => kitBag('oxygen'), aed: () => aedUnit(), board: longBoard, ked: kedCase, chair: () => stairChair(true) };
/** A KED rolled up in its case, the way it's carried: 0.84 m long, standing along y. */
function kedCase() {
  const g = new THREE.Group(), M = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), put = (m, x, y, z, w, h, d, r) => { const q = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); q.position.set(x, y, z); g.add(q); }, green = M('#276a40'), web = M('#1b1f21', 0.8);
  put(green, 0, 0, 0, 0.3, 0.84, 0.15, 0.065); put(green, 0, 0.1, 0.07, 0.22, 0.34, 0.05, 0.022); for (const y of [-0.27, 0.33]) put(web, 0, y, 0, 0.306, 0.036, 0.157, 0.016); put(M('#d9ddd6', 0.35), 0, -0.05, 0.0965, 0.2, 0.016, 0.004, 0.0015); for (const x of [-0.085, 0.085]) put(web, x, 0.06, -0.078, 0.04, 0.6, 0.012, 0.005); return g;
}
/* How each hangs from a hand: how far its middle is under the palm, and how it's turned. */
const HANG = { bag: { at: [0, -0.275, 0], turn: [0, PI / 2, 0] }, oxygen: { at: [0, -0.262, 0], turn: [0, PI / 2, 0] }, aed: { at: [0, -0.125, 0], turn: [PI / 2, PI / 2, 0] }, chair: { at: [0.2, -0.235, -0.5], q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0))) } };
const SLUNG = { bag: [0.27, -0.12], oxygen: [0.27, -0.14], aed: [0.25, -0.04], chair: [0.30, -0.2] };
/** Who holds what. Hands are 'L' and 'R'. */
export function share(list) {
  const out = { back: list.includes('ked') ? 'ked' : null, arm: list.includes('board') ? 'board' : null, R: null, L: null, hipR: null, hipL: null }, rest = ['chair', 'oxygen', 'aed', 'bag'].filter((k) => list.includes(k)); for (const k of out.arm ? ['R', 'hipR', 'hipL'] : ['R', 'L', 'hipR', 'hipL']) if (rest.length) out[k] = rest.shift(); if (rest.length) out.more = rest[0]; return out;
}
export class Carried {
  constructor(h) { this.h = h; this.key = ''; this.made = {}; this.g = new THREE.Group(); this.hold = null; }
  set(list) { const key = (list ?? []).join(); if (key === this.key) return this.hold; this.key = key; this.hold = list?.length ? share(list.filter((k) => MAKE[k])) : null; for (const k in this.made) this.made[k].visible = false; if (this.hold) for (const k of Object.values(this.hold)) if (k) { let o = this.made[k]; if (!o) { o = this.made[k] = MAKE[k](); o.traverse((x) => { x.castShadow = x.receiveShadow = true; x.raycast = () => {}; }); this.g.add(o); } o.visible = true; } return this.hold; }
  /** Once the body is in place this frame. hands: whether the hands are free to hold things. */
  place(chest, turn, yaw, hands, sway) {
    const h = this.h, H = this.hold, up = h.group.parent; if (!H || !up) { this.g.visible = false; return; } if (this.g.parent !== up) up.add(this.g); this.g.visible = h.group.visible; const s = h.scale, face = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), e = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), put = (k, p, q) => { const o = this.made[k]; o.position.copy(p); o.quaternion.copy(q); };
    h.group.updateMatrixWorld(true); for (const K of ['L', 'R']) { const k = H[K]; if (!k) continue; const o = this.made[k]; o.visible = hands; if (!hands) continue; const g = HANG[k], palm = h.bone('hand_' + K.toLowerCase()).getWorldPosition(V()).lerp(h.bone('middle_01_' + K.toLowerCase()).getWorldPosition(V()), 1.15), q = face.clone().multiply(e(0.10 * sway * (K === 'L' ? -1 : 1), 0, 0)); put(k, palm.add(V(...g.at).applyQuaternion(q)), q.clone().multiply(g.q ?? e(...g.turn))); }
    for (const [w, m] of [['hipL', 1], ['hipR', -1]]) { const k = H[w]; if (!k) continue; const [x, y] = SLUNG[k]; put(k, chest.clone().add(V(m * x * s, (y - 0.5) * s, -0.06).applyQuaternion(face)), face.clone().multiply(e(0.05 * sway * m, PI / 2, 0))); }
    if (H.more) put(H.more, chest.clone().add(V(-0.03, -0.52 * s, 0.25 * s).applyQuaternion(face)), face.clone().multiply(e(0.06, 0, 0))); // all six at once: the last one is hugged in front
    if (H.back) put(H.back, chest.clone().add(V(0, -0.17 * s, -0.245 * s).applyQuaternion(turn)), turn.clone().multiply(e(0, PI, 0.06))); if (H.arm) { const o = this.made.board; o.visible = hands; if (hands) put('board', this.board(chest, yaw), face.clone().multiply(e(-0.05 + 0.02 * sway, PI, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), PI / 2))); }
  }
  board(chest, yaw) { return chest.clone().add(V(0.265 * this.h.scale, -0.30 * this.h.scale, 0.10).applyAxisAngle(V(0, 1, 0), yaw)); }
  dispose() { this.g.removeFromParent(); this.g.traverse((o) => o.geometry?.dispose()); }
}
