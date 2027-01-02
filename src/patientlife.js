// Small movements of an awake patient: eyes and head that follow who is talking to them, shifting about, pulling a face, and a hand on what hurts.
//   patient.mind = { awake, look, still, pain, sore, hand, restless, examined } | null      set by the game, and only from signs that are already true of them
// awake: 0 to 1, how much they follow anything. look: a place in the scene. still: the head is held or has to be kept still, so only the eyes move.
// pain: 0 to 1. sore: a place on the chart ([x, y, z]), with hand: 'L' or 'R', the arm they can use for it, or null for none. restless: 0 to 1.
// examined: true while someone's hands are on them: then only the eyes and face move. It is also worked out from the glow under the player's hands.
// With mind null nothing here moves them at all: someone unresponsive is completely still but for their breathing.
import * as THREE from 'three';
import { layHand } from './motion.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), toward = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const DIGITS = ['l', 'r'].flatMap((s) => ['index', 'middle', 'ring', 'pinky'].map((f) => `${f}_01_${s}`));
const MOVED = [...DIGITS, 'neck_01', 'head', 'spine_02', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'];

/** Is the player's hand on them, or just about to be? */
const touched = (h) => h.u.uSel.value > -0.5 || h.u.uSpot.value.w > 0;
export class PatientLife {
  constructor(h, calm) { this.h = h; this.calm = calm ? 0.35 : 1; this.b = MOVED.map((n) => h.bone(n)).filter(Boolean); this.was = null; this.t = Math.random() * 50; this.x = this.y = 0; this.guard = { L: 0, R: 0 }; this.at = { L: {}, R: {} }; this.shift = { s: 0, n: 2 + Math.random() * 4, side: 1 }; this.wince = 0; this.ache = { s: 0, n: 1 + Math.random() * 3 }; this.on = 0; }
  /** Before the pose is worked out: put back what was there without these movements, so that they never add up. */
  before() { if (this.was) this.b.forEach((b, i) => b.quaternion.copy(this.was[i])); }
  after(dt) {
    const h = this.h, m = h.mind, k = m && !h.fits && h.lidTarget === 0 ? clamp(m.awake ?? 1, 0, 1) : 0; this.was ??= this.b.map(() => new THREE.Quaternion()); this.b.forEach((b, i) => this.was[i].copy(b.quaternion)); this.t += dt; this.on = toward(this.on, k, 2.5, dt); const t = this.t, pain = m?.pain ?? 0, busy = !!m && (m.examined ?? touched(h)), held = m?.still; this.quiet = toward(this.quiet ?? 1, busy || held ? 0 : 1, busy ? 6 : 0.8, dt); // they lie still for an examination
    if (this.on < 0.01 && !m) { h.gaze[0] = toward(h.gaze[0], 0, 5, dt); h.gaze[1] = toward(h.gaze[1], 0, 5, dt); this.wince = 0; this.guard.L = this.guard.R = 0; return; }
    h.group.updateMatrixWorld(true); const q = new THREE.Quaternion(), turn = (n, x, y, z) => { const b = h.bone(n); if (b) b.quaternion.multiply(q.setFromEuler(new THREE.Euler(x, y, z))); };
    // Who they are looking at: the eyes first, then the head
    let x = 0, y = 0; if (m?.look && k > 0) { const head = h.bone('head'), v = head.worldToLocal(m.look.clone()).sub(V(0, 0.07, 0.08)); v.applyQuaternion(h.fix[h.id.head].clone().invert()); y = clamp(Math.atan2(v.x, Math.max(0.05, v.z)), -1.3, 1.3); x = clamp(Math.atan2(-v.y, Math.hypot(v.x, v.z)), -0.7, 0.7); if (v.z < -0.1) y *= 0.3; }
    const glance = Math.sin(t * 0.37) > 0.72 ? 0 : 1; x *= glance * this.on; y *= glance * this.on; this.x = toward(this.x, held ? 0 : x * 0.6, 2.6, dt); this.y = toward(this.y, held ? 0 : y * 0.62, 2.6, dt); turn('neck_01', this.x * 0.4, this.y * 0.4, 0); turn('head', this.x * 0.6, this.y * 0.6, 0);
    // Answering with the head: three nods, or three shakes
    if (h.answer) { const n = h.answer, a = (n.t = (n.t ?? 0) + dt) / 1.9; if (a >= 1) h.answer = null; else { const s = Math.sin(a * Math.PI * 6) * Math.sin(a * Math.PI) * this.on * (held ? 0.25 : 1); n.k === 'yes' ? turn('head', 0.2 * s + 0.05 * Math.sin(a * Math.PI), 0, 0) : turn('head', 0, 0.3 * s, 0); } }
    h.gaze[0] = clamp((y - this.y) * 0.9, -0.55, 0.55); h.gaze[1] = clamp((x - this.x) * 0.8, -0.35, 0.35);
    // Pain comes in waves: the face tightens and they shift
    const A = this.ache, S = this.shift; A.n -= dt; if (A.n <= 0) { A.s = 1; A.n = (7 - 4.5 * pain) * (0.7 + Math.random() * 0.7); } A.s = Math.max(0, A.s - dt / 1.6); const wave = Math.sin(Math.PI * Math.min(1, A.s)) * pain; this.wince = this.on * pain * (0.22 + 0.78 * Math.sin(Math.PI * A.s));
    const r = (m?.restless ?? pain * 0.6) * this.calm * this.on * this.quiet; S.n -= dt; if (S.n <= 0) { S.s = 1; S.side *= Math.random() < 0.7 ? -1 : 1; S.n = (9 - 6 * (m?.restless ?? pain)) * (0.7 + Math.random() * 0.8); } S.s = Math.max(0, S.s - dt / 2.4); const mv = Math.sin(Math.PI * ease(S.s)) * r, sl = S.side > 0 ? 'l' : 'r', free = (l) => !(m?.keep ?? []).includes(l);
    if (!held) { turn('spine_02', 0.03 * mv + 0.05 * wave * this.on, 0, 0.05 * mv * S.side); turn('head', 0.05 * wave * this.on, 0.10 * mv * S.side, 0); } if (free('leg' + sl.toUpperCase())) { turn('thigh_' + sl, -0.16 * mv, 0, 0); turn('calf_' + sl, 0.30 * mv, 0, 0); } turn('clavicle_l', 0, 0, 0.03 * wave * this.on); turn('clavicle_r', 0, 0, -0.03 * wave * this.on);
    // Never quite still: the head drifts a little, and the fingers of a resting hand stir now and then
    const z = this.on * this.quiet * this.calm, d = (n, w) => Math.sin(t * w + n * 2.1) * 0.6 + Math.sin(t * w * 1.73 + n * 4.7) * 0.4; if (z > 0.01) { turn('head', 0.010 * d(1, 0.5) * z, 0.016 * d(2, 0.37) * z, 0.010 * d(3, 0.29) * z); DIGITS.forEach((n, i) => { const g = this.guard[n.endsWith('l') ? 'L' : 'R'], stir = Math.max(0, d(n.endsWith('l') ? 5 : 9, 0.31) - 0.45); turn(n, 0, 0, (n.endsWith('l') ? -1 : 1) * 0.30 * stir * (1 - g) * z * (0.6 + 0.4 * Math.sin(t * 2.2 - (i % 4) * 0.5))); }); }
    // A hand on the sore place
    for (const K of ['L', 'R']) { const want = m?.sore && m.hand === K && k > 0.4 ? 1 : 0, g = (this.guard[K] = toward(this.guard[K], want, 2.2, dt)); if (want) this.place(K, m.sore, this.at[K].p ? 1 - Math.exp(-6 * dt) : 1); if (g < 0.01) { if (!want) this.at[K] = {}; continue; }
      const l = K.toLowerCase(), arm = ['upperarm_', 'lowerarm_', 'hand_'].map((n) => h.bone(n + l)), from = arm.map((b) => b.quaternion.clone()), u = ease(g), A = this.at[K], low = h.bone('upperarm_' + l).getWorldPosition(V()).y - h.pos.y < 0.45, pole = this.across.clone().multiplyScalar(K === 'L' ? 1 : -1).add(V(0, low ? 0.35 : -0.9, 0)), rub = A.f.clone().multiplyScalar(0.006 * Math.sin(t * 1.9) * pain * this.calm);
      layHand(h, K, A.p.clone().add(rub).addScaledVector(A.n, -0.006 - 0.10 * (1 - u) * u), A.n, A.f, pole); arm.forEach((b, i) => b.quaternion.copy(from[i].slerp(b.quaternion, u))); }
  }
  /** Where the palm goes, which way it faces, and how the fingers lie, followed as the body moves. */
  place(K, sore, a) {
    const h = this.h, A = this.at[K]; h.group.updateMatrixWorld(true); const v = h.vert(sore), g = h.skin.geometry.attributes, p = h.skinned(h.skin, v); let b = 0; for (let j = 1; j < 4; j++) if (g.skinWeight.getComponent(v, j) > g.skinWeight.getComponent(v, b)) b = j;
    const q = h.bones[g.skinIndex.getComponent(v, b)].getWorldQuaternion(new THREE.Quaternion()), n = V(g.normal.getX(v), g.normal.getY(v), g.normal.getZ(v)).applyQuaternion(q).negate().normalize(), body = h.bone('spine_02').getWorldQuaternion(new THREE.Quaternion()); this.across = V(1, 0, 0).applyQuaternion(body);
    if (!(this.t < this.thickAt) || this.thickFor !== sore.join()) { this.thickFor = sore.join(); this.thickAt = this.t + 1; this.thick = this.over(sore, p, n); } p.addScaledVector(n, -this.thick);
    const limb = Math.abs(sore[0]) > 0.2 && sore[1] > 0.9, f = this.across.clone().multiplyScalar(K === 'L' ? -1 : 1).addScaledVector(V(0, 1, 0).applyQuaternion(body), sore[1] < 0.8 ? -1.6 : limb ? -0.2 : sore[1] > 1.15 ? 0.45 : -0.25); f.addScaledVector(n, -f.dot(n)).normalize(); if (a >= 1) Object.assign(A, { p, n, f }); else { A.p.lerp(p, a); A.n.lerp(n, a).normalize(); A.f.lerp(f, a).normalize(); }
  }
  /** How far the clothes stand off the skin under the palm, in metres, so that the hand lies on them and not in them. */
  over(sore, p, inward) {
    const q = V(); let most = 0; for (const c of this.h.cloth) { if (!c.visible) continue; const r = c.geometry.attributes.aRest; for (let i = 0; i < r.count; i++) { if (Math.abs(r.getX(i) - sore[0]) > 0.06 || Math.abs(r.getY(i) - sore[1]) > 0.06 || Math.abs(r.getZ(i) - sore[2]) > 0.09) continue; this.h.skinned(c, i, q); q.sub(p); const out = -q.dot(inward); if (q.addScaledVector(inward, out).length() < 0.055) most = Math.max(most, out); } } return Math.min(most, 0.08);
  }
}
