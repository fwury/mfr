// The opening's own player: a camera that flies, people moved by key poses, and a hand-over to the main menu.
// Everything is worked out from the time alone, never from the frame before. So any moment can be looked at by itself, slow computers show the same film, and stopping leaves nothing half done.
//   createOpening({ view, home, mount, calm, done }) -> { play(film), frame(ms), skip(), seek(t), playing }
//   film: { length, shots: [{ from, to, set: { scene, world }, path, update(t), tick(t, eye), dispose() }], handover: [from, to], captions: [[from, to, text]], black: [[t, 0 to 1]], reel: a video of everything up to reel.end, see opening-reel.js, cuts: [{ t, color, before, after }]: what covers the change from one place to the next: a colour, or melt, the seconds the last picture takes to dissolve into the new one while it goes on growing by zoom, menu: when the menu starts to fade in }
import * as THREE from 'three';
import { lens } from './touch.js'; import { createLens } from './opening-lens.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ')), X = V(1, 0, 0), UP = V(0, 1, 0);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, wrap = (a) => ((((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI;
/** Starts and stops without a jolt: speed and its change are both zero at the ends. */
export const ease = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
/** Slow wandering, the same every time it's asked. */
const drift = (seed, t) => (Math.sin(t * 0.71 + seed) + Math.sin(t * 1.27 + seed * 2.3) + Math.sin(t * 0.37 + seed * 3.9)) / 3;
const chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- time ---------- */
/** One person's own time. rates: [[t, rate], ...], with a smooth change between them: 0 is frozen, 1 is normal. Answers a function from film time to their time. */
export function clockOf(rates = [[0, 1]]) {
  const r = [...rates].sort((a, b) => a[0] - b[0]), sum = [0]; for (let i = 1; i < r.length; i++) sum.push(sum[i - 1] + ((r[i][0] - r[i - 1][0]) * (r[i][1] + r[i - 1][1])) / 2);
  const at = (t) => { if (t <= r[0][0]) return (t - r[0][0]) * r[0][1]; let i = r.length - 1; while (r[i][0] > t) i--; const d = t - r[i][0]; if (i === r.length - 1) return sum[i] + d * r[i][1]; const w = r[i + 1][0] - r[i][0]; return sum[i] + d * r[i][1] + (d * d * (r[i + 1][1] - r[i][1])) / (2 * w); };
  const zero = at(0); return (t) => at(t) - zero;
}

/* ---------- the camera ---------- */
/** A curve through points at set times whose speed and change of speed never jump. It starts and ends at rest unless told how fast. Each point is a list of numbers. */
export function curve(times, points, { v0 = null, v1 = null } = {}) {
  const n = times.length, D = points[0].length; if (n === 1) return () => [...points[0]]; for (let i = 1; i < n; i++) if (!(times[i] > times[i - 1])) throw new Error('Times have to go up.');
  const h = Array.from({ length: n - 1 }, (_, i) => times[i + 1] - times[i]), M = Array.from({ length: D }, (_, d) => { // speeds at each point, so that the change of speed matches on both sides
    const a = Array(n).fill(0), b = Array(n).fill(1), c = Array(n).fill(0), r = Array(n).fill(0), p = (i) => points[i][d]; r[0] = v0?.[d] ?? 0; r[n - 1] = v1?.[d] ?? 0;
    for (let i = 1; i < n - 1; i++) { a[i] = 1 / h[i - 1]; c[i] = 1 / h[i]; b[i] = 2 * (a[i] + c[i]); r[i] = 3 * ((p(i) - p(i - 1)) * a[i] ** 2 + (p(i + 1) - p(i)) * c[i] ** 2); }
    for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; r[i] -= w * r[i - 1]; } const m = Array(n); m[n - 1] = r[n - 1] / b[n - 1]; for (let i = n - 2; i >= 0; i--) m[i] = (r[i] - c[i] * m[i + 1]) / b[i]; return m; });
  return (t) => { t = clamp(t, times[0], times[n - 1]); let i = 0; while (i < n - 2 && t > times[i + 1]) i++; return M.map((m, d) => hermite(points[i][d], points[i + 1][d], m[i] * h[i], m[i + 1] * h[i], (t - times[i]) / h[i])); };
}
const hermite = (a, b, ma, mb, u) => { const u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + ma * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + mb * (u3 - u2); };
/** keys: [{ t, p: [x, y, z], look: [x, y, z], fov, roll }]. What a key leaves out is carried through it. hand: how much it moves as if it were held. */
export function cameraPath(keys, { hand = 0, seed = 1, v0, v1 } = {}) {
  const part = (k, o) => { const has = keys.filter((q) => q[k] != null); return has.length ? curve(has.map((q) => q.t), has.map((q) => [q[k]].flat()), o) : null; }, p = part('p', { v0, v1 }), look = part('look'), fov = part('fov'), roll = part('roll'), m = new THREE.Matrix4(), z = V(0, 0, 1);
  return (t, out = { p: V(), q: new THREE.Quaternion(), fov: 45 }) => {
    out.p.set(...p(t)); const to = V(...look(t)); out.focus = to.distanceTo(out.p); out.q.setFromRotationMatrix(m.lookAt(out.p, to, UP)).multiply(new THREE.Quaternion().setFromAxisAngle(z, roll?.(t)[0] ?? 0)); out.fov = fov?.(t)[0] ?? 45;
    if (hand) { const a = hand * 0.006; out.q.multiply(E(a * drift(seed, t * 1.6), a * drift(seed + 5, t * 1.4), a * 0.6 * drift(seed + 9, t))); out.p.add(V(drift(seed + 2, t), drift(seed + 3, t * 1.2), drift(seed + 4, t)).multiplyScalar(hand * 0.012)); }
    return out;
  };
}
/** Where the camera is behind the main menu at a moment of the game's clock. Has to stay the same as tick() in game.js; test/opening.test.js compares them. */
export function menuView(ms, out = { p: V(), q: new THREE.Quaternion() }) { const a = 0.72 + 0.3 * Math.sin(ms / 24000), c = Math.cos(a), s = Math.sin(a); out.p.set(c * 5.2, 1.45, s * 5.2); out.q.setFromRotationMatrix(new THREE.Matrix4().lookAt(out.p, V(-s * 3.7, 0.9, c * 3.7), UP)); return out; }

/* ---------- key poses ----------
   A pose says only what it changes. Each part is a track of its own, so a head can lead and a hand can trail.
     hips [x, y, z] from where they stand     tilt, spine, chest, head [forward, turn, side]     shL, shR [up, forward]     footL, footR { p, r, toe, knee }
     handL, handR { on, p, n, f, pole, curl, spread, bend }   on: a place that moves, or nothing for their own frame. Two keys on the same place never leave it in between
     gaze: a place to look at     mood [4]     mouth, lids, breath
   hold: come to rest here. over: carry a little past and come back (0 to 0.3). arc: how high a hand lifts on its way here. */
const LISTS = { hips: [0, 0.92, 0], tilt: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], shL: [0, 0], shR: [0, 0], mood: [0, 0, 0, 0], mouth: [0], lids: [0], breath: [1], straight: [0], look: [1] };
/** How far behind the hips each part moves, in seconds: the head leads, the trunk follows from the bottom up, and the hands come last. */
export const LAG = { gaze: -0.1, head: -0.05, tilt: 0.01, spine: 0.035, chest: 0.06, shL: 0.05, shR: 0.05, handL: 0.07, handR: 0.09 };
function listTrack(keys) {
  const n = keys.length, D = keys[0].v.length, s = keys.map((k, i) => k.v.map((_, d) => { // no overshoot that wasn't asked for
    if (k.hold || !i || i === n - 1) return 0; const a = (k.v[d] - keys[i - 1].v[d]) / (k.t - keys[i - 1].t), b = (keys[i + 1].v[d] - k.v[d]) / (keys[i + 1].t - k.t); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); }));
  return (t) => { let i = 0; while (i < n - 1 && t >= keys[i + 1].t) i++; const out = i === n - 1 || t <= keys[0].t ? [...keys[i].v] : keys[i].v.map((v, d) => { const h = keys[i + 1].t - keys[i].t; return hermite(v, keys[i + 1].v[d], s[i][d] * h, s[i + 1][d] * h, (t - keys[i].t) / h); });
    for (let j = 1; j <= i; j++) if (keys[j].over) { const u = (t - keys[j].t) * 9; if (u < 14) for (let d = 0; d < D; d++) out[d] += keys[j].over * (keys[j].v[d] - keys[j - 1].v[d]) * ((u * u * Math.exp(2 - u)) / 4); } return out; };
}
const between = (keys, t) => { let i = 0; while (i < keys.length - 1 && t >= keys[i + 1].t) i++; const k = keys[i], n = keys[i + 1]; return n && t > k.t ? [k.v, n.v, ease((t - k.t) / (n.t - k.t)), n] : [k.v, k.v, 0, k]; };
const frame = (d, f) => { d = d.clone().normalize(); f = f.clone().addScaledVector(d, -f.dot(d)); if (f.lengthSq() < 1e-8) f.set(d.y, d.z, d.x).addScaledVector(d, -(d.y * d.x + d.z * d.y + d.x * d.z)); f.normalize(); return new THREE.Matrix4().makeBasis(d, f, d.clone().cross(f)); };
const turned = (d0, f0, d1, f1) => new THREE.Quaternion().setFromRotationMatrix(frame(d1, f1).multiply(frame(d0, f0).transpose()));
const SIDES = [['L', 'l', 1], ['R', 'r', -1]];

/** Moves one of the game's people. keys: [{ t, ...pose }] in their own time. lying: one of the game's own poses to stay in, for someone who doesn't move by themselves.
    layers: [(T, pose, actor, t)], called in order, can change the pose just before it's used. */
export class Actor {
  constructor(h, { pos = [0, 0, 0], yaw = 0, rates, keys = [], lying = null, layers = [], lag = LAG, seed = 1, near = 0 } = {}) {
    Object.assign(this, { h, yaw, lying, layers, lag, seed, near, clock: clockOf(rates), pos: V(...pos), G: E(0, yaw, 0), press: 0, add: {} }); h.life = null; h.pos.copy(this.pos); h.yaw = yaw; this.spots = new Map();
    const s = (this.s = h.scale), J = h.J, id = h.id, L = (a, b) => J[id[a]].distanceTo(J[id[b]]); this.m = { s, hip: {}, up: {}, low: {}, thigh: L('thigh_l', 'calf_l'), shin: L('calf_l', 'foot_l'), stand: 0 };
    for (const [k, l, m] of SIDES) { this.m.up[k] = L('upperarm_' + l, 'lowerarm_' + l); this.m.low[k] = L('lowerarm_' + l, 'hand_' + l); this.m.hip[k] = J[id['thigh_' + l]].clone().sub(J[0]); this.m[k] = { a0: V(0.36 * m, -0.93, 0).normalize(), n0: V(-0.93 * m, -0.36, 0).normalize() }; }
    if (lying) { h.group.parent?.updateMatrixWorld(true); h.setPose(lying, true); this.still = h.bones.map((b) => b.quaternion.clone()); this.q = this.G.clone().multiply(h.q); } else this.tracks = this.compile(keys.map((k) => (typeof k.pose === 'function' ? { ...k, ...k.pose(this.m) } : k)));
  }
  compile(keys) {
    const out = {}, of = (k) => keys.filter((q) => q[k] != null).map((q) => ({ t: q.t, v: LISTS[k] ? [q[k]].flat() : q[k], hold: q.hold, over: q.over, arc: q.arc })).sort((a, b) => a.t - b.t);
    for (const k in LISTS) { const q = of(k); out[k] = q.length ? listTrack(q) : () => [...LISTS[k]]; } for (const k of ['handL', 'handR', 'footL', 'footR', 'gaze']) out[k] = of(k); return out;
  }
  /** A place on their skin that moves with them, for hands and eyes. at: the name of a mark, or a chart point. lift: how far off the skin. */
  spot(at, lift = 0) { const key = [at, lift].join(); if (!this.spots.has(key)) { const h = this.h, rest = typeof at === 'string' ? MARKS[at] : at, v = h.vert(rest), b = h.id.spine_03, y = rest[1], x = rest[0], front = clamp((rest[2] - 0.03) / 0.07) * clamp((0.17 - Math.abs(x)) / 0.04), give = front * (Math.exp(-(x * x / 0.004 + (y - 1.19) ** 2 / 0.006)) + 0.25 * Math.exp(-(((y - 1.2) / 0.09) ** 2))); // gives under a push exactly as the chest's own drawing does
    this.spots.set(key, (out = V()) => { h.skinned(h.skin, v, out); return out.add(V(0, 0, lift - give * (h.u.uPress.value ?? 0)).applyQuaternion(h.bones[b].getWorldQuaternion(new THREE.Quaternion()))); }); } return this.spots.get(key); }
  /** From their own frame (x to their left, y up, z ahead) to the scene. */
  own(p) { return V(...p).applyQuaternion(this.G).add(this.pos); }
  way(p) { return V(...p).applyQuaternion(this.G); }
  hand(key, t) {
    const q = this.tracks[key]; if (!q.length) return null; const [a, b, u, to] = between(q, t), at = (g) => (g.on ? g.on().add(this.way(g.p ?? [0, 0, 0])) : this.own(g.p)), m = key === 'handL' ? 1 : -1, v = (g, k, d) => this.way(g[k] ?? d), two = (k, d) => v(a, k, d).lerp(v(b, k, d), u), num = (k, d) => mix(a[k] ?? d, b[k] ?? d, u), curl = (g) => [g.curl ?? 0.35].flat();
    const p = at(a), e = at(b), far = p.distanceTo(e), A = curl(a), B = curl(b), g = { p: p.lerp(e, u), n: two('n', [0, -1, 0]), f: two('f', [0, 0, 1]), pole: two('pole', [0.55 * m, -1, -0.35]), curl: [0, 1, 2, 3].map((i) => mix(A[i] ?? A[0], B[i] ?? B[0], u)), spread: num('spread', 0), bend: num('bend', 1.45), thumb: num('thumb', 0.3) };
    g.p.y += (to.arc ?? Math.min(0.08, far * 0.14)) * Math.sin(PI * u) ** 2; return g;
  }
  foot(key, t) { const q = this.tracks[key], k = key.at(-1), m = k === 'L' ? 1 : -1, s = this.s, home = { p: [0.1 * m * s, 0.085 * s, -0.02], r: [0, 0.12 * m, 0], toe: 0, knee: [0.12 * m, 0, 1] }; if (!q.length) return home; const [a, b, u, to] = between(q, t), L = (k) => (a[k] ?? home[k]).map((v, i) => mix(v, (b[k] ?? home[k])[i], u)), p = L('p'); if (a !== b) p[1] += (to.arc ?? 0.5 * Math.min(0.1, Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) * 0.3)) * Math.sin(PI * u) ** 2; return { p, r: L('r'), toe: mix(a.toe ?? 0, b.toe ?? 0, u), knee: L('knee') }; }
  /** Put them where they are at a moment of the film. */
  update(t) {
    const h = this.h, T = (this.T = this.clock(t)), P = {};
    if (this.lying) { this.add = {}; Object.assign(P, { mood: [0, 0, 0, 0], mouth: [0], lids: [1], breath: [0] }); for (const f of this.layers) f(T, P, this, t); h.bones.forEach((b, i) => { b.quaternion.copy(this.still[i]); const a = this.add[h.names[i]]; if (a) b.quaternion.multiply(E(...a)); }); h.group.quaternion.copy(this.q); h.group.position.copy(h.J[0]).negate().applyQuaternion(this.q).add(this.pos); h.group.position.y += h.hipsY; this.face(P, T, P.breath[0]); h.group.updateMatrixWorld(true); this.after(); return; }
    for (const k in LISTS) P[k] = this.tracks[k](T - (this.lag[k] ?? 0)); for (const k of ['handL', 'handR']) P[k] = this.hand(k, T - (this.lag[k] ?? 0)); for (const k of ['footL', 'footR']) P[k] = this.foot(k, T); { const q = this.tracks.gaze; if (q.length) { const [a, b, u] = between(q, T - (this.lag.gaze ?? 0)), at = (g) => (typeof g === 'function' ? g().clone() : V(...g)); P.gaze = at(a).lerp(at(b), u); } }
    for (const f of this.layers) f(T, P, this, t); this.solve(P, T); this.face(P, T, 0.35 + 0.35 * Math.sin(T * 1.6 * P.breath[0] + this.seed)); h.group.updateMatrixWorld(true); this.after();
  }
  solve(P, T) {
    const { h, m, s, G } = this, J = h.J, id = h.id, R = {}, A = { pelvis: this.own(P.hips) }, B = P.breath[0], br = Math.sin(T * 1.6 * B + this.seed), rel = (n, par) => J[id[n]].clone().sub(J[id[par]]), put = (n, par, q) => { R[n] = q; A[n] = A[par].clone().add(rel(n, par).applyQuaternion(R[par])); };
    const trunk = (bend) => { // bend: extra, shared between the hips and the back, for arms that stay straight
      const [x, y, z] = P.spine, c = P.chest; R.pelvis = G.clone().multiply(E(P.tilt[0] + bend * 0.62, P.tilt[1], P.tilt[2])); put('spine_01', 'pelvis', R.pelvis.clone().multiply(E(x * 0.3 + bend * 0.16, y * 0.3, z * 0.35))); put('spine_02', 'spine_01', R.spine_01.clone().multiply(E(x * 0.34 + bend * 0.14, y * 0.34, z * 0.35))); put('spine_03', 'spine_02', R.spine_02.clone().multiply(E(x * 0.36 + bend * 0.08 + c[0] - 0.012 * br * B ** 0.6, y * 0.36 + c[1], z * 0.3 + c[2]))); put('neck_01', 'spine_03', R.spine_03);
      for (const [k, l, q] of SIDES) { const [up, fw] = P['sh' + k]; put('clavicle_' + l, 'spine_03', R.spine_03.clone().multiply(E(0, -q * fw, q * (up + 0.012 * br * B ** 0.5)))); put('upperarm_' + l, 'clavicle_' + l, R['clavicle_' + l]); } };
    const palm = (g) => { const f = g.f.clone().normalize(), n = g.n.clone().addScaledVector(f, -g.n.dot(f)).normalize(); return { f, n, w: g.p.clone().addScaledVector(f, -0.078 * s).addScaledVector(n, -0.022 * s) }; };
    trunk(0); if (P.straight[0] > 0.001) { // lean from the hips until both arms are straight: what moves the chest is the body's weight, never the elbows
      const w = SIDES.map(([k, l]) => [palm(P['hand' + k]).w, 'upperarm_' + l, (m.up[k] + m.low[k]) * 0.9965]), over = (b) => { trunk(b); return Math.max(...w.map(([p, n, r]) => p.distanceTo(A[n]) - r)); }; let a = -0.5, b = 1.3; for (let i = 0; i < 16; i++) { const c = (a + b) / 2; if (over(c) > 0) a = c; else b = c; } this.lean = ((a + b) / 2) * P.straight[0]; trunk(this.lean);
      for (const [i, [k, l, q]] of SIDES.entries()) { const [up, fw] = P['sh' + k], far = (e) => { put('clavicle_' + l, 'spine_03', R.spine_03.clone().multiply(E(0, -q * fw, q * e))); put('upperarm_' + l, 'clavicle_' + l, R['clavicle_' + l]); return w[i][0].distanceTo(A['upperarm_' + l]) - w[i][2]; }; let c = up, d = up + 0.5; if (far(c) < 0) { for (let j = 0; j < 14; j++) { const e = (c + d) / 2; if (far(e) < 0) c = e; else d = e; } far(c); } } } // one hand lies on the other, so that shoulder sits a little higher
    // Legs: a foot stays where it was put, whatever the hips do
    for (const [k, l] of SIDES) { const g = P['foot' + k], hip = A.pelvis.clone().add(m.hip[k].clone().applyQuaternion(R.pelvis)), v = this.own(g.p).sub(hip), D = clamp(v.length(), 0.2 * s, (m.thigh + m.shin) * 0.999), u = v.normalize(), pole = this.way(g.knee); pole.addScaledVector(u, -pole.dot(u)).normalize(); const x = (m.thigh ** 2 - m.shin ** 2 + D * D) / (2 * D), knee = u.clone().multiplyScalar(x).addScaledVector(pole, Math.sqrt(Math.max(0, m.thigh ** 2 - x * x))), ax = pole.clone().cross(u), down = UP.clone().negate();
      R['thigh_' + l] = turned(down, X, knee, ax); R['calf_' + l] = turned(down, X, u.clone().multiplyScalar(D).sub(knee), ax); R['foot_' + l] = G.clone().multiply(E(0, g.r[1], g.r[2])).multiply(E(g.r[0], 0, 0)); R['ball_' + l] = R['foot_' + l].clone().multiply(E(-g.toe, 0, 0)); }
    // Head: part of the way by the neck, part by the head, and the eyes go the rest
    let hx = P.head[0], hy = P.head[1], hz = P.head[2], gx = 0, gy = 0; if (P.gaze && P.look[0] > 0) { const eye = A.neck_01.clone().add(rel('head', 'neck_01').applyQuaternion(R.spine_03)).add(V(0, 0.06 * s, 0.03).applyQuaternion(R.spine_03)), v = P.gaze.clone().sub(eye).applyQuaternion(R.spine_03.clone().invert()), yw = Math.atan2(v.x, v.z), pt = Math.atan2(-v.y, Math.hypot(v.x, v.z)), k = P.look[0], a = clamp(pt * 0.84, -0.75, 0.8) * k, b = clamp(yw * 0.84, -1.15, 1.15) * k; hx += a; hy += b; gx = clamp(yw - hy, -0.5, 0.5); gy = clamp(pt - hx, -0.4, 0.4); }
    this.eyes = [gx, gy]; R.neck_01 = R.spine_03.clone().multiply(E(hx * 0.42, hy * 0.42, hz * 0.4)); put('head', 'neck_01', R.neck_01.clone()); R.head = R.neck_01.clone().multiply(E(hx * 0.58, hy * 0.58, hz * 0.6));
    for (const [k, l, q] of SIDES) { const g = P['hand' + k] ?? { p: this.own([0.24 * q * s, 0.78 * s, 0.05]), n: this.way([-q, 0, 0]), f: this.way([0, -1, 0.1]), pole: this.way([0.3 * q, 0, -1]), curl: [0.4, 0.45, 0.5, 0.55], spread: 0, bend: 1.45, thumb: 0.3 }, { up: U, low: L } = { up: m.up[k], low: m.low[k] }, { a0, n0 } = m[k], h0 = X.clone().negate(), { f, n, w } = palm(g); let S = A['upperarm_' + l];
      if (P.straight[0] < 0.999) { const v = w.clone().sub(S).applyQuaternion(R.spine_03.clone().invert()), c = 1 - P.straight[0], r = U + L, e = clamp((v.y / r + 0.05) * 0.55, 0, 0.45) * c, fw = clamp((v.length() / r - 0.72) * 0.9, 0, 0.34) * clamp(v.z / (r * 0.3)) * c; put('upperarm_' + l, 'clavicle_' + l, R['clavicle_' + l].multiply(E(0, -q * fw, q * e))); S = A['upperarm_' + l]; } // the shoulder goes with the arm
      const to = w.clone().sub(S), reach = (U + L) * 0.9985, D = clamp(to.length(), Math.abs(U - L) + 0.03, reach), u = to.clone().normalize(), pole = g.pole.clone(); (this.short ??= {})[k] = Math.max(0, to.length() - reach); pole.addScaledVector(u, -pole.dot(u)).normalize(); const x = (U * U - L * L + D * D) / (2 * D), d1 = u.clone().multiplyScalar(x).addScaledVector(pole, Math.sqrt(Math.max(0, U * U - x * x))), d2 = u.clone().multiplyScalar(D).sub(d1).normalize(), ax = pole.clone().cross(u);
      const F = f.clone(), turn = F.angleTo(d2); if (turn > g.bend) F.lerp(d2, 1 - g.bend / turn).normalize(); R['upperarm_' + l] = turned(a0, h0, d1, ax); const bare = turned(a0, h0, d2, ax), H = turned(a0, n0, F, n), r = bare.clone().invert().multiply(H), tw = 2 * Math.atan2(r.x * a0.x + r.y * a0.y + r.z * a0.z, r.w); R['lowerarm_' + l] = bare.multiply(new THREE.Quaternion().setFromAxisAngle(a0, clamp(wrap(tw) * 0.6, -1.5, 1.5))); R['hand_' + l] = H;
      ['index', 'middle', 'ring', 'pinky'].forEach((fn, i) => { const sp = new THREE.Quaternion().setFromAxisAngle(n0, q * g.spread * (1.5 - i) * 0.5), c = g.curl[i]; for (const j of [1, 2, 3]) R[`${fn}_0${j}_${l}`] = (j === 1 ? H.clone().multiply(sp) : R[`${fn}_0${j - 1}_${l}`].clone()).multiply(E(0, 0, -q * c * [0.8, 1.05, 0.7][j - 1])); }); for (const j of [1, 2, 3]) R[`thumb_0${j}_${l}`] = (j === 1 ? H : R[`thumb_0${j - 1}_${l}`]).clone().multiply(E(0, j === 1 ? -0.12 * q : 0, -q * g.thumb * 0.35)); }
    const W = (i) => R[h.names[i]] ?? (h.par[i] >= 0 ? R[h.names[h.par[i]]] : R.pelvis), inv = new THREE.Quaternion(); h.group.quaternion.copy(G); h.group.position.copy(J[0]).negate().applyQuaternion(G).add(A.pelvis); h.bones.forEach((b, i) => { const p = h.par[i]; if (p < 0) inv.copy(G).invert(); else inv.copy(W(p)).multiply(h.fix[p]).invert(); b.quaternion.copy(inv).multiply(W(i)).multiply(h.fix[i]); }); this.at = A; this.turns = R;
  }
  /** Breath, eyes, mouth and brows. Blinks come at uneven times, but the same ones every showing. */
  face(P, T, breath) {
    const h = this.h, u = h.u, n = Math.floor(T / 3.4), b = T - (n + 0.15 + 0.7 * chance(n + this.seed * 7)) * 3.4, blink = b > 0 && b < 0.2 ? Math.sin((PI * b) / 0.2) ** 0.7 : 0, sac = Math.floor(T * 1.1 + chance(this.seed)), awake = P.lids[0] < 0.5 ? 1 : 0, [gx, gy] = this.eyes ?? [0, 0];
    h.time = u.uTime.value = T; u.uBreath.value = breath; u.uPress.value = this.press / 1.25; u.uShut.value = Math.max(P.lids[0], blink * awake) * 1.04; u.uMood.value.set(...P.mood); u.uMouth.value = P.mouth[0]; u.uGaze.value.set(awake * (gx * 0.12 + 0.012 * (chance(sac + this.seed) - 0.5)), awake * (-gy * 0.12 + 0.008 * (chance(sac + 31 + this.seed) - 0.5)));
  }
  after() { const h = this.h; h.setTier(this.near); h.teeth.visible = h.u.uMouth.value > 0.015 && this.near < 2; h.patches(); }
  dispose() { this.h.dispose(); }
}
const MARKS = { sternum: [0, 1.19, 0.15], face: [0, 1.5, 0.15], eyes: [0, 1.547, 0.15], mouth: [0, 1.484, 0.16], forehead: [0, 1.6, 0.147], chin: [0, 1.437, 0.143] };

/* ---------- poses and movements that fit any body ---------- */
/** On both knees. sit: how far back towards the heels (0 upright, 1.1 on them). wide: between the knees. */
export const kneel = ({ sit = 0.2, wide = 0.3, z = 0.1, lean = 0.25 } = {}) => (m) => { const s = m.s, kz = z * s, ky = 0.062 * s, foot = (q) => ({ p: [(wide / 2 - 0.03) * q * s, 0.135 * s, kz - m.shin * 0.985], r: [1.25, 0.05 * q, 0], toe: 1.0, knee: [0.16 * q, 0, 1] }); return { hips: [0, ky + m.thigh * Math.cos(sit) - m.hip.L.y, kz - m.thigh * Math.sin(sit)], tilt: [lean * 0.55, 0, 0], spine: [lean * 0.45, 0, 0], footL: foot(1), footR: foot(-1) }; };
/** One push and its release, from 0 to 1 and back: as long going down as coming up, and the chest all the way up before the next. */
export const pushAt = (x) => { x -= Math.floor(x); return x < 0.44 ? ease(x / 0.44) : x < 0.48 ? 1 : ease((0.94 - x) / 0.46); };
/** Chest compressions: the number of the push and how deep the chest is, in metres. rate: a minute. Between 5 and 6 cm deep, never quite the same twice. */
export const compressions = ({ rate = 110, from = 0, to = Infinity, depth = 0.055 } = {}) => (T) => { const x = ((T - from) * rate) / 60, n = Math.floor(x); return T < from || T >= to ? { n: -1, x: 0, depth: 0 } : { n, x: x - n, depth: depth * (1 + 0.05 * (chance(n) * 2 - 1)) * pushAt(x) }; };
/** The one being pushed on: the chest gives, the belly rises a little, and it runs out to the shoulders and head a moment later. */
export const pushedOn = (push) => (T, P, a) => { a.press = push(T).depth; const k = push(T - 0.045).depth / 0.055, j = push(T - 0.08).depth / 0.055; P.breath[0] += 0.3 * k; Object.assign(a.add, { spine_02: [0.006 * k, 0, 0], neck_01: [-0.018 * k, 0, 0.004 * k], head: [0.03 * j, 0.012 * j, 0], clavicle_l: [0, 0, 0.02 * k], clavicle_r: [0, 0, -0.02 * k] }); };
/** The one pushing. on: the place on the chest. Hands stay on it all the way up, arms straight, shoulders over them, and the lean from the hips does the work. top: the upper hand. */
export function pushing(push, on, { top = 'R', hold = () => 1, knees = {} } = {}) {
  const up = top === 'R' ? 'R' : 'L', low = up === 'R' ? 'L' : 'R', sign = (k) => (k === 'L' ? 1 : -1);
  return (T, P, a) => { const w = hold(T); if (w <= 0) return; const s = a.s, c = push(T), deep = c.depth / 0.055, late = push(T - 0.05).depth / 0.055, soft = push(T - 0.09).depth / 0.055, at = on(), ahead = a.way([0, 0, 1]), g = (k, high) => { const q = sign(k), f = a.way([-q * (high ? 0.3 : 0.2), (high ? 0 : 0.06) + (high ? 0.16 : 0.2) * deep, 1]).normalize(); return { p: at.clone().addScaledVector(f, 0.036 * s).add(V(0, high ? 0.062 * s : 0.03 * s, 0)).addScaledVector(ahead, high ? -0.008 : 0), n: V(0, -1, 0), f, pole: a.way([q, 0.1, -0.25]), curl: high ? [0.36, 0.5, 0.58, 0.64].map((x) => x - 0.22 * deep) : [-0.06, -0.05, -0.05, -0.04].map((x) => x - 0.2 * deep), spread: high ? 0.1 : 0.22, bend: 1.85, thumb: high ? -0.5 : 0 }; };
    P['hand' + low] = blend(P['hand' + low], g(low, false), w); P['hand' + up] = blend(P['hand' + up], g(up, true), w); P.straight = [w];
    if (w >= 1 || a.sit == null) { a.sit ??= settle(a, P, T, at); } const k = kneel({ ...knees, sit: a.sit })(a.m), n = Math.max(0, c.n), sway = 0.006 * drift(a.seed, T * 0.8);
    for (let i = 0; i < 3; i++) { P.hips[i] = mix(P.hips[i], k.hips[i], w); P.tilt[i] = mix(P.tilt[i], k.tilt[i], w); P.spine[i] = mix(P.spine[i], k.spine[i], w); } if (w >= 1) { P.footL = k.footL; P.footR = k.footR; }
    P.hips[0] += sway * w; P.tilt[2] += sway * 0.8 * w; P.hips[1] -= 0.008 * late * w; P.hips[2] += 0.012 * late * w; P.spine[1] += 0.012 * drift(a.seed + 3, n * 0.5) * w;
    for (const k of 'LR') P['sh' + k] = [mix(P['sh' + k][0], 0.16 - 0.03 * late, w), mix(P['sh' + k][1], 0.26, w)]; P.head[0] += (0.035 * soft - 0.01) * w; P.head[2] += 0.02 * drift(a.seed + 8, T * 0.5) * w; P.mouth[0] = Math.max(P.mouth[0], w * (0.05 + 0.06 * late)); };
}
/** Walking a few steps. lands: when they set off, then when each foot lands, the left one first. The arms hang from the shoulders and swing against the legs, wherever the body is by then. The hips rise over the standing foot and turn with the step, and the chest turns the other way. */
export function strolling(lands, { swing = 0.17 } = {}) {
  const n = lands.length - 1, at = curve(lands, lands.map((_, i) => [i * PI])), from = lands[0], to = lands[n];
  return (T, P, a) => {
    const w = ease((T - from + 0.3) / 0.5) * (1 - ease((T - to) / 0.45)); if (w <= 0) return; const s = a.s, x = at(T)[0], go = ease((T - from) / (lands[1] - from)) * (1 - ease((T - lands[n - 1] - 0.1) / (to - lands[n - 1] + 0.1))), legs = -Math.cos(x) * go, over = Math.sin(x) * go, late = -Math.cos(x - 0.35) * go; // legs: 1 with the left foot ahead
    P.hips[0] -= 0.022 * over; P.hips[1] += (0.02 * over * over - 0.008) * go; P.tilt[1] -= 0.07 * legs; P.tilt[2] += 0.025 * over; P.spine[1] += 0.14 * legs; P.spine[2] -= 0.03 * over; P.head[1] -= 0.05 * legs;
    const ahead = 0.47 * Math.sin(P.tilt[0] + P.spine[0] * 0.8); for (const [k, , q] of SIDES) { const u = -q * late, z = swing * (u > 0 ? 1.25 : 0.85) * u; P['hand' + k] = blend(P['hand' + k], { p: a.own([P.hips[0] + 0.235 * q * s, P.hips[1] + (-0.1 + 0.9 * z * z + 0.05 * Math.max(0, z)) * s, P.hips[2] + (ahead + 0.03 + z) * s]), n: a.way([-q, 0, 0.25]), f: a.way([-0.06 * q, -1, 0.2 + 1.3 * z]), pole: a.way([0.3 * q, 0, -1]), curl: [0.34, 0.42, 0.5, 0.56], spread: 0.04, bend: 1.45, thumb: 0.35 }, w); } };
}
/** How far back to sit so that the shoulders come right over the hands. Found once for each body, by trying. */
function settle(a, P, T, at) { let lo = -0.25, hi = 1; for (let i = 0; i < 12; i++) { const sit = (lo + hi) / 2, k = kneel({ sit })(a.m); a.solve({ ...P, ...k, straight: [1], shL: [0.15, 0.26], shR: [0.15, 0.26] }, T); const mid = a.at.upperarm_l.clone().add(a.at.upperarm_r).multiplyScalar(0.5).sub(at); if (mid.dot(a.way([0, 0, 1])) > 0.02) lo = sit; else hi = sit; } return (lo + hi) / 2; }
const blend = (a, b, w) => (!a || w >= 1 ? b : { ...b, p: a.p.clone().lerp(b.p, w), n: a.n.clone().lerp(b.n, w), f: a.f.clone().lerp(b.f, w), pole: a.pole.clone().lerp(b.pole, w), curl: a.curl.map((x, i) => mix(x, b.curl[i], w)), spread: mix(a.spread, b.spread, w), thumb: mix(a.thumb, b.thumb, w), bend: mix(a.bend, b.bend, w) });

/* ---------- playing it ---------- */
const CSS = `.opening{position:fixed;inset:0;z-index:90;overflow:hidden;touch-action:none;cursor:default}.opening .veil{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none}.opening.gone{pointer-events:none}.opening.gone .veil{transition:opacity .6s;opacity:0!important}
.opening .last{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;will-change:opacity,transform}.opening .reel{position:absolute;inset:0;background:#000;will-change:opacity,transform}.opening .reel video{position:absolute;left:50%;top:50%;width:max(min(100vw,220vh),min(160vw,110vh));aspect-ratio:1920/872;transform:translate(-50%,-50%)}.opening .bar{position:absolute;left:0;right:0;height:13vh;background:#000;pointer-events:none;will-change:transform}.opening .bar.top{top:0;transform:translateY(calc(var(--bar,0px) - 100%))}.opening .bar.low{bottom:0;transform:translateY(calc(100% - var(--bar,0px)))}
.opening p{position:absolute;left:50%;bottom:max(3.2vh,env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:min(90vw,58em);margin:0;text-align:center;text-wrap:balance;color:#fff;font:500 clamp(17px,1.5vw + 9px,26px)/1.4 inherit;font-family:inherit;text-shadow:0 1px 3px #000c,0 0 18px #0009}
.opening button{position:absolute;right:max(20px,env(safe-area-inset-right));top:max(10px,calc(var(--bar,0px)/2 - 22px),env(safe-area-inset-top));min-height:44px;padding:10px 20px;border:1px solid #fff6;border-radius:999px;background:#0008;color:#fff;font:600 16px/1.2 inherit;font-family:inherit;cursor:pointer}.opening button:focus-visible{outline:3px solid #fff;outline-offset:3px}`;
/** view: from render.js. home: { scene, camera, world() } of the game, which are only ever looked at, and menu, the page's own menu, kept out of sight until the end. mount: where the skip button goes. calm: no swaying. done(how): called once, 'end', 'skip' or 'error', after everything has been put away. */
export function createOpening({ view, home, mount = globalThis.document?.body, calm = false, paced = true, done = () => {} }) {
  const cam = new THREE.PerspectiveCamera(45, 1, 0.04, 400), at = { p: V(), q: new THREE.Quaternion(), fov: 45 }, menu = { p: V(), q: new THREE.Quaternion() }; const canvas = view.renderer?.domElement; let glass = null, home_ = 0, film = null, t = 0, was = null, ui = null, leaving = null, drawn = null, keep = null, old = null;
  const clear = () => { old?.forEach((e) => e.remove()); old = null; }, dim = (o) => { const m = home.menu; if (!m) return; m.inert = o < 1; m.style.opacity = o < 1 ? o.toFixed(3) : ''; m.style.visibility = o > 0 ? '' : 'hidden'; }; // the menu underneath
  const key = (e) => { if (!film) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && e.type === 'keydown') skip(); } else { e.stopImmediatePropagation(); if (!/^(Tab|Enter| |Shift)$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) e.preventDefault(); } }; // no key reaches the menu underneath
  const close = (how) => { glass?.dispose(); glass = null; if (canvas?.style) canvas.style.filter = ''; const f = film, u = ui; film = ui = leaving = null; globalThis.removeEventListener?.('keydown', key, true); globalThis.removeEventListener?.('keyup', key, true); dim(1); if (u && how === 'skip') { old = [u.box, u.style]; u.skipper.remove(); u.cap.remove(); u.veil.style.opacity = '1'; void u.box.offsetWidth; u.box.className = 'opening gone'; setTimeout(clear, 700); } else if (u) { u.box.remove(); u.style.remove(); } try { keep?.focus?.({ preventScroll: true }); } catch {} keep = null; const gone = new Set(); f?.reel?.dispose(); for (const s of f?.shots ?? []) if (!gone.has(s.dispose)) { gone.add(s.dispose); try { s.dispose?.(); } catch (e) { console.error(e); } } f?.dispose?.(); done(how); };
  function open() { clear(); const d = mount.ownerDocument ?? document, make = (n, c) => { const e = d.createElement(n); if (c) e.className = c; return e; }, style = make('style'), box = make('div', 'opening'), veil = make('div', 'veil'), bars = [make('div', 'bar top'), make('div', 'bar low')], last = make('canvas', 'last'), cap = make('p'), skipper = make('button'); style.textContent = CSS; cap.setAttribute('aria-live', 'polite'); skipper.type = 'button'; skipper.textContent = 'Skip'; skipper.addEventListener('click', (e) => { e.stopPropagation(); skip(); }); box.append(...(film.reel ? [film.reel.box] : []), last, veil, ...bars, cap, skipper); mount.append(style, box); ui = { box, style, veil, cap, skipper, last, text: null }; keep = d.activeElement; }
  /** Leave now: a short dip to black, then the menu. A second time leaves at once. */
  /** If the computer can't keep up, the lens goes first, then the picture gets simpler, the way the game does it by itself. d: real seconds since the last frame. */
  let slow = 0; function pace(d) { if (!paced || d > 1 || t < (film.reel?.end ?? 0) + 1) return; slow = Math.max(0, slow + (d > 0.034 ? d : -d * 1.5)); if (glass && slow > 1.2) { glass.dispose(); glass = null; slow = 0; return; } if (view.pace?.(d) === 'low') { glass?.dispose(); glass = null; } }
  function skip() { if (!film) return; if (leaving) return close('skip'); leaving = { s: 0 }; }
  const say = (x) => { if (!ui || ui.text === x) return; ui.text = x; ui.cap.textContent = x; if (x) ui.cap.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' }); };
  /** The colour over a change of place, and how much of it. */
  const cover = () => { let v = 0, color = '#000'; for (const c of film.cuts ?? []) { if (c.melt) continue; const a = c.before ?? 0.14, b = c.after ?? 0.2, k = t < c.t ? ease((t - c.t + a) / a) : ease(1 - (t - c.t) / b); if (k > v) { v = k; color = c.color ?? '#000'; } } const k = level(film.black); return k >= v ? [k, '#000'] : [v, color]; }, shade = (v, color) => { ui.veil.style.opacity = v.toFixed(3); if (ui.color !== color) ui.veil.style.background = ui.color = color; };
  /** The last picture of one place, kept for a moment and melted into the next. */
  const keepLast = () => { const c = film.cuts?.find((q) => q.melt && t < q.t && t > q.t - 0.11); if (!c || !canvas || !ui?.last.getContext) return; const k = Math.min(1, 1280 / canvas.width), w = Math.round(canvas.width * k), h = Math.round(canvas.height * k), l = ui.last; if (l.width !== w || l.height !== h) { l.width = w; l.height = h; } l.getContext('2d').drawImage(canvas, 0, 0, w, h); l.of = c; };
  const melt = () => { const l = ui?.last, c = l?.of; if (!l?.style) return; const u = c ? (t - c.t) / c.melt : 2; if (u < 0 || u >= 1) { if (l.on) { l.style.opacity = '0'; l.on = false; } return; } l.on = true; l.style.opacity = (1 - ease(u)).toFixed(3); l.style.transform = `scale(${(1 + (c.zoom ?? 0.12) * u).toFixed(4)})`; };
  /** The video's last picture melts into what comes after it. */
  const fade = (reel) => { const c = film.cuts?.find((q) => q.t === reel.end), u = (t - reel.end) / (c?.melt ?? 0.5); reel.stop(); if (u >= 1) return reel.box.remove(); reel.box.style.opacity = (1 - ease(u)).toFixed(3); reel.box.style.transform = `scale(${(1 + (c?.zoom ?? 0) * u).toFixed(4)})`; };
  /** Black bars above and below, as in a cinema. They open as the menu comes in. */
  const barred = () => { const W = innerWidth, H = innerHeight, m = film.menu ?? film.length - 1.5; return film.cuts ? clamp((H - W / 2.2) / 2, 0, H * 0.12) * (1 - ease((t - m + 0.6) / 1.6)) : 0; }, wide = () => ui.box.style?.setProperty?.('--bar', barred().toFixed(1) + 'px');
  function pose(ms) {
    const shot = film.shots.find((s) => t >= s.from && t < s.to) ?? film.shots.at(-1), W = innerWidth / innerHeight; if (drawn !== shot) { drawn?.leave?.(); shot.enter?.(); drawn = shot; } shot.update?.(t); (shot.path ?? (() => at))(t, at); const k = lens(W) / 62, open = innerHeight / (innerHeight - 2 * barred()); let fov = (2 * Math.atan(Math.tan((at.fov * k * PI) / 360) * open) * 180) / PI; // what was framed still fits between the bars
    home_ = 0; if (film.handover) { const [a, b] = film.handover, w = (home_ = ease((t - a) / (b - a))); if (w > 0) { menuView(ms, menu); at.p.lerp(menu.p, w); at.q.slerp(menu.q, w); fov = mix(fov, home.camera.fov, w); } } // the menu's camera keeps moving, so this meets it where it is, at its own speed
    cam.position.copy(at.p); cam.quaternion.copy(at.q); cam.fov = fov; cam.aspect = W; cam.near = shot.near ?? home.camera.near; cam.far = shot.far ?? home.camera.far; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); shot.place?.(cam); return shot;
  }
  const show = (ms, d = 0) => { const s = pose(ms), set = s.set ?? { scene: home.scene, world: home.world() }; if (s.tick) s.tick(t, cam.position, ms, d); else set.world?.tick?.(t, 0, null, cam.position); const sat = s.grade?.(t, set.world); view.draw(set.scene, cam, set.world); if (glass) { if (glass.for !== s) { glass.for = s; glass.cut(); } const o = typeof s.open === 'function' ? s.open(t) : s.open ?? 0.014; glass.draw(set.scene, cam, { focus: s.focus?.(t) ?? at.focus ?? 3, open: o * (1 - home_), t, grain: film.grain, moved: d > 0 ? Math.min(1, 0.021 / d) : 0 }); } else if (canvas) canvas.style.filter = sat != null && sat < 0.98 ? `saturate(${sat.toFixed(2)})` : ''; };
  const level = (list = []) => { if (!list.length) return 0; let i = list.length - 1; while (i > 0 && list[i][0] > t) i--; const a = list[i], b = list[i + 1]; return b && t > a[0] ? mix(a[1], b[1], ease((t - a[0]) / (b[0] - a[0]))) : a[1]; };
  return {
    camera: cam, get playing() { return !!film; }, get time() { return t; }, skip,
    play(f) { slow = 0; if (film) close('skip'); film = f; glass ??= view.renderer?.copyFramebufferToTexture ? createLens(view.renderer, view.name) : null; t = 0; was = drawn = leaving = null; if (calm) f.calm?.(); open(); f.reel?.sync(0); dim(0); globalThis.addEventListener?.('keydown', key, true); globalThis.addEventListener?.('keyup', key, true); },
    /** Draw this frame. ms: the game's clock. Answers false once it's over, and then the game draws as usual. Anything that goes wrong ends it, so nobody is ever kept from the menu. */
    frame(ms) {
      if (!film) return false; const gap = was == null ? 0 : (ms - was) / 1000, d = clamp(gap, 0, 0.1); was = ms; pace(gap);
      try {
        if (leaving) { leaving.s += d; { const [v, c] = cover(), k = ease(leaving.s / 0.3); shade(Math.max(v, k), k > v ? '#000' : c); } film.fade?.(1 - leaving.s / 0.3); say(''); if (leaving.s >= 0.3) { close('skip'); return false; } }
        else { t = film.now ? film.now() : t + d; if (t >= film.length) { close('end'); return false; } shade(...cover()); wide(); { const c = film.captions?.find(([a, b]) => t >= a && t < b); say(c?.[2] ?? ''); } const m = film.menu ?? film.length - 1.5; dim(Math.min(0.999, ease((t - m) / (film.length - m)))); }
        const reel = film.reel; if (reel && t < reel.end) { reel.sync(t); if (!leaving) return true; } else { show(ms, d); keepLast(); melt(); if (reel?.box.isConnected) fade(reel); } // the video covers everything until its end, so nothing is drawn under it
        return true;
      } catch (e) { console.error(e); close('error'); return false; }
    },
    /** Draw every place before it's needed, so nothing has to be prepared while it plays: with everything in it, whether or not the camera sees it, and at its start and its end too, as lights come and go. rest(): a pause between places, so the page doesn't seize up. */
    async warm(f, rest = () => {}) {
      glass ??= view.renderer?.copyFramebufferToTexture ? createLens(view.renderer, view.name) : null;
      for (const s of f.shots) { const all = []; (s.set?.scene ?? home.scene)?.traverse?.((o) => { if (o.frustumCulled) { o.frustumCulled = false; all.push(o); } }); film = f; try { for (const k of [0.5, 0.01, 0.99]) { t = mix(s.from, s.to, k); show(0); } } finally { film = null; for (const o of all) o.frustumCulled = true; } s.leave?.(); drawn = null; if ((await rest()) === false) return; }
      for (const s of f.shots) s.prime?.(); t = 0; drawn = null;
    },
    /** One moment by itself, for the test page. */
    seek(x, ms = 0) { t = clamp(x, 0, film.length - 1e-6); show(ms); },
  };
}
