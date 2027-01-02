// Realistic people: MakeHuman's CC0 body, shaped, dressed and posed at run time.
// Every vertex also carries its place on one shared "chart" body (aRest). Regions, wounds, bandages and exposure
// are all worked out on that chart, so they land correctly on any size or shape of person.
import * as THREE from 'three';
import { manifest, getBin, getTex, lightTri } from './assets.js';

import { PALLOR, SWEAT } from './pallor.js';
import { BEARDS, CUTS, GLSL_BEARD, bearded, grow, growBeard, thick } from './cuts.js';
import { Headwear, HEADWEAR, HIDES_HAIR, nextStep, visorMaterial } from './headwear.js';
import { hook, ring, swell } from './smallthings.js';
import { necklace } from './jewellery.js';
import { girdle, posed } from './girdle.js';
import { Motion } from './motion.js';
import { PatientLife } from './patientlife.js';
import { carry } from './pregnant.js';
import { reshape, LOST_LOOK, PARTLY } from './limbs.js';
import { LOOK, HELP, MATTED, EYE_LOOK, markNumber } from './marks.js';
import { PAD_SPOTS } from './chest.js';
import { isMinor, mayShow, fullyDressed, allowed, drawnSkin, childGarment, growth, headShare } from './minors.js';
import { REGIONS, R, regionOf, SH, EL, WR, D1, D2, DE, dot3 } from './chart.js';
export { REGIONS, R, regionOf };
/** Where the picture is taken from, kept up to date by the world, so people further off can be drawn more simply. */
export const EYE = new THREE.Vector3(0, 1.6, 0);
/** Layer for the light bodies that only shadows see. Both the sun's shadow camera and every ordinary light leave it alone. */
export const SHADE = 2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const flip = { L: 1, R: -1 };
const f = (n) => (Number.isInteger(n) ? n + '.0' : String(n)), g3 = (a) => `vec3(${a.map(f).join(',')})`;
const GLSL_REGION = `
int regionOf(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz); int s = p.x > 0.0 ? 0 : 1;
  if (q.y > 0.9 && q.x > (q.y > 1.25 ? 0.145 : 0.15 + (1.25 - q.y) * 0.55))
    return (dot(q - ${g3(WR)}, ${g3(D2)}) > 0.0 ? 13 : dot(q - ${g3(EL)}, ${g3(DE)}) > 0.0 ? 11 : dot(q - ${g3(SH)}, ${g3(D1)}) > 0.06 ? 9 : 7) + s;
  if (q.y > 1.47 - 0.55 * max(0.0, q.z - 0.04)) return q.z > 0.065 && q.y < 1.625 ? 1 : 0;
  if (q.y > 1.37 && q.x < 0.075) return 2;
  if (q.y > 0.95) { float d = q.y - 1.1; if (q.z < 0.026 - (d < 0.0 ? 1.85 : 1.05) * d * d) return 6; return q.y > 1.12 ? 3 : 4; }
  if (q.y > 0.79 + 0.5 * q.x) return q.y > 0.93 ? 4 : 5;
  return (q.y > 0.51 ? 15 : q.y > 0.38 ? 17 : q.y > 0.085 ? 19 : 21) + s;
}
int wornAt(vec3 p) { int r = regionOf(p); return r < 3 ? 3 : r == 13 || r == 14 ? r - 2 : r; } // collars go with the shirt front, cuffs with the forearm`;

/* ---------- skeleton names ---------- */
const OLD = { pelvis: 'hips', spine_01: 'spine', spine_02: 'spine', spine_03: 'chest', neck_01: 'neck', head: 'head' };
for (const [s, k] of [['l', 'L'], ['r', 'R']]) {
  Object.assign(OLD, { ['upperarm_' + s]: 'upperArm' + k, ['lowerarm_' + s]: 'forearm' + k, ['hand_' + s]: 'hand' + k, ['thigh_' + s]: 'thigh' + k, ['calf_' + s]: 'shin' + k, ['foot_' + s]: 'foot' + k, ['ball_' + s]: 'toes' + k });
  for (const n of ['index', 'middle', 'ring', 'pinky']) for (const i of [1, 2, 3]) OLD[`${n}_0${i}_${s}`] = 'fingers' + k;
}
const NEW = {}; for (const [n, o] of Object.entries(OLD)) NEW[o] ??= n;
NEW.chest = 'spine_03';

/* ---------- shape ---------- */
const lerp = (a, b, t) => a + (b - a) * t;
const calmAt = (y) => { const t = Math.max(0, Math.min(1, (y - 1.518) / 0.018)); return 0.78 * t * t * (3 - 2 * t); };
/** Morph the 19 158 reference points (metres) for one person. */
let SOFT;
/** The cheek meets the temple in a fold, deep in young children and faint in everyone else. Under an open sky it looked like a graze or a bruise, so it is smoothed. k: how much, 0 to 1. */
function softFace(P, k) {
  const { C } = chart(), B = getBin('base'); if (!SOFT) { const near = new Map(), want = (v) => { const a = Math.abs(C[v * 3]), y = C[v * 3 + 1], z = C[v * 3 + 2]; if (v >= 13380 || z < 0.03) return 0; const cheek = Math.exp(-(((a - 0.060) / 0.017) ** 2) - ((y - 1.527) / 0.017) ** 2); return Math.min(1, 1.3 * cheek); };
    for (let t = 0; t < B.tri.length; t += 3) for (let j = 0; j < 3; j++) { const a = B.rv[B.tri[t + j]], b = B.rv[B.tri[t + ((j + 1) % 3)]]; for (const [u, v] of [[a, b], [b, a]]) if (want(u) > 0.02) { if (!near.has(u)) near.set(u, new Set()); near.get(u).add(v); } } SOFT = [...near].map(([v, n]) => [v, [...n], want(v)]); }
  for (let q = 0; q < 90; q++) { const to = SOFT.map(([v, n]) => [0, 1, 2].map((j) => n.reduce((t, i) => t + P[i * 3 + j], 0) / n.length)); SOFT.forEach(([v, , w], i) => { for (let j = 0; j < 3; j++) P[v * 3 + j] += 0.6 * w * k * (to[i][j] - P[v * 3 + j]); }); }
}
/** The chest of women, and of anyone under 18, has no nipple shape: it showed through tops and underwear. */
let BUST; function smoothBust(P) {
  if (!BUST) { const { C } = chart(), B = getBin('base'), body = Uint32Array.from(B.tri, (i) => B.rv[i]), near = new Map(); BUST = [1, -1].map((s) => { const all = []; for (let v = 0; v < 13380; v++) { const d = Math.hypot(C[v * 3] * s - 0.081, C[v * 3 + 1] - 1.207); if (C[v * 3 + 2] > 0.07 && d < 0.064) all.push([v, d]); } return { in: all.filter(([, d]) => d < 0.046).map(([v, d]) => { const k = Math.max(0, Math.min(1, (0.046 - d) / 0.012)); return [v, k * k * (3 - 2 * k)]; }), ring: all.filter(([, d]) => d > 0.034).map(([v]) => v) }; });
    const want = new Set(BUST.flatMap((b) => b.in.map(([v]) => v))); for (let t = 0; t < body.length; t += 3) for (let j = 0; j < 3; j++) for (const k of [1, 2]) { const a = body[t + j], b = body[t + ((j + k) % 3)]; if (want.has(a)) { if (!near.has(a)) near.set(a, new Set()); near.get(a).add(b); } } for (const b of BUST) b.near = b.in.map(([v]) => [...near.get(v)]); }
  const N = normals(P, Uint32Array.from(getBin('base').tri, (i) => getBin('base').rv[i])), at = (v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
  for (const b of BUST) { // an even curve through the surface round about takes the place of what was there
    const n = unit([0, 1, 2].map((j) => b.ring.reduce((t, v) => t + N[v * 3 + j], 0))), u = unit([n[2], 0, -n[0]]), w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], c = [0, 1, 2].map((j) => b.ring.reduce((t, v) => t + P[v * 3 + j], 0) / b.ring.length), S = 20;
    const local = (v) => { const d = at(v).map((x, j) => x - c[j]); return [dot(d, u) * S, dot(d, w) * S, dot(d, n)]; }, row = (x, y) => [1, x, y, x * x, x * y, y * y], A = Array.from({ length: 6 }, () => new Float64Array(7));
    for (const v of b.ring) { const [x, y, h] = local(v), r = [...row(x, y), h]; for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) A[i][j] += r[i] * r[j]; } for (let i = 0; i < 6; i++) { A[i][i] += 1e-6; let m = i; for (let k = i + 1; k < 6; k++) if (Math.abs(A[k][i]) > Math.abs(A[m][i])) m = k; [A[i], A[m]] = [A[m], A[i]]; for (let k = 0; k < 6; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j < 7; j++) A[k][j] -= f * A[i][j]; } }
    const q = A.map((r, i) => r[6] / r[i]); for (const [v, k] of b.in) { const [x, y, h] = local(v), to = row(x, y).reduce((t, a, i) => t + a * q[i], 0) - h; for (let j = 0; j < 3; j++) P[v * 3 + j] += n[j] * to * k; }
    for (let t = 0; t < 12; t++) { const to = b.near.map((l) => [0, 1, 2].map((j) => l.reduce((a, v) => a + P[v * 3 + j], 0) / l.length)); b.in.forEach(([v, k], i) => { for (let j = 0; j < 3; j++) P[v * 3 + j] += 0.5 * k * (to[i][j] - P[v * 3 + j]); }); }
  }
}
/** Underwear is pulled smooth over the body, as cloth under tension lies: straight across hollows, and never closer to the skin than it was cut. */
function taut(id, P) {
  return (pos) => { const I = getBin(id), D = draped(id), n = pos.length / 3, tri = Uint32Array.from(I.tri, (i) => I.rv[i]), near = Array.from({ length: n }, () => new Set()), edge = new Map(), rim = new Uint8Array(n), B = bodyNormals(P), N = new Float32Array(n * 3);
    for (let t = 0; t < tri.length; t += 3) for (let j = 0; j < 3; j++) { const a = tri[t + j], b = tri[t + ((j + 1) % 3)], k = a < b ? a * 65536 + b : b * 65536 + a; near[a].add(b); near[b].add(a); edge.set(k, (edge.get(k) ?? 0) + 1); } for (const [k, c] of edge) if (c === 1) rim[Math.floor(k / 65536)] = rim[k % 65536] = 1;
    for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { const v = D.bi[i * 3 + j] * 3, w = D.bb[i * 3 + j]; for (let k = 0; k < 3; k++) N[i * 3 + k] += B[v + k] * w; } const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] /= l; }
    const from = pos.slice(), L = near.map((x, i) => (rim[i] ? [...x].filter((v) => rim[v]) : [...x])); let to = new Float32Array(n * 3); for (let q = 0; q < 45; q++) { for (let i = 0; i < n; i++) { const l = L[i]; for (let j = 0; j < 3; j++) { let t = 0; for (const v of l) t += pos[v * 3 + j]; to[i * 3 + j] = l.length ? pos[i * 3 + j] * 0.4 + (t / l.length) * 0.6 : pos[i * 3 + j]; } let d = 0; for (let j = 0; j < 3; j++) d += (to[i * 3 + j] - from[i * 3 + j]) * N[i * 3 + j]; if (rim[i] || d < 0) for (let j = 0; j < 3; j++) to[i * 3 + j] -= d * N[i * 3 + j]; } pos.set(to); } };
}
function shape(l, sex, age) {
  const B = getBin('base'), T = getBin('targets'), P = Float32Array.from(B.pos);
  const add = (k, w) => { const a = T[k]; if (!a || Math.abs(w) < 1e-3) return; const n = a.length / 4, c = w * 1e-4; for (let i = 0; i < n; i++) { const v = (a[i] & 0xffff) * 3; P[v] += a[n + i] * c; P[v + 1] += a[2 * n + i] * c; P[v + 2] += a[3 * n + i] * c; } };
  const old = Math.max(0, Math.min(1, (age - 28) / 55)), kid = isMinor(age), G = growth(age), F = { female: kid ? 0.35 : +(sex === 'female'), male: kid ? 0.65 : +(sex !== 'female'), young: (1 - old) * G.grown, old, baby: G.baby, child: G.child, universal: 1, ...l.race };
  for (const [k, v] of [['muscle', l.muscle], ['weight', l.weight]]) Object.assign(F, { ['min' + k]: Math.max(0, 1 - 2 * v), ['max' + k]: Math.max(0, 2 * v - 1), ['average' + k]: 1 - Math.abs(2 * v - 1) });
  const build = (h) => { for (const k in T) if (!k.includes('/') && k.endsWith('height') === h) { let w = 1; for (const t of k.split('-')) w *= t.endsWith('height') ? (l.tall > 0 === (t === 'maxheight') ? Math.abs(l.tall) : 0) : F[t] ?? 0; add(k, w); } };
  build(false); build(true);
  for (const [k, w] of l.face) add(k, kid ? w * (0.35 + 0.65 * G.grown) : w);
  { const { C, wince } = chart(); for (let i = 0; i < C.length; i += 3) if (wince[i] || wince[i + 1] || wince[i + 2]) { const k = calmAt(C[i + 1]); for (let j = 0; j < 3; j++) P[i + j] -= k * wince[i + j]; } } // the modelled face scowls: let the brows and lids go. The mouth is left alone, or it goes crooked
  softFace(P, age < 10 ? Math.max(0.8, Math.min(1, (10 - age) / 7)) : 0.8); if (kid) growHead(P, headShare(age)); else if (l.pregnant > 0) carry(P, chart().C, l.pregnant); if (kid || sex !== 'male') smoothBust(P);
  let lo = 9, hi = -9; for (let i = 0; i < 13380; i++) { const y = P[i * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; }
  const s = Math.max(kid ? 0.8 : 0.9, Math.min(kid ? 1.25 : 1.12, l.height / (hi - lo)));
  for (let i = 0; i < P.length; i += 3) { P[i] *= s; P[i + 1] = (P[i + 1] - lo) * s; P[i + 2] *= s; }
  return P;
}
/** Enlarge the head, from the neck up, until it is the right share of the height for this age. */
function growHead(P, share) {
  const B = getBin('base'), at = manifest().base.bones.findIndex((b) => b.name === 'head'), J = manifest().base.bones[at].joint, o = [0, 1, 2].map((j) => J.reduce((a, i) => a + P[i * 3 + j], 0) / J.length), chin = nearest([0, 1.437, 0.143]);
  let lo = 9, hi = -9; for (let i = 1; i < 13380 * 3; i += 3) { if (P[i] < lo) lo = P[i]; if (P[i] > hi) hi = P[i]; }
  const head = hi - P[chin * 3 + 1], rest = P[chin * 3 + 1] - lo, k = Math.max(0.9, Math.min(1.35, (share * rest) / (1 - share) / head)) - 1;
  for (let i = 0; i < P.length / 3; i++) { let w = 0; for (let q = 0; q < 4; q++) if (B.wi[i * 4 + q] === at) w += B.ww[i * 4 + q] / 255; if (w) for (let j = 0; j < 3; j++) P[i * 3 + j] += (P[i * 3 + j] - o[j]) * k * w; }
}
const tallness = (P) => { let lo = 9, hi = -9; for (let i = 1; i < 13380 * 3; i += 3) { if (P[i] < lo) lo = P[i]; if (P[i] > hi) hi = P[i]; } return hi - lo; };
/** How big this face is beside the chart's, from ear to ear and brow to chin. */
const faceSize = (P) => { const C = chart().C, d = (Q, a, b) => Math.hypot(Q[a * 3] - Q[b * 3], Q[a * 3 + 1] - Q[b * 3 + 1], Q[a * 3 + 2] - Q[b * 3 + 2]), e = nearest([0.047, 1.547, 0.13]), f = nearest([0.016, 1.547, 0.14]), m = nearest([0, 1.6, 0.147]), n = nearest([0, 1.437, 0.143]); return (d(P, e, f) / d(C, e, f) + d(P, m, n) / d(C, m, n)) / 2; };
const CALM_MOOD = [0.1, 0.5, 0, 0];
const NEVER = Object.freeze({ get value() { return 0; }, set value(v) {} }); // a switch that can't be turned on
let CH; // the chart itself, and the moving-face offsets
function chart() {
  if (CH) return CH;
  const B = getBin('base'), T = getBin('targets'), C = Float32Array.from(B.pos); let lo = 9;
  for (let i = 0; i < 13380; i++) lo = Math.min(lo, C[i * 3 + 1]);
  for (let i = 1; i < C.length; i += 3) C[i] -= lo;
  const unit = (k) => { const o = new Float32Array(C.length), a = T['unit/' + k], n = a.length / 4; for (let i = 0; i < n; i++) { const v = (a[i] & 0xffff) * 3; for (let j = 0; j < 3; j++) o[v + j] = a[(j + 1) * n + i] * 1e-4; } return o; };
  const reg = new Uint8Array(13380); for (let i = 0; i < 13380; i++) reg[i] = regionOf(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]);
  const blink = unit('blink'), wince = unit('wince'); for (let i = 0; i < C.length; i += 3) { const k = calmAt(C[i + 1]) * Math.exp(-(((Math.abs(C[i]) - 0.031) / 0.026) ** 2) - ((C[i + 1] - 1.5455) / 0.012) ** 2); if (k > 0.01) for (let j = 0; j < 3; j++) blink[i + j] += k * wince[i + j]; } // the lids open wider on a calm face, and still have to meet
  return (CH = { C, reg, blink, jaw: unit('jaw'), wince });
}
const nearCache = new Map();
/** Closest skin vertex to a chart position. */
function nearest(p, only) {
  const key = p.map((v) => v.toFixed(4)).join() + (only ?? ''); if (nearCache.has(key)) return nearCache.get(key);
  const { C, reg } = chart(); let b = 0, d = 9;
  for (let i = 0; i < 13380; i++) { if (only != null && reg[i] !== only) continue; const e = (C[i * 3] - p[0]) ** 2 + (C[i * 3 + 1] - p[1]) ** 2 + (C[i * 3 + 2] - p[2]) ** 2; if (e < d) { d = e; b = i; } }
  nearCache.set(key, b); return b;
}

/* ---------- geometry ---------- */
function normals(pos, tri) {
  const N = new Float32Array(pos.length);
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c]) { N[i] += x; N[i + 1] += y; N[i + 2] += z; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
const pick3 = (src, rv, k = 3) => { const o = new src.constructor(rv.length * k); for (let i = 0; i < rv.length; i++) for (let j = 0; j < k; j++) o[i * k + j] = src[rv[i] * k + j]; return o; };
function pack(o) {
  const g = new THREE.BufferGeometry(), A = (n, a, k, norm) => a && g.setAttribute(n, new THREE.BufferAttribute(a, k, norm));
  A('position', o.pos, 3); A('normal', o.nor, 3); A('uv', o.uv, 2); A('aRest', o.rest, 3); A('skinIndex', o.si, 4); A('skinWeight', o.sw, 4, true);
  A('aCover', o.cover, 3); A('aPart', o.part, 1); A('aHem', o.hem, 1); A('aBlink', o.blink, 3); A('aJaw', o.jaw, 3); A('aWince', o.wince, 3);
  if (o.idx) g.setIndex(new THREE.BufferAttribute(o.idx, 1)); return g;
}
/** A child's skin: head, neck, arms below the shoulder, and legs from the knee down. The rest is never made. */
function clothedOnly(B, c, coverage) {
  const ok = new Uint8Array(13380), out = []; for (let i = 0; i < 13380; i++) ok[i] = +drawnSkin(REGIONS[c.reg[i]], c.C[i * 3 + 1], Math.max(coverage[i * 3], coverage[i * 3 + 1]));
  return (tri) => { out.length = 0; for (let t = 0; t < tri.length; t += 3) if (ok[B.rv[tri[t]]] && ok[B.rv[tri[t + 1]]] && ok[B.rv[tri[t + 2]]]) out.push(tri[t], tri[t + 1], tri[t + 2]); return Uint32Array.from(out); };
}
/** Skins have grown-ups' underwear painted on. The little skin seen inside a child's collar takes its colour from the bare neck instead. */
function plainCollar(o, B, c) {
  const at = 2 * B.rv.indexOf(nearest([0.03, 1.4, 0.055])), neck = o.uv.slice(at, at + 2), n = B.rv.length, add = new Map();
  const swap = (tri) => { const t3 = Uint32Array.from(tri); for (let t = 0; t < t3.length; t += 3) if ([0, 1, 2].some((j) => /^(chest|back|shoulder)/.test(REGIONS[c.reg[B.rv[t3[t + j]]]]))) for (let j = 0; j < 3; j++) { const v = t3[t + j]; if (!add.has(v)) { if (o.sealed) { t3[t] = t3[t + 1] = t3[t + 2] = 0; break; } add.set(v, n + add.size); } t3[t + j] = add.get(v); } return t3; };
  o.idx = swap(o.idx); o.sealed = true; const from = [...add.keys()], K = { pos: 3, nor: 3, uv: 2, rest: 3, si: 4, sw: 4, cover: 3, blink: 3, jaw: 3, wince: 3 };
  for (const [a, k] of Object.entries(K)) { const old = o[a], w = new old.constructor(old.length + from.length * k); w.set(old); from.forEach((v, i) => { for (let j = 0; j < k; j++) w[(n + i) * k + j] = a === 'uv' ? neck[j] : old[v * k + j]; }); o[a] = w; }
  return swap;
}
/** A small child's brow ends in a ridge that drew a hard line across the forehead: the light is evened out there. The shape stays. */
function evenBrow(N, tri, C, k) {
  const near = new Map(), want = (v) => { const a = Math.abs(C[v * 3]), y = C[v * 3 + 1], z = C[v * 3 + 2]; return v < 13380 && z > 0.04 ? k * Math.exp(-((Math.max(0, Math.abs(y - 1.605) - 0.014) / 0.012) ** 2)) * Math.exp(-((Math.max(0, a - 0.05) / 0.018) ** 2)) : 0; };
  for (let t = 0; t < tri.length; t += 3) for (let j = 0; j < 3; j++) { const a = tri[t + j], b = tri[t + ((j + 1) % 3)]; for (const [u, v] of [[a, b], [b, a]]) if (want(u) > 0.02) { if (!near.has(u)) near.set(u, new Set()); near.get(u).add(v); } }
  const L = [...near].map(([v, n]) => [v, [...n], want(v)]); for (let q = 0; q < 40; q++) { const to = L.map(([, n]) => [0, 1, 2].map((j) => n.reduce((t, i) => t + N[i * 3 + j], 0) / n.length)); L.forEach(([v, , w], i) => { for (let j = 0; j < 3; j++) N[v * 3 + j] += 0.7 * w * (to[i][j] - N[v * 3 + j]); const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; for (let j = 0; j < 3; j++) N[v * 3 + j] /= l; }); } return N;
}
function bodyGeometry(P, coverage, minor, k = 1, soft = 0) {
  const B = getBin('base'), c = chart(), only = minor && clothedOnly(B, c, coverage), mt = Uint32Array.from(B.tri, (i) => B.rv[i]), rv = B.rv;
  const o = { pos: pick3(P, rv), nor: pick3(soft > 0 ? evenBrow(normals(P, mt), mt, c.C, soft) : normals(P, mt), rv), uv: Float32Array.from(B.uv), rest: pick3(c.C, rv), si: pick3(B.wi, rv, 4), sw: pick3(B.ww, rv, 4), cover: Float32Array.from(pick3(coverage, rv, 3)), blink: pick3(c.blink, rv), jaw: pick3(c.jaw, rv), wince: pick3(c.wince, rv), idx: minor ? only(B.tri) : B.tri };
  const collar = minor && plainCollar(o, B, c);
  if (k !== 1) for (const m of [o.blink, o.jaw, o.wince]) for (let i = 0; i < m.length; i++) m[i] *= k; const g = pack(o); if (minor) g.userData.trim = (t) => collar(only(t)); return g;
}
/** Fit a garment, hair, eyes… to the shaped body through its three-point bindings. */
/** The skin pictures of older people were taken under warmer light, and came out orange: that looked like flushing. They get the hue of the same skin when younger, at their own brightness. */
const AGED = { af_o: 'af_m', am_o: 'am_m', sf_o: 'sf_m', sm_o: 'sm_m', cf_o: 'cf_m', cm_o: 'cm_m', im_b: 'cm_y' };
function evened(id) {
  const lin = (a) => new THREE.Color().setRGB(a[0] / 255, a[1] / 255, a[2] / 255, THREE.SRGBColorSpace), S = manifest().skins, c = new THREE.Color(1, 1, 1); if (!AGED[id]) return c; const a = lin(S[id].mean), b = lin(S[AGED[id]].mean), y = (q) => 0.2126 * q.r + 0.7152 * q.g + 0.0722 * q.b, k = y(a) / y(b); return c.setRGB(...['r', 'g', 'b'].map((j) => 1 + 0.85 * ((b[j] * k) / a[j] - 1)));
}
const h31 = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); }, noise = (x, y, z) => { const i = [x, y, z].map(Math.floor), f = [x - i[0], y - i[1], z - i[2]].map((t) => t * t * (3 - 2 * t)); let o = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) o += h31(i[0] + a, i[1] + b, i[2] + c) * (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (c ? f[2] : 1 - f[2]); return o; };
/** How far the cloth stands out in a real fold at a place on the chart, in metres: always outwards, so nothing under it shows. Part of the garment's shape, so bandages and hands lie on top. Rings round a sleeve, gathered above the cuff and inside the elbow; slack behind the knee and stacked above the shoe; long soft folds and a loose waist on the trunk. */
function bulge(X, y, z) {
  const S = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, x = Math.abs(X), sd = X > 0 ? 0 : 9.3, arm = S(0.9, 0.94, y) * S(0.165, 0.215, x - 0.1 * Math.max(0, 1.25 - y)), leg = S(0.88, 0.80, y), ridge = (v) => { const n = Math.max(0, 1 - 2.1 * Math.abs(2 * v - 1)); return n * n * (3 - 2 * n); }; let o = 0;
  if (arm > 0) { const a = [x - EL[0], y - EL[1], z - EL[2]], t = a[0] * D1[0] + a[1] * D1[1] + a[2] * D1[2], el = Math.exp(-((t / 0.055) ** 2)), wr = Math.exp(-(((x - WR[0]) ** 2 + (y - WR[1]) ** 2 + (z - WR[2]) ** 2) / 0.0052)); o += arm * (ridge(noise(t * 24 + 1.5 * noise(x * 11, y * 11, z * 11 + sd), z * 13 + sd, x * 7)) * (0.0052 + 0.0085 * el + 0.0065 * wr) + 0.0022 * noise(t * 7, z * 20, sd)); }
  if (leg > 0) { const kn = Math.exp(-(((y - 0.47) / 0.075) ** 2)) * (z < 0.04 ? 1.3 : 0.7), an = Math.exp(-(((y - 0.13) / 0.075) ** 2)); o += leg * (ridge(noise(X * 9 + sd, y * 19 + 1.7 * noise(X * 9, y * 8, z * 9), z * 9)) * (0.0040 + 0.0085 * kn + 0.0095 * an) + 0.0030 * noise(X * 20 + sd, y * 4, z * 20)); }
  const body = (1 - arm) * (1 - leg); if (body > 0) { const w = Math.exp(-(((y - 1.0) / 0.055) ** 2)); o += body * (0.0078 * ridge(noise(X * 11 + 1.5 * noise(X * 7, y * 5, z * 7), y * 3.4 + X * 2, z * 11)) * S(1.36, 1.26, y) + 0.0055 * w * noise(X * 16, y * 14, z * 16)); } return o;
}
let SKIN_SPREAD;
/** What each garment is made of: [picture, channel and depth for the top half, the same for the lower half, stitching: 0 none, 1 plain, 2 doubled as on jeans]. Depths in metres. */
const JERSEY = [1, 0, 0, 0.00042], DENIM = [0, 1, 0, 0.0006], TWILL = [0, 0, 1, 0.0004], FINE = [0, 0, 1, 0.00022], KNIT = [1, 0, 0, 0.0008], HIDE = [0, 1, 0, 0.0007], NONE = [0, 0, 0, 0];
const MADE = [[/^denim_shirt/, 'a', DENIM, DENIM, 2], [/^overalls/, 'a', JERSEY, DENIM, 2], [/^striped_shirt/, 'a', FINE, DENIM, 2], [/^field_jacket/, 'a', TWILL, DENIM, 2], [/_(jeans|shorts)$/, 'a', JERSEY, DENIM, 2], [/^jeans$/, 'a', DENIM, DENIM, 2], [/^(business_suit|wool_pants|blouse_skirt|long_skirt|knee_skirt|loose_pants|vest)/, 'a', FINE, FINE, 0], [/^(cargo_pants|work_trousers)$/, 'a', TWILL, TWILL, 1], [/^button_shirt$/, 'a', FINE, FINE, 1], [/^(parka|puffer|rain_jacket|hivis_jacket|low_collar)$/, 'a', [0, 0, 1, 0.00010], [0, 0, 1, 0.00010], 0], [/^(plain_tee|polo|camisole)$/, 'a', JERSEY, JERSEY, 1], [/^(soft_bra|briefs|boxers)$/, 'a', JERSEY, JERSEY, 0], [/^(hoodie|sweater|cardigan|knit_hat|slouchy_hat|earflap_hat|scarf|gloves)$/, 'b', KNIT, KNIT, 0], [/^(cap|flat_cap|headscarf|turban|kippah)/, 'a', TWILL, TWILL, 0], [/shoes|boots|loafers|flats/, 'b', HIDE, HIDE, 0]];
const madeOf = (id, metres) => { const [, t, a, b, sewn] = MADE.find(([re]) => re.test(id)) ?? [0, 'a', NONE, NONE, 0]; return { uWeave: { value: getTex(`weave_${t}.jpg`) }, uFine: { value: V3(metres / (HIDE === a ? 0.20 : 0.27), 0, 0) }, uWovenA: { value: new THREE.Vector4(...a) }, uWovenB: { value: new THREE.Vector4(...b) }, uThread: { value: V3(sewn, sewn > 1 && a !== DENIM ? 1 : sewn, /^(jeans|hoodie|button_shirt|parka|rain_jacket|hivis_jacket)$/.test(id) ? 0.45 : 0) } }; };
const DRAPED = new Map();
/** How a garment follows the bones, the same for everyone. Taken straight from the skin it tears and folds through itself where an arm or a leg meets the trunk, so each point shares a little with the cloth round it. */
function draped(id) {
  if (DRAPED.has(id)) return DRAPED.get(id); const m = manifest().items[id], I = getBin(id), B = getBin('base'), n = m.nv, C = chart().C, soft = /top|suit|coat|bottom/.test(m.kind), used = [...new Set(B.wi)].sort((a, b) => a - b), at = new Int16Array(256).fill(-1), K = used.length; used.forEach((b, i) => (at[b] = i));
  const bi = I.bi.slice(), bb = I.bb.slice(), at3 = (src, i, k) => { let t = 0; for (let j = 0; j < 3; j++) t += src[bi[i * 3 + j] * 3 + k] * bb[i * 3 + j]; return t; }, ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let W = new Float32Array(n * K), O = Float32Array.from(I.bo);
  // Buttons, flaps and tabs are separate little pieces: whatever moves them has to move each as a whole, or they come apart.
  const piece = new Int32Array(n).fill(-1), groups = []; { const par = Int32Array.from({ length: n }, (_, i) => i), find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }, same = new Map(); for (let i = 0; i < n; i++) { const q = [0, 1, 2].map((k) => Math.round((at3(C, i, k) + O[i * 3 + k] * 0.1) * 2e4)).join(); if (same.has(q)) par[find(i)] = find(same.get(q)); else same.set(q, i); } for (let t = 0; t < I.tri.length; t += 3) for (let j = 1; j < 3; j++) par[find(I.rv[I.tri[t + j]])] = find(I.rv[I.tri[t]]);
    const by = new Map(); for (let i = 0; i < n; i++) { const a = find(i); if (!by.has(a)) by.set(a, []); by.get(a).push(i); } for (const g of by.values()) { const size = Math.max(...[0, 1, 2].map((k) => { let lo = 9, hi = -9; for (const i of g) { const v = at3(C, i, k) + O[i * 3 + k] * 0.1; lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; })); if (size < 0.2) { for (const i of g) piece[i] = groups.length; groups.push(g); } } }
  if (m.kind === 'coat') { // pocket flaps and tabs lie against the coat instead of standing off it
    const P0 = Array.from({ length: n }, (_, i) => [0, 1, 2].map((k) => at3(C, i, k))), far = P0.map((_, i) => Math.hypot(O[i * 3], O[i * 3 + 1], O[i * 3 + 2])), box = new Map(), key = (p, a = 0, b = 0, c = 0) => `${Math.floor(p[0] / 0.03) + a},${Math.floor(p[1] / 0.03) + b},${Math.floor(p[2] / 0.03) + c}`; P0.forEach((p, i) => { const q = key(p); if (!box.has(q)) box.set(q, []); box.get(q).push(i); });
    const to = P0.map((p, i) => { if (p[1] > 1.34) return 1; const L = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of box.get(key(p, a, b, c)) ?? []) if (Math.hypot(p[0] - P0[j][0], p[1] - P0[j][1], p[2] - P0[j][2]) < 0.032) L.push(far[j]); L.sort((a, b) => a - b); const lim = (L[Math.floor(L.length * 0.4)] ?? 9) + 0.035; return far[i] > lim ? lim / far[i] : 1; }); for (const g of groups) { const t = g.reduce((a, i) => a + to[i], 0) / g.length; for (let k = 0; k < 3; k++) { const back = (g.reduce((a, i) => a + O[i * 3 + k], 0) / g.length) * (1 - t); for (const i of g) O[i * 3 + k] -= back; } }
  }
  if (id === 'camisole' || id === 'plain_tee') for (let i = 0; i < n; i++) O[i * 3 + 1] -= (id === 'camisole' ? 0.55 : 0.48) * ease(1.13, 1.0, at3(C, i, 1)); // long enough to stay tucked in when she bends
  if (id === 'jeans') for (let i = 0; i < n; i++) if (at3(C, i, 1) > 0.93) { const l = Math.hypot(O[i * 3], O[i * 3 + 2]), k = 0.07 / Math.max(0.07, l); O[i * 3] *= k; O[i * 3 + 2] *= k; } // belt loops lie flat under a sweater
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const v = bi[i * 3 + j] * 4, b = Math.max(0, bb[i * 3 + j]); for (let k = 0; k < 4; k++) W[i * K + at[B.wi[v + k]]] += b * B.ww[v + k]; }
  if (id === 'long_skirt') { const nm = manifest().base.bones.map((b) => b.name ?? b[0] ?? b), col = (n) => at[nm.indexOf(n)]; for (const sd of ['l', 'r']) for (const part of ['calf_', 'foot_', 'ball_']) { const a = col(part + sd), b = col('thigh_' + sd); if (a >= 0 && b >= 0) for (let i = 0; i < n; i++) { const t = W[i * K + a] * 0.5; W[i * K + a] -= t; W[i * K + b] += t; } } } // it hangs from the thighs, and settles on the ground instead of flaring up behind the shins
  if (soft) {
    const seen = new Map(), one = Int32Array.from({ length: n }, (_, i) => { const q = [bi[i * 3], bi[i * 3 + 1], bi[i * 3 + 2], bb[i * 3], bb[i * 3 + 1], O[i * 3], O[i * 3 + 1], O[i * 3 + 2]].join(); if (!seen.has(q)) seen.set(q, i); return seen.get(q); }); // points in the same place stay together
    const near = Array.from({ length: n }, () => new Set()); for (let t = 0; t < I.tri.length; t += 3) for (let j = 0; j < 3; j++) { const a = one[I.rv[I.tri[t + j]]], b = one[I.rv[I.tri[t + ((j + 1) % 3)]]]; if (a !== b) { near[a].add(b); near[b].add(a); } }
    const N = near.map((x) => Int32Array.from(x)), relax = (src, w, share) => { const o = Float32Array.from(src); for (let i = 0; i < n; i++) { const L = N[i], f = L.length ? share(i) : 0; if (!f) continue; for (let k = 0; k < w; k++) { let t = 0; for (const j of L) t += src[j * w + k]; o[i * w + k] += f * (t / L.length - src[i * w + k]); } } return o; };
    if (id === 'plain_tee') { // it was made with a sharp fold beside the neckband
      const z = m.scale.map(([a, b, d], k) => (d ? Math.abs(C[a * 3 + k] - C[b * 3 + k]) / d : 0.1)), edge = new Map(); for (let t = 0; t < I.tri.length; t += 3) for (let j = 0; j < 3; j++) { const a = one[I.rv[I.tri[t + j]]], b = one[I.rv[I.tri[t + ((j + 1) % 3)]]], q = Math.min(a, b) * 65536 + Math.max(a, b); edge.set(q, (edge.get(q) ?? 0) + 1); }
      const rim = new Set(); for (const [q, c] of edge) if (c === 1) rim.add(Math.floor(q / 65536)).add(q % 65536); let X = O.map((v, i) => at3(C, Math.floor(i / 3), i % 3) + v * z[i % 3]); const f = (i) => (rim.has(i) ? 0 : 0.6 * ease(1.27, 1.33, X[i * 3 + 1]) * ease(0.02, 0.06, X[i * 3 + 2]) * ease(0.16, 0.12, Math.abs(X[i * 3]))); for (let q = 0; q < 8; q++) X = relax(X, 3, f); O = X.map((v, i) => (v - at3(C, Math.floor(i / 3), i % 3)) / z[i % 3]); }
    const skirt = /skirt/.test(id), much = Float32Array.from({ length: n }, (_, i) => 0.6 * (skirt ? Math.max(ease(0.96, 1.06, at3(C, i, 1)), ease(0.56, 0.44, at3(C, i, 1))) : 1)); for (let q = 0; q < (id === 'long_skirt' ? 40 : 10); q++) W = relax(W, K, (i) => much[i]); // a skirt still has to follow each thigh; below the knees its hem hangs together for (let i = 0; i < n; i++) if (one[i] !== i) W.copyWithin(i * K, one[i] * K, (one[i] + 1) * K);
  }
  const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const e = []; for (let k = 0; k < K; k++) if (W[i * K + k] > 0) e.push([used[k], W[i * K + k]]); e.sort((a, b) => b[1] - a[1]); e.length = Math.min(4, e.length); const t = e.reduce((a, x) => a + x[1], 0) || 1; let left = 255; e.forEach(([b, x], k) => { const q = k === e.length - 1 ? left : Math.min(left, Math.round((x / t) * 255)); si[i * 4 + k] = b; sw[i * 4 + k] = q; left -= q; }); }
  const d = { si, sw, bi, bb, bo: O, groups, hem: /top|suit|coat|bottom|shoes|vest|under/.test(m.kind) ? hems(I, n, (i) => [0, 1, 2].map((k) => at3(C, i, k) + O[i * 3 + k] * 0.1)) : null }; DRAPED.set(id, d); return d;
}
/** How far each point of a garment is from its nearest free edge, in metres: hems, cuffs, collars and pocket openings get their stitching and wear from this. */
function hems(I, n, at) {
  const seen = new Map(), P = Array.from({ length: n }, (_, i) => at(i)), one = P.map((p, i) => { const q = p.map((v) => Math.round(v * 2e4)).join(); if (!seen.has(q)) seen.set(q, i); return seen.get(q); }), edge = new Map();
  for (let t = 0; t < I.tri.length; t += 3) for (let j = 0; j < 3; j++) { const a = one[I.rv[I.tri[t + j]]], b = one[I.rv[I.tri[t + ((j + 1) % 3)]]], q = Math.min(a, b) * 65536 + Math.max(a, b); if (a !== b) edge.set(q, (edge.get(q) ?? 0) + 1); }
  const E = []; for (const [q, c] of edge) if (c === 1) E.push([P[Math.floor(q / 65536)], P[q % 65536]]); const box = new Map(), S = 0.05, key = (p) => p.map((v) => Math.floor(v / S)).join(); for (const e of E) for (const p of e) { const k = key(p); if (!box.has(k)) box.set(k, []); if (box.get(k).at(-1) !== e) box.get(k).push(e); }
  return Float32Array.from(P, (p) => { let d = S * S; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const [a, b] of box.get([Math.floor(p[0] / S) + x, Math.floor(p[1] / S) + y, Math.floor(p[2] / S) + z].join()) ?? []) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = Math.max(0, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (u[0] * u[0] + u[1] * u[1] + u[2] * u[2] || 1))); d = Math.min(d, (v[0] - u[0] * t) ** 2 + (v[1] - u[1] * t) ** 2 + (v[2] - u[2] * t) ** 2); } return Math.sqrt(d); });
}
/** How many metres one width of a picture covers on a garment or on the skin, so that weave and pores come out life size. */
function spread(pos, I, rv = I.rv, uv = I.uv, only) {
  let A = 0, U = 0; for (let t = 0; t < I.tri.length; t += 3) { const v = [I.tri[t], I.tri[t + 1], I.tri[t + 2]], [a, b, c] = v.map((i) => rv[i] * 3); if (only && !only(rv[v[0]])) continue; const u = [0, 1, 2].map((j) => pos[b + j] - pos[a + j]), w = [0, 1, 2].map((j) => pos[c + j] - pos[a + j]); A += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]); U += Math.abs((uv[v[1] * 2] - uv[v[0] * 2]) * (uv[v[2] * 2 + 1] - uv[v[0] * 2 + 1]) - (uv[v[2] * 2] - uv[v[0] * 2]) * (uv[v[1] * 2 + 1] - uv[v[0] * 2 + 1])); }
  return U ? Math.sqrt(A / U) : 1;
}
const BN = new WeakMap(), bodyNormals = (P) => { if (!BN.has(P)) { const B = getBin('base'); BN.set(P, normals(P, Uint32Array.from(B.tri, (i) => B.rv[i]))); } return BN.get(P); };
function fitted(id, P, push = 0, k = 1, { warp, drop, slim = 1 } = {}) {
  const m = manifest().items[id], I = getBin(id), c = chart(), n = m.nv, D = draped(id), face = /hair|beard|brow|lash|teeth|glasses/.test(m.kind);
  const s = m.scale.map(([a, b, d], k) => (d ? Math.abs(P[a * 3 + k] - P[b * 3 + k]) / d : 0.1));
  const mix = (src) => { const o = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const v = D.bi[i * 3 + j] * 3, w = D.bb[i * 3 + j]; o[i * 3] += src[v] * w; o[i * 3 + 1] += src[v + 1] * w; o[i * 3 + 2] += src[v + 2] * w; } return o; };
  const pos = mix(P), rest = mix(c.C); for (let i = 0; i < pos.length; i++) { pos[i] += D.bo[i] * s[i % 3] * slim; }
  if (warp) warp(pos, rest); let idx = I.tri;
const trim = drop && ((tri) => { const o = []; for (let t = 0; t < tri.length; t += 3) { const q = [tri[t], tri[t + 1], tri[t + 2]]; if (!q.every((v) => { const b = I.rv[v] * 3; return drop(rest[b], rest[b + 1], rest[b + 2]); })) o.push(...q); } return tri.constructor.from(o); }); if (trim) idx = trim(idx);
  const tri = Uint32Array.from(I.tri, (i) => I.rv[i]), N = normals(pos, tri);
  if (push) for (let i = 0; i < pos.length; i++) pos[i] += N[i] * push;
  if (/top|suit|coat|bottom/.test(m.kind)) { const amp = m.kind === 'coat' ? 1.1 : /skirt/.test(id) ? 0.4 : /^(camisole|w_tee)/.test(id) ? 0.55 : 1, size = Math.min(1, s[1] / (m.scale[1][2] ? Math.abs(c.C[m.scale[1][0] * 3 + 1] - c.C[m.scale[1][1] * 3 + 1]) / m.scale[1][2] : 0.1)); D.bulge ??= Float32Array.from({ length: n }, (_, i) => bulge(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]) * amp); const out = mix(bodyNormals(P)); if (!D.even) { D.even = true; for (const g of D.groups) { const h = Math.max(...g.map((i) => D.bulge[i])); for (const i of g) D.bulge[i] = h; } }
    for (const g of D.groups) { const v = [0, 1, 2].map((j) => g.reduce((a, i) => a + out[i * 3 + j], 0) / g.length); for (const i of g) for (let j = 0; j < 3; j++) out[i * 3 + j] = v[j]; } for (let i = 0; i < n; i++) { const l = Math.hypot(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]) || 1; for (let j = 0; j < 3; j++) pos[i * 3 + j] += (out[i * 3 + j] / l) * D.bulge[i] * size; } N.set(normals(pos, tri)); }
  const { si, sw } = D;
  const r = (a, k) => pick3(a, I.rv, k), mv = face ? { blink: r(mix(c.blink)), jaw: r(mix(c.jaw)), wince: r(mix(c.wince)) } : {};
  if (k !== 1) for (const m of Object.values(mv)) for (let i = 0; i < m.length; i++) m[i] *= k;
  const geo = pack({ pos: r(pos), nor: r(N), uv: Float32Array.from(I.uv), rest: r(rest), si: r(si, 4), sw: r(sw, 4), part: r(Float32Array.from(I.part), 1), hem: D.hem && r(D.hem, 1), idx, ...mv }); geo.userData.metres = (D.metres ??= spread(pos, I)); if (trim) geo.userData.trim = trim; return geo;
}

/** Whatever the head's shape, no scalp shows through: hair stays at least a little outside it. Styles that stand too tall are brought down. */
function offScalp(id, P) {
  const at = (p) => { const v = nearest(p) * 3; return [P[v], P[v + 1], P[v + 2]]; }, top = at([0, 1.7, 0.05])[1], a = at([0.075, 1.585, 0.045]), b = at([-0.075, 1.585, 0.045]), o = [0, 1, 2].map((j) => (a[j] + b[j]) / 2), k = (top - o[1]) / 0.13, { reg } = chart(), A = 48, B = 26, sum = new Float32Array(A * B), num = new Uint16Array(A * B), peak = new Float32Array(A * B);
  const cell = (x, y, z) => { const d = Math.hypot(x, y, z) || 1; return [d, Math.min(A - 1, Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * A)) + A * Math.min(B - 1, Math.floor((Math.acos(y / d) / Math.PI) * B))]; };
  for (let i = 0; i < 13380; i++) if (reg[i] === 0) { const [d, c] = cell(P[i * 3] - o[0], P[i * 3 + 1] - o[1], P[i * 3 + 2] - o[2]); sum[c] += d; num[c]++; if (d > peak[c]) peak[c] = d; }
  const tall = { updo: 0.8 }[id];
  return (pos) => { for (let i = 0; i < pos.length; i += 3) { if (tall && pos[i + 1] > top) pos[i + 1] = top + (pos[i + 1] - top) * tall; const x = pos[i] - o[0], y = pos[i + 1] - o[1], z = pos[i + 2] - o[2]; if (y < 0.03 * k) continue; const [d, c] = cell(x, y, z), h = num[c] ? Math.max(sum[c] / num[c] + 0.004 * k, peak[c] + 0.0025 * k) : 0; if (d < h) { pos[i] = o[0] + (x * h) / d; pos[i + 1] = o[1] + (y * h) / d; pos[i + 2] = o[2] + (z * h) / d; } } };
}
const both = (...f) => (pos) => { for (const g of f) g?.(pos); };
/** Depth and a soft hairline for hair, as ordinary vertex colours: darker close to the head and underneath, uneven from lock to lock, and thinning out where it meets the skin. aPart says how early each part goes grey: temples first. */
function hairShade(g, P, smooth) {
  const p = g.attributes.position, n = g.attributes.normal, rest = g.attributes.aRest, ix = g.index.array, e = [nearest([0.075, 1.585, 0.045]), nearest([-0.075, 1.585, 0.045])], o = [0, 1, 2].map((j) => (P[e[0] * 3 + j] + P[e[1] * 3 + j]) / 2), k = (P[nearest([0, 1.7, 0.05]) * 3 + 1] - o[1]) / 0.13, { C, reg } = chart(), A = 40, B = 24, head = new Float32Array(A * B);
  const cell = (x, y, z) => { const d = Math.hypot(x, y, z) || 1; return [d, Math.min(A - 1, Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * A)) + A * Math.min(B - 1, Math.floor((Math.acos(y / d) / Math.PI) * B))]; };
  for (let i = 0; i < 13380; i++) if (reg[i] < 3) { const [d, c] = cell(P[i * 3] - o[0], P[i * 3 + 1] - o[1], P[i * 3 + 2] - o[2]); if (d > head[c]) head[c] = d; }
  const at = new Map(), id = Int32Array.from({ length: p.count }, (_, i) => { const q = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2e4)).join(); if (!at.has(q)) at.set(q, i); return at.get(q); }), edges = new Map(), rim = new Uint8Array(p.count), end = new Uint8Array(p.count), ends = smooth === 'ends', tx = g.attributes.uv; // the free edge of the hair, and the part of it where strands end rather than run along it
  for (let t = 0; t < ix.length; t += 3) for (let j = 0; j < 3; j++) { const a = id[ix[t + j]], b = id[ix[t + ((j + 1) % 3)]], q = a < b ? a * 1e6 + b : b * 1e6 + a; edges.set(q, (edges.get(q) ?? 0) + 1); }
  if (ends) for (let t = 0; t < ix.length; t += 3) for (let j = 0; j < 3; j++) { const i = ix[t + j], h = ix[t + ((j + 1) % 3)], a = id[i], b = id[h], q = a < b ? a * 1e6 + b : b * 1e6 + a; if (edges.get(q) === 1 && Math.abs(tx.getY(i) - tx.getY(h)) < 0.7 * Math.abs(tx.getX(i) - tx.getX(h))) end[a] = end[b] = 1; }
  if (ends) { const by = new Map(), to = (a, b) => { if (!by.has(a)) by.set(a, []); by.get(a).push(b); }; for (const [q, c] of edges) if (c === 1) { to(Math.floor(q / 1e6), q % 1e6); to(q % 1e6, Math.floor(q / 1e6)); } // the sides of the locks run in curves, not zigzags
    for (let n = 0; n < 4; n++) { const next = []; for (const [a, b] of by) if (b.length === 2 && !end[a]) next.push([a, [0, 1, 2].map((j) => p.getComponent(a, j) * 0.5 + (p.getComponent(b[0], j) + p.getComponent(b[1], j)) * 0.25)]); for (const [a, v] of next) p.setXYZ(a, ...v); } for (let i = 0; i < p.count; i++) if (id[i] !== i) p.setXYZ(i, p.getX(id[i]), p.getY(id[i]), p.getZ(id[i])); }
  for (const [q, c] of edges) if (c === 1) rim[Math.floor(q / 1e6)] = rim[q % 1e6] = 1; g.userData.rim = [...rim.keys()].filter((i) => rim[i]);
  const color = new Float32Array(p.count * 4), part = new Float32Array(p.count), wave = (x, y, z) => Math.sin(x * 97 + 2.3 * Math.sin(y * 31)) * Math.sin(z * 83 + 1.7 * Math.sin(y * 23 + x * 40));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) - o[0], y = p.getY(i) - o[1], z = p.getZ(i) - o[2], [d, c] = cell(x, y, z), deep = head[c] ? (d - head[c]) / k : 0.03, inside = n.getX(i) * x + n.getY(i) * y + n.getZ(i) * z < 0, s = Math.max(0, Math.min(1, (deep + 0.004) / 0.03)); let v = (0.6 + 0.44 * s * (2 - s)) * (inside ? 0.86 : 1) * (1 + 0.07 * wave(x / k, y / k, z / k)) * (y < -0.09 * k ? 1 - 0.18 * Math.max(0, 1 - Math.hypot(x, z) / (0.1 * k)) : 1);
    if (rim[id[i]] && !inside) v = Math.max(v, 0.9); // no dark outline round the face
    color.set([v, v, v, (ends && end[id[i]]) || (rim[id[i]] && ((smooth && !ends) || (deep < 0.014 && y > -0.13 * k))) ? 0.3 : 1], i * 4); const ax = Math.abs(rest.getX(i)), ry = rest.getY(i); part[i] = Math.max(0, Math.min(1, 0.35 + 5 * (ax - 0.045) - 4 * Math.max(0, ry - 1.63)));
  }
  const way = new Float32Array(p.count * 3), uv = g.attributes.uv, sum = new Map(); // along the strands: the way the picture's height runs, always taken downward
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]], u1 = uv.getX(b) - uv.getX(a), u2 = uv.getX(c) - uv.getX(a), d = [0, 1, 2].map((j) => (p.getComponent(c, j) - p.getComponent(a, j)) * u1 - (p.getComponent(b, j) - p.getComponent(a, j)) * u2), l = Math.hypot(...d); if (!l) continue;
    const area = Math.hypot(...[0, 1, 2].map((j) => p.getComponent(b, j) - p.getComponent(a, j))) * 1e2, k = ((d[1] > 0 ? -1 : 1) * area) / l; for (const v of [a, b, c]) { const q = id[v]; let s = sum.get(q); if (!s) sum.set(q, (s = [0, 0, 0])); for (let j = 0; j < 3; j++) s[j] += d[j] * k; }
  }
  for (let i = 0; i < p.count; i++) { const s = sum.get(id[i]) ?? [0, -1, 0], l = Math.hypot(...s) || 1; for (let j = 0; j < 3; j++) way[i * 3 + j] = s[j] / l; } g.setAttribute('aCover', new THREE.BufferAttribute(way, 3));
  g.setAttribute('color', new THREE.BufferAttribute(color, 4)); g.setAttribute('aPart', new THREE.BufferAttribute(part, 1)); void C;
}
/** Short hair in layers (see cuts.js). Every layer is the scalp again, a little further out along the strands. hat: pressed flat, so it stays inside. */
function layered(cut, P, k, hat) {
  const under = hat && getBin(hat).cover, beard = BEARDS[cut], B = getBin('base'), c = chart(), C = c.C, whole = Uint32Array.from(B.tri, (i) => B.rv[i]), all = beard ? Uint32Array.from(lightTri('base', 'mid') ?? B.tri, (i) => B.rv[i]) : whole /* the face is finely modelled, more than a beard needs */, tall = (i) => [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]], dens = new Float32Array(13380); for (let i = 0; i < 13380; i++) if (C[i * 3 + 1] > 1.37 && Math.abs(C[i * 3]) < 0.12) dens[i] = beard ? bearded(cut, tall(i)) : (under?.[i] > 1 && hat === 'kippah') || (hat && hat !== 'kippah' && C[i * 3 + 1] > 1.645) ? 0 : thick(tall(i)); // nothing under the crown of a hat
  const id = new Map(), tri = []; for (let t = 0; t < all.length; t += 3) { const q = [all[t], all[t + 1], all[t + 2]]; if (q.some((v) => v >= 13380) || !(beard ? q.some((v) => C[v * 3 + 2] > 0.02 && C[v * 3 + 1] > 1.40 && C[v * 3 + 1] < (beard.jaw === 1 ? 1.57 : 1.515) && Math.abs(C[v * 3]) < (beard.jaw === 1 ? 0.082 : 0.045)) && !q.every((v) => C[v * 3 + 2] < 0.13 && C[v * 3 + 1] > 1.458 && Math.abs(C[v * 3]) < 0.03) /* the shader cuts the outline; the lining of the mouth is left out */ : q.some((v) => dens[v] > 0.02))) continue; for (const v of q) { if (!id.has(v)) id.set(v, id.size); tri.push(id.get(v)); } }
  const at = [...id.keys()], n = at.length, N = normals(P, whole), full = beard ? (plain ? 4 : 8) : plain ? 8 : 16, pos = new Float32Array(n * full * 3), nor = new Float32Array(n * full * 3), way = new Float32Array(n * full * 3), color = new Float32Array(n * full * 4), part = new Float32Array(n * full), rv = new Uint32Array(n * full);
  at.forEach((v, i) => {
    const p = tall(v), g = beard ? growBeard(cut, p) : grow(cut, p), m = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], d = g.way[0] * m[0] + g.way[1] * m[1] + g.way[2] * m[2]; let w = g.way.map((x, j) => x - d * m[j]); const l = Math.hypot(...w) || 1, len = (hat === 'kippah' ? (under[v] ? 0.0015 : Math.min(g.len, 0.02)) : hat ? Math.min(g.len, p[1] > 1.595 ? 0.0008 : 0.005) : g.len) * k; w = w.map((x) => x / l);
    for (let q = 0; q < full; q++) {
      const t = (q + 1) / full, o = q * n + i, lie = g.lean * t * t, rise = t * (1 - 0.42 * Math.min(1.3, g.lean) * t); rv[o] = v; part[o] = Math.max(0, Math.min(1, 0.35 + 5 * (Math.abs(p[0]) - 0.045) - 4 * Math.max(0, p[1] - 1.63))); color.set([t, dens[v] * (1 - 0.55 * (beard?.thin ?? 0)), Math.min(1, g.len * 20), 1], o * 4);
      for (let j = 0; j < 3; j++) { pos[o * 3 + j] = P[v * 3 + j] + (m[j] * rise + w[j] * lie) * len; nor[o * 3 + j] = m[j]; way[o * 3 + j] = w[j] * (0.35 + g.lean) + m[j] * 0.5; }
    }
  });
  const list = (step) => { const o = new Uint16Array(tri.length * Math.ceil(full / step)); let e = 0; for (let q = full - 1; q >= 0; q -= step) for (const v of tri) o[e++] = q * n + v; return o; }, near = list(1); // outermost first
  const r = (a, w) => pick3(a, rv, w), g = pack({ pos, nor, uv: new Float32Array(n * full * 2), rest: r(C), si: r(B.wi, 4), sw: r(B.ww, 4), cover: way, part, idx: near, blink: r(c.blink), jaw: r(c.jaw), wince: r(c.wince) }); g.setAttribute('color', new THREE.BufferAttribute(color, 4));
  return { g, lists: [near, list(plain ? 2 : 3), list(beard ? 3 : plain ? 4 : 5)] };
}
/** Single hairs that grow out along the hairline and stray from the rest, each a thin curved ribbon. Only drawn close up. None comes near an eye. flow: for long styles, the finished hair, so that strays follow it. */
function strays(cut, P, k, flow) {
  const B = getBin('base'), c = chart(), C = c.C, N = normals(P, Uint32Array.from(B.tri, (i) => B.rv[i])), S = 3, pos = [], nor = [], way = [], col_ = [], rv = [], idx = []; let seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), eye = [nearest([0.031, 1.547, 0.145]), nearest([-0.031, 1.547, 0.145])];
  const put = (v, root, m, w, len, lift, curl, wide) => { // v: the point of the head it moves with
    const side = [w[1] * m[2] - w[2] * m[1], w[2] * m[0] - w[0] * m[2], w[0] * m[1] - w[1] * m[0]], a = (rnd() - 0.5) * 2, pts = []; for (let q = 0; q <= S; q++) { const t = q / S; pts.push([0, 1, 2].map((j) => root[j] + (w[j] * t + m[j] * lift * (t - 0.75 * t * t) + side[j] * (a * 0.35 * t * t + curl * Math.sin(t * 6 + a * 3))) * len)); }
    if (pts.some((p) => eye.some((e) => Math.hypot(p[0] - P[e * 3], p[1] - P[e * 3 + 1]) < 0.024 * k && p[2] > P[e * 3 + 2] - 0.05 * k))) return; const o = rv.length, z = rnd();
    pts.forEach((p, q) => { const t = q / S, h = wide * (1 - 0.75 * t); for (const d of [-1, 1]) { for (let j = 0; j < 3; j++) { pos.push(p[j] + side[j] * h * d); nor.push(m[j]); way.push(w[j]); } col_.push(z, t, d * 0.5 + 0.5, 1); rv.push(v); } if (q) idx.push(o + q * 2 - 2, o + q * 2 - 1, o + q * 2, o + q * 2 - 1, o + q * 2 + 1, o + q * 2); }); };
  const unit = (w) => { const l = Math.hypot(...w) || 1; return w.map((x) => x / l); }, along = (w, m) => { const d = w[0] * m[0] + w[1] * m[1] + w[2] * m[2]; return unit(w.map((x, j) => x - d * m[j])); }, back = !flow || /ponytail|updo|swept|short04|braid/.test(cut), G = CUTS[cut];
  if (back) { const list = []; let sum = 0; // along the hairline, evenly over the skin
    for (let t = 0; t < B.tri.length; t += 3) { const q = [B.rv[B.tri[t]], B.rv[B.tri[t + 1]], B.rv[B.tri[t + 2]]]; if (q.some((v) => v >= 13380 || C[v * 3 + 1] < 1.45 || Math.abs(C[v * 3]) > 0.09)) continue; const mid = [0, 1, 2].map((j) => (C[q[0] * 3 + j] + C[q[1] * 3 + j] + C[q[2] * 3 + j]) / 3), u = Math.max(0, Math.min(1, (mid[2] + 0.02) / 0.115)), in_ = mid[1] - 1.462 - 0.155 * u * u * (3 - 2 * u), ear = Math.abs(mid[0]) > 0.071 && mid[1] < 1.60; if (ear || in_ < (G ? -0.016 : -0.004) || in_ > (G ? 0.034 : 0.020)) continue;
      const e = (a, b) => [0, 1, 2].map((j) => C[q[a] * 3 + j] - C[q[b] * 3 + j]), A = e(1, 0), D = e(2, 0); sum += Math.hypot(A[1] * D[2] - A[2] * D[1], A[2] * D[0] - A[0] * D[2], A[0] * D[1] - A[1] * D[0]); list.push([sum, q, mid]); }
    for (let h = 0; h < (G ? 620 : 380); h++) { const z = rnd() * sum; let lo = 0, hi = list.length - 1; while (lo < hi) { const c = (lo + hi) >> 1; list[c][0] < z ? (lo = c + 1) : (hi = c); } const [, q, mid] = list[lo] ?? []; if (!q) break; let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const at = (A, i) => A[q[0] * 3 + i] * (1 - a - b) + A[q[1] * 3 + i] * a + A[q[2] * 3 + i] * b, m = unit([0, 1, 2].map((i) => at(N, i))), root = [0, 1, 2].map((i) => at(P, i)), g = G ? grow(cut, mid) : { way: [mid[0] * 3, 0.5 - 12 * Math.max(0, 0.06 - mid[2]), -1], len: 0.016 };
      put(q[0], root, m, along(g.way.map((x) => x + (rnd() - 0.5) * 0.6), m), (G ? 0.0035 + 0.16 * G.top + 0.3 * Math.min(0.02, g.len) : 0.010 + 0.014 * rnd()) * (0.6 + 0.7 * rnd()) * k, G ? 0.35 : 0.18, (G?.curl ?? 0) * 0.22, 0.00012 * k); } }
  if (flow) { const p = flow.attributes.position, n = flow.attributes.normal, w = flow.attributes.aCover, rim = flow.userData.rim ?? [], top = P[nearest([0, 1.7, 0.05]) * 3 + 1], ix = flow.index.array; for (let h = 0; h < 420; h++) { const edge = h < 220 && rim.length, i = edge ? rim[Math.floor(rnd() * rim.length)] : ix[Math.floor(rnd() * ix.length)]; if (p.getY(i) < top - (edge ? 0.16 : 0.11) * k) continue; const m = [n.getX(i), n.getY(i), n.getZ(i)], root = [p.getX(i), p.getY(i), p.getZ(i)]; if (m[0] * root[0] + m[1] * (root[1] - top + 0.1) + m[2] * (root[2] - 0.03) < 0) continue; put(nearest([0, 1.7, 0.05]), root, m, along([0, 1, 2].map((j) => w.getComponent(i, j) + (rnd() - 0.5) * 0.35), m), (0.018 + 0.035 * rnd()) * k, 0.22, 0.03, 0.00011 * k); } }
  if (flow && /bangs/.test(cut)) { const p = flow.attributes.position, n = flow.attributes.normal, rim = (flow.userData.rim ?? []).filter((i) => p.getZ(i) > P[eye[0] * 3 + 2] - 0.03 * k && Math.abs(p.getX(i)) < 0.06 * k && p.getY(i) > P[eye[0] * 3 + 1] + 0.012 * k && p.getY(i) < P[eye[0] * 3 + 1] + 0.06 * k); // a straight fringe ends in separate hairs
    for (let h = 0; h < 420 && rim.length > 1; h++) { const i = rim[Math.floor(rnd() * rim.length)], j = rim.reduce((a, x) => { const d = Math.abs(p.getX(x) - p.getX(i)); return x !== i && d > 1e-4 && d < a[1] && Math.abs(p.getY(x) - p.getY(i)) < 0.012 * k ? [x, d] : a; }, [i, 9])[0], u = rnd(), m = [n.getX(i), n.getY(i), n.getZ(i)].map((v) => (n.getZ(i) < 0 ? -v : v)), root = [0, 1, 2].map((q) => p.getComponent(i, q) * (1 - u) + p.getComponent(j, q) * u); root[1] += 0.010 * k; put(nearest([0, 1.7, 0.05]), root, m, along([(rnd() - 0.5) * 0.25, -1, 0], m), (0.012 + 0.008 * rnd()) * k, 0.04, 0.01, 0.00014 * k); } }
  if (!rv.length) return null; const pk = (a, w) => pick3(a, rv, w), g = pack({ pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(rv.length * 2), rest: pk(C), si: pk(B.wi, 4), sw: pk(B.ww, 4), cover: new Float32Array(way), part: new Float32Array(rv.length).fill(0.4), idx: new Uint16Array(idx), blink: pk(c.blink), jaw: pk(c.jaw), wince: pk(c.wince) }); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col_), 4)); return g;
}
/** Fine strips of hair laid over a modelled style, each holding a few separate hairs. They follow the flow of the surface under them, lift a little, and stray past its edges, so the outline is hair and not a cut sheet. */
function strips(flow, P, k, back, many = 620) {
  const p = flow.attributes.position, n = flow.attributes.normal, w = flow.attributes.aCover, sh = flow.attributes.color, ix = flow.index.array, S = 6, box = new Map(), G = 0.014 * k, key = (x, y, z) => `${Math.floor(x / G)},${Math.floor(y / G)},${Math.floor(z / G)}`, used = new Uint8Array(p.count); let seed = 11; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (const i of ix) if (!used[i]) { used[i] = 1; const q = key(p.getX(i), p.getY(i), p.getZ(i)); if (!box.has(q)) box.set(q, []); box.get(q).push(i); }
  const near = (v, m) => { let b = -1, d = 1e9; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const i of box.get(key(v[0] + x * G, v[1] + y * G, v[2] + z * G)) ?? []) { if (m && n.getX(i) * m[0] + n.getY(i) * m[1] + n.getZ(i) * m[2] < 0.2) continue; const e = (p.getX(i) - v[0]) ** 2 + (p.getY(i) - v[1]) ** 2 + (p.getZ(i) - v[2]) ** 2; if (e < d) { d = e; b = i; } } return back && d > (0.0065 * k) ** 2 ? -1 : b; };
  const A = new Float64Array(ix.length / 3); let sum = 0; const at = (i) => [p.getX(i), p.getY(i), p.getZ(i)], dir = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, mid = [nearest([0, 1.585, 0.03])].map((v) => [P[v * 3], P[v * 3 + 1], 0.02])[0];
  for (let t = 0; t < A.length; t++) { const a = at(ix[t * 3]), b = at(ix[t * 3 + 1]), c = at(ix[t * 3 + 2]), u = b.map((x, j) => x - a[j]), v = c.map((x, j) => x - a[j]), o = dir(n, ix[t * 3]), out = o[0] * (a[0] - mid[0]) + o[1] * (a[1] - mid[1]) * 0.6 + o[2] * (a[2] - mid[2]) > -0.004; if (out) sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); A[t] = sum; }
  const eye = [nearest([0.031, 1.547, 0.145]), nearest([-0.031, 1.547, 0.145])], pos = [], nor = [], way = [], col_ = [], src = [], idx = [];
  for (let h = 0; h < many; h++) { const z = rnd() * sum; let lo = 0, hi = A.length - 1; while (lo < hi) { const c = (lo + hi) >> 1; A[c] < z ? (lo = c + 1) : (hi = c); } let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const q0 = at(ix[lo * 3]), q1 = at(ix[lo * 3 + 1]), q2 = at(ix[lo * 3 + 2]); let v = q0.map((x, j) => x * (1 - a - b) + q1[j] * a + q2[j] * b), i = ix[lo * 3], m = unit(dir(n, i)), d = unit(dir(w, i)), lost = 0; if (back && d[1] * 0.3 - d[2] < 0 && v[1] > mid[1] - 0.02 * k) d = d.map((x) => -x); /* tied back: away from the face */ const len = (0.05 + 0.07 * rnd()) * k, lift = (0.0012 + 0.0030 * rnd() * rnd()) * k, wide = (0.0022 + 0.0022 * rnd()) * k, turn = (rnd() - 0.5) * 0.5, pts = [];
    for (let s = 0; s <= S; s++) { pts.push([v.map((x, j) => x + m[j] * (lift * (0.25 + 0.75 * Math.sin(Math.min(1, s / S * 1.3) * 1.6)))), m, d, i]); const next = v.map((x, j) => x + d[j] * (len / S)), f = near(next, m); if (f >= 0) { const fn = unit(dir(n, f)), fw = dir(w, f).map((x, _, a) => (a[0] * d[0] + a[1] * d[1] + a[2] * d[2] < 0 ? -x : x)), o = at(f), off = (next[0] - o[0]) * fn[0] + (next[1] - o[1]) * fn[1] + (next[2] - o[2]) * fn[2]; v = next.map((x, j) => x - fn[j] * off * 0.8); m = unit(m.map((x, j) => x * 0.5 + fn[j] * 0.5)); const sd = [d[1] * m[2] - d[2] * m[1], d[2] * m[0] - d[0] * m[2], d[0] * m[1] - d[1] * m[0]]; d = unit(d.map((x, j) => x * 0.5 + fw[j] * 0.5 + sd[j] * turn * 0.25)); i = f; } else { lost++; v = next; d = unit([d[0], d[1] - 0.12, d[2]]); if (back || (Math.abs(v[0]) < 0.068 * k && v[2] > P[eye[0] * 3 + 2] - 0.10 * k && v[1] < P[eye[0] * 3 + 1] + 0.05 * k)) lost = 9; } }
    if (lost > 3) continue; // off the hair and over the face
    if (pts.some(([c]) => eye.some((e) => Math.hypot(c[0] - P[e * 3], c[1] - P[e * 3 + 1]) < 0.033 * k && c[2] > P[e * 3 + 2] - 0.05 * k))) continue; const o = src.length, r0 = rnd();
    pts.forEach(([c, m, d, i], s) => { const t = s / S, sd = unit([d[1] * m[2] - d[2] * m[1], d[2] * m[0] - d[0] * m[2], d[0] * m[1] - d[1] * m[0]]), g = wide * (1 - 0.45 * t); for (const e of [-1, 1]) { pos.push(...c.map((x, j) => x + sd[j] * g * e)); nor.push(...m); way.push(...d); col_.push(r0, t, e * 0.5 + 0.5, Math.min(1, sh.getX(i))); src.push(i); } if (s) idx.push(o + s * 2 - 2, o + s * 2 - 1, o + s * 2, o + s * 2 - 1, o + s * 2 + 1, o + s * 2); }); }
  const g = new THREE.BufferGeometry(), put = (name, a, c, norm) => g.setAttribute(name, new THREE.BufferAttribute(a, c, norm)); put('position', new Float32Array(pos), 3); put('normal', new Float32Array(nor), 3); put('uv', new Float32Array(src.length * 2), 2); put('aCover', new Float32Array(way), 3); put('color', new Float32Array(col_), 4); for (const name of ['aRest', 'skinIndex', 'skinWeight', 'aPart', 'aBlink', 'aJaw', 'aWince']) { const a = flow.attributes[name]; if (a) put(name, pick3(a.array, src, a.itemSize), a.itemSize, a.normalized); } g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); return g;
}
/** Single brow hairs, rooted where the picture of that brow has hair: upright by the nose, lying outwards further along. */
function browHairs(id, P, k) {
  const m = manifest().items[id]; if (!m.roots) return null; const f = fitted(id, P, 0, k), p = f.attributes.position, n = f.attributes.normal, rest = f.attributes.aRest, ix = f.index.array, pos = [], nor = [], way = [], col_ = [], src = [], idx = []; let seed = 5; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  for (let h = 0; h < m.roots.length; h += 3) { const t = m.roots[h] * 3, a = m.roots[h + 1], b = m.roots[h + 2]; if (t + 2 >= ix.length) continue; const i = ix[t], mixed = (A, j) => A.getComponent(ix[t], j) * (1 - a - b) + A.getComponent(ix[t + 1], j) * a + A.getComponent(ix[t + 2], j) * b, c = [0, 1, 2].map((j) => mixed(p, j)), nn = unit([0, 1, 2].map((j) => mixed(n, j))), x = mixed(rest, 0), u = Math.max(0, Math.min(1, (Math.abs(x) - 0.014) / 0.036)), an = (1.25 - 1.45 * u) + (rnd() - 0.5) * 0.5, side = Math.sign(x); let d = [side * Math.cos(an), Math.sin(an), 0]; const dn = d[0] * nn[0] + d[1] * nn[1]; d = unit(d.map((v, j) => v - dn * nn[j])); const len = (0.0055 + 0.0035 * rnd()) * k, sd = [d[1] * nn[2] - d[2] * nn[1], d[2] * nn[0] - d[0] * nn[2], d[0] * nn[1] - d[1] * nn[0]], o = src.length, r0 = rnd();
    for (let s = 0; s < 3; s++) { const q = s / 2, g = 0.00010 * k * (1 - 0.7 * q); for (const e of [-1, 1]) { for (let j = 0; j < 3; j++) { pos.push(c[j] + d[j] * len * q + nn[j] * (0.0004 + 0.0012 * q * (1.3 - q)) * k + sd[j] * (g * e + (rnd() * 0 + (r0 - 0.5) * 0.3) * len * q * q)); nor.push(nn[j]); way.push(d[j]); } col_.push(r0, q, e * 0.5 + 0.5, 1); src.push(i); } if (s) idx.push(o + s * 2 - 2, o + s * 2 - 1, o + s * 2, o + s * 2 - 1, o + s * 2 + 1, o + s * 2); } }
  const g = new THREE.BufferGeometry(), put = (name, a, c, norm) => g.setAttribute(name, new THREE.BufferAttribute(a, c, norm)); put('position', new Float32Array(pos), 3); put('normal', new Float32Array(nor), 3); put('uv', new Float32Array(src.length * 2), 2); put('aCover', new Float32Array(way), 3); put('color', new Float32Array(col_), 4); for (const name of ['aRest', 'skinIndex', 'skinWeight', 'aPart', 'aBlink', 'aJaw', 'aWince']) { const a = f.attributes[name]; if (a) put(name, pick3(a.array, src, a.itemSize), a.itemSize, a.normalized); } g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); return g;
}
const minorInfant = (age) => age != null && age < 1;
const clearOfEyes = (id, P) => (id === 'loose_long' ? offEyes(P) : null);
/** Loose strands that hang in front of the eyes are drawn aside, past their outer corners. */
function offEyes(P) {
  const e = nearest([0.031, 1.547, 0.145]) * 3, X = P[e], Y = P[e + 1], Z = P[e + 2], k = X / 0.031, out = X + 0.024 * k;
  return (pos) => { for (let i = 0; i < pos.length; i += 3) { const x = Math.abs(pos[i]), y = (pos[i + 1] - Y) / k; if (pos[i + 2] < Z - 0.03 * k || x > out + 0.02 * k || x < 0.002) continue; const w = Math.min(1, Math.max(0, (0.045 - y) / 0.03)) * Math.min(1, Math.max(0, (y + 0.09) / 0.04)); pos[i] += Math.sign(pos[i]) * (out + (x * 0.02) / out - x) * (x < out ? w : 0); } };
}
/** Hair is pressed flat where a hat sits on it: hair may reach no further out than the hat does in that direction. */
function underHat(id, P) {
  const g = fitted(id, P).attributes.position, up = P[nearest([0, 1.7, 0.05]) * 3 + 1], e = [nearest([0.075, 1.585, 0.045]), nearest([-0.075, 1.585, 0.045])], o = [0, 1, 2].map((j) => (P[e[0] * 3 + j] + P[e[1] * 3 + j]) / 2), A = 28, B = 18, far = new Float32Array(A * B), k = (up - o[1]) / 0.13;
  const cell = (x, y, z) => { const d = Math.hypot(x, y, z) || 1; return [d, Math.min(A - 1, Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * A)), Math.min(B - 1, Math.floor((Math.acos(y / d) / Math.PI) * B))]; };
  for (let i = 0; i < g.count; i++) { const [d, a, b] = cell(g.getX(i) - o[0], g.getY(i) - o[1], g.getZ(i) - o[2]); far[b * A + a] = far[b * A + a] ? Math.min(far[b * A + a], d) : d; }
  for (let b = 0; b < B * 0.45; b++) for (let a = 0; a < A; a++) if (!far[b * A + a]) { let m = 9; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const v = far[Math.max(0, b + y) * A + ((a + x + A) % A)]; if (v) m = Math.min(m, v); } if (m < 9) far[b * A + a] = m; } // gaps between a hat's few points
  const near = Float32Array.from(far, (v, i) => { if (!v) return 0; const b = Math.floor(i / A), a = i % A; let m = v; for (const x of [-1, 1]) m = Math.min(m, far[b * A + ((a + x + A) % A)] || v); return m; }); far.set(near); for (let a = 0; a < A; a++) for (let b = 1, n = 0; b < B && n < 3; b++) if (!far[b * A + a] && far[(b - 1) * A + a]) { far[b * A + a] = far[(b - 1) * A + a] + 0.009 * k; n++; } // and spreads out again below its edge
  return (pos) => { for (let i = 0; i < pos.length; i += 3) { const x = pos[i] - o[0], y = pos[i + 1] - o[1], z = pos[i + 2] - o[2], [d, a, b] = cell(x, y, z), h = far[b * A + a]; if (h && d > h - 0.017 * k) { const s = Math.max(0.3, (h - 0.017 * k) / d); pos[i] = o[0] + x * s; pos[i + 1] = o[1] + y * s; pos[i + 2] = o[2] + z * s; } } };
}

/* ---------- materials ---------- */
const VERT_HEAD = `
attribute vec3 aRest, aBlink, aJaw, aWince; attribute vec3 aCover; attribute float aPart, aHem;
varying vec3 vRest, vCover; varying float vPart, vHem;
uniform vec4 uMood, uOver; uniform float uAnkle, uTuck, uCrease; uniform vec4 uBend; uniform vec2 uKnee, uStill; uniform float uSize, uBreath, uPress, uMouth, uShut, uWince, uBelly; uniform vec4 uInj, uFlail; uniform vec3 uInjDir, uInjAx; uniform float uExposed[23];
${GLSL_REGION}
uniform float uCutTop, uCutBottom;
// Is this layer out of the way here? 0 shirt, 1 trousers or skirt, 2 shoes. A shirt lifts without the waistband.
bool openAt(vec3 p, int layer) {
  if (layer == 2) return uExposed[p.x > 0.0 ? 21 : 22] > 0.5;
  int r = wornAt(p); bool low = r == 5 || r > 14;
  if (layer == 0) return uCutTop > 0.5 || (!low && uExposed[r] > 0.5);
  return uCutBottom > 0.5 || (low && uExposed[r > 20 ? r - 2 : r] > 0.5);
}
`;
const VERT_BODY = `
vRest = aRest; vCover = aCover; vPart = aPart; vHem = aHem;
{
  transformed += aBlink * uShut + aJaw * uMouth * 0.75 + aWince * uWince;
  if (aRest.y > 1.42 && aRest.z > 0.06 && dot(uMood, uMood) > 0.0) { // x: inner brows up, y: corners of the mouth up (or down), z: whole brow up, w: lips drawn back to the sides
    float ax = abs(aRest.x), sx = aRest.x < 0.0 ? -1.0 : 1.0, b = exp(-pow((ax - 0.014) / 0.014, 2.0) - pow((aRest.y - 1.572) / 0.016, 2.0)), o = exp(-pow((ax - 0.034) / 0.026, 2.0) - pow((aRest.y - 1.578) / 0.017, 2.0)), m = smoothstep(0.004, 0.026, ax) * exp(-pow(max(0.0, ax - 0.026) / 0.016, 2.0) - pow((aRest.y - 1.484) / 0.018, 2.0)), k = exp(-pow((ax - 0.042) / 0.016, 2.0) - pow((aRest.y - 1.508) / 0.016, 2.0));
    transformed += uSize * vec3(sx * (-0.0012 * b * uMood.x + m * (0.0022 * uMood.y + 0.0035 * uMood.w)), 0.0052 * b * uMood.x + 0.0050 * o * uMood.z + 0.0038 * m * uMood.y + 0.0022 * k * max(0.0, uMood.y), 0.0026 * k * max(0.0, uMood.y) - 0.0016 * m * (abs(uMood.y) + uMood.w)); }
  #ifdef HAIR // which way the strands run, smooth from triangle to triangle
  vCover = normalMatrix * mat3(skinMatrix) * aCover;
  #endif
  vec3 still = transformed; float front = smoothstep(0.03, 0.10, aRest.z) * smoothstep(0.17, 0.13, abs(aRest.x));
  float c = exp(-pow((aRest.y - 1.20) / 0.09, 2.0)), a = exp(-pow((aRest.y - 1.02) / 0.075, 2.0));
  float rise = 1.0 - 0.92 * (aRest.x > 0.0 ? uStill.x : uStill.y) * smoothstep(0.0, 0.03, abs(aRest.x)) * smoothstep(1.08, 1.14, aRest.y); // a side whose lung is down hardly moves
  transformed += vec3(0.0, 0.22, 1.0) * uBreath * front * (0.013 * c + 0.016 * a) * rise;
  transformed += objectNormal * uAnkle * (0.0135 * exp(-pow((aRest.y - 0.115) / 0.055, 2.0)) + 0.006 * smoothstep(0.10, 0.05, aRest.y) * smoothstep(0.02, 0.09, aRest.z)) * step(aRest.y, 0.35);
  transformed -= vec3(0.0, 0.22, 1.0) * uBreath * 0.024 * uFlail.w * (1.0 - smoothstep(0.035, 0.085, distance(aRest, uFlail.xyz))); // a loose section moves the other way
  transformed.z += uBelly * 0.05 * exp(-(pow(aRest.x / 0.125, 2.0) + pow((aRest.y - 1.03) / 0.085, 2.0))) * smoothstep(0.02, 0.09, aRest.z);
  { float k = aRest.x > 0.0 ? uKnee.x : uKnee.y; if (k > 0.0) { vec3 q = vec3(abs(aRest.x), aRest.yz) - vec3(0.150, 0.452, 0.09), o = q - vec3(0.044, 0.004, -0.022); transformed += objectNormal * k * (0.040 * exp(-dot(o, o) / 0.00085) - 0.024 * exp(-dot(q, q) / 0.00085)); } } // a kneecap that has slid to the outside
  float s = exp(-(aRest.x * aRest.x / 0.004 + pow(aRest.y - 1.19, 2.0) / 0.006));
  transformed.z -= uPress * front * (s + 0.25 * c);
  if (uInj.w > 0.0) { // swelling, and the bend of a broken bone
    vec3 q = aRest - uInj.xyz; float d = length(q);
    transformed += objectNormal * uInj.w * 0.0085 * exp(-d * d / 0.0016);
    float t = dot(q, uInjAx); transformed += uInjDir * exp(-t * t / 0.0012) * smoothstep(0.12, 0.08, d);
  }
#ifndef HAIR
  if ((aCover.x > 0.5 && !openAt(aRest, 0)) || (aCover.y > 0.5 && !openAt(aRest, 1)) || (aCover.z > 0.5 && !openAt(aRest, 2))) transformed -= objectNormal * uTuck; // skin under clothes sits a little lower, and lower still on the simpler bodies further off
#endif
  transformed = mix(still, transformed, uSize); // a child's chest rises less than a grown-up's
}
`;
// Nothing sinks into the ground: skirts, hair and soft flesh spread out on it instead.
const GROUND = `
vec4 wp = modelMatrix * vec4(transformed, 1.0); wp.y = max(wp.y, 0.004 + 0.12 * min(0.0, 0.03 * wp.y));
vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
// uOver: how much nearer this is drawn, in the same place on screen. x all of it (hats, scarves), y below the knee only, so hands on the lap stay in front (a long skirt), z a shirt or coat, which hangs outside the trousers; eased in, or the contact shading sees a step and draws a dirty line across the back. w: 1 for only the shirt half of an outfit made in one piece. Numbers, not defines: each define would be one more shader to build while loading.
float over = uOver.x + uOver.y * smoothstep(0.56, 0.44, aRest.y) + uOver.z * smoothstep(1.24, 1.03, aRest.y) * smoothstep(0.28, 0.24, abs(aRest.x)) * (1.0 - uOver.w * step(0.5, aPart));
if (over > 0.0) { vec4 near = projectionMatrix * vec4(mvPosition.xyz * (1.0 - over / max(0.2, length(mvPosition.xyz))), 1.0); gl_Position.z = near.z / near.w * gl_Position.w; }
`;
const FRAG_HEAD = `
varying vec3 vRest, vCover; varying float vPart, vHem;
uniform vec4 uSpot; uniform float uSpotSide; uniform float uHover, uSel, uPale, uCyan, uFlush, uWet, uWoundR, uSoak, uScalp, uExposed[23], uGrey, uAnkle, uFrost;
uniform vec3 uWound, uHair, uMeanA, uMeanB, uTintA, uTintB, uLip;
uniform vec4 uMk[12], uMt[12]; uniform vec3 uMe[12]; uniform float uVein, uTime, uFoam, uSoiled; uniform vec3 uMouthK, uInjAx; float gPore = 0.5, gH = 0.0, gWet = 0.0, gScalp = 0.0, gLock = 0.5; // height of the skin's surface, and how wet it is
uniform vec4 uBand, uPad, uBruise, uMark; uniform float uMarkK; uniform vec3 uBO, uBD, uBN; uniform vec2 uPupil, uGaze;
float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
${GLSL_BEARD}${HELP}
uniform float uNeck, uInner; uniform vec2 uStrap; uniform vec4 uLock, uBend, uWovenA, uWovenB; uniform vec2 uBeard; uniform vec3 uFine; uniform float uUnder; uniform vec3 uSkinMean, uThread; uniform sampler2D uWeave; float gFold = 0.0, gThin = 0.0; uniform vec4 uEyeA, uEyeB; uniform vec3 uEyeC; uniform vec4 uLost; uniform vec2 uShin;
${GLSL_REGION}
uniform float uCutTop, uCutBottom;
// Is this layer out of the way here? 0 shirt, 1 trousers or skirt, 2 shoes. A shirt lifts without the waistband.
bool openAt(vec3 p, int layer) {
  if (layer == 2) return uExposed[p.x > 0.0 ? 21 : 22] > 0.5;
  int r = wornAt(p); bool low = r == 5 || r > 14;
  if (layer == 0) return uCutTop > 0.5 || (!low && uExposed[r] > 0.5);
  return uCutBottom > 0.5 || (low && uExposed[r > 20 ? r - 2 : r] > 0.5);
}
uniform float uLayer;
// uBand: from, to (along uBD from uBO), limit along uBN, whether that limit applies. uPad: centre, radius.
bool clipped(vec3 p) {
  float n = 0.004 * (n3(p * 90.0) - 0.5), t = dot(p - uBO, uBD) + n;
  return (uBand.y > uBand.x && (t < uBand.x || t > uBand.y)) || (uBand.w > 0.5 && dot(p - uBO, uBN) > uBand.z) || (uPad.w > 0.0 && distance(p, uPad.xyz) + n > uPad.w);
}
`;
const LOCKS = `vec2 su = vMapUv * vec2(760.0, 9.0), sw = fwidth(su); gLock = mix(0.5, 0.6 * n3(vec3(su, 1.0)) + 0.4 * n3(vec3(su * vec2(2.3, 1.4), 7.0)), 1.0 - smoothstep(0.5, 1.3, sw.x));`; // single strands, close up
/** Close up, a modelled style ends hair by hair: towards its free edge each strand stops at its own length. */
const ENDS = `\n#ifdef USE_COLOR_ALPHA\n{ float e = clamp((vColor.a - 0.3) / 0.7, 0.0, 1.0), near = 1.0 - smoothstep(0.5, 1.3, sw.x), one = smoothstep(0.25, 0.75, gLock); if (e < 1.0) diffuseColor.a *= mix(smoothstep(0.0, 0.6, e), smoothstep(0.0, 0.22, e * 1.15 - 0.85 * one), near) / max(0.3, vColor.a); }\n#endif\n`;
const FRAG = {
  skin: `
  {
    vec3 p = vRest; float ax = abs(p.x);
    if ((vCover.x > 1.5 && !openAt(p, 0)) || (vCover.y > 1.5 && !openAt(p, 1)) || (vCover.z > 1.5 && !openAt(p, 2))) discard;
    vec3 c = diffuseColor.rgb;
    { float in_ = smoothstep(0.1380 - 14.0 * ax * ax, 0.1335 - 14.0 * ax * ax, p.z) * step(0.03, p.z) * step(ax, 0.034) * smoothstep(1.456, 1.459, p.y) * step(p.y, 1.518); c = mix(c, vec3(0.30, 0.065, 0.06) * mix(0.16, 1.0, smoothstep(0.06, 0.135, p.z)), in_); } // the lining of the mouth, darker towards the throat
    if (p.y > 1.51 && p.y < 1.58 && p.z > 0.08) { vec2 e = vec2((ax - 0.031) / 0.0165, (p.y - 1.5455) / 0.0085); float lids = smoothstep(2.3, 1.15, length(e * vec2(1.0, 0.72))) * smoothstep(0.09, 0.11, p.z); vec3 calm = mix(vec3(luma(uSkinMean)), uSkinMean, 0.80) * (luma(c) / max(0.01, luma(uSkinMean))); c = mix(c, calm * mix(vec3(1.0), vec3(1.05, 0.98, 0.97), 0.5), 0.78 * lids); }
    if (p.y > 1.54 && p.z > 0.07) { float brow = smoothstep(1.548, 1.560, p.y) * smoothstep(1.625, 1.600, p.y) * smoothstep(0.07, 0.10, p.z); c = mix(c, mix(vec3(luma(uSkinMean)), uSkinMean, 0.80) * (luma(c) / max(0.01, luma(uSkinMean))), 0.55 * brow); } // grey and orange patches where the brows were painted out // the pictures had eye make-up on: red lids looked sore
    gThin = thin(p);
    float line = 1.462 + 0.155 * smoothstep(-0.02, 0.095, p.z) + 0.006 * (n3(p * 260.0) - 0.5);
    line -= 0.034 * step(1.5, uScalp) * smoothstep(0.042, 0.072, ax) * smoothstep(-0.035, 0.015, p.z); // lower at the sides under thin styles
    float scalp = smoothstep(line - 0.014, line + 0.018, p.y + 0.012 * (n3(p * vec3(700.0, 260.0, 700.0)) - 0.5));
    if (uScalp > 1.5) { float in_ = smoothstep(line - 0.030, line + 0.013, p.y + 0.005 * (n3(p * 90.0) - 0.5)); scalp = clamp(in_ * (1.0 + 0.7 * (1.0 - in_) * (n3(p * vec3(1300.0, 700.0, 1300.0)) - 0.6)), 0.0, 1.0); } // cut short: stubble that thins out into the skin
    scalp *= min(uScalp, 1.0) * (1.0 - smoothstep(0.076, 0.084, ax) * smoothstep(1.592, 1.578, p.y));
    if (uBeard.x >= 0.0) scalp = max(scalp, 0.98 * bearded(p + 0.003 * (n3(p * 700.0) - 0.5), uBeard.x, uBeard.y, 0.017) * (0.8 + 0.2 * n3(p * 1300.0))); // stubble round a beard
    gScalp = scalp; float pale = smoothstep(0.10, 0.36, luma(uHair)); vec3 root = mix(mix(uHair, vec3(luma(uHair)) * vec3(1.16, 0.97, 0.72), 0.22 * pale), vec3(luma(uHair)) * 0.8 + vec3(0.27, 0.265, 0.255), clamp(uGrey * 1.1, 0.0, 1.0) * 0.8); c = mix(c, root * (0.62 + 0.14 * pale + (0.5 - 0.22 * pale) * n3(p * vec3(900.0, 500.0, 900.0))), scalp * 0.98); vec3 hair0 = c;
    float face = step(1.43, p.y) * smoothstep(0.08, 0.11, p.z);
    float cheek = exp(-(pow((ax - 0.045) / 0.020, 2.0) + pow((p.y - 1.513) / 0.017, 2.0))) * face;
    c = mix(c, mix(c * vec3(1.10, 0.70, 0.66), c * vec3(1.50, 0.80, 0.86) + vec3(0.050, 0.004, 0.010), 1.0 - smoothstep(0.07, 0.30, luma(c))) /* dark skin: a deeper, warmer red, since it has little green or blue to lose */, min(1.0, cheek * 1.1 + 0.35 * face + step(p.y, 1.43) * 0.22) * uFlush * (1.0 - uPale));
    float lip = exp(-pow(pow(p.x / 0.0265, 2.0) + pow((p.y - 1.4780) / (p.y > 1.4780 ? 0.0108 : 0.0125), 2.0), 2.2)) * smoothstep(0.122, 0.136, p.z); // both lips: they part at 1.478
${PALLOR}${SWEAT}
    c = mix(c, hair0, 0.95 * gScalp * gScalp * gScalp); // skin goes pale, hair does not
    float tips = smoothstep(0.445, 0.475, ax) * step(0.9, p.y) + smoothstep(0.062, 0.074, ax) * step(1.49, p.y) * step(p.y, 1.60) * 0.6;
    { float g = luma(c), deep = 1.0 - smoothstep(0.07, 0.30, g), beds = min(1.0, lip + 0.8 * tips); c = mix(c, g * vec3(0.90, 0.90, 1.14) + deep * beds * vec3(0.006, 0.010, 0.034), uCyan * clamp(0.26 + 0.62 * lip + 0.5 * tips, 0.0, 0.88)); } // on dark skin it shows at the lips and nails, a grey blue
    if (uBruise.w > 0.0) {
      float b = distance(p, uBruise.xyz) + 0.018 * (n3(p * 45.0) - 0.5);
      c = mix(c, c * vec3(1.02, 0.58, 0.58), 0.6 * uBruise.w * (1.0 - smoothstep(0.008, 0.042, b)) * (0.6 + 0.5 * n3(p * 120.0))); // minutes old, so red rather than purple
      c = mix(c, c * vec3(1.05, 0.72, 0.66), uBruise.w * 0.5 * (1.0 - smoothstep(0.03, 0.06, b)));
    }
    if (uMark.w > 0.0) { // burns, frozen skin, soot and splashes. uMarkK: 1 heat, 2 chemical, 3 electric, 4 frost, 5 soot, 6 splashed eyes
      vec3 mp = p; if (uMarkK > 4.5) mp.x = ax; float d = distance(mp, uMark.xyz) + uMark.w * (0.5 * (n3(p * 38.0) - 0.5) + 0.25 * (n3(p * 110.0) - 0.5)), in_ = 1.0 - smoothstep(uMark.w * 0.7, uMark.w, d), mid = 1.0 - smoothstep(uMark.w * 0.3, uMark.w * 0.55, d), bl = smoothstep(0.55, 0.62, n3(p * 85.0));
      if (uMarkK < 1.5) { c = mix(c, vec3(0.52, 0.09, 0.07), in_ * 0.72); c = mix(c, vec3(0.80, 0.55, 0.42), mid * bl * 0.7); }
      else if (uMarkK < 2.5) { c = mix(c, vec3(0.50, 0.16, 0.08), in_ * 0.6); c = mix(c, vec3(0.62, 0.50, 0.26), mid * (0.35 + 0.4 * bl)); }
      else if (uMarkK < 3.5) { c = mix(c, vec3(0.72, 0.62, 0.52), in_ * 0.75); c = mix(c, vec3(0.10, 0.07, 0.06), mid * 0.85); }
      else if (uMarkK < 4.5) { c = mix(c, vec3(0.80, 0.80, 0.80), in_ * 0.8); c = mix(c, vec3(0.62, 0.66, 0.74), mid * bl * 0.5); }
      else if (uMarkK < 5.5) c = mix(c, mix(vec3(0.02), vec3(0.17, 0.165, 0.16), smoothstep(0.45, 0.6, n3(p * 60.0))), in_ * (0.5 + 0.4 * n3(p * 90.0)));
      else c = mix(c, vec3(0.60, 0.12, 0.10), in_ * 0.6);
    }
    { // marks on the skin, by kind: see visible.js
      vec3 N = normalize(cross(dFdx(p), dFdy(p))); // real underwear covers what it should, so nothing is left out here
      for (int i = 0; i < 12; i++) {
        int t = int(uMt[i].x + 0.5); if (t == 0) break; float r = uMk[i].w, k = uMt[i].y, s = uMt[i].z; vec3 a = uMk[i].xyz, q = p - a;
        float d = length(q); if (d > r * 3.0 + 0.09) continue;
        if (uMt[i].w > 0.5) { vec3 e = uMe[i] - a; float u = clamp(dot(q, e) / dot(e, e), 0.0, 1.0); vec3 f = q - e * u; f -= N * clamp(dot(f, N), -0.02, 0.02); d = length(f) + 0.35 * r * (n3(p * 150.0 + s) - 0.5) + 0.25 * r * u; } else { if (d > r * 2.2) continue; q -= N * dot(q, N); }
        vec3 T = normalize(cross(N, vec3(0.13, 1.0, 0.21))), B = cross(N, T); float n = n3(p * 75.0 + s), w = d / r + 0.45 * (n - 0.5), m = (1.0 - smoothstep(0.72, 1.08, w)) * k;
        if (t == 1) { c = mix(c, c * vec3(1.06, 0.66, 0.62), 0.75 * m); gH += 0.0014 * m; }
        else if (t == 2) { c = mix(c, c * vec3(0.46, 0.33, 0.55) + vec3(0.016, 0.0, 0.03), m * (0.6 + 0.4 * n3(p * 130.0))); c = mix(c, c * vec3(1.05, 0.75, 0.7), k * 0.5 * (1.0 - smoothstep(0.9, 1.4, w)) * (1.0 - m)); }
        else if (t == 3) c = mix(c, c * vec3(0.93, 0.84, 0.46), 0.8 * m);
        else if (t == 4) { float g1 = n3(vec3(dot(q, T) * 1500.0, dot(q, B) * 130.0, s)), g2 = n3(vec3(dot(q, T) * 420.0, dot(q, B) * 60.0, s + 9.0)); c = mix(c, c * vec3(1.1, 0.6, 0.55), 0.6 * m); c = mix(c, vec3(0.34, 0.035, 0.03) * (0.7 + 0.6 * n), m * smoothstep(0.5, 0.72, g1 * 0.6 + g2 * 0.55)); gWet = max(gWet, 0.35 * m); }
        else if (t == 5) { c = mix(c, c * vec3(1.05, 0.62, 0.58), 0.7 * m); float h = 1.0 - smoothstep(0.0022, 0.0032, d); c = mix(c, vec3(0.05, 0.0, 0.0), h); c = mix(c, vec3(0.26, 0.012, 0.012), (1.0 - smoothstep(0.004, 0.0062, d + 0.004 * (n3(p * 300.0) - 0.5))) * (1.0 - h)); gWet = max(gWet, 1.0 - smoothstep(0.004, 0.006, d)); }
        else if (t == 6) { float b = smoothstep(0.54, 0.68, n3(p * 105.0 + s)) * m; c = mix(c, c * vec3(1.12, 0.5, 0.42) + vec3(0.03, 0.0, 0.0), 0.85 * m); c = mix(c, c * vec3(1.25, 1.5, 1.35) + vec3(0.07, 0.05, 0.03), 0.65 * b); gH += 0.002 * b; gWet = max(gWet, 0.3 * m + 0.6 * b); }
        else if (t == 7) { vec3 A = normalize(T + 0.6 * B); float u = dot(q, A), v = length(q - A * u) + 0.0016 * (n3(p * 420.0) - 0.5), open = sqrt(max(0.0, 1.0 - pow(u / r, 2.0))); c = mix(c, c * vec3(1.08, 0.6, 0.55), (1.0 - smoothstep(0.002, 0.007, v)) * step(abs(u), r * 1.1) * 0.7); float o = 1.0 - smoothstep(0.0018 * open, 0.0026 * open + 0.0002, v); c = mix(c, vec3(0.2, 0.008, 0.01), o); gWet = max(gWet, o); gH -= 0.0012 * o; }
        else if (t == 8) { float f = n3(p * 88.0 + s) + 0.1 * (n3(p * 200.0) - 0.5), h = smoothstep(0.52, 0.66, f) * smoothstep(1.15, 0.7, d / r) * k, in_ = smoothstep(0.64, 0.74, f); c = mix(c, c * vec3(1.14, 0.62, 0.6), 0.75 * smoothstep(0.45, 0.6, f) * smoothstep(1.2, 0.6, d / r)); c = mix(c, c * vec3(1.12, 1.28, 1.24) + 0.02, 0.6 * h * in_); gH += 0.0022 * h; }
        else if (t == 9) { vec3 v = normalize(vec3(sign(p.x) * 0.52, -0.46, 0.72)); v = normalize(v - N * dot(v, N)); c = mix(c, c * vec3(0.66, 0.5, 0.6), 0.55 * m * n); for (int j = 0; j < 6; j++) { float e = length(q - v * (float(j) - 2.5) * 0.0062 - cross(N, v) * 0.0022 * sin(float(j) * 2.4)); c = mix(c, c * vec3(1.0, 0.5, 0.5), 0.6 * (1.0 - smoothstep(0.0012, 0.0028, e))); c = mix(c, vec3(0.13, 0.015, 0.012), 1.0 - smoothstep(0.0007, 0.0012, e)); } }
        else if (t == 10) { vec2 b = abs(vec2(dot(q, T), dot(q, B))) - r * vec2(0.82, 0.62); float e = length(max(b, 0.0)) - 0.003, in_ = 1.0 - smoothstep(-0.0004, 0.0004, e); c = mix(c, c * 0.72, 1.0 - smoothstep(0.0, 0.0022, e)); c = mix(c, vec3(0.66, 0.5, 0.35) * (0.97 + 0.05 * n3(p * 900.0)), in_); gH += 0.0016 * in_; gWet = max(gWet, 0.25 * in_); }
        else if (t == 11) { vec3 A = normalize(B - 0.3 * T); float u = dot(q, A), v = length(q - A * u - T * 0.002 * sin(u * 260.0)); float o = (1.0 - smoothstep(0.0009, 0.0021, v)) * step(abs(u), r) * k; c = mix(c, c * vec3(1.22, 1.16, 1.15) + 0.03, 0.6 * o); gH += 0.0008 * o; }
        else if (t < 15) { float o = 1.0 - smoothstep(0.75, 1.0, d / r); vec3 f = t == 12 ? c * 0.96 + 0.015 : t == 13 ? mix(c, vec3(0.62, 0.16, 0.13), 0.42) : vec3(0.2, 0.006, 0.007); c = mix(c, f, o); gWet = max(gWet, o); gH += 0.0011 * o * (1.0 - pow(d / r, 2.0)); }
        else if (t == 15) c = mix(c, vec3(0.012, 0.011, 0.01), (1.0 - smoothstep(0.25, 1.1, w)) * (0.45 + 0.75 * n3(p * 240.0)) * k);
        else if (t == 16) { // air is drawn in and bubbles out
          c = mix(c, vec3(0.2, 0.006, 0.008) * (0.8 + 0.4 * n), 0.95 * (1.0 - smoothstep(0.8, 1.05, w))); float h = 1.0 - smoothstep(0.0036, 0.005, d + 0.002 * (n - 0.5)); c = mix(c, vec3(0.02, 0.0, 0.0), h);
          vec2 g = vec2(dot(q, T), dot(q, B)) / 0.0036 + floor(uTime * 5.0) * vec2(3.0, 7.0), id = floor(g); float z = h31(vec3(id, 3.0)), b = length(fract(g) - 0.5), foam = step(0.42, z) * (1.0 - smoothstep(0.62, 0.8, d / r)) * uFoam; float ring = foam * smoothstep(0.26, 0.38, b) * (1.0 - smoothstep(0.42, 0.5, b)), fill_ = foam * (1.0 - smoothstep(0.4, 0.46, b));
          c = mix(c, vec3(0.55, 0.16, 0.15), 0.6 * fill_); c = mix(c, vec3(0.85, 0.55, 0.52), 0.8 * ring); gH += 0.0025 * fill_; gWet = max(gWet, 1.0 - smoothstep(0.8, 1.0, w)); }
        else if (t == 17) { // bone through the skin
          c = mix(c, vec3(0.24, 0.008, 0.01) * (0.8 + 0.5 * n), 1.0 - smoothstep(0.85, 1.05, w + 0.25 * (n3(p * 210.0) - 0.5))); vec3 A = normalize(uInjAx - N * dot(uInjAx, N)); float u = dot(q, A), v = length(q - A * u), e = length(vec2(u / 0.0125, v / 0.0052)) + 0.3 * (n3(p * 330.0) - 0.5); float o = 1.0 - smoothstep(0.85, 1.0, e); c = mix(c, vec3(0.03, 0.0, 0.0), 1.0 - smoothstep(1.0, 1.35, e)); c = mix(c, mix(vec3(0.78, 0.68, 0.5), vec3(0.6, 0.22, 0.16), 0.45 * smoothstep(0.35, 0.95, e)), o); gH += 0.007 * o * (1.0 - 0.4 * e); gWet = max(gWet, 1.0 - smoothstep(0.85, 1.05, w)); }${LOOK}
      }
      if (uVein > 0.01 && p.y > 1.355 && p.y < 1.48 && ax > 0.018) { vec3 v0 = vec3(0.044, 1.474, 0.05), e = vec3(0.043, 1.366, 0.062) - v0, q = vec3(ax, p.yz) - v0; float u = clamp(dot(q, e) / dot(e, e), -0.1, 1.0), d; vec3 f = q - e * u - vec3(0.0, 0.0, 0.0025 * sin(u * 8.0)); vec3 Na = vec3(0.6, 0.0, 0.8); f -= Na * clamp(dot(f, Na), -0.03, 0.03); d = length(f); float v = (1.0 - smoothstep(0.0016, 0.0068, d)) * smoothstep(1.478, 1.455, p.y) * smoothstep(1.356, 1.372, p.y); c = mix(c, c * vec3(0.66, 0.74, 0.96), 0.6 * v * uVein); gH += 0.0038 * v * uVein; }
    }
    if (uWoundR > 0.0) {
      float w = distance(p, uWound) + uWoundR * (0.75 * (n3(p * 34.0) - 0.5) + 0.35 * (n3(p * 95.0) - 0.5)) + 0.004 * (n3(p * 260.0) - 0.5);
      c = mix(c, vec3(0.17, 0.004, 0.005) * (0.8 + 0.4 * n3(p * 90.0)), 0.96 * (1.0 - smoothstep(uWoundR * 0.84, uWoundR, w)));
      vec3 q = p - uWound; float e = length(vec3(q.x * 0.55 + q.y * 0.25, q.y * 0.55, q.z * 2.0)) + 0.002 * (n3(p * 300.0) - 0.5);
      c = mix(c, vec3(0.30, 0.03, 0.022), 1.0 - smoothstep(0.009, 0.011, e)); c = mix(c, vec3(0.07, 0.0, 0.0), 1.0 - smoothstep(0.004, 0.0075, e));
    }
    if (uFrost > 0.0) { // rime where breath froze, round the nose and mouth, and thinly on the brow and cheeks. Sparse, so the skin's own colour still shows
      float breath = exp(-(pow(p.x / 0.034, 2.0) + pow((p.y - 1.492) / 0.022, 2.0))) * face, g = 0.5 * n3(p * 260.0) + 0.5 * n3(p * 900.0);
      c = mix(c, vec3(0.74, 0.80, 0.86), uFrost * 0.85 * smoothstep(0.66 - 0.14 * breath, 0.80 - 0.12 * breath, g) * clamp(0.35 * face + breath + 0.25 * smoothstep(0.44, 0.5, ax), 0.0, 1.0)); }
    c *= 0.955 + 0.06 * n3(p * 210.0) + 0.03 * n3(p * 46.0); // never one flat colour. Light and dark only, no change of hue, so nothing looks like a finding
    diffuseColor.rgb = c;
  }`,
  cloth: `
  {
    vec3 p = vRest; int rg = regionOf(p); // uLayer: 0 parts as drawn, 1 one piece split at the waist, 2 shoes
    if (uNeck > 0.5 && p.y >  1.366 + 0.35 * max(0.0, 0.045 - p.z) + 2.0 * max(0.0, abs(p.x) - 0.075)) discard; // the coat's own collar is cut away in a clean line
    if (uInner > 0.5) { if (!openAt(p, vPart > 0.5 ? 1 : 0) || (vPart < 0.5 && (p.x > 0.0 ? uStrap.x : uStrap.y) > 0.5 && p.y > mix(1.262, 1.2385, smoothstep(0.060, 0.110, p.z)))) discard; } else if (openAt(p, uLayer > 1.5 ? 2 : uLayer > 0.5 ? (p.y > 0.945 || (rg > 6 && rg < 15) ? 0 : 1) : vPart > 0.5 ? 1 : 0)) discard;
    vec3 c = diffuseColor.rgb, m = vPart > 0.5 ? uMeanB : uMeanA, t = vPart > 0.5 ? uTintB : uTintA;
    if (uInner > 0.5) { float w = vPart > 0.5 && p.y > 0.93 ? 0.962 - p.y : 9.0, on = max(1.0 - smoothstep(0.0075, 0.0088, vHem), 1.0 - smoothstep(0.0250, 0.0262, w)); c *= 1.0 + on * (0.34 + 0.16 * sin(vRest.y * 5200.0) * (1.0 - smoothstep(0.3, 1.0, fwidth(vRest.y) * 1600.0)) * step(w, 1.0)); } // elastic along the edges, and a wider band at the waist
    if (t.x >= 0.0) { float k = luma(c) / max(0.004, luma(m)); c = t * clamp(mix(1.0, k, 0.9 - uThread.z), 0.12, 3.2); }
    c *= 0.97 + 0.05 * n3(p * vec3(30.0, 18.0, 30.0));
    if (!gl_FrontFacing) c *= 0.55; // the inside is in the dark
#ifndef PLAIN
    { float kind = vPart > 0.5 ? uThread.x : uThread.y, clear = kind > 0.5 && vHem < 0.03 ? 1.0 - smoothstep(0.0007, 0.0020, fwidth(vHem)) : 0.0; if (clear > 0.0) { // worn along the edge, darker where the hem is folded under, and the thread itself
      float e = vHem, rub = (1.0 - smoothstep(0.0, 0.0030, e)) * smoothstep(0.35, 0.65, n3(p * 120.0)), k = luma(c); c *= 1.0 - 0.10 * exp(-pow((e - 0.0235) / 0.003, 2.0)) * clear; c = mix(c, vec3(k) * 0.35 + c * 1.15 + 0.02, 0.55 * rub * clear * (kind > 1.5 ? 1.0 : 0.45));
      float d = dash(p), line = 1.0 - smoothstep(0.00035, 0.00085, abs(e - 0.0145)); if (kind > 1.5) line = max(line, 1.0 - smoothstep(0.00035, 0.00085, abs(e - 0.0205))); c = mix(c, kind > 1.5 ? vec3(0.44, 0.25, 0.09) : k > 0.12 ? c * 0.66 : c * 1.5 + 0.018, line * d * 0.85 * clear); } }
#endif
    if (uWoundR > 0.0) {
      float w = distance(p, uWound) + uWoundR * (0.9 * (n3(p * 26.0) - 0.5) + 0.35 * (n3(p * 80.0) - 0.5));
      c = mix(c, c * 0.25 + vec3(0.055, 0.003, 0.004), 0.94 * (1.0 - smoothstep(uWoundR * 0.95, uWoundR * 1.5, w)));
    }
    if (uSoiled > 0.0 && p.y < 0.96 && p.y > 0.5) { float w = length(vec2(abs(p.x) * 0.95, p.y > 0.84 ? (p.y - 0.84) * 2.3 : (0.84 - p.y) * 0.62)) + 0.045 * (n3(p * 24.0) - 0.5) + 0.012 * (n3(p * 90.0) - 0.5), m = uSoiled * (1.0 - smoothstep(0.105, 0.122, w)); c = mix(c, c * vec3(0.46, 0.45, 0.42), m); gWet = 0.8 * m; }
    if (uFrost > 0.0) { float up = inverseTransformDirection(normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), viewMatrix).y, fine = smoothstep(0.30, 0.72, 0.6 * n3(p * 640.0) + 0.4 * n3(p * 1500.0)), drift = 0.62 + 0.38 * smoothstep(0.3, 0.7, n3(p * 16.0)); c = mix(c, vec3(0.72, 0.78, 0.84), uFrost * smoothstep(-0.35, 1.0, up) * drift * (0.26 + 0.46 * fine)); } // rime, thickest on whatever faces the sky
    diffuseColor.rgb = c;
  }`,
  hair: `{ ${LOCKS}${ENDS}float k = luma(diffuseColor.rgb) / max(0.004, luma(uMeanA)) * (0.58 + 0.84 * gLock), fair = smoothstep(0.10, 0.36, luma(uHair)); k = mix(k, 0.25 + 0.72 * k, 0.75 * fair); vec3 own = mix(uHair, vec3(luma(uHair)) * vec3(1.16, 0.97, 0.72), 0.22 * fair); diffuseColor.rgb = mix(own, vec3(luma(uHair)) * 0.8 + vec3(0.27, 0.265, 0.255), clamp(uGrey * (0.85 + 0.5 * vPart), 0.0, 1.0) * (0.55 + 0.45 * n3(vRest * vec3(500.0, 60.0, 400.0)))) * clamp(k, 0.15, 2.6);
    if (uFrost > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.70, 0.76, 0.82), uFrost * (0.34 + 0.44 * smoothstep(0.30, 0.70, 0.7 * n3(vRest * vec3(900.0, 260.0, 900.0)) + 0.3 * n3(vRest * 70.0)))); } ${MATTED}`,
  layers: `{ float t = vColor.r, size = uLock.x, curl = uLock.y; vec3 q = vRest, a = normalize(vCover + 1e-5); float px = length(fwidth(q)) / size; // vRest is the root, the same for a strand in every layer
    { vec3 b = q * 62.0; float ph = 6.28 * n3(b), r = curl * size * (0.5 + 1.5 * t) * 1.3; q += r * vec3(sin(ph * 2.0 + t * 9.0), cos(ph * 3.0 + t * 8.0), sin(ph * 2.5 - t * 9.0)); }
    vec3 w = q - vec3(0.0, 1.60, 0.03), flow = normalize(a + 1e-5); float straight = (1.0 - curl) * 0.9; w -= flow * dot(w, flow) * straight; // straight hair: long thin locks lying the way it is combed
    vec3 g = w / size, c = floor(g); float one = h31(c), fine = n3(w * 1500.0), tuft = mix(0.45 * n3(w * 620.0) + 0.55 * n3(w * 230.0), n3(vRest * 130.0), curl), d = length(fract(g) - 0.5 - 0.22 * (vec3(h31(c + 7.1), h31(c + 3.7), h31(c + 5.3)) - 0.5)), far = smoothstep(0.5, 1.4, px);
    float tip = (0.52 + 0.48 * mix(one, 0.62, far)) * mix(0.62 + 0.55 * tuft, 1.0, 0.35), edge = 1.0 - smoothstep(0.45, 0.80, abs(dot(normalize(vNormal), normalize(vViewPosition)))); tip = mix(tip, 0.66 + 0.40 * (0.65 * n3(vRest * 75.0) + 0.35 * n3(vRest * 210.0)), edge); float body = mix(0.80 - 0.50 * t / max(0.05, tip) - d, tip - t, max(far, 0.7 * edge)); // seen edge on, the layers close up into tufts that are whole from root to tip, or the ground shines through between them
    if (t > 0.1 && (t > tip || body < 0.0)) discard; float dense = uLock.z < 0.0 ? vColor.g : bearded(vRest, uLock.z, uLock.w, -0.005); if (dense < 0.12 + 0.6 * mix(one, n3(vRest * 900.0), 0.5)) discard;
    gLock = mix(one, 0.5, far); float fair = smoothstep(0.10, 0.36, luma(uHair)), k = mix(0.34, 1.12, smoothstep(0.0, 0.95, t / max(0.3, tip))) * (0.74 + 0.5 * gLock) * mix((0.62 + 0.42 * fine) * (0.72 + 0.72 * tuft), 0.82 + 0.34 * tuft, curl) ; k *= mix(1.0, 0.62 + 0.62 * n3(vRest * 210.0), edge); k = mix(k, 0.30 + 0.68 * k, 0.6 * fair); k = mix(k, 0.88, 0.92 * (1.0 - min(smoothstep(0.06, 0.34, vColor.b), uLock.z < 0.0 ? smoothstep(0.55, 1.0, vColor.g) : 1.0))); // no dark seam where the strands begin
    vec3 own = mix(uHair, vec3(luma(uHair)) * vec3(1.16, 0.97, 0.72), 0.22 * fair); diffuseColor.rgb = mix(own, vec3(luma(uHair)) * 0.8 + vec3(0.27, 0.265, 0.255), clamp(uGrey * (0.85 + 0.5 * vPart), 0.0, 1.0) * (0.66 + 0.16 * one + 0.24 * tuft)) * k; diffuseColor.a = 1.0;
    if (uFrost > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.70, 0.76, 0.82), uFrost * (0.34 + 0.44 * smoothstep(0.30, 0.70, one))); } ${MATTED}`,
  stray: `{ float fair = smoothstep(0.10, 0.36, luma(uHair)), px = fwidth(vColor.b); gLock = vColor.r; vec3 own = mix(uHair, vec3(luma(uHair)) * vec3(1.16, 0.97, 0.72), 0.22 * fair); diffuseColor.rgb = mix(own, vec3(luma(uHair)) * 0.8 + vec3(0.27, 0.265, 0.255), step(vColor.r, uGrey * 0.95)) * (0.95 + 0.35 * vColor.r);
    diffuseColor.a = (0.95 - 0.6 * vColor.g) * clamp(1.0 / max(0.6, px), 0.0, 1.0) * (1.0 - smoothstep(0.9, 1.7, vViewPosition.z)); if (diffuseColor.a < 0.02) discard; }`,
  strip: `{ float fair = smoothstep(0.10, 0.36, luma(uHair)), t = vColor.g, u = vColor.b * 7.0, px = fwidth(u), id = floor(u), one = h31(vec3(id, vColor.r * 91.0, 3.0)), soft = smoothstep(0.35, 1.0, px), d = abs(fract(u) - 0.5 + 0.25 * (one - 0.5)); // seven hairs, each with its own length
    float hair = (1.0 - smoothstep(0.16, 0.34 + px * 0.5, d)) * step(t, 0.55 + 0.45 * one), a = mix(hair, 0.42, soft) * smoothstep(0.0, 0.14, t) * smoothstep(1.02, 0.70, t) * smoothstep(0.0, 0.12, vColor.b) * smoothstep(1.0, 0.88, vColor.b); gLock = mix(one, 0.5, soft);
    vec3 own = mix(uHair, vec3(luma(uHair)) * vec3(1.16, 0.97, 0.72), 0.22 * fair); diffuseColor.rgb = mix(own, vec3(luma(uHair)) * 0.8 + vec3(0.27, 0.265, 0.255), clamp(uGrey * (0.85 + 0.5 * vPart), 0.0, 1.0) * (0.55 + 0.45 * one)) * vColor.a * (0.72 + 0.55 * gLock); diffuseColor.a = a * 0.9; if (diffuseColor.a < 0.03) discard; } ${MATTED}`,
  eye: `diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.98, 0.95, 0.92), 0.35); { float g = luma(diffuseColor.rgb), vivid = smoothstep(0.02, 0.16, max(diffuseColor.b, diffuseColor.g) - diffuseColor.r); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(g), diffuseColor.rgb, 0.52) * 0.62, vivid); } { vec3 c = diffuseColor.rgb; float warm = smoothstep(0.22, 0.50, (c.r - c.g) / max(0.01, c.r)) * smoothstep(0.62, 0.40, c.r); diffuseColor.rgb = mix(c, vec3(0.86, 0.52, 0.30) * c.r, 0.85 * warm); /* brown, not red */ }; { vec2 e = vec2((abs(vRest.x) - 0.031) / 0.0165, (vRest.y - 1.5455) / 0.0075); diffuseColor.rgb *= mix(0.42, 1.0, smoothstep(1.25, 0.35, length(e * vec2(1.0, 0.8)))) * mix(1.0, 0.6, smoothstep(0.25, 1.0, e.y)); }${EYE_LOOK}`, // the lids shade the white of the eye
  teeth: `{ vec3 c = diffuseColor.rgb; float white = smoothstep(0.62, 0.8, min(c.g, c.b) / max(0.01, c.r)), f = n3(vRest * 420.0); c *= mix(vec3(1.0), vec3(1.42, 1.30, 1.10), white); // in the shade of the mouth they came out blue-grey
    if (uMouthK.x > 0.5 && white > 0.5 && vRest.x > -0.003 && vRest.x < 0.0125 && vRest.z > 0.1 && fract(vRest.x * 110.0) + 0.5 * f > 0.42) discard;
    c = mix(c, vec3(0.3, 0.01, 0.012), uMouthK.x * 0.75 * (1.0 - smoothstep(0.012, 0.03, abs(vRest.x - 0.005))) * smoothstep(0.3, 0.55, f + 0.3 * (1.0 - white)));
    c = mix(c, vec3(0.34, 0.0, 0.008), uMouthK.y * smoothstep(0.34, 0.50, f + 0.2 * (1.0 - white)) * (white > 0.5 ? 0.90 : 0.94));
    c = mix(c, vec3(0.015, 0.013, 0.012), uMouthK.z * smoothstep(0.25, 0.6, f + 0.15)); diffuseColor.rgb = c; }`,
  gauze: `
  { if (clipped(vRest)) discard; float t = n3(vRest * vec3(700.0, 500.0, 700.0));
    diffuseColor.rgb *= 0.84 + 0.2 * t; diffuseColor.rgb *= 0.93 + 0.07 * sin(dot(vRest - uBO, uBD) * 420.0 + vRest.x * 90.0);
    if (uSoak > 0.0) { float w = distance(vRest, uWound) + 0.02 * (n3(vRest * 60.0) - 0.5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.012, 0.014), 1.0 - smoothstep(uSoak * 0.7, uSoak, w)); } }`,
  plain: 'if (clipped(vRest)) discard;',
};
const MAP_EYE = `{ vec2 c = vMapUv.x < 0.5 ? vec2(0.287, 0.298) : vec2(0.708, 0.703), d = vMapUv - c - uGaze; float r = length(d), q = vMapUv.x < 0.5 ? uPupil.x : uPupil.y, R = 0.112;
#ifndef PLAIN
  if (r < R) { vec3 n = normalize(vNormal), v = normalize(vViewPosition), sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), t = (v - n * dot(v, n)) / max(0.35, dot(v, n)) * -0.0017, a = cross(sy, n), b = cross(n, sx); float det = dot(sx, a); if (abs(det) > 0.0) d += (dFdx(vMapUv) * dot(t, a) + dFdy(vMapUv) * dot(t, b)) / det * smoothstep(R, R * 0.72, r); r = length(d); } // the iris lies behind the clear front of the eye, and shifts a little as you move round it
#endif
  float r0 = r; if (r < R) { float s = r < q ? r * 0.036 / q : 0.036 + (r - q) * (R - 0.036) / (R - q); d *= s / max(1e-5, r); }
  diffuseColor *= texture2D(map, c + d);
#ifndef PLAIN
  float ring = smoothstep(R * 0.72, R * 0.97, r0) * (1.0 - smoothstep(R * 1.0, R * 1.10, r0)), in_ = smoothstep(q, q + 0.012, r0) * (1.0 - smoothstep(R * 0.55, R * 0.9, r0)); diffuseColor.rgb *= 1.0 - 0.32 * ring; diffuseColor.rgb *= 1.0 + 0.35 * in_; // dark at its edge, catching the light inside
#endif
  }`;
const FRAG_GLOW = `
{ float vr = float(regionOf(vRest)); float near = uSpot.w <= 0.0 || vRest.x * uSpotSide < 0.0 ? 0.0 : 0.6 * (1.0 - smoothstep(0.55, 1.0, distance(vec3(abs(vRest.x), vRest.yz), uSpot.xyz) / uSpot.w)); float on = max(max(near, uHover > -0.5 && abs(vr - uHover) < 0.5 ? 0.45 : 0.0), uSel > -0.5 && abs(vr - uSel) < 0.5 ? 0.8 : 0.0);
  float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
  totalEmissiveRadiance += vec3(0.66, 0.65, 0.62) * on * (0.04 + 0.55 * rim); }`;
const SKIN_SOFT = `{ // light bleeding through thin skin
  float e = 1.0 - abs(dot(normalize(vViewPosition), normal)); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.055, 0.022, 0.014) * (0.35 + 0.65 * e) * (1.0 - gScalp); }`;

/** Tilt the light wherever the surface is raised: welts, blisters, veins, bone. */
const RAISED = `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, normal), b = cross(normal, sx); float det = dot(sx, a); if (abs(det) > 0.0) { vec3 g = (dFdx(gH) * a + dFdy(gH) * b) / det; normal = normalize(normal - g * min(1.0, 0.75 / max(0.0001, length(g)))); } }`;
/* How light behaves on people. Each adds to the ordinary surface reflection, and none changes the skin's own colour, so pallor, blueness and flushing read the same. */
const LIGHT = {
  // Skin: light spreads a little under the surface, so shadows on it have soft edges. Kept almost colourless: a red edge looked like flushing.
  skin: `void lightOnSkin( const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 C, const in PhysicalMaterial m, inout ReflectedLight R ) {
  RE_Direct_Physical( L, P, N, V, C, m, R ); float nl = dot( N, L.direction ); if (gThin > 0.0) R.directDiffuse += L.color * m.diffuseColor * vec3( 0.34, 0.165, 0.105 ) * gThin * ( 1.0 - 0.75 * uPale ) * smoothstep( 0.1, 1.0, -nl ); vec3 w = vec3( 0.13, 0.095, 0.085 ); R.directDiffuse += L.color * BRDF_Lambert( m.diffuseColor ) * max( vec3( 0.0 ), pow( clamp( ( nl + w ) / ( 1.0 + w ), 0.0, 1.0 ), vec3( 1.5 ) ) - max( nl, 0.0 ) ); }
#undef RE_Direct
#define RE_Direct lightOnSkin`,
  // Hair: a pale highlight and a coloured one, running round the head across the strands.
  hair: `vec3 gStrand; float gShift, gGloss;
void lightOnHair( const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 C, const in PhysicalMaterial m, inout ReflectedLight R ) {
  float nl = dot( N, L.direction ), wrap = clamp( ( nl + 0.2 ) / 1.2, 0.0, 1.0 ); R.directDiffuse += L.color * wrap * wrap * BRDF_Lambert( m.diffuseColor ) * 0.72; vec3 H = normalize( L.direction + V );
  float a = dot( normalize( gStrand + N * ( gShift - 0.06 ) ), H ), b = dot( normalize( gStrand + N * ( gShift + 0.1 ) ), H ); float s1 = pow( sqrt( max( 0.0, 1.0 - a * a ) ), 130.0 ), s2 = pow( sqrt( max( 0.0, 1.0 - b * b ) ), 60.0 );
  R.directSpecular += L.color * wrap * ( vec3( 0.03 ) * mix( 0.3, 1.0, smoothstep( 0.012, 0.14, luma( uHair ) ) ) * s1 + ( m.diffuseColor * mix( 0.22, 0.07, smoothstep( 0.10, 0.36, luma( uHair ) ) ) + 0.002 ) * s2 ) * gGloss; }
#undef RE_Direct
#define RE_Direct lightOnHair`,
};
/** Fine bumps from a height function of the place on the body, only worked out close up. */
const bumps = (h, size, far, more = '') => `if (vViewPosition.z < ${f(far)}) { vec3 q = vRest, qx = dFdx(q), qy = dFdy(q); float fade = (1.0 - smoothstep(${f(far * 0.45)}, ${f(far)}, vViewPosition.z)) * (1.0 - smoothstep(0.35, 0.9, length(fwidth(q)) * ${f(size)}));
  if (fade > 0.01) { float h0 = ${h('q')}, hx = ${h('(q + qx)')} - h0, hy = ${h('(q + qy)')} - h0; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, normal), b = cross(normal, sx); float det = dot(sx, a); vec3 g = sign(det) * (hx * a + hy * b); normal = normalize(abs(det) * normal - fade * g); ${more} } }`;
const TILT = `vec3 tilt(vec3 P, vec3 n, float h0, float hx, float hy) { vec3 sx = dFdx(P), sy = dFdy(P), a = cross(sy, n), b = cross(n, sx); float det = dot(sx, a); vec3 g = sign(det) * ((hx - h0) * a + (hy - h0) * b); float l = length(g), flat_ = smoothstep(0.55, 0.9, abs(det) / max(1e-12, length(cross(sx, sy)))); return normalize(n - g / max(1e-12, abs(det)) * flat_ * min(1.0, 0.7 * abs(det) / max(1e-12, l))); } // never steeper than that, and nothing where a face is folded away from its own smoothed direction: between the knuckles that came out as a line like a cut
float cord(vec3 p, vec3 a, vec3 b, float w) { vec3 u = b - a, v = p - a; float t = dot(u, v) / dot(u, u); vec3 d = v - u * t; float e = clamp(t / 0.3, 0.0, 1.0) * clamp((1.0 - t) / 0.3, 0.0, 1.0); return exp(-dot(d, d) / (w * w)) * e * e * (3.0 - 2.0 * e); }
/** Tendons and veins under the skin of the back of the hand, as height in metres. Nothing on the neck: a raised line there is a swollen vein, which is a finding. */
float under(vec3 p) { vec3 q = vec3(abs(p.x), p.yz);
  if (q.x > 0.38) { const vec3 W = vec3(0.4312, 1.0619, 0.1757), U = vec3(0.817, 0.568, 0.101); vec3 v = q - W; float up = dot(v, U), back = smoothstep(0.001, 0.007, up); if (back <= 0.0 || v.z < -0.06) return 0.0; v -= U * up;
    vec3 a = vec3(0.0184, -0.0421, 0.0887), b = vec3(0.0296, -0.0565, 0.0722), c = vec3(0.0384, -0.0626, 0.0552), d = vec3(0.0433, -0.0688, 0.0367), o = vec3(0.0); a -= U * dot(a, U); b -= U * dot(b, U); c -= U * dot(c, U); d -= U * dot(d, U);
    float t = 0.0010 * (cord(v, a * 0.12, a, 0.0026) + cord(v, b * 0.12, b, 0.0026) + cord(v, c * 0.12, c, 0.0025) + cord(v, d * 0.12, d, 0.0023));
    vec3 w = v + 0.0022 * vec3(sin(v.z * 190.0), sin(v.z * 150.0 + 1.0), 0.0), ab = (a + b) * 0.5, bc = (b + c) * 0.5, cd = (c + d) * 0.5, k = bc * 0.45; float e = cord(w, k * 0.1 - vec3(0.0, 0.0, 0.03), k * 1.25, 0.0017) + cord(w, k, ab * 0.95, 0.0015) + cord(w, k * 1.1, cd * 0.95, 0.0015);
    return (t + 0.0006 * e) * back * uUnder; }
  return 0.0; }
float thin(vec3 p) { float ax = abs(p.x); return max(max(smoothstep(0.070, 0.078, ax) * step(1.50, p.y) * step(p.y, 1.625), 0.30 * smoothstep(0.430, 0.465, ax) * step(0.9, p.y)), 0.40 * smoothstep(0.150, 0.166, p.z) * step(1.49, p.y) * step(p.y, 1.53) * step(ax, 0.022)); } // ears, fingers, the tip of the nose
`;
/** Skin close up: the plates, furrows and pores of real skin from a picture, life size, and the lines and folds that are in the photograph of the skin. uFine: how often the picture repeats, and how deep it is. */
const SKIN_RELIEF = `if (vViewPosition.z < 1.6) { float near = 1.0 - smoothstep(0.9, 1.6, vViewPosition.z), soft = 1.0 - 0.75 * gScalp; vec2 u = vMapUv * uFine.x, ux = dFdx(vMapUv), uy = dFdy(vMapUv); vec3 q = vRest;
  float lips = exp(-pow(pow(q.x / 0.027, 2.0) + pow((q.y - 1.4825) / 0.0105, 2.0), 1.6)) * smoothstep(0.120, 0.138, q.z), k = uFine.y * soft * (1.0 - 0.6 * lips) * (1.0 + 0.5 * exp(-(q.x * q.x / 0.0004 + pow((q.y - 1.51) / 0.02, 2.0))) * step(0.13, q.z));
  float h0 = texture2D(uWeave, u).b, hx = texture2D(uWeave, u + ux * uFine.x).b, hy = texture2D(uWeave, u + uy * uFine.x).b; gPore = mix(0.5, h0, near);
  float ax_ = k * (hx - h0), ay_ = k * (hy - h0); if (uUnder > 0.0 && abs(q.x) > 0.38) { float u0 = under(q); ax_ += under(q + dFdx(q)) - u0; ay_ += under(q + dFdy(q)) - u0; } if (uFine.z > 0.0) { float l0 = luma(texture2D(map, vMapUv).rgb), m = uFine.z * soft * (1.0 - lips) / max(0.25, luma(uSkinMean) * 2.2); ax_ += m * clamp(luma(texture2D(map, vMapUv + ux).rgb) - l0, -0.1, 0.1); ay_ += m * clamp(luma(texture2D(map, vMapUv + uy).rgb) - l0, -0.1, 0.1); }
  normal = tilt(-vViewPosition, normal, 0.0, near * ax_, near * ay_); }`;
const PORES = bumps((q) => `(0.00024 * n3(${q} * 1500.0) + 0.00036 * n3(${q} * 620.0) + 0.0005 * n3(${q} * vec3(150.0, 230.0, 150.0)))`, 1100, 1.6);
// Where a joint bends, cloth is stretched smooth over the point of it and gathers on the inside.
// How cloth hangs: long soft folds down the trunk and skirt, and tight ones across the limb where it bends, gathered at the waist, wrists and ankles.
const DRAPE = `/*SEWN*/float gWob = 0.5;
float fold(vec3 p) { float n = 2.0 * n3(p) - 1.0; n = max(0.0, 1.0 - 1.9 * n * n); return n * n; }
float drape(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz), s = p.x > 0.0 ? vec3(0.0) : vec3(5.3); float wob = gWob, arm = smoothstep(0.9, 0.94, q.y) * smoothstep(0.150, 0.200, q.x - 0.10 * max(0.0, 1.25 - q.y)), leg = smoothstep(0.90, 0.84, q.y), h = 0.0;
  // One fold for whichever part this is, and one more for the waist or shoulder: cheaper than working out each part on its own.
  vec3 a = q - ${g3(EL)}; float t = dot(a, ${g3(D1)}), ba = p.x > 0.0 ? uBend.x : uBend.y, bl = p.x > 0.0 ? uBend.z : uBend.w, e = exp(-dot(a, a) / (0.0065 + 0.004 * ba)) * (0.55 + 1.2 * ba) * mix(1.0, smoothstep(0.0, 0.04, a.z), min(1.0, 1.6 * ba)), w = exp(-pow((dot(q - ${g3(WR)}, ${g3(D2)}) + 0.05) / 0.045, 2.0));
  float k = exp(-pow((q.y - 0.47) / (0.075 + 0.03 * bl), 2.0)) * (0.55 + 1.5 * bl) * mix(1.0, 0.25 + 0.75 * smoothstep(0.07, -0.02, p.z), min(1.0, 1.6 * bl)), n = exp(-pow((q.y - 0.14) / 0.07, 2.0)), c = smoothstep(0.72, 0.84, q.y), u = smoothstep(0.07, 0.15, q.x) * smoothstep(1.12, 1.30, q.y), b = exp(-pow((q.y - 0.99) / 0.05, 2.0));
  bool A = arm > 0.5, L = leg > 0.5; vec3 at = A ? vec3(t * 46.0 + 3.0 * wob, a.z * 14.0, a.x * 8.0) + s : L ? vec3(p.x * 12.0, p.y * 34.0 + 3.5 * wob, p.z * 12.0) + s : vec3(p.x * 15.0 + 2.2 * wob, p.y * 4.2 + p.x * 3.0, p.z * 15.0);
  float deep = A ? (0.0010 * (1.0 - min(1.0, 1.6 * ba) * exp(-t * t / 0.008) * smoothstep(0.04, 0.0, a.z)) + 0.0030 * e + 0.0018 * w) * (2.0 * arm - 1.0) : L ? (0.0005 + 0.0040 * k + 0.0040 * n + 0.0022 * c) * (2.0 * leg - 1.0) : 0.0036 * (1.0 - 0.6 * u) * (1.0 - 2.0 * max(arm, leg)); h = deep * fold(at); if (A && ba > 0.05) h += 0.0034 * ba * exp(-t * t / 0.0042) * (0.5 + 0.5 * sin(t * 150.0 + 2.0 * sin(a.z * 40.0) + p.x * 9.0)) * smoothstep(0.0, 0.04, a.z); if (L && bl > 0.05) { float y = q.y - 0.47; h += 0.0040 * bl * exp(-y * y / 0.0075) * (0.5 + 0.5 * sin(y * 120.0 + 2.0 * sin(p.x * 45.0) + p.x * 9.0)) * smoothstep(0.07, -0.02, p.z); }
  h += abs(0.0018 * b - 0.0024 * u) * (1.0 - arm) * (1.0 - leg) * fold(0.0018 * b > 0.0024 * u ? vec3(p.x * 10.0, p.y * 32.0 + 3.0 * wob, p.z * 10.0) : vec3((q.x - q.y * 0.8) * 27.0, (q.x + q.y) * 6.0, p.z * 11.0) + s);
  return h; }
`;
/** The cloth itself: threads from scanned fabric, life size, and what a sewing machine does at an edge. uWovenA and uWovenB: which channel (jersey, denim, twill; or knit, leather) and how deep, for the two halves of an outfit. uFine.x: repeats. */
const SEWN = `float dash(vec3 p) { return smoothstep(0.30, 0.42, fract((p.x + p.y * 0.9 + p.z * 1.1) * 290.0)); }
float sewn(float e, float kind) { return kind < 0.5 ? 0.0 : 0.0011 * (1.0 - smoothstep(0.0, 0.0022, e)) - 0.0008 * exp(-pow((e - 0.0145) / 0.0016, 2.0)) - (kind > 1.5 ? 0.0008 * exp(-pow((e - 0.0205) / 0.0016, 2.0)) : 0.0) + 0.0004 * (1.0 - smoothstep(0.0210, 0.0235, e)); }
`;
const WOVEN = `if (vViewPosition.z < 1.7) { float near = 1.0 - smoothstep(0.9, 1.7, vViewPosition.z); vec4 w = vPart > 0.5 ? uWovenB : uWovenA; vec2 u = vMapUv * uFine.x, ux = dFdx(u), uy = dFdy(u);
  float t0 = dot(texture2D(uWeave, u).rgb, w.xyz), tx = dot(texture2D(uWeave, u + ux).rgb, w.xyz), ty = dot(texture2D(uWeave, u + uy).rgb, w.xyz), s0 = sewn(vHem, uThread.x), sx = sewn(vHem + dFdx(vHem), uThread.x), sy = sewn(vHem + dFdy(vHem), uThread.x);
  normal = tilt(-vViewPosition, normal, 0.0, near * (w.w * (tx - t0) + sx - s0), near * (w.w * (ty - t0) + sy - s0)); gPore = mix(0.5, t0, near); }`;
const WEAVE = (q) => `(0.00011 * (sin(${q}.x * 5200.0 + ${q}.z * 2600.0) * sin(${q}.y * 5200.0)) + 0.00013 * n3(${q} * 1300.0))`;
const SOFT_FOLDS = (far) => `if (vViewPosition.z < ${f(far)}) { float fade = (1.0 - smoothstep(${f(far * 0.45)}, ${f(far)}, vViewPosition.z)) * (1.0 - smoothstep(0.35, 0.9, length(fwidth(vRest)) * 40.0)); gWob = n3(vRest * vec3(9.0, 7.0, 9.0) + 2.0); float h0 = drape(vRest) * fade; normal = tilt(-vViewPosition, normal, 0.0, dFdx(h0), dFdy(h0)); gFold = h0; }\n`; // broad and smooth, so the slope can be taken from the pixels beside it: a third of the work
const FOLDS = SOFT_FOLDS(14) + WOVEN;
const STRAND = `gStrand = normalize(vCover + vec3(0.0, 1e-5, 0.0)); { float k = luma(texture2D(map, vMapUv).rgb) / max(0.004, luma(uMeanA)); gShift = 0.16 * (k - 1.0) + 0.22 * (gLock - 0.5); gGloss = clamp(k * k, 0.1, 2.0) * (0.35 + 1.3 * gLock); }`;
/** Light from behind reaches the near side of an ear or a finger, so that side doesn't count as shaded by the thin part itself. */
const THIN_V = TILT.slice(TILT.indexOf('float thin(')).replace('float thin(', 'float thinV(') + '\n';
/** Cloth bunches where a joint bends: rings inside the elbow and behind the knee stand out further the more it is bent. Bandages and splints get the same, so they stay on top. */
const CREASE = `{ float k = 0.0; if (aRest.y > 0.9) { vec3 a = vec3(abs(aRest.x), aRest.yz) - ${g3(EL)}; float t = dot(a, ${g3(D1)}), b = aRest.x > 0.0 ? uBend.x : uBend.y; if (abs(aRest.x) > 0.2) k = b * exp(-t * t / 0.0042) * (0.5 + 0.5 * sin(t * 150.0 + 2.0 * sin(a.z * 40.0) + aRest.x * 9.0)) * smoothstep(-0.05, 0.03, a.z); }
  else { float t = aRest.y - 0.47, b = aRest.x > 0.0 ? uBend.z : uBend.w; k = 1.3 * b * exp(-t * t / 0.0075) * (0.5 + 0.5 * sin(t * 120.0 + 2.0 * sin(aRest.x * 45.0) + aRest.x * 9.0)) * smoothstep(0.07, -0.02, aRest.z); } transformed += objectNormal * 0.0075 * uSize * k * uCrease; }\n`;
const STRAND_LAYERS = `gStrand = normalize(vCover + vec3(0.0, 1e-5, 0.0)); gShift = 0.3 * (gLock - 0.5); gGloss = (0.25 + 1.1 * gLock * gLock) * smoothstep(0.15, 0.9, vColor.r) * (1.0 - 0.55 * uLock.y);`;
// Soft fibres catch the light at the edges of cloth and hair.
const FUZZ = (k) => `${k > 0.6 ? 'reflectedLight.indirectDiffuse *= clamp(0.80 + 75.0 * gFold, 0.72, 1.12); reflectedLight.directDiffuse *= clamp(0.90 + 40.0 * gFold, 0.84, 1.06);' : ''} reflectedLight.indirectDiffuse *= 1.0 + ${f(k)} * pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 3.0);`;
// Bystanders have nothing to find on them, so theirs leaves out marks, wounds, sweat and the finest detail.
const LITE = {
  skin: FRAG.skin.slice(0, FRAG.skin.indexOf('float face = ')) + 'diffuseColor.rgb = c; }',
  cloth: FRAG.cloth.slice(0, FRAG.cloth.indexOf('if (uWoundR')) + 'diffuseColor.rgb = c; }',
};
const PLAIN_FOLDS = bumps((q) => `0.0036 * n3(${q} * vec3(15.0, 7.0, 15.0) + 3.0)`, 30, 7);
const LITE_FOLDS = SOFT_FOLDS(9) + WOVEN;
let plain = false;
/** On Low, pores, weave and small folds are left out for everyone made from now on. Findings are never left out. */
export const setDetail = (quality) => { plain = quality === 'low'; };
let lift = 0.006;
/** How high the soft patches under people lie. Snow isn't as flat as the ground people stand on, and would bury them. */
export const setSnow = (on) => { lift = on ? 0.05 : 0.006; };
/** An exactly flat surface for cloth that has no relief of its own, so that all cloth shares one shader. Half floats: a byte can't hold exactly half, and would tilt it. */
let flat_; const flat = () => { if (!flat_) { flat_ = new THREE.DataTexture(new Uint16Array([0x3800, 0x3800, 0x3c00, 0x3c00]), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); flat_.needsUpdate = true; } return flat_; };
function material(kind, { lite = false, ...params }, uniforms) {
  const simple = plain;
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, ...params });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY + (!simple && /gauze|plain|cloth/.test(kind) ? CREASE : '')).replace('#include <project_vertex>', GROUND);
    if (kind === 'skin' && !simple) s.vertexShader = THIN_V + s.vertexShader.replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace('shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );', `{ vec3 D = normalize(vec3(directionalShadowMatrix[ i ][0][2], directionalShadowMatrix[ i ][1][2], directionalShadowMatrix[ i ][2][2])); float back = step(0.0, dot(shadowWorldNormal, D)) * step(0.2, thinV(aRest)); shadowWorldPosition = worldPosition + vec4( mix(shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, -D * 0.03, back), 0 ); }`));
    let fs = s.fragmentShader;
    if (kind === 'eye') fs = fs.replace('#include <map_fragment>', MAP_EYE);
    // Shaved scalp and black hair hardly mirror the sky: on dark skin that read as grey patches. Sweat still shines.
    const hairy = kind === 'hair' || kind === 'layers' || kind === 'stray' || kind === 'strip'; if (kind === 'skin' || hairy) fs = fs.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${kind === 'skin' ? 'material.roughness = clamp(material.roughness + (1.0 - gWet) * (1.0 - uWet) * 0.30 * (0.5 - gPore), 0.05, 1.0); material.diffuseColor *= 0.90 + 0.20 * gPore;' : ''}{ float dull = ${kind === 'skin' ? '1.0 - 0.85 * gScalp * (1.0 - gWet)' : 'mix(0.35, 1.0, smoothstep(0.012, 0.14, luma(uHair)))'}; material.specularColor *= dull; material.specularColorBlended *= dull; }`);
    if (kind === 'cloth' && !simple) fs = fs.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.diffuseColor *= 0.80 + 0.40 * gPore; material.roughness = clamp(material.roughness + 0.25 * (0.5 - gPore), 0.05, 1.0);');
    const shine = LIGHT[hairy ? 'hair' : kind]; if (shine) fs = fs.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + shine);
    if (kind === 'cloth' || hairy) fs = fs.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + FUZZ(kind === 'cloth' ? 0.7 : 0.4));
    s.fragmentShader = FRAG_HEAD + (kind === 'cloth' ? DRAPE.replace('/*SEWN*/', SEWN) : '') + (kind === 'cloth' || kind === 'skin' ? TILT : '') + fs
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (!lite && (kind === 'skin' || kind === 'cloth') ? LOST_LOOK : '') + ((lite && LITE[kind]) || (simple && kind === 'hair' ? FRAG.hair.replace(LOCKS + ENDS, '') : FRAG[kind])) + (!lite && kind === 'skin' ? PARTLY : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (kind === 'skin' ? '{ vec3 o = vRest; float up = step(1.43, o.y) * smoothstep(0.09, 0.13, o.z), tz = exp(-pow(o.x / 0.022, 2.0)) * smoothstep(1.49, 1.515, o.y) + 0.8 * exp(-(pow(o.x / 0.045, 2.0) + pow((o.y - 1.595) / 0.022, 2.0))), lidrim = smoothstep(1.28, 1.08, length(vec2((abs(o.x) - 0.031) / 0.0165, (o.y - 1.5455) / 0.0062))) * smoothstep(0.10, 0.12, o.z); roughnessFactor += up * (0.03 - 0.11 * min(1.0, tz) - 0.17 * exp(-pow(pow(o.x / 0.025, 2.0) + pow((o.y - 1.4825) / 0.0092, 2.0), 1.6))); roughnessFactor -= 0.05 * smoothstep(0.445, 0.475, abs(o.x)) * step(0.9, o.y); roughnessFactor = mix(roughnessFactor, 0.55, lidrim); } roughnessFactor = mix(roughnessFactor + 0.12 * (n3(vRest * 500.0) - 0.5), mix(0.30, 0.05, smoothstep(0.62, 0.74, n3(vRest * 300.0))), uWet); if (uWoundR > 0.0 && distance(vRest, uWound) < uWoundR * 0.9) roughnessFactor = 0.22; roughnessFactor = mix(roughnessFactor, 0.07, gWet);' : kind === 'cloth' || kind === 'hair' ? 'roughnessFactor = mix(roughnessFactor, 0.38, gWet);' : ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (lite && kind === 'skin' ? (simple ? '' : SKIN_RELIEF) : (lite || simple) && kind === 'cloth' ? (simple ? PLAIN_FOLDS : LITE_FOLDS) : kind === 'skin' ? RAISED + (simple ? '' : SKIN_RELIEF) : kind === 'cloth' ? FOLDS : kind === 'hair' ? STRAND : kind === 'layers' || kind === 'stray' || kind === 'strip' ? STRAND_LAYERS : ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (kind === 'skin' ? SKIN_SOFT : '') + (kind === 'skin' || kind === 'cloth' ? FRAG_GLOW : ''));
  };
  if (simple && (kind === 'cloth' || kind === 'eye')) m.defines = { ...m.defines, PLAIN: '' };
  m.customProgramCacheKey = () => 'body-' + kind + (lite ? '-lite' : '') + (simple ? '-low' : ''); // whatever differs from one garment to the next is a uniform, so they all share these few
  return m;
}

/* ---------- poses (angles as if the arms hung at the sides; each body is fitted to them) ---------- */
const pair = (n, x, y, z) => ({ [n + 'L']: [x, y, z], [n + 'R']: [x, -y, -z] });
const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ'));
const LIE = E(-Math.PI / 2, 0, 0);
export const POSES = {
  stand: { q: E(0, 0, 0), b: { ...pair('upperArm', 0.02, 0, -0.17), ...pair('forearm', -0.2, 0, -0.08) } },
  supine: { q: LIE, drop: [0, 1], b: { ...pair('upperArm', 0.12, 0, -0.1), ...pair('forearm', -0.1, 0, 0), ...pair('thigh', 0, 0, 0.09), ...pair('foot', 0.42, 0.35, 0), head: [0.06, 0, 0] } },
  semi: { q: LIE, b: { spine: [0.5, 0, 0], chest: [0.35, 0, 0], neck: [0.05, 0, 0], ...pair('upperArm', -0.15, 0, -0.12), ...pair('forearm', -0.6, 0, -0.2), ...pair('thigh', -0.5, 0, 0.06), ...pair('shin', 0.85, 0, 0), ...pair('foot', 0.2, 0, 0) } },
  // how a patient can be found (see situations.js); seats are about 0.4 m high
  prone: { q: LIE.clone().multiply(E(0, Math.PI, 0)), side: true, b: { upperArmL: [0, 0, -1.9], forearmL: [-1.2, 0, 0.2], ...pair('thigh', 0, 0, 0.12), upperArmR: [0.05, 0, 0.3], neck: [-0.05, 0.5, 0], head: [-0.1, 0.55, 0], ...pair('foot', 1.1, 0, 0) } },
  crumpled: { q: LIE, side: true, drop: [0, 1], b: { ...pair('upperArm', 0.12, 0, -0.55), forearmL: [-0.8, 0, 0], thighL: [-0.85, 0, 0.5], shinL: [1.5, 0, 0], thighR: [0, 0, -0.05], shinR: [0.05, 0, 0], ...pair('foot', 0.4, 0.3, 0), neck: [0, 0.35, 0], head: [0.05, 0.35, 0] } },
  sit: { q: E(0, 0, 0), b: { ...pair('thigh', -1.5, 0, 0.1), ...pair('shin', 1.45, 0, 0), spine: [0.07, 0, 0], chest: [0.05, 0, 0], ...pair('upperArm', -0.42, 0, -0.10), ...pair('forearm', -0.86, 0, -0.30) } },
  sitLean: { q: E(0.12, 0, 0), b: { ...pair('thigh', -1.6, 0, 0.14), ...pair('shin', 1.4, 0, 0), spine: [0.35, 0, 0], chest: [0.22, 0, 0], neck: [0.15, 0, 0], head: [0.1, 0, 0], upperArmR: [-0.62, 0, 0.12], forearmR: [-2.05, 0, 0.75], upperArmL: [-0.55, 0, -0.2], forearmL: [-0.9, 0, 0.1] } },
  tripod: { q: E(0.15, 0, 0), b: { ...pair('thigh', -1.6, 0, 0.24), ...pair('shin', 1.42, 0, 0), spine: [0.3, 0, 0], chest: [0.12, 0, 0], neck: [-0.15, 0, 0], head: [-0.2, 0, 0], ...pair('upperArm', -0.8, 0, -0.22), ...pair('forearm', -0.35, 0, 0) } },
  slump: { q: E(-0.06, 0, 0.06), b: { ...pair('thigh', -1.42, 0, 0.16), ...pair('shin', 1.3, 0, 0), spine: [0.25, 0, 0.12], chest: [0.25, 0, 0.08], neck: [0.45, 0, 0.15], head: [0.4, 0, 0.1], ...pair('upperArm', -0.1, 0, -0.14), ...pair('forearm', -0.25, 0, 0) } },
  floorSit: { q: E(-0.3, 0, 0), side: true, b: { ...pair('thigh', -1.3, 0, 0.12), thighL: [-1.85, 0, 0.12], shinL: [1.25, 0, 0], shinR: [0.02, 0, 0], footR: [0.3, 0, 0], spine: [0.15, 0, 0], neck: [0.15, 0, 0], ...pair('upperArm', 0.85, 0, -0.3), ...pair('forearm', -0.35, 0, 0) } },
  floorHold: { q: E(0, 0, 0), side: true, b: { thighL: [-2.42, 0, 0.12], shinL: [1.62, 0, 0], thighR: [-1.62, 0, -0.18], shinR: [0.02, 0, 0], footR: [0.35, 0, 0], spine: [0.42, 0, 0], chest: [0.3, 0, 0], neck: [-0.18, 0, 0], head: [-0.24, 0, 0], upperArmR: [-0.75, 0, 0.1], forearmR: [-1.35, 0, 0.7], upperArmL: [-0.6, 0, 0.05], forearmL: [-1.45, 0, -0.55] } },
  choke: { q: E(0.12, 0, 0), b: { ...pair('upperArm', -0.3, 0, 0.1), ...pair('forearm', -2.5, 0.45, -0.9), spine: [0.15, 0, 0], ...pair('thigh', -0.15, 0, 0.1), ...pair('shin', 0.12, 0, 0) } },
  kneel: { q: E(0.08, 0, 0), b: { ...pair('thigh', -0.1, 0, 0.1), ...pair('shin', 1.52, 0, 0), ...pair('foot', 0.9, 0, 0), spine: [0.32, 0, 0], chest: [0.3, 0, 0], neck: [0.2, 0, 0], ...pair('upperArm', -1.05, 0, -0.28), ...pair('forearm', -0.35, 0, -0.1) } },
};
/** Seats are made for grown-ups. A child sits on the same bench with their feet off the ground. */
const SEATED = new Set([POSES.seated, POSES.seatedKnees, POSES.sit, POSES.sitLean, POSES.tripod, POSES.slump]), SEAT = 0.4;
/** Sitting and watching, on a seat about 0.4 m high: hands in the lap, or on the knees. For people nobody examines. */
POSES.seated = { q: E(0, 0, 0), b: { ...pair('thigh', -1.5, 0, 0.08), ...pair('shin', 1.42, 0, 0), spine: [0.06, 0, 0], chest: [0.05, 0, 0], ...pair('upperArm', -0.32, 0, -0.06), ...pair('forearm', -1.12, 0, -0.52) } };
POSES.seatedKnees = { q: E(0.05, 0, 0), b: { ...pair('thigh', -1.55, 0, 0.17), ...pair('shin', 1.4, 0, 0), spine: [0.22, 0, 0], chest: [0.12, 0, 0], neck: [-0.08, 0, 0], ...pair('upperArm', -0.72, 0, -0.12), ...pair('forearm', -0.7, 0, -0.14) } };
/** Lying back with head and shoulders raised, knees bent and feet flat, hands folded on the belly, over a sheet. */
POSES.birth = { q: LIE, side: true, b: { spine: [0.34, 0, 0], chest: [0.26, 0, 0], neck: [0.12, 0, 0], head: [0.06, 0, 0], ...pair('upperArm', -0.45, 0, -0.2), ...pair('forearm', -0.95, 0, -0.75), ...pair('thigh', -0.98, 0, 0.24), ...pair('shin', 1.95, 0, 0), ...pair('foot', 0.5, 0, 0) } };
/** From where to where on the chart a KED covers the trunk. */
const KED = [0.985, 1.27];
/** An infant on their back, arms and knees bent up; and face down along a rescuer's forearm or lap, head lower than the chest, for back blows. */
POSES.infant = { q: LIE, side: true, b: { ...pair('upperArm', -0.35, 0, -0.75), ...pair('forearm', -1.35, 0, 0.35), ...pair('thigh', -0.62, 0, 0.24), ...pair('shin', 0.95, 0, 0), ...pair('foot', 0.2, 0.2, 0), head: [0.02, 0, 0] } };
POSES.infantBlows = { q: LIE.clone().multiply(E(0, Math.PI, 0)).premultiply(E(0.3, 0, 0)), side: true, b: { ...pair('upperArm', -0.7, 0, -0.3), ...pair('forearm', -0.7, 0, 0.1), ...pair('thigh', -0.3, 0, 0.18), ...pair('shin', 0.55, 0, 0), neck: [-0.05, 0.25, 0], head: [-0.05, 0.3, 0] } };
/** On the side, facing the rescuer. dir = +1 faces +x (left side down), -1 faces -x. */
export function sidePose(dir, straight) {
  const top = dir > 0 ? 'R' : 'L', low = dir > 0 ? 'L' : 'R', m = flip[top];
  const q = LIE.clone().multiply(E(0, (Math.PI / 2) * dir * (straight ? 0.94 : 1.1), 0));
  return straight
    ? { q, side: true, b: { ...pair('upperArm', 0, 0, -0.26), ['forearm' + top]: [-0.3, 0, 0] } }
    : { q, side: true, drop: [2, dir], b: {
        ['thigh' + top]: [-1.25, 0, 0.12 * m], ['shin' + top]: [1.45, 0, 0], ['thigh' + low]: [-0.12, 0, 0], ['shin' + low]: [0.25, 0, 0],
        ['upperArm' + top]: [-1.25, 0, -0.5 * m], ['forearm' + top]: [-1.5, 0, 0], ['upperArm' + low]: [-1.6, 0, 0.3 * m], ['forearm' + low]: [-0.9, 0, 0],
        neck: [-0.12, 0, 0], head: [-0.14, 0, 0.12 * dir] } };
}

/* ---------- where things are on the chart ---------- */
const side = (p, s) => [p[0] * flip[s], p[1], p[2]];
const SURFACE = { head: [0.045, 1.64, 0.09], face: [0.04, 1.51, 0.13], neck: [0.035, 1.405, 0.055], chest: [0.07, 1.23, 0.14], abdomen: [0.05, 1.03, 0.14], pelvis: [0.08, 0.9, 0.125], back: [0.05, 1.2, -0.035], shoulder: [0.185, 1.35, 0.06], upperArm: [0.255, 1.25, 0.055], forearm: [0.365, 1.145, 0.115], hand: [0.455, 1.045, 0.225], thigh: [0.13, 0.66, 0.11], knee: [0.158, 0.447, 0.09], shin: [0.19, 0.27, 0.05], foot: [0.215, 0.06, 0.06] };
const MARK = { sternum: [0, 1.19, 0.15], forehead: [0, 1.6, 0.147], chin: [0, 1.437, 0.143], eyes: [0, 1.547, 0.15], mouth: [0, 1.484, 0.16], umbilicus: [0, 1.004, 0.14] };
for (const s of 'LR') Object.assign(MARK, { ['carotid' + s]: side([0.042, 1.406, 0.047], s), ['jaw' + s]: side([0.062, 1.475, 0.05], s), ['ear' + s]: side([0.088, 1.54, 0.037], s), ['radial' + s]: side([0.405, 1.075, 0.178], s), ['nail' + s]: side([0.489, 0.955, 0.306], s), ['toe' + s]: side([0.19, 0.025, 0.188], s), ['elbow' + s]: side([0.322, 1.15, -0.02], s), ['brachial' + s]: side([0.222, 1.235, 0.03], s) });
const AED_SPOTS = Object.fromEntries(PAD_SPOTS.map(([n, , , p]) => [n, p]));
const PROXY_BONE = { head: 'head', face: 'head', neck: 'neck_01', chest: 'spine_03', back: 'spine_02', abdomen: 'spine_01', pelvis: 'pelvis', shoulder: 'upperarm', upperArm: 'upperarm', forearm: 'lowerarm', hand: 'hand', thigh: 'thigh', knee: 'calf', shin: 'calf', foot: 'foot' };
const boneFor = (region) => { const k = region.replace(/[LR]$/, ''); return PROXY_BONE[k] + (k === region ? '' : '_' + region.at(-1).toLowerCase()); };
/** A bandage over a splint is pulled into one smooth tube, however baggy the clothes under it: as wide at each place as the widest thing there. */
function roundOff(o, s, a, b) {
  const A = 14, L = 6, n = o.pos.length / 3, at = new Float32Array(n), mid = Array.from({ length: L }, () => [0, 0, 0, 0]), x = norm3(Math.abs(s.d[1]) > 0.8 ? [1, 0, 0] : [0, 0, 1], s.d), y = cross3(s.d, x), cell = (t) => Math.max(0, Math.min(L - 1, ((t - a) / (b - a)) * (L - 1)));
  const past = new Uint8Array(n); for (let i = 0; i < n; i++) { const t = dot3([0, 1, 2].map((j) => o.rest[i * 3 + j] - s.o[j]), s.d); at[i] = cell(t); past[i] = +(t < a - 0.012 || t > b + 0.012); if (past[i]) continue; const m = mid[Math.round(at[i])]; for (let j = 0; j < 3; j++) m[j] += o.pos[i * 3 + j]; m[3]++; } mid.forEach((m, q) => { if (!m[3]) { const u = mid.find((z) => z[3]); mid[q] = [...u.slice(0, 3).map((v) => (u[3] ? v / u[3] : v)), 0]; } else for (let j = 0; j < 3; j++) m[j] /= m[3]; });
  { const fit = (j) => { let st = 0, sv = 0, tt = 0, tv = 0, N = 0; mid.forEach((m, q) => { if (!m[3]) return; N++; st += q; sv += m[j]; tt += q * q; tv += q * m[j]; }); const k = N > 1 ? (N * tv - st * sv) / (N * tt - st * st) : 0; return [(sv - k * st) / (N || 1), k]; }, F = [0, 1, 2].map(fit); mid.forEach((m, q) => { for (let j = 0; j < 3; j++) m[j] = F[j][0] + F[j][1] * q; }); } // a straight middle
  const centre = (t) => { const q = Math.min(L - 2, Math.floor(t)), f = t - q; return [0, 1, 2].map((j) => mid[q][j] * (1 - f) + mid[q + 1][j] * f); }, R = new Float32Array(A * L), pol = []; for (let i = 0; i < n; i++) { const c = centre(at[i]), v = [0, 1, 2].map((j) => o.pos[i * 3 + j] - c[j]), px = dot3(v, x), py = dot3(v, y), th = ((Math.atan2(py, px) / (2 * Math.PI)) * A + A) % A, r = Math.hypot(px, py); pol.push([c, px, py, r, th, dot3(v, s.d)]); const k = Math.round(at[i]) * A + (Math.round(th) % A); if (!past[i]) R[k] = Math.max(R[k], r); }
  for (let g = 0; g < 6; g++) { const W = R.slice(); for (let q = 0; q < L; q++) for (let k = 0; k < A; k++) if (!R[q * A + k]) W[q * A + k] = Math.max(R[q * A + ((k + 1) % A)], R[q * A + ((k + A - 1) % A)], q ? R[(q - 1) * A + k] : 0, q < L - 1 ? R[(q + 1) * A + k] : 0); R.set(W); } for (let g = 0; g < 12; g++) { const W = R.slice(); for (let q = 0; q < L; q++) for (let k = 0; k < A; k++) { const v = (R[q * A + ((k + 1) % A)] + R[q * A + ((k + A - 1) % A)] + R[Math.max(0, q - 1) * A + k] + R[Math.min(L - 1, q + 1) * A + k]) / 4; W[q * A + k] = g < 2 ? Math.max(R[q * A + k], v) : (R[q * A + k] + v) / 2; } R.set(W); }
  for (let i = 0; i < n; i++) { const [c, px, py, r, th, al] = pol[i], q = Math.min(L - 2, Math.floor(at[i])), f = at[i] - q, k = Math.floor(th) % A, e = th - Math.floor(th), g = (q) => R[q * A + k] * (1 - e) + R[q * A + ((k + 1) % A)] * e, w = (g(q) * (1 - f) + g(q + 1) * f) / (r || 1); for (let j = 0; j < 3; j++) { o.pos[i * 3 + j] = c[j] + (x[j] * px + y[j] * py) * w + s.d[j] * al; o.nor[i * 3 + j] = (x[j] * px + y[j] * py) / (r || 1); } }
}
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm3 = (v, d) => { const k = v[0] * d[0] + v[1] * d[1] + v[2] * d[2], w = v.map((x, j) => x - d[j] * k), l = Math.hypot(...w) || 1; return w.map((x) => x / l); };
// Limb segments: origin, direction, the side that faces forward, and how much of the length a bandage covers.
const F2 = [-0.386, 0.624, 0.679], Y = [0, -1, 0], Z = [0, 0, 1];
const SEG = { head: [[0, 1.68, 0], Y, Z, 0.055, 0.1], face: [[0, 1.6, 0], Y, Z, 0.05, 0.1], neck: [[0, 1.45, 0], Y, Z, 0.02, 0.06], chest: [[0, 1.3, 0], Y, Z, 0.03, 0.14], back: [[0, 1.3, 0], Y, Z, 0.04, 0.16], abdomen: [[0, 1.1, 0], Y, Z, 0.02, 0.12], pelvis: [[0, 0.95, 0], Y, Z, 0, 0.07],
  shoulder: [SH, D1, Z, -0.03, 0.06], upperArm: [SH, D1, Z, 0.09, 0.19], forearm: [EL, D2, F2, 0.05, 0.18], hand: [WR, D2, F2, 0.02, 0.085], thigh: [[0.11, 0.865, 0], Y, Z, 0.13, 0.28], knee: [[0.158, 0.447, 0], Y, Z, -0.06, 0.06], shin: [[0.18, 0.42, 0], Y, Z, 0.08, 0.25], foot: [[0.22, 0.085, 0], [0, -0.35, 0.937], [0, 0.937, 0.35], 0, 0.1] };
const seg = (r) => { const k = r.replace(/[LR]$/, ''), s = SEG[k], m = r.endsWith('R') && k !== r ? -1 : 1, x = (a) => [a[0] * m, a[1], a[2]]; return { o: x(s[0]), d: x(s[1]), n: x(s[2]), a: s[3], b: s[4] }; };
const isArm = (r) => /shoulder|upperArm|forearm|hand/.test(r), limb = (r) => /[LR]$/.test(r), torso = (r) => /^(chest|abdomen|pelvis|back)$/.test(r);
const sameBit = (a, b) => a === b || (torso(a) && torso(b)) || (/^(head|face)$/.test(a) && /^(head|face)$/.test(b)) || (limb(a) && limb(b) && a.at(-1) === b.at(-1) && isArm(a) === isArm(b));

let seed_ = 20011; /** Chance for small idle movements only, kept apart from the chance that makes up the calls. */ const rand = () => ((seed_ = (seed_ * 48271) % 2147483647) / 2147483647);
const TMP = new THREE.Matrix4(), FOCUS = V3(0, 0.25, 0), CALM = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
/** Ways of standing and watching, on top of the plain one. */
const STANCES = [{}, { upperArmL: [0.05, 0, -0.1], upperArmR: [0.04, 0, 0.12], forearmL: [-0.34, 0, 0.1], forearmR: [-0.28, 0, -0.06] }];
const second = (c) => c.bottom ?? (c.id === 'headscarf' ? c.top : /helmet/.test(c.id) ? '#1b1b1d' : null); // straps, and the part of a headscarf around the neck
/** How shiny some clothes are. */
const SURFACES = { rain_jacket: { roughness: 0.34 }, puffer: { roughness: 0.5 }, hivis_jacket: { roughness: 0.7 }, hard_hat: { roughness: 0.3 }, bike_helmet: { roughness: 0.4 }, hockey_helmet: { roughness: 0.3 }, open_helmet: { roughness: 0.22 }, full_helmet: { roughness: 0.16 } };
/** What grown-ups wear under their clothes. */
export const WEAR = { female: ['soft_bra', 'briefs'], male: ['boxers'] };
export class Human {
  constructor(opt = {}) {
    this.opt = opt; this.person = opt.person; const l = (this.look_ = opt.person.look), M = manifest(), B = getBin('base'), minor = isMinor(opt.person.age), age = opt.person.age;
    Object.defineProperty(this, 'minor', { value: minor }); if (minor && !(fullyDressed(l.clothes) && l.clothes.every((c) => allowed(c.id)))) throw new Error('Children are only ever built fully clothed.');
    const P = (this.P = shape(l, opt.person.sex, age)), k = (this.size = minor ? Math.min(1, tallness(P) / 1.68) : 1), kf = (this.faceSize = minor ? faceSize(P) : 1); this.group = new THREE.Group();
    const col = (c) => new THREE.Color(c), lin = (a) => new THREE.Color().setRGB(...a.map((v) => v / 255), THREE.SRGBColorSpace);
    this.u = {
      uSize: { value: k }, uBreath: { value: 0 }, uPress: { value: 0 }, uSpot: { value: new THREE.Vector4(0, 0, 0, 0) }, uSpotSide: { value: 0 }, uHover: { value: -1 }, uSel: { value: -1 }, uPale: { value: 0 }, uCyan: { value: 0 }, uFlush: { value: 0 }, uWet: { value: 0 },
      uCutTop: minor ? NEVER : { value: 0 }, uCutBottom: minor ? NEVER : { value: 0 }, uWound: { value: V3(0, 9, 0) }, uWoundR: { value: 0 }, uSoak: { value: 0 }, uBand: { value: new THREE.Vector4(0, 0, 0, 0) }, uPad: { value: new THREE.Vector4(0, 0, 0, 0) }, uBO: { value: V3(0, 0, 0) }, uBD: { value: V3(0, 1, 0) }, uBN: { value: V3(0, 0, 1) },
      uExposed: { value: new Array(23).fill(0) }, uMouth: { value: 0 }, uShut: { value: 0 }, uWince: { value: 0 }, uMood: { value: new THREE.Vector4(0, 0, 0, 0) }, uBruise: { value: new THREE.Vector4(0, 0, 0, 0) }, uMark: { value: new THREE.Vector4(0, 0, 0, 0) }, uMarkK: { value: 0 }, uInj: { value: new THREE.Vector4(0, 0, 0, 0) }, uInjDir: { value: V3(0, 0, 0) }, uInjAx: { value: V3(0, 1, 0) }, uFlail: { value: new THREE.Vector4(0, 0, 0, 0) }, uBelly: { value: 0 }, uVein: { value: 0 }, uTime: { value: 0 }, uFoam: { value: 0 }, uSoiled: { value: 0 }, uMouthK: { value: V3(0, 0, 0) }, uEyeA: { value: new THREE.Vector4(0, 0, 0, 0) }, uEyeB: { value: new THREE.Vector4(0, 0, 0, 0) }, uEyeC: { value: V3(0, 0, 0) }, uKnee: { value: new THREE.Vector2() }, uStill: { value: new THREE.Vector2() }, uLost: { value: new THREE.Vector4(0, 0, 0, 0) }, uShin: { value: new THREE.Vector2() },
      uMk: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uMt: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uMe: { value: Array.from({ length: 12 }, () => V3(0, 0, 0)) },
      uTuck: { value: 0.007 }, uOver: { value: new THREE.Vector4() }, uNeck: { value: 0 }, uInner: { value: 0 }, uStrap: { value: new THREE.Vector2() }, uCrease: { value: 1 }, uBend: { value: new THREE.Vector4() }, uSkinMean: { value: new THREE.Color(0.5, 0.4, 0.3) }, uWeave: { value: getTex('weave_b.jpg') }, uFine: { value: V3(1, 0, 0) }, uWovenA: { value: new THREE.Vector4() }, uWovenB: { value: new THREE.Vector4() }, uThread: { value: V3(0, 0, 0) }, uUnder: { value: minor ? ((opt.person.age ?? 0) < 12 ? 0 : 0.35) : Math.max(0.35, Math.min(1.5, 0.75 + 0.5 * ((l.muscle ?? 0.5) - 0.5) - 0.9 * ((l.weight ?? 0.5) - 0.5) + 0.012 * Math.max(0, (opt.person.age ?? 30) - 40))) }, uBeard: { value: new THREE.Vector2(BEARDS[l.beard]?.lip ?? -1, BEARDS[l.beard]?.jaw ?? 0) }, uHair: { value: col(l.hairColor) }, uScalp: { value: l.bald ? 0 : /short04|cornrows/.test(l.hair ?? '') || CUTS[l.hair] || !l.hair ? 2 : 1 }, uGrey: { value: l.grey ?? 0 }, uPupil: { value: new THREE.Vector2(0.036, 0.036) }, uAnkle: { value: 0 }, uFrost: { value: 0 }, uGaze: { value: new THREE.Vector2() }, uLip: { value: V3(0, 0, 0) },
      uMeanA: { value: V3(0.2, 0.2, 0.2) }, uMeanB: { value: V3(0.2, 0.2, 0.2) }, uTintA: { value: V3(-1, 0, 0) }, uTintB: { value: V3(-1, 0, 0) },
    };
    const lite = (this.lite = opt.lite ?? /bystander|medic/.test(opt.person.role ?? '')); this.tiers = []; this.near_ = [];
    this.skeletonFor(P, M.base);
    // Skin
    const coverage = new Uint8Array(13380 * 3), CH_ = chart().C; this.coverFrac = new Float32Array(23); const count = new Float32Array(23), reg = chart().reg;
    const coat = l.clothes.find((c) => M.items[c.id].kind === 'coat'), boots = l.clothes.find((c) => /winter_boots/.test(c.id)), hat = l.clothes.find((c) => M.items[c.id].kind === 'hat'), inCoat = coat && Uint8Array.from(getBin(coat.id).cover, (v) => +(v > 1));
    const ragged = (id) => !minor && openNeck && !/^(sweater|plain_tee)$/.test(id), vest = l.clothes.some((c) => M.items[c.id].kind === 'vest'), collar = (z) => 1.366 + 0.35 * Math.max(0, 0.045 - z), bootTop = 0.335, trousers = (this.bulky = !!coat, l.clothes).some((c) => /jeans|pants|trousers|suit|overalls/.test(c.id)), openNeck = !/bystander|medic/.test(opt.person.role ?? '') || l.clothes.some((c) => M.items[c.id].kind === 'scarf' || c.id === 'headscarf'); // nothing hides a patient's neck
    const aboveCoat = (i) => openNeck && CH_[i * 3 + 1] > collar(CH_[i * 3 + 2]) - 0.012 && Math.abs(CH_[i * 3]) < 0.095; if (inCoat) for (let i = 0; i < 13380; i++) inCoat[i] = +(!aboveCoat(i) && (inCoat[i] || (CH_[i * 3 + 1] < 1.33 && REGIONS[chart().reg[i]].search(/chest|abdomen|back|shoulder|upperArm/) === 0)));
    for (const c of l.clothes) {
      const v = getBin(c.id).cover, k = M.items[c.id].kind; if (/hat|scarf|vest/.test(k)) continue;
      for (let i = 0; i < 13380; i++) { const at = i * 3 + (k === 'gloves' ? 0 : k === 'bottom' ? 1 : k === 'shoes' ? 2 : CH_[i * 3 + 1] > 0.945 || (reg[i] > 6 && reg[i] < 15) ? 0 : 1); if ((!(k === 'coat' || (coat && /top|suit/.test(k) && ragged(c.id))) || !aboveCoat(i)) && !(k === 'shoes' && !boots && trousers && CH_[i * 3 + 1] > 0.095)) coverage[at] = Math.max(coverage[at], k === 'coat' && inCoat[i] ? 2 : v[i]); }
    }
    if (!minor) for (let i = 0; i < 13380; i++) if (CH_[i * 3 + 1] > 1.37 && Math.hypot(CH_[i * 3], CH_[i * 3 + 2] - 0.02) < 0.105) for (let j = 0; j < 2; j++) coverage[i * 3 + j] = Math.min(1, coverage[i * 3 + j]); // you can see down inside an open collar
    for (let i = 0; i < 13380; i++) { count[reg[i]]++; if (coverage[i * 3] || coverage[i * 3 + 1] || coverage[i * 3 + 2]) this.coverFrac[reg[i]]++; } for (let i = 0; i < 23; i++) this.coverFrac[i] /= count[i];
    const st = getTex(M.skins[l.skin].map); this.skinTint = col(l.tint ?? '#ffffff').multiply(evened(l.skin));
    this.skinMat = material('skin', { lite, map: st, color: this.skinTint, roughness: 0.56 }, this.u);
    this.skin = this.add(bodyGeometry(P, coverage, minor, kf, minor ? Math.max(0, Math.min(1, (9 - age) / 6)) : 0), this.skinMat); this.skinMean = lin(M.skins[l.skin].mean).multiply(this.skinTint); this.u.uSkinMean.value.copy(this.skinMean); this.u.uFine.value.set((SKIN_SPREAD ??= spread(P, getBin('base'), getBin('base').rv, getBin('base').uv, (v) => reg[v] < 3 && CH_[v * 3 + 2] > 0.05)) / 0.06, minor ? 0.00004 : 0.00009, l.skin === 'cf_f' ? 0 : 0.0016 * Math.max(0, Math.min(1, ((opt.person.age ?? 30) - 38) / 25))); // lines from the photograph only on older skin: on the young they turned freckles into pits, which looked like a rash
    this.lighten(this.skin, 'base', coverage);
    // Clothes
    const order = { shoes: 0, bottom: 1, suit: 1, top: 2, coat: 3, vest: 3, gloves: 4, scarf: 5, hat: 6 };
    this.cloth = [...l.clothes].sort((a, b) => order[M.items[a.id].kind] - order[M.items[b.id].kind]).map((c, i) => {
      const m = M.items[c.id], T = (x) => (x ? new THREE.Vector3(...col(x).toArray()) : V3(-1, 0, 0)), mean = (a) => new THREE.Vector3(...(a ? lin(a).toArray() : [0.2, 0.2, 0.2]));
      let sew; const mat = material('cloth', { lite, map: getTex(m.map), normalMap: m.normal ? getTex(m.normal) : flat(), bumpMap: m.bump ? getTex(m.bump) : null, bumpScale: 1.2, roughness: m.kind === 'shoes' ? 0.6 : 0.9, side: THREE.DoubleSide, alphaTest: 0.3, ...SURFACES[c.id.replace('_cracked', '')] }, { ...this.u, uCrease: { value: /top|suit|bottom/.test(m.kind) && !/skirt/.test(c.id) ? 1 : 0 }, uNeck: { value: m.kind === 'coat' && openNeck ? 1 : 0 }, uOver: { value: new THREE.Vector4(m.kind === 'hat' && !/helmet/.test(c.id) ? 0.014 : m.kind === 'scarf' ? 0.04 : 0, c.id === 'long_skirt' ? 0.07 : 0, /top|coat|vest/.test(m.kind) ? (l.clothes.some((x) => /skirt/.test(x.id)) ? (m.kind === 'coat' ? 0.12 : 0.09) : m.kind === 'coat' ? 0.05 : m.kind === 'vest' ? 0.04 : 0.022) : m.kind === 'suit' && !/overalls|business_suit/.test(c.id) ? 0.02 : 0, m.kind === 'suit' ? 1 : 0) }, uLayer: { value: m.kind === 'shoes' ? 2 : /denim_shirt|overalls/.test(c.id) || /top|coat|vest/.test(m.kind) ? 1 : 0 }, uMeanA: { value: mean(m.mean[0]) }, uMeanB: { value: mean(m.mean[1]) }, uTintA: { value: T(c.top) }, uTintB: { value: T(second(c)) }, ...(sew = madeOf(c.id, 1)) });
      const mesh = this.add(fitted(c.id, P, (m.kind === 'top' ? (coat ? -0.004 : 0.011) : m.kind === 'coat' ? 0.004 : /hat|scarf|gloves|vest/.test(m.kind) ? 0 : m.kind === 'bottom' ? 0.004 : m.kind === 'shoes' ? -0.001 : 0.0025) * k, 1, { warp: m.kind === 'hat' && !/helmet|hard_hat|kippah|flat_cap/.test(c.id) ? offScalp(c.id, P) : null, slim: m.kind === 'coat' ? 0.66 : 1, drop: coat && /top|suit/.test(m.kind) ? (x, y, z) => y > 0.935 && !(ragged(c.id) ? false : y > collar(z) - 0.055 && Math.abs(x) < 0.118) : coat && c.id === 'headscarf' ? (x, y, z) => y < 1.372 || Math.hypot(x, z - 0.03) > 0.108 /* tucked into the coat */ : vest && /top|suit/.test(m.kind) ? (x, y, z) => { const a = Math.abs(x); return y > 0.955 && a < 0.135 && (z > 0.02 ? a > 0.03 + 0.36 * Math.max(0, y - 1.16) && y < 1.35 : y < 1.35); } : m.kind === 'bottom' && boots ? (x, y) => y < bootTop : m.kind === 'coat' && openNeck ? (x, y, z) => y > collar(z) + 2 * Math.max(0, Math.abs(x) - 0.075) : m.kind === 'shoes' && !boots && trousers ? (x, y) => y > 0.105 : null }), mat); mesh.userData.kind = m.kind; sew.uFine.value.x = mesh.geometry.userData.metres / (c.id.match(/shoes|boots|loafers|flats/) ? 0.20 : 0.27); Object.assign(mesh.userData, { tintA: T(c.top), tintB: T(second(c)), meanA: mean(m.mean[0]), meanB: mean(m.mean[1]) }); mesh.userData.id = c.id; mesh.userData.skirt = /skirt/.test(c.id); this.lighten(mesh, c.id); return mesh;
    });
    // Real underwear, for grown-up patients only: nobody else's clothes are ever opened. Drawn only where they are.
    this.under = minor || this.lite ? [] : WEAR[this.person.sex === 'female' ? 'female' : 'male'].map((id) => { const m = M.items[id], t = new THREE.Color().setRGB(...M.skins[l.skin].under.map((v) => v / 255), THREE.SRGBColorSpace), tint = V3(t.r, t.g, t.b), mean = new THREE.Vector3(...lin(m.mean[0]).toArray()); let sew; const mesh = this.add(fitted(id, P, 0, 1, { warp: taut(id, P) }), material('cloth', { normalMap: flat(), map: getTex(m.map), roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.3 }, { ...this.u, uInner: { value: 1 }, uOver: { value: new THREE.Vector4(0.004, 0, 0, 0) }, /* or a crease at the armpit pokes through the strap */ uCrease: { value: 0 }, uMeanA: { value: mean }, uMeanB: { value: mean }, uTintA: { value: tint }, uTintB: { value: tint }, ...(sew = madeOf(id, 1)) })); sew.uFine.value.x = mesh.geometry.userData.metres / 0.27; mesh.userData = { id, kind: 'under' }; mesh.castShadow = false; return mesh; });
    if (coat && openNeck) { // a low collar in place of the coat's own
      const c = this.cloth.find((x) => x.userData.id === coat.id), d = c.userData, m = this.add(fitted('low_collar', P), material('cloth', { lite, normalMap: flat(), map: getTex(M.items.low_collar.map), roughness: c.material.roughness, side: THREE.DoubleSide, alphaTest: 0.3 }, { ...this.u, uLayer: { value: 1 }, uMeanA: { value: V3(0.45, 0.45, 0.45) }, uMeanB: { value: d.meanB }, uTintA: { value: d.tintA }, uTintB: { value: d.tintB } })); Object.assign(m.userData, d, { id: 'low_collar' }); this.lighten(m, 'low_collar'); this.cloth.push(m);
    }
    // Hair, brows, lashes, eyes, teeth
    this.hair = []; const strands = (id, extra = {}, u = {}) => { const m = M.items[id]; const g = fitted(id, P, 0, kf, { warp: m.kind !== 'hair' ? null : hat && !HIDES_HAIR.test(hat.id) ? underHat(hat.id, P) : both(offScalp(id, P), clearOfEyes(id, P)) }), U = { ...this.u, uMeanA: { value: new THREE.Vector3(...lin(m.mean[0]).toArray()) }, ...u }, base = { map: getTex(m.map), side: THREE.DoubleSide, roughness: 0.74, ...extra }; if (/hair|beard/.test(m.kind)) { hairShade(g, P, /long01|bob/.test(id) || (!plain && /loose_long/.test(id) && 'ends')); base.vertexColors = true; base.defines = { STANDARD: '', HAIR: '' }; }
      if (!extra.transparent) { const s = this.add(g, material('hair', { ...base, alphaTest: 0.6 }, U)); s.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: base.map, alphaTest: 0.5 }); } // solid strands, then their soft edges
      const e = this.add(g, material('hair', { ...base, alphaTest: 0.03, transparent: true, depthWrite: false, forceSinglePass: true }, U)); e.castShadow = false; if (m.kind === 'hair') this.hair = this.group.children.slice(-2); return e; };
    const crop = (id, flat) => { const { g, lists } = layered(id, P, kf, flat); this.tiers.push({ g, at: lists.map((x) => new THREE.BufferAttribute(x, 1)) }); this.tier = -1; return g; };
    const grown = (id, c, flat) => this.add(crop(id, flat), material('layers', { vertexColors: true, roughness: 0.78, side: !plain && c.top ? THREE.DoubleSide : THREE.FrontSide, /* or the sky shows between the front hairs and the far side of the head */ defines: { STANDARD: '', HAIR: '' } }, { ...this.u, uLock: { value: new THREE.Vector4(c.size, c.curl ?? 0, c.lip ?? -1, c.jaw ?? 0) } }));
    if (this.lite && hat && HIDES_HAIR.test(hat.id)) void 0; else if (CUTS[l.hair]) { this.hair = [grown(l.hair, CUTS[l.hair], hat && !HIDES_HAIR.test(hat.id) ? hat.id : null)]; if (CUTS[l.hair].top < 0.04) this.hair[0].castShadow = false; /* its own shadow drew a line where the longer hair starts; the head casts one anyway */ } else if (l.hair) strands(l.hair);
    if (!plain) { // separate hairs, close up only
      const fine = (g, kind) => { if (!g) return; const m = this.add(g, material(kind, { vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, /* a flat ribbon has no near and far side to keep in order */ roughness: 0.7, defines: { STANDARD: '', HAIR: '' } }, { ...this.u, uLock: { value: new THREE.Vector4(0, 0, -1, 0) } })); m.castShadow = false; m.userData.strays = kind === 'stray'; m.userData.fine = true; this.near_.push(m); return m; };
      if (l.hair && !hat && !minorInfant(opt.person.age)) { const flow = CUTS[l.hair] ? null : this.hair[0].geometry; fine(strays(l.hair, P, kf, flow), 'stray'); if (flow && !/cornrows|braid|puffs/.test(l.hair)) fine(strips(flow, P, kf, /ponytail|updo|swept|short04/.test(l.hair)), 'strip'); }
      if (!minorInfant(opt.person.age)) { const b = fine(browHairs(l.brow, P, kf), 'stray'); if (b) b.userData.strays = false; }
    }
    if (BEARDS[l.beard]) grown(l.beard, BEARDS[l.beard]).castShadow = false; else if (l.beard) strands(l.beard);
    const soft = { alphaTest: 0.02, alphaToCoverage: false, transparent: true, depthWrite: false, forceSinglePass: true };
    strands(l.brow, soft); this.near_.push(strands('eyelashes', soft, { uHair: { value: col('#0d0907') }, uGrey: { value: 0 } }));
    const G = fitted('eyes', P), uv = G.attributes.uv, a = [], b = [], ix = G.index.array;
    for (let t = 0; t < ix.length; t += 3) (uv.getX(ix[t]) > 0.86 && uv.getY(ix[t]) < 0.14 ? b : a).push(ix[t], ix[t + 1], ix[t + 2]);
    G.setIndex(a); const C = G.clone(); C.setIndex(b);
    this.eyes = this.add(G, material('eye', { map: getTex(M.eyes[l.eyes]), roughness: 0.14 }, this.u)); this.eyes.castShadow = false;
    this.near_.push(this.add(C, new THREE.MeshStandardMaterial({ color: '#000000', transparent: true, blending: THREE.AdditiveBlending, roughness: 0.04, envMapIntensity: 1.6, depthWrite: false }))); this.near_.at(-1).castShadow = false;
    this.teeth = this.add(fitted('teeth', P, 0, kf), material('teeth', { map: getTex(M.items.teeth.map), roughness: 0.35, side: THREE.DoubleSide, alphaTest: 0.2 }, this.u)); this.teeth.castShadow = false;
    if (l.glasses) { const m = M.items[l.glasses]; this.add(fitted(l.glasses, P), new THREE.MeshStandardMaterial({ color: l.glassesColor ?? '#1c1a19', roughness: 0.35, side: THREE.DoubleSide, transparent: true, depthWrite: false })).castShadow = false; void m; } // kept out of the depth picture: the contact shading took a frame this close to the face for a solid thing, and turned the skin inside it brown
    this.picking(P);
    if (hat && !this.lite && HEADWEAR[hat.id]) { // on anyone who may be examined, it can come off
      const mesh = this.cloth.find((c) => c.userData.id === hat.id), tint = { uTintA: { value: mesh.userData.tintA }, uMeanA: { value: mesh.userData.meanA }, uTintB: { value: mesh.userData.tintA }, uMeanB: { value: mesh.userData.meanA }, uLayer: { value: 1 } };
      this.tiers = this.tiers.filter((x) => x.g !== mesh.geometry); // it looks after its own shape
      this.headwear = new Headwear(this, hat.id, mesh, { hair: this.hair, make: (id, kind) => { const m = this.add(fitted(id, P), kind === 'visor' ? visorMaterial() : material('cloth', { normalMap: flat(), map: getTex(M.items[id].map), roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.3 }, { ...this.u, ...tint })); m.castShadow = kind !== 'visor'; return m; },
        loose: () => { if (CUTS[l.hair]) return crop(l.hair, null); const g = fitted(l.hair, P, 0, kf, { warp: both(offScalp(l.hair, P), clearOfEyes(l.hair, P)) }); hairShade(g, P, /long01|bob/.test(l.hair) || (!plain && /loose_long/.test(l.hair) && 'ends')); return g; } });
    }
    this.coverage = coverage; this.skipHidden();
    { const m = (this.patch = new THREE.InstancedMesh(PATCH_GEO, PATCH_MAT, PATCH_AT.length)); m.setColorAt(0, new THREE.Color(0, 0, 0)); m.frustumCulled = false; m.renderOrder = 1; m.raycast = () => {}; Object.defineProperty(m, 'visible', { get: () => this.group.visible && (plain || this.pos.y < 0.06), set() {} }); /* gone as soon as they are, and nothing hangs in the air beside a stretcher */ }
    this.idle = {}; this.stance = null; this.life = /bystander|medic/.test(opt.person.role ?? '') ? { role: opt.person.role, still: 0, phase: rand() * 60, next: 0, look: 0, side: rand() < 0.5 ? 1 : -1, kind: Math.floor(rand() * STANCES.length) } : null; this.blinkAt = 1 + rand() * 4; this.gaze = [0, 0, 0];
    this.pos = V3(...(opt.pos ?? [0, 0, 0])); this.yaw = opt.yaw ?? 0; this.over = {}; this.vis = {}; this.timers = []; this.fl = null; this.ges = null; this.heights = new Map();
    Object.assign(this, { hasWound: false, breath: 0, press: 0, mouthOpen: 0, pupil: 0.4, woundR: 0, soak: 0, talk: 0, signs: { pale: 0, cyan: 0, wet: 0, flush: 0 } });
    this.lids = 0; this.lidTarget = 0; this.time = Math.random() * 9;
    this.setPose(typeof opt.pose === 'object' ? opt.pose : POSES[opt.pose ?? 'stand'], true);
  }

  /* ----- skeleton: bones sit on this body's own joints; `fix` turns its rest pose into arms-at-sides ----- */
  skeletonFor(P, base) {
    const J = (this.J = base.bones.map((b) => { const v = V3(0, 0, 0); for (const i of b.joint) v.add(V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); return v.divideScalar(b.joint.length); }));
    const id = (this.id = Object.fromEntries(base.bones.map((b, i) => [b.name, i]))), at = (n) => J[id[n]];
    const frame = (u, w) => { u = u.clone().normalize(); w = w.clone().addScaledVector(u, -w.dot(u)).normalize(); return new THREE.Matrix4().makeBasis(u, w, u.clone().cross(w)); };
    const turn = (u, w, u0, w0) => new THREE.Quaternion().setFromRotationMatrix(frame(u0, w0).multiply(frame(u, w).transpose()));
    const fix = {}, z = V3(0, 0, 1);
    for (const s of 'lr') {
      const m = s === 'l' ? 1 : -1, S = at('upperarm_' + s), El = at('lowerarm_' + s), W = at('hand_' + s), d1 = El.clone().sub(S).normalize(), d2 = W.clone().sub(El).normalize(), h = d1.clone().cross(d2).normalize();
      const arm = V3(0.36 * m, -0.93, 0), fore = V3(0.36 * m, -0.93, 0), f1 = h.clone().cross(d1), f2 = h.clone().cross(d2);
      fix['upperarm_' + s] = turn(d1, f1, arm, z);
      const across = at('index_01_' + s).clone().sub(at('pinky_01_' + s)), u = at('middle_01_' + s).clone().sub(W), hand = turn(u, across, fore, z), bare = turn(d2, f2, fore, z);
      fix['hand_' + s] = hand; fix['lowerarm_' + s] = turn(d2, across, fore, z).slerp(bare, 0.5);
      for (const n of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (const i of [1, 2, 3]) fix[`${n}_0${i}_${s}`] = hand;
      const H = at('thigh_' + s), K = at('calf_' + s), A = at('foot_' + s);
      fix['thigh_' + s] = turn(K.clone().sub(H), z, V3(0.03 * m, -1, 0.0), z); fix['calf_' + s] = turn(A.clone().sub(K), z, V3(0.0, -1, -0.02), z); fix['foot_' + s] = E(0, -0.1 * m, 0);
      fix['ball_' + s] = fix['foot_' + s];
    }
    const I = new THREE.Quaternion(); this.fix = base.bones.map((b) => fix[b.name] ?? I); this.par = base.bones.map((b) => b.parent);
    this.bones = base.bones.map((b) => { const o = new THREE.Bone(); o.name = b.name; return o; });
    this.bones.forEach((o, i) => { const p = this.par[i]; o.position.copy(J[i]); if (p >= 0) { o.position.sub(J[p]); this.bones[p].add(o); } else this.group.add(o); });
    this.group.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(this.bones);
    this.scale = J[id.head].y / 1.514; this.names = base.bones.map((b) => b.name);
  }
  bone(n) { return this.bones[this.id[n]]; }
  /** Local rotation of bone i for a pose. */
  local(i, p, out) {
    const n = this.names[i], o = OLD[n]; let r = (o && (this.over[o] ?? this.stance?.[o] ?? this.fall?.get(p)?.[o] ?? p.b[o])) ?? null, e; if (o === 'head' && p.q === LIE && !p.side && /helmet/.test(this.headwear?.id) && this.headwear.mesh.visible) r = r ? [r[0] + 0.24, r[1], r[2]] : [0.24, 0, 0]; /* lying in a helmet pushes the head forward */ if (this.bulky && p === POSES.stand && o?.startsWith('upperArm')) r = [r[0], r[1], r[2] + 0.13 * flip[o.at(-1)]]; /* arms hang wider in a winter coat */ const m = o && this.idle[o]; if (m) r = r ? [r[0] + m[0], r[1] + m[1], r[2] + m[2]] : m;
    if (o?.startsWith('fingers')) { const c = r ? r[2] + 0.28 * flip[o.at(-1)] : 0; e = E(0, 0, c * 0.78); } else if (n.startsWith('thumb') && this.over['fingers' + (n.endsWith('l') ? 'L' : 'R')]) { const k = n.endsWith('l') ? 'L' : 'R'; e = E(0, 0, (this.over['fingers' + k][2] + 0.28 * flip[k]) * 0.25); } else e = r ? (o === 'spine' ? E(r[0] / 2, r[1] / 2, r[2] / 2) : E(...r)) : null;
    const par = this.par[i]; out.copy(par >= 0 ? this.fix[par] : this.fix[i]).invert(); if (par < 0) out.identity(); if (e) out.multiply(e); if (this.twist?.[n]) out.multiply(this.twist[n]); return out.multiply(this.fix[i]);
  }
  add(geo, mat) {
    const m = new THREE.SkinnedMesh(geo, mat); m.bind(this.skeleton, TMP.identity()); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; this.group.add(m); return m;
  }
  /** Give a mesh a light body for its shadow and, for bystanders, simpler versions to use from further away. */
  lighten(mesh, id, coverage) {
    const g = mesh.geometry, trim = g.userData.trim ?? ((t) => t), list = (k) => { const t = lightTri(id, k); return t && trim(t); }, far = list('far'); if (!far) return; // the same parts are left out at every distance: hidden layers, and all of a child's body that clothes cover
    const n = g.attributes.position.count; if (far.some((i) => i >= n)) return; // made for another version of this mesh
    const s = new THREE.BufferGeometry(); for (const k of ['position', 'skinIndex', 'skinWeight']) s.setAttribute(k, g.attributes[k]); s.setIndex(new THREE.BufferAttribute(far, 1));
    const m = new THREE.SkinnedMesh(s, SHADE_MAT); m.bind(this.skeleton, TMP.identity()); m.frustumCulled = false; m.castShadow = true; m.layers.set(SHADE); m.raycast = () => {}; mesh.add(m); mesh.castShadow = false;
    const { rv } = getBin('base'), hidden = this.lite && coverage && ((v) => [0, 1, 2].some((k) => coverage[(rv[v] ?? -1) * 3 + k] > 1)), show = (t) => { if (!hidden) return t; const o = []; for (let i = 0; i < t.length; i += 3) if (![0, 1, 2].every((k) => hidden(t[i + k]))) o.push(t[i], t[i + 1], t[i + 2]); return Uint16Array.from(o); }; // skin that clothes always cover needn't be drawn
    this.tiers.push({ g, at: [show(g.index.array), show(list('mid') ?? g.index.array), show(far)].map((t) => new THREE.BufferAttribute(t, 1)) }); this.tier = -1;
  }
  /** One stiff band round the trunk, straight across its hollows. o: as in girdle.js, with a colour. */
  hoop({ color, roughness = 0.8, ...o }) { const none = () => ({ value: new THREE.Vector4(0, 0, 0, 0) }); return this.add(pack(girdle(this, o)), material('plain', { color, roughness, side: THREE.DoubleSide }, { ...this.u, uBand: none(), uPad: none() })); }
  /** A strap round the trunk at a height on the chart, with its buckle: straps on a board, a chair or a KED. It lies over a KED if they have one on. Put it on again if they are moved into a very different pose. */
  addStrap(key, y, { color = '#20262c', off = 0.012, wide = 0.042, at = 0.35 } = {}) { this.setTier(0); const span = this.vis.ked ? KED : null, o = { as: posed(this), span, off: span ? off + 0.014 : off }; this.put(key, [this.hoop({ ...o, from: y - wide / 2, to: y + wide / 2, color, thick: 0.003 }), this.hoop({ ...o, from: y - wide * 0.62, to: y + wide * 0.62, off: o.off + 0.007, color: '#15181a', roughness: 0.45, thick: 0.010, only: [at - 0.13, at + 0.13] })]); }
  /** A strap round the forehead. extra: meshes beside the head that it also goes over. */
  addBrowStrap(key, { color = '#1b1d1f', extra = [] } = {}) { this.setTier(0); this.put(key, [this.hoop({ as: posed(this, { part: 'head', extra }), from: 1.583, to: 1.612, off: 0.004, color, thick: 0.003 })]); }
  /** The body of a KED: stiff slats round the back and sides, open down the front. */
  addKED(key = 'ked') { this.setTier(0); const [from, to] = KED, o = { as: posed(this), span: KED, gap: 0.42 }; this.put(key, [this.hoop({ ...o, from, to, off: 0.014, slats: 20, color: '#2f7d4a', roughness: 0.85 }), ...[from, to - 0.012].map((y) => this.hoop({ ...o, from: y, to: y + 0.012, off: 0.0175, color: '#1f5638', roughness: 0.9, thick: 0.009 }))]); }
  /** Put a necklace on them: { metal: 'gold' | 'silver' }. It hangs over the breastbone, under any clothes. Nobody under 18 gets one. */
  addNecklace(o = {}) { if (this.minor) return null; this.jewel = necklace(this, o, { worn: (g) => this.add(pack(g), material('plain', { color: o.metal === 'silver' ? '#c3c8cc' : '#e0a04c', metalness: 0.9, roughness: 0.28, envMapIntensity: 1.4 }, { ...this.u, uBand: { value: new THREE.Vector4(0, 0, 0, 0) }, uPad: { value: new THREE.Vector4(0, 0, 0, 0) } })) }); this.put('necklace', this.jewel.meshes); return this.jewel; }
  /** 'on' lies over the breastbone, 'aside' over the shoulder, out of the way of pads and hands, 'off' is gone. Answers whether there was one to move. */
  moveNecklace(to) { return this.jewel?.move(to) ?? false; }
  /** Lay the dark patches under whatever is close to the ground. */
  patches() {
    const m = this.patch, up = this.group.parent; if (!up) return; if (m.parent !== up) up.add(m); const v = V3(0, 0, 0), M = new THREE.Matrix4(), c = new THREE.Color();
    PATCH_AT.forEach(([n, r], i) => { this.bone(n).getWorldPosition(v); const h = Math.max(0, v.y - this.pos.y - r * 0.5), s = r * 1.7 + h * 0.5; M.makeScale(s, 1, s).setPosition(v.x, this.pos.y + lift, v.z); m.setMatrixAt(i, M); c.setScalar((plain ? 0.85 : 0.5) * Math.max(0, 1 - h / 0.7)); m.setColorAt(i, c); }); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  }
  /** Choose how much of a bystander to draw. tier: 0 in full, 1 lighter, 2 lightest. */
  setTier(t) { if (t === this.tier) return; this.tier = t; this.u.uTuck.value = [0.007, 0.011, 0.018][t]; for (const x of this.tiers) { x.g.setIndex(x.at[t]); if (x.shown) x.g.setDrawRange(0, x.shown[t]); } for (const m of this.near_) m.visible = t < 1; }
  /** Invisible capsules used for pointing, sized from the body itself. */
  picking(P) {
    const { reg } = chart(), by = REGIONS.map(() => []); for (let i = 0; i < 13380; i++) by[reg[i]].push(i);
    this.radius = {};
    this.proxies = REGIONS.map((name, r) => {
      const bone = boneFor(name), O = this.J[this.id[bone]], c = V3(0, 0, 0), pts = by[r].map((i) => V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); pts.forEach((p) => c.add(p)); c.divideScalar(pts.length);
      const s = seg(name), k = name.replace(/[LR]$/, ''), ax = limb(name) && k !== 'shoulder' ? V3(...s.d) : /head|face/.test(name) ? V3(0, 1, 0) : k === 'neck' ? V3(0, 1, 0.25).normalize() : V3(1, 0, 0);
      const t = pts.map((p) => p.clone().sub(c).dot(ax)).sort((a, b) => a - b), d = pts.map((p) => { const q = p.clone().sub(c); return q.addScaledVector(ax, -q.dot(ax)).length(); }).sort((a, b) => a - b);
      const rad = d[Math.floor(d.length * 0.72)] + 0.008, lo = t[0] + rad * 0.8, hi = t.at(-1) - rad * 0.8, len = Math.max(0.005, hi - lo); this.radius[name] = rad;
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 3, 8), PROXY_MAT); m.position.copy(c).addScaledVector(ax, (lo + hi) / 2).sub(O); m.quaternion.setFromUnitVectors(V3(0, 1, 0), ax);
      m.visible = false; m.userData = { region: name, human: this }; this.bone(bone).add(m); return m;
    });
  }

  /* ----- pose and movement ----- */
  /** How high the hips must be for this pose to rest exactly on the ground. */
  rest(p) {
    if (this.heights.has(p)) return this.heights.get(p);
    const keep = this.bones.map((b) => b.quaternion.clone()), gq = this.group.quaternion.clone(), gp = this.group.position.clone(), over = this.over, idle = this.idle, stance = this.stance; this.over = {}; this.idle = {}; this.stance = null;
    this.bones.forEach((b, i) => this.local(i, p, b.quaternion)); this.group.quaternion.copy(p.q); this.group.position.copy(this.J[0]).negate().applyQuaternion(p.q); this.group.updateMatrixWorld(true);
    let lo = 9; const v = V3(0, 0, 0), inv = this.group.parent ? this.group.parent.matrixWorld.clone().invert() : null;
    for (const m of [this.skin, ...this.cloth.filter((c) => !c.userData.skirt && c.userData.kind !== 'hat')]) { const n = m.geometry.attributes.position.count, st = m === this.skin ? 9 : 5; const c = m.geometry.attributes.aRest; for (let i = 0; i < n; i += st) { if ((p.drop || p.side) && Math.abs(c.getX(i)) > 0.215 && c.getY(i) > 0.92) continue; /* arms never hold the body up */ this.skinned(m, i, v); if (inv) v.applyMatrix4(inv); if (v.y < lo) lo = v.y; } }
    let seat = 9; if (SEATED.has(p) && this.minor) for (const m of this.cloth) { const c = m.geometry.attributes.aRest; for (let i = 0; i < c.count; i += 3) if (c.getY(i) > 0.76 && c.getY(i) < 0.95 && Math.abs(c.getX(i)) < 0.2) { this.skinned(m, i, v); if (inv) v.applyMatrix4(inv); if (v.y < seat) seat = v.y; } }
    if (p.drop) for (const k of 'LR') { // let each arm fall until the hand lies on the ground
      const hand = this.bone('middle_01_' + k.toLowerCase()), i = this.id['upperarm_' + k.toLowerCase()], r = p.b['upperArm' + k], [ax, sg] = p.drop, at = (m) => r.map((x, j) => (j === ax ? x + sg * m : x)); let a = -0.7, b = 1.1;
      for (let n = 0; n < 10; n++) { const m = (a + b) / 2; this.over = { ['upperArm' + k]: at(m) }; this.local(i, p, this.bones[i].quaternion); this.group.updateMatrixWorld(true); hand.getWorldPosition(v); if (inv) v.applyMatrix4(inv); if (v.y - lo > 0.035) a = m; else b = m; }
      (this.fall ??= new Map()).set(p, { ...this.fall?.get(p), ['upperArm' + k]: at(a) });
    }
    this.over = over; this.idle = idle; this.stance = stance; this.bones.forEach((b, i) => b.quaternion.copy(keep[i])); this.group.quaternion.copy(gq); this.group.position.copy(gp); this.group.updateMatrixWorld(true);
    const h = Math.max(0, seat > 8 ? 0 : SEAT - (seat - lo)) - lo - (p.side ? 0.036 : p.q === LIE || p.b.head ? 0.012 : 0.002); this.heights.set(p, h); return h;
  }
  /** World position of vertex i of a mesh, posed (without breathing or swelling). */
  skinned(mesh, i, out = V3(0, 0, 0)) {
    const g = mesh.geometry.attributes, p = V3(g.position.getX(i), g.position.getY(i), g.position.getZ(i)), q = V3(0, 0, 0); out.set(0, 0, 0);
    for (let k = 0; k < 4; k++) { const w = g.skinWeight.getComponent(i, k); if (!w) continue; const b = g.skinIndex.getComponent(i, k); out.addScaledVector(q.copy(p).sub(this.J[b]).applyMatrix4(this.bones[b].matrixWorld), w); }
    return out;
  }
  setPose(p, snap) { this.poseTarget = p; p.h_ = this.rest(p); this.hipTo = p.h_; if (snap) { this.hipsY = this.hipTo; this.q = p.q.clone(); this.settle(1); } }
  settle(a) {
    const p = this.poseTarget, q = new THREE.Quaternion(); this.hipsY += (this.hipTo - this.hipsY) * a; this.q.slerp(p.q, a);
    this.bones.forEach((b, i) => b.quaternion.slerp(this.local(i, p, q), a));
  }
  /** Bend each arm so that the palm is at a point in the scene: { L, R }. Set this.grip to keep hold while they move. As close as the arm is long; elbows out and down. */
  hold(at) {
    const A = V3(0, 0, 0), B = V3(0, 0, 0), C = V3(0, 0, 0), q = new THREE.Quaternion(), w = new THREE.Quaternion(), aim = (b, from, to) => { q.setFromUnitVectors(from.normalize(), to.normalize()); b.getWorldQuaternion(w); b.parent.getWorldQuaternion(b.quaternion).invert().multiply(q.multiply(w)); b.updateMatrixWorld(true); };
    this.group.updateMatrixWorld(true); for (const [S, s] of [['L', 'l'], ['R', 'r']]) { const p = at[S]; if (!p) continue; const [up, low, hand] = ['upperarm_', 'lowerarm_', 'hand_'].map((k) => this.bone(k + s)); up.getWorldPosition(A); low.getWorldPosition(B); hand.getWorldPosition(C);
      const a = A.distanceTo(B), b = B.distanceTo(C), palm = 0.085 * this.scale, wrist = p.clone().add(A.clone().sub(p).setY(0).multiplyScalar(0.12)); wrist.y += palm; const to = wrist.clone().sub(A), d = Math.min(a + b - 0.004, Math.max(Math.abs(a - b) + 0.02, to.length())); to.normalize();
      const out = V3(S === 'L' ? 1 : -1, -0.6, -0.5).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), this.yaw)); out.addScaledVector(to, -out.dot(to)).normalize(); const x = (a * a - b * b + d * d) / (2 * d), e = A.clone().addScaledVector(to, x).addScaledVector(out, Math.sqrt(Math.max(0, a * a - x * x)));
      aim(up, B.clone().sub(A), e.clone().sub(A)); low.getWorldPosition(B); hand.getWorldPosition(C); aim(low, C.clone().sub(B), A.clone().addScaledVector(to, d).sub(B));
      hand.getWorldPosition(C); const f = this.bone('middle_01_' + s)?.getWorldPosition(V3(0, 0, 0)); if (f) aim(hand, f.sub(C), V3(0, -1, 0).addScaledVector(p.clone().sub(C).setY(0), 3)); // fingers down and round the edge
    }
  }
  /** People who are only watching breathe, shift their weight, change how they stand and look about. Patients never do: it would say something about them. */
  live(dt) {
    const L = this.life, I = this.idle, t = this.time + L.phase, calm = CALM ? 0.25 : 1, still = this.poseTarget === POSES.stand && !Object.keys(this.over).length; L.still = still ? L.still + dt : 0; this.breath = 0.3 + 0.3 * Math.sin(t * 1.55);
    if (L.still < 0.8) { this.stance = null; if (L.still) for (const k in I) delete I[k]; else if (this.poseTarget === POSES.stand) for (const k in I) if (!/neck|head/.test(k)) delete I[k]; }
    else if (L.role === 'bystander') { if (t > L.next) { if (L.next && rand() < 0.6) L.kind = Math.floor(rand() * STANCES.length); L.side = rand() < 0.5 ? 1 : -1; L.next = t + 9 + rand() * 16; } this.stance = STANCES[L.kind]; }
    const s = L.side, w = still && L.still > 0.8 ? 1 : 0, sway = Math.sin(t * 0.52) * 0.012 * calm;
    if (w) Object.assign(I, { hips: [0, 0, 0.04 * s + sway], spine: [0, 0.03 * s, -0.085 * s - sway * 2], chest: [0.012 * Math.sin(t * 1.55), 0.04 * Math.sin(t * 0.23) * calm, 0.03 * s], ['thigh' + (s > 0 ? 'L' : 'R')]: [-0.1, 0, -0.04 * s - sway], ['shin' + (s > 0 ? 'L' : 'R')]: [0.2, 0, 0], ['foot' + (s > 0 ? 'L' : 'R')]: [-0.09, 0.18 * s, 0], ['thigh' + (s > 0 ? 'R' : 'L')]: [0, 0, -0.04 * s - sway], upperArmL: [0.02 * Math.sin(t * 0.7), 0, 0], upperArmR: [0.02 * Math.sin(t * 0.6 + 2), 0, 0] });
    if (t > L.look) { L.at = CALM || rand() < 0.85 ? 'patient' : 'round'; L.off = (rand() - 0.5) * 1.6; L.look = t + (L.at === 'round' ? 1.2 : 2.5) + rand() * 5; }
    const sat = this.poseTarget === POSES.seated || this.poseTarget === POSES.seatedKnees; if (sat) { I.chest = [0.012 * Math.sin(t * 1.55), 0.05 * Math.sin(t * 0.21) * calm, 0]; I.spine = [0, 0.03 * Math.sin(t * 0.17) * calm, sway]; }
    if (this.poseTarget === POSES.stand || this.poseTarget === POSES.kneel || sat) { // eyes and head go to the patient, who is always near the middle of the place
      const to = FOCUS, dx = to.x - this.pos.x, dz = to.z - this.pos.z, far = Math.hypot(dx, dz), y = L.at === 'round' ? L.off : Math.max(-1, Math.min(1, ((Math.atan2(dx, dz) - this.yaw + Math.PI * 5) % (Math.PI * 2)) - Math.PI)), up = this.pos.y + 1.5 * this.scale * (this.poseTarget === POSES.kneel ? 0.62 : sat ? 0.72 : 1) - to.y, x = L.at === 'round' ? 0.02 : Math.max(-0.2, Math.min(0.62, Math.atan2(up, Math.max(0.5, far)) - (this.poseTarget === POSES.kneel ? 0.8 : 0)));
      const b = (k, a) => { const q = (I[k] ??= [0, 0, 0]), n = Math.min(1, dt * 2.4); q[0] += (x * a - q[0]) * n; q[1] += (y * a - q[1]) * n; q[2] = 0.02 * Math.sin(t * 0.37); }; b('neck', 0.36); b('head', 0.42); this.gaze[0] = y * 0.2; this.gaze[1] = x * 0.2;
    }
  }
  update(dt) {
    this.time += dt; if (this.life && dt > 0) this.live(Math.min(dt, 0.3)); if (this.mind && !this.life) this.mindful ??= new PatientLife(this, CALM); this.mindful?.before(); this.settle(1 - Math.exp(-dt * 4.2));
    const q = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), this.yaw).multiply(this.q);
    this.group.quaternion.copy(q); this.group.position.copy(this.J[0]).negate().applyQuaternion(q).add(this.pos); this.group.position.y += this.hipsY;
    if (this.life && (this.poseTarget === POSES.stand || this.poseTarget === POSES.kneel) && !this.fits) { this.standing ??= this.rest(POSES.stand); (this.motion ??= new Motion(this, CALM)).update(dt, this.poseTarget === POSES.kneel); } else if (this.motion) this.motion.on = false;
    if (this.grip) this.hold(this.grip);
    this.mindful?.after(Math.min(dt, 0.1));
    this.timers = this.timers.filter((t) => (t.s -= dt) > 0 || (t.f(), false));
    if (this.fl) { const f = this.fl; f.s -= dt; if (f.s <= 0) this.fl = null; else for (const [b, k] of [[f.bone, 1], ['neck_01', 0.5]]) this.bone(b)?.quaternion.multiply(E(-1.5 * k * dt * f.s, 0, 1.1 * k * dt * f.s * Math.sin(this.time * 9))); }
    if (this.fits) { // stiff first, then jerking that slows down as it ends
      const t = (this.fitT = (this.fitT ?? 0) + dt), k = Math.min(1, t / 9), w = 19 - Math.min(5, t * 0.07), j = (b, ax, a, ph) => { const q = this.bone(b); if (q) { const v = a * k * dt * w * Math.cos(t * w + ph); q.quaternion.multiply(E(ax === 0 ? v : 0, 0, ax === 2 ? v : 0)); } };
      for (const [s, ph] of [['l', 0], ['r', 0.5]]) { j('upperarm_' + s, 0, 0.3, ph); j('lowerarm_' + s, 0, 0.45, ph + 0.4); j('thigh_' + s, 0, 0.17, ph + 0.2); j('calf_' + s, 0, 0.26, ph + 0.6); } j('neck_01', 0, 0.16, 0.3); j('spine_02', 0, 0.06, 0);
    } else this.fitT = 0;
    if (this.ges && (this.ges.s -= dt) <= 0) { for (const k in this.ges.over) if (this.over[k] === this.ges.over[k]) delete this.over[k]; this.ges = null; } else this.ges?.wave?.(this.ges.over, (this.ges.t += dt));
    const u = this.u, e = Math.min(1, dt * 1.5), g = this.signs;
    for (const [n, v] of [['uPale', g.pale], ['uCyan', g.cyan], ['uWet', g.wet], ['uFlush', g.flush]]) u[n].value += (v - u[n].value) * e;
    u.uTime.value = this.time; u.uFoam.value = Math.max(0.25, Math.min(1, 1.1 - this.breath)); u.uVein.value += ((this.vein ?? 0) - u.uVein.value) * e; if (this.plate) this.plate.visible = this.bare('forearmL');
    u.uBreath.value = this.breath; u.uPress.value = this.press; u.uWoundR.value = this.hasWound ? this.woundR : 0; u.uSoak.value = this.soak;
    if (this.talk > 0) this.talk -= dt;
    if (this.patch) this.patches();
    if (this.tier < 2) { const b = (n) => { const o = this.bone(n); return o ? Math.min(1, Math.acos(Math.min(1, Math.abs(o.quaternion.w))) * 1.1) : 0; }; this.u.uBend.value.set(b('lowerarm_l'), b('lowerarm_r'), b('calf_l'), b('calf_r')); } // clothes crease where a joint bends
    if (this.lite) { const d = EYE.distanceTo(this.pos), t = this.tier; this.setTier(d < (t === 0 ? 2.6 : 2.2) ? 0 : d < (t === 2 ? 7.5 : 8.5) ? 1 : 2); } else { const d = EYE.distanceTo(this.pos), t = this.tier; this.setTier(d < (t === 0 ? 4.6 : 4) ? 0 : d < (t === 2 ? 9.5 : 10.5) ? 1 : 2); } // a patient keeps every finding at any distance, and only the mesh gets simpler
    const mt = Math.max(this.mouthOpen, this.talk > 0 ? 0.16 + 0.16 * Math.sin(this.time * 13) + 0.08 * Math.sin(this.time * 29) : 0, this.fl ? 0.45 * this.fl.s : 0);
    u.uMouth.value += (mt - u.uMouth.value) * Math.min(1, dt * 12); this.teeth.visible = u.uMouth.value > 0.015 && !(this.person.age < 0.75) && !(this.tier === 2); u.uWince.value += ((this.fl ? 1.2 * Math.min(1, this.fl.s * 2) : Math.max(this.pain ?? 0, this.mindful?.wince ?? 0)) - u.uWince.value) * Math.min(1, dt * 9);
    { const M = u.uMood.value, w = this.mood ?? CALM_MOOD, n = Math.min(1, dt * 5); M.x += (w[0] - M.x) * n; M.y += (w[1] - M.y) * n; M.z += (w[2] - M.z) * n; M.w += (w[3] - M.w) * n; }
    const pr = (v) => 0.018 + 0.052 * v; u.uPupil.value.set(pr(this.pupilL ?? this.pupil), pr(this.pupilR ?? this.pupil));
    const shut = Math.max(this.lidTarget, this.fl ? 0.8 : 0), awake = this.lidTarget === 0 && !this.fits && this.time > (this.nap ?? 0); if (shut > 0.5) this.nap = this.time + 15; if (this.time > this.blinkAt + 0.14) this.blinkAt = this.time + 1.8 + rand() * 4.4; const blink = shut < 0.5 && this.time > this.blinkAt ? 1 : shut;
    this.lids += (blink - this.lids) * Math.min(1, dt * 22); u.uShut.value = this.lids * 1.04;
    { const g = this.gaze, n = Math.min(1, dt * 26); if (this.time > g[2]) { g[2] = this.time + 0.5 + rand() * 2.4; g[3] = (rand() - 0.5) * 0.03; g[4] = (rand() - 0.5) * 0.016; } const a = awake ? 1 : 0; u.uGaze.value.x += (a * ((g[3] ?? 0) + g[0] * 0.12) - u.uGaze.value.x) * n; u.uGaze.value.y += (a * ((g[4] ?? 0) - g[1] * 0.12) - u.uGaze.value.y) * n; } // eyes are never quite still in someone awake
  }
  /** Light up where your hands would land: a chart point, how wide, and one side (1 or -1) or both (0). */
  setSpotGlow(at, r = 0, side = 0) { at ? this.u.uSpot.value.set(Math.abs(at[0]), at[1], at[2], r) : this.u.uSpot.value.set(0, 0, 0, 0); this.u.uSpotSide.value = side; }
  setRegionGlow(hover, sel) { this.u.uHover.value = hover ? R[hover] : -1; this.u.uSel.value = sel ? R[sel] : -1; }

  /* ----- body-specific knowledge, so the game itself never needs coordinates ----- */
  vert(rest, only) { return (this.toRender ??= firstRender())[nearest(rest, only)]; }
  chartWorld(rest, only) { return this.skinned(this.skin, this.vert(rest, only)); }
  bare(r) { if (this.headwear?.covers.includes(r)) return false; if (r === 'mouth') return true; const w = r === 'neck' ? 'chest' : r.replace('hand', 'forearm'); return this.u.uExposed.value[R[w]] > 0.5 || this.coverFrac[R[r]] < 0.45; }
  /** Shows or covers a part. Answers false, and does nothing, for a part of a child that has to stay covered. */
  setExposed(region, how) { if (how && this.minor && !mayShow(0, region)) return false; this.u.uExposed.value[R[region]] = how ? 1 : 0; this.skipHidden(); return true; }
  /** Skin that closed clothes cover isn't drawn at all, until they're opened: it goes to the end of the list, past where drawing stops. Same rule as openAt in the shader. */
  skipHidden() {
    const shown = this.u.uExposed.value; for (const m of this.under ?? []) m.visible = this.u.uCutTop.value > 0.5 || this.u.uCutBottom.value > 0.5 || shown.some((v, i) => v > 0.5 && i < 21);
    if (this.lite) return; const g = this.skin.geometry, { rv } = getBin('base'), reg = chart().reg, C = this.coverage, e = this.u.uExposed.value, cutT = this.u.uCutTop.value > 0.5, cutB = this.u.uCutBottom.value > 0.5, hid = new Uint8Array(13380);
    const open = REGIONS.map((_, r) => { const w = r < 3 ? 3 : r === 13 || r === 14 ? r - 2 : r, low = w === 5 || w > 14; return [cutT || (!low && e[w] > 0.5), cutB || (low && e[w > 20 ? w - 2 : w] > 0.5), e[r % 2 ? 21 : 22] > 0.5]; });
    for (let i = 0; i < 13380; i++) for (let k = 0; k < 3; k++) if (C[i * 3 + k] > 1 && !open[reg[i]][k]) hid[i] = 1;
    let T = this.tiers.find((x) => x.g === g); if (!T) this.tiers.push((T = { g, at: [g.index, g.index, g.index] })); // every distance has its own list
    if (!T.shown) { const own = new Map(); T.at = T.at.map((x) => { if (!own.has(x)) own.set(x, new THREE.BufferAttribute(x.array.slice(), 1)); return own.get(x); }); } // and every person their own copy, because it is put in order here
    T.shown = T.at.map((x) => { const ix = x.array, a = new ix.constructor(ix.length); let n = 0, z = ix.length; for (let t = 0; t < ix.length; t += 3) { const at = [0, 1, 2].every((j) => hid[rv[ix[t + j]] ?? -1]) ? (z -= 3) : (n += 3) - 3; a[at] = ix[t]; a[at + 1] = ix[t + 1]; a[at + 2] = ix[t + 2]; } ix.set(a); x.needsUpdate = true; return n; });
    const t = Math.max(0, this.tier ?? 0); g.setIndex(T.at[t]); g.setDrawRange(0, T.shown[t]);
  }
  /** Move what is worn on the head, only as far as it takes to reach a part: 'head', 'face', 'mouth' (the airway) or 'neck'. null if nothing is in the way.
      Answers { id, what, how: 'off' | 'visor' | 'loosened' | 'back', shows: the parts that can now be reached, prop: the piece to put down beside them, or null }. */
  takeOff(part = 'head') {
    const w = this.headwear, n = w && nextStep(w.id, w.step, part); if (n == null) return null; const was = w.covers, how = w.steps[n].how, prop = how === 'off' ? w.prop() : null; w.show(n); return { id: w.id, what: w.what, how, shows: was.filter((p) => !w.covers.includes(p)), prop };
  }
  /** Put it back as it was worn. */
  putBack() { this.headwear?.show(0); }
  /** Which piece of clothing is worn here, and every part it covers. A pant leg counts as its own piece. */
  garment(region) {
    if (this.minor) return childGarment(region);
    const k = region.replace(/[LR]$/, ''), s = region.at(-1), skirt = this.cloth.some((c) => c.userData.skirt || /skirt/.test(c.userData.id)), both = (...a) => a.flatMap((n) => [n + 'L', n + 'R']);
    const leg = /thigh|knee|shin/.test(k), what = k === 'foot' ? 'shoe' : leg && !skirt ? 'pant leg' : leg || k === 'pelvis' ? (skirt ? 'skirt' : 'pants') : this.cloth.some((c) => c.userData.kind === 'coat' && c.visible) ? 'coat' : 'shirt';
    const regions = what === 'shoe' ? [region] : what === 'pant leg' ? ['thigh' + s, 'knee' + s, 'shin' + s] : /shirt|coat/.test(what) ? ['chest', 'abdomen', 'back', ...both('shoulder', 'upperArm', 'forearm')] : ['pelvis', ...both('thigh', 'knee', 'shin')];
    return { what, regions };
  }
  /** Shears take off the whole piece. */
  cut(region) {
    if (this.minor) return { what: childGarment(region).what, regions: [], refused: true }; // never on a child: roll the sleeve or trouser leg instead
    const { what, regions } = this.garment(region), upper = what === 'shirt' || what === 'coat';
    if (upper) this.u.uCutTop.value = 1; if (/skirt|pants/.test(what)) this.u.uCutBottom.value = 1;
    for (const c of this.cloth) if ((upper && /top|coat|vest|scarf/.test(c.userData.kind)) || (/skirt|pants/.test(what) && c.userData.kind === 'bottom')) c.visible = false;
    for (const x of regions) this.setExposed(x, 'cut'); this.skipHidden(); return { what, regions };
  }
  /** The front of each pupil, before posing. */
  eyePoints() { const g = this.eyes.geometry.attributes; return [1, -1].map((s) => { let z = -9, b = 0; for (let i = 0; i < g.position.count; i++) if (g.aRest.getX(i) * s > 0 && g.position.getZ(i) > z) { z = g.position.getZ(i); b = i; } return [g.position.getX(b), g.position.getY(b), z]; }); }
  regionRadius(region) { return this.radius[region]; }
  /** A point on the skin: front of a limb or the trunk, or the back for 'back'. */
  surface(region, at) {
    if (at) { const s = 1, p = { ear: [0.066, 1.452, 0.034], nose: [0.006, 1.507, 0.168], mouth: [0.006, 1.478, 0.158], eye: [0.031 * s, 1.547, 0.145] }[at], v = nearest(p, null), { C } = chart(); return { region, rest: [C[v * 3], C[v * 3 + 1], C[v * 3 + 2]] }; }
    const k = region.replace(/[LR]$/, ''), m = region.endsWith('R') && k !== region ? -1 : 1, [x, y, z] = SURFACE[k], v = nearest([x * m, y, z], R[region]), { C } = chart();
    return { region, rest: [C[v * 3], C[v * 3 + 1], C[v * 3 + 2]] };
  }
  surfaceWorld(pt) { return this.chartWorld(pt.rest); }
  worldOf(region) { const m = this.proxies[R[region]]; return m.getWorldPosition(V3(0, 0, 0)); }
  mark(name) { return this.chartWorld(MARK[name]); }
  /** The chart point of the skin seen at p. Quick enough to follow the dot: it looks through an even sample of the skin near that part. */
  locate(eye, p, region) {
    const G = [/^(head|face|neck)$/, /^(chest|abdomen|pelvis|back|shoulder.)$/, /(upperArm|forearm|hand|shoulder)L$/, /(upperArm|forearm|hand|shoulder)R$/, /(thigh|knee|shin|foot)L$/, /(thigh|knee|shin|foot)R$/].find((g) => g.test(region)), { C, reg } = chart();
    const list = (this.samples ??= new Map()).get(G) ?? (() => { const seen = new Set(), o = [], cell = /head/.test(G) ? 0.008 : 0.014; for (let i = 0; i < 13380; i++) { if (!G.test(REGIONS[reg[i]])) continue; const k = [0, 1, 2].map((j) => Math.round(C[i * 3 + j] / cell)).join(); if (!seen.has(k)) { seen.add(k); o.push(i); } } this.samples.set(G, o); return o; })();
    const d = p.clone().sub(eye).normalize(), q = V3(0, 0, 0); this.toRender ??= firstRender(); let best = null, low = 1e9; const near_ = [];
    for (const i of list) { this.skinned(this.skin, this.toRender[i], q).sub(eye); const t = q.dot(d), off = Math.sqrt(Math.max(0, q.lengthSq() - t * t)); if (off < 0.022) near_.push([i, t, off]); if (off < low) { low = off; best = i; } }
    if (near_.length) { const front = Math.min(...near_.map((x) => x[1])) + 0.03; best = near_.filter((x) => x[1] < front).reduce((a, b) => (b[2] < a[2] ? b : a))[0]; }
    return [C[best * 3], C[best * 3 + 1], C[best * 3 + 2]];
  }
  /** Points along the side of a limb you can reach (up, and toward your eye), from its upper end to its lower: at(rest) gives 0 to 1 or null. */
  topLine(region, eye, at, n = 6) {
    const mid = this.worldOf(region), dir = eye.clone().sub(mid).normalize().add(V3(0, 0.8, 0)); this.locate(eye, mid, region); const { C } = chart(), q = V3(0, 0, 0), high = Array(n).fill(-1e9), out = Array(n).fill(null);
    for (const list of this.samples.values()) for (const i of list) { const u = at([C[i * 3], C[i * 3 + 1], C[i * 3 + 2]]); if (u == null) continue; const k = Math.min(n - 1, Math.floor(u * n)); this.skinned(this.skin, this.toRender[i], q); const h = q.dot(dir); if (h > high[k]) { high[k] = h; out[k] = q.clone(); } }
    return out.filter(Boolean);
  }
  /** The bone that moves the skin you'd see at p from an eye position, by name, or null. */
  boneAt(eye, p) {
    const m = this.skin; m.boundingSphere = m.boundingBox = null; // the pose may have changed since the last look
    const d = p.clone().sub(eye).normalize(), u = d.clone().cross(V3(0, 1, 0)).normalize(), v2 = d.clone().cross(u); let h;
    for (let i = 0; i < 6 && !h; i++) { const q = p.clone(); if (i) q.addScaledVector(u, Math.cos(i * 1.257) * 0.011).addScaledVector(v2, Math.sin(i * 1.257) * 0.011); h = new THREE.Raycaster(eye, q.sub(eye).normalize()).intersectObject(m, false)[0]; } // a hair off the edge still counts
    if (!h) return null;
    const { skinIndex: I, skinWeight: W } = m.geometry.attributes, v = h.face.a, k = [0, 1, 2, 3].reduce((a, b) => (W.getComponent(v, b) > W.getComponent(v, a) ? b : a));
    return this.names[I.getComponent(v, k)];
  }
  /** The clothing over a chart point: { color, thick }, or null if there's none. */
  cover(rest) {
    let best = 0.0016, hit = null; // within 4 cm
    for (const c of this.cloth) if (c.visible) { const A = c.geometry.attributes.aRest; for (let i = 0; i < A.count; i += 2) { const d = (A.getX(i) - rest[0]) ** 2 + (A.getY(i) - rest[1]) ** 2 + (A.getZ(i) - rest[2]) ** 2; if (d < best) { best = d; hit = [c, i]; } } }
    if (!hit) return null; const [c, i] = hit, part = c.geometry.attributes.aPart?.getX(i) > 0.5 ? 'B' : 'A', t = c.userData['tint' + part], v = t.x >= 0 ? t : c.userData['mean' + part];
    return { color: new THREE.Color(v.x, v.y, v.z), thick: part === 'A' && /sweater|jacket|suit|parka|puffer|hoodie/.test(c.userData.id) };
  }
  get skinColor() { return this.skinMean; }
  setWound(pt) { this.hasWound = !!pt; if (pt) this.u.uWound.value.set(...pt.rest); }
  setInjury(i) {
    const u = this.u; if (!i) { u.uInj.value.w = 0; u.uBruise.value.w = 0; u.uInjDir.value.set(0, 0, 0); return; }
    const br = i.kind === 'fracture', s = seg(i.region), m = Math.sign(i.rest[0]) || 1, lb = limb(i.region) && !/shoulder/.test(i.region);
    u.uInj.value.set(...i.rest, (br ? 1 : 0.55) * (i.swell ?? 1)); u.uBruise.value.set(...i.rest, br ? 0.7 : 0.95); u.uInjAx.value.set(...s.d);
    u.uInjDir.value.copy(V3(...s.n).multiplyScalar(0.5).add(V3(...s.d).cross(V3(...s.n)).multiplyScalar(0.8 * m))).multiplyScalar(br && lb ? 0.02 * (i.bend ?? 1) : 0);
  }
  /** Everything there is to see on them: marks, veins, belly, a loose chest wall, mouth, wet clothes and a medical ID. Kinds of mark are numbered by the caller. */
  setSeen(v, kinds) {
    const u = this.u; u.uMt.value.forEach((t, i) => { const m = v.marks[i]; if (!m) return t.set(0, 0, 0, 0); const on = (p) => { const { C } = chart(), n = nearest(p) * 3; return [C[n], C[n + 1], C[n + 2]]; }; t.set(markNumber(m.kind, kinds), m.k, i * 7.3 + 1, m.to ? 1 : 0); u.uMk.value[i].set(...on(m.at), m.r); if (m.to) u.uMe.value[i].set(...on(m.to)); });
    for (const [e, k] of [['L', 'uEyeA'], ['R', 'uEyeB']]) { const y = v.eyeMarks?.[e] ?? {}; u[k].value.set(y.red ?? 0, y.blood ?? 0, y.pool ?? 0, y.speck ?? 0); u.uEyeC.value[e === 'L' ? 'x' : 'y'] = y.cut ?? 0; }
    u.uBelly.value = v.distend ?? 0; u.uSoiled.value = v.wet ?? 0; u.uMouthK.value.set(v.mouth?.broken ?? 0, v.mouth?.bitten ?? 0, v.mouth?.soot ?? 0); if (v.flail) u.uFlail.value.set(v.flail === 'L' ? 0.095 : -0.095, 1.225, 0.115, 1); else u.uFlail.value.w = 0;
    for (const k of Object.keys(this.vis)) if (k.startsWith('stuck')) this.remove(k); for (const [S, f] of this.swollen ?? []) swell(this, S, f, 0); this.swollen = [];
    (v.stuck ?? []).forEach((x, i) => { if (x.kind === 'hook') this.attach('stuck' + i, x.at, hook(x.line ?? true), { tilt: 0 }); else if (x.kind === 'ring') { const S = x.side ?? 'L', f = x.finger ?? 'ring'; this.put('stuck' + i, ring(this, S, f).mesh); swell(this, S, f, x.swollen ?? 0); this.swollen.push([S, f]); } });
    u.uStill.value.set(+(v.still === 'L'), +(v.still === 'R')); u.uAnkle.value = v.ankles ?? 0; u.uFrost.value = v.frost ?? 0; reshape(this, v); this.remove('tag'); this.plate = null; if (v.tag) this.addTag(v.tag);
  }
  /** A steel bracelet on the left wrist, with an engraved plate. */
  addTag(text) {
    const s = seg('forearmL'), at = 0.205, band = this.shell([this.skin], (p, n, reg) => /^(forearm|hand)L$/.test(reg) && ((t) => t > at - 0.03 && t < at + 0.03)(dot3([p[0] - s.o[0], p[1] - s.o[1], p[2] - s.o[2]], s.d)), 0.0035, { kind: 'plain', color: '#b9bec4', roughness: 0.25, band: { seg: s, a: at - 0.0035, b: at + 0.0035 } });
    band.material.metalness = 0.75; this.group.updateMatrixWorld(true);
    const c = document.createElement('canvas'); c.width = 512; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#cfd3d7'; g.fillRect(0, 0, 512, 200); g.fillStyle = '#b3261e'; g.font = '700 40px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('MEDICAL ID', 256, 58); g.fillStyle = '#1b1e21'; let px = 74; do g.font = `700 ${px}px Arial, sans-serif`; while (g.measureText(text).width > 470 && (px -= 3) > 20); g.fillText(text, 256, 142);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const steel = new THREE.MeshStandardMaterial({ color: '#c4c9ce', metalness: 0.7, roughness: 0.3 }), plate = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.0165, 0.0018), [steel, steel, steel, steel, new THREE.MeshStandardMaterial({ map, roughness: 0.45 }), steel]);
    this.put('tag', [band]); this.timers.push({ s: 0.7, f: () => { this.group.updateMatrixWorld(true); // once the arm has come to rest, so the plate faces up
    const b = this.bone('lowerarm_l'), mid = V3(0, 0, 0), q = V3(0, 0, 0); let top = null, n = 0; const { C } = chart(); this.toRender ??= firstRender(); for (let i = 0; i < 13380; i++) { const p = [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]]; if (p[0] < 0.36 || Math.abs(dot3([p[0] - s.o[0], p[1] - s.o[1], p[2] - s.o[2]], s.d) - at) > 0.011) continue; this.skinned(this.skin, this.toRender[i], q); mid.add(q); n++; if (!top || q.y > top.y) top = q.clone(); }
    mid.divideScalar(n || 1); const up = top.clone().sub(mid).normalize(), along_ = this.bone('hand_l').getWorldPosition(V3(0, 0, 0)).sub(b.getWorldPosition(V3(0, 0, 0))).normalize(), x = along_.clone().cross(up).normalize(), y = up.clone().cross(x);
    plate.position.copy(b.worldToLocal(top.clone().addScaledVector(up, 0.0055))); const w = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, up)); plate.quaternion.copy(b.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); plate.userData.rest = plate.quaternion.clone(); b.add(plate); this.plate = plate;
    this.vis.tag.push(plate); } });
  }
  /** Skin changes from heat, chemicals, current, cold, smoke or a splash. */
  setMark(m) { const K = { burn: [1, 0.062], chemical: [2, 0.066], electric: [3, 0.022], frost: [4, 0.058], soot: [5, 0.05], splash: [6, 0.036] }, u = this.u; if (!m) { u.uMark.value.w = 0; return; } const [k, r] = K[m.kind], p = m.kind === 'soot' ? [0.012, 1.497, 0.155] : m.kind === 'splash' ? [0.031, 1.547, 0.14] : m.pt.rest; u.uMark.value.set(...p, r); u.uMarkK.value = k; }
  /** Fix something to the skin at a chart point, pointing straight out (+y of the object). */
  attach(key, rest, o, { sink = 0, tilt = 0.25 } = {}) {
    const v = this.vert(rest), g = this.skin.geometry.attributes, b = [0, 1, 2, 3].reduce((a, k) => (g.skinWeight.getComponent(v, k) > g.skinWeight.getComponent(v, a) ? k : a), 0), i = g.skinIndex.getComponent(v, b), n = V3(g.normal.getX(v), g.normal.getY(v), g.normal.getZ(v)).normalize();
    const w = new THREE.Group(); w.add(o); w.position.set(g.position.getX(v), g.position.getY(v), g.position.getZ(v)).sub(this.J[i]).addScaledVector(n, -sink); w.quaternion.setFromUnitVectors(V3(0, 1, 0), n.add(V3(0, tilt, 0)).normalize()); this.bones[i].add(w); const all = []; w.traverse((m) => m.isMesh && all.push(m)); this.put(key, all); return w;
  }
  /** An index finger that's gone: its bone shrinks to nothing at the knuckle. */
  loseFinger(s) { for (const n of ['01']) this.bone(`index_${n}_${s.toLowerCase()}`).scale.setScalar(0.02); }
  /** Something you can see with the mouth open: sick, or a piece of food. */
  inMouth(kind) {
    if (this.mouthful === kind) return; this.mouthful = kind; if (!kind) return this.remove('inMouth'); const m = solid(new THREE.SphereGeometry(kind === 'food' ? 0.0095 : 0.0165, 16, 10).scale(1, kind === 'food' ? 0.8 : 0.42, 0.7), kind === 'food' ? '#8a5230' : '#a08a4c'); m.material.roughness = 0.25; m.castShadow = false; m.scale.setScalar(this.faceSize);
    m.position.copy(this.onHead(MARK.mouth)).add(V3(0, kind === 'food' ? -0.004 : -0.008, -0.016)); this.bone('head').add(m); this.put('inMouth', m);
  }
  /** Something worn on both ears. make(out): one of them, out: 1 or -1, whichever way is away from the head. */
  onEars(make) { const all = []; for (const s of 'LR') { const p = this.onHead(MARK['ear' + s]), g = make(Math.sign(MARK['ear' + s][0])); g.position.copy(p).add(V3(0, -0.0155, 0.004)); g.scale.setScalar(this.faceSize * 0.78); this.bone('head').add(g); g.traverse((m) => m.isMesh && all.push(m)); } this.put('ears', all); }
  /** How their skin looks. The first call sets it at once, because it was like that before you came. After that it changes gradually. */
  setSigns(s) { Object.assign(this.signs, s); if (this.signed) return; this.signed = true; for (const [n, k] of [['uPale', 'pale'], ['uCyan', 'cyan'], ['uWet', 'wet'], ['uFlush', 'flush']]) this.u[n].value = this.signs[k] ?? 0; }
  flinch(region) { this.fl = { bone: boneFor(region), s: 1 }; }
  gesture(kind, strength, secs) {
    const [l, r] = [strength].flat().length > 1 ? strength : [strength, strength].flat(); // each side can differ
    const over = { squeeze: { fingersL: [0, 0, -0.28 - 1.35 * l], fingersR: [0, 0, 0.28 + 1.35 * r] }, wiggleFingers: { fingersL: [0, 0, -0.28], fingersR: [0, 0, 0.28] }, wiggleToes: { toesL: [0, 0, 0], toesR: [0, 0, 0] } }[kind] ?? { footL: [0.35 + 0.55 * l, 0.35, 0], footR: [0.35 + 0.55 * r, -0.35, 0] };
    const wave = { wiggleFingers: (o, t) => { const c = 0.28 + 0.45 * (1 - Math.cos(t * 13)); o.fingersL[2] = -0.28 - (c - 0.28) * l; o.fingersR[2] = 0.28 + (c - 0.28) * r; }, wiggleToes: (o, t) => { o.toesL[0] = -0.5 * l * Math.sin(t * 12); o.toesR[0] = -0.5 * r * Math.sin(t * 12); } }[kind];
    for (const k in this.ges?.over) if (this.over[k] === this.ges.over[k]) delete this.over[k];
    this.ges = { s: secs, over, wave, t: 0 }; Object.assign(this.over, over);
  }

  /* ----- things put on the body ----- */
  /** Copy triangles chosen by keep(chart centre, normal, region), pushed outward: bandages, pads, splints. */
  shell(srcs, keep, offset, { color = '#f1eee6', kind = 'gauze', roughness = 0.95, band, pad, round } = {}) {
    this.setTier(0); const o = { pos: [], nor: [], rest: [], si: [], sw: [] }; // always cut from the full body
    for (const src of srcs) {
      const G = src.geometry, A = G.attributes, ix = G.index.array, off = offset * (0.5 + 0.5 * this.size) + (src === this.skin ? 0 : 0.002);
      for (let t = 0; t < ix.length; t += 3) {
        const c = [0, 0, 0], n = [0, 0, 0]; for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { c[j] += A.aRest.getComponent(ix[t + k], j) / 3; n[j] += A.normal.getComponent(ix[t + k], j) / 3; }
        if (!keep(c, n, REGIONS[regionOf(...c)])) continue;
        for (let k = 0; k < 3; k++) { const v = ix[t + k]; for (let j = 0; j < 3; j++) { const m = A.normal.getComponent(v, j); o.pos.push(A.position.getComponent(v, j) + m * off); o.nor.push(m); o.rest.push(A.aRest.getComponent(v, j)); } for (let j = 0; j < 4; j++) { o.si.push(A.skinIndex.array[v * 4 + j]); o.sw.push(A.skinWeight.array[v * 4 + j]); } }
      }
    }
    if (round && o.pos.length) roundOff(o, band.seg, band.a, band.b);
    const F = (a) => new Float32Array(a), v = (a) => ({ value: V3(...a) }), s = band?.seg;
    return this.add(pack({ pos: F(o.pos), nor: F(o.nor), rest: F(o.rest), si: new Uint8Array(o.si), sw: new Uint8Array(o.sw) }), material(kind, { color, roughness, side: THREE.DoubleSide }, { ...this.u,
      ...(s && { uBO: v(s.o), uBD: v(s.d), uBN: v(s.n), uBand: { value: new THREE.Vector4(band.a, band.b, band.lim ?? 0, band.lim == null ? 0 : 1) } }), ...(pad && { uPad: { value: new THREE.Vector4(...pad) } }) }));
  }
  /** Bare skin, or skin plus whatever is worn over it. */
  layers(r) { return this.bare(r) && !(this.minor && torso(r)) ? [this.skin, ...this.under.filter((c) => c.visible)] : [this.skin, ...this.cloth.filter((c) => c.visible)]; }
  put(key, m) { this.remove(key); return (this.vis[key] = m); }
  remove(key) { for (const m of [this.vis[key]].flat()) if (m) { m.geometry.dispose(); [m.material].flat().forEach((x) => { if (m === this.plate) x.map?.dispose(); x.dispose(); }); m.removeFromParent(); } delete this.vis[key]; }
  dispose() { this.motion?.load?.dispose(); for (const k of Object.keys(this.vis)) this.remove(k); this.group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== PROXY_MAT && o.material !== SHADE_MAT) o.material.dispose(); } }); this.skeleton.dispose(); if (this.patch) { this.patch.removeFromParent(); this.patch.dispose(); } this.skinMat.map.dispose(); this.headwear?.dispose(); this.group.removeFromParent(); }
  addPad(key, pt, { radius = 0.05, layer = 1, color = '#f5f2ea' } = {}) {
    const c = pt.rest; this.put(key, this.shell(this.layers(pt.region), (p, n, reg) => sameBit(reg, pt.region) && Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < radius + 0.03, 0.003 + layer * 0.0035, { pad: [...c, radius], color }));
  }
  addWrap(key, r, { color = '#f6f3ea', wide = 0, layer = 0, overSplint = false } = {}) {
    const s = seg(r), a = s.a - wide, b = s.b + wide;
    this.put(key, this.shell(overSplint ? [this.skin, ...this.cloth] : this.layers(r), (p, n, reg) => sameBit(reg, r) && ((t) => t > a - 0.05 && t < b + 0.05)(dot3([p[0] - s.o[0], p[1] - s.o[1], p[2] - s.o[2]], s.d)), overSplint ? 0.021 : (r === 'head' ? 0.022 : 0.0075) + 0.003 * layer, { band: { seg: s, a, b }, color, round: overSplint }));
  }
  addSplint(key, r) {
    const s = seg(r), a = s.a - 0.05, b = s.b + 0.05;
    this.put(key, this.shell([this.skin, ...this.cloth], (p, n, reg) => sameBit(reg, r) && ((t) => t > a - 0.05 && t < b + 0.05)(dot3([p[0] - s.o[0], p[1] - s.o[1], p[2] - s.o[2]], s.d)), 0.014, { kind: 'plain', color: '#e07b2c', roughness: 0.75, band: { seg: s, a, b, lim: 0.012 } }));
  }
  addBoard(key, r) {
    const s = r.at(-1), m = flip[s], leg = !isArm(r), A = this.J[this.id[(leg ? 'thigh_' : 'lowerarm_') + s.toLowerCase()]], B = this.J[this.id[(leg ? 'foot_' : 'hand_') + s.toLowerCase()]], bn = this.bone((leg ? 'thigh_' : 'lowerarm_') + s.toLowerCase());
    const d = B.clone().sub(A), len = d.length() * (leg ? 1.08 : 1.3), o = solid(new THREE.BoxGeometry(0.016, len, 0.085), '#c79c62'); d.normalize(); const out = V3(m, 0, 0).addScaledVector(d, -d.x * m).normalize(), w = out.clone().cross(d);
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(out, d, w)); o.position.copy(B).sub(A).multiplyScalar(0.52).addScaledVector(out, leg ? 0.115 : 0.055); bn.add(o); this.put(key, o);
  }
  addAcross(key, s) {
    const c = { o: [0, 1.2, 0], d: [0, 1, 0], n: Z }, u = seg('upperArm' + s), all = [this.skin, ...this.cloth], look = { color: '#e6d9b8' };
    this.put(key, [this.shell(all, (p, n, reg) => /chest|back|abdomen/.test(reg) && p[1] > 1.05 && p[1] < 1.26, 0.012, { ...look, band: { seg: c, a: -0.085, b: -0.02 } }), this.shell(all, (p, n, reg) => reg === 'upperArm' + s, 0.012, { ...look, band: { seg: u, a: 0.12, b: 0.185 } })]);
  }
  addSling(key, s, high) {
    const m = flip[s], lo = s.toLowerCase(), ot = lo === 'l' ? 'r' : 'l';
    this.over['upperArm' + s] = [-0.32, 0, -0.34 * m]; this.over['forearm' + s] = [-0.35, 0.35 * m, (high ? -2.35 : -1.7) * m];
    this.timers.push({ s: 1.3, f: () => {
      this.group.updateMatrixWorld(true); const chest = this.bone('spine_03'), inv = chest.matrixWorld.clone().invert(), L = (v) => v.applyMatrix4(inv), J = (n) => L(this.bone(n).getWorldPosition(V3(0, 0, 0)));
      const W = J('middle_01_' + lo), El = J('lowerarm_' + lo), own = J('neck_01'), ow = own.clone().add(V3(0.062 * m, 0.0, 0.03)), op = own.clone().add(V3(-0.062 * m, 0.0, 0.03)), pos = [], idx = [], U = 14, Q = 18;
      const el = El.clone().lerp(W, -0.16), front = L(this.mark('sternum')).z;
      for (let i = 0; i <= U; i++) {
        const t = i / U, F = el.clone().lerp(W, t), T = ow.clone().lerp(op, t), mid = F.clone().lerp(T, 0.55); mid.z = Math.max(mid.z, front + 0.03);
        const c = new THREE.CatmullRomCurve3([F.clone().add(V3(0, 0.055, -0.035)), F.clone().add(V3(0, -0.01, -0.052)), F.clone().add(V3(0, -0.058, -0.005)), F.clone().add(V3(0, -0.01, 0.055)), F.clone().add(V3(0, 0.06, 0.05)), mid, T.clone().add(V3(0, -0.02, 0.05 * (1 - Math.abs(2 * t - 1)))), T]);
        for (let j = 0; j <= Q; j++) { const p = c.getPoint(j / Q); p.z += 0.003 * Math.sin(t * 34 + j * 0.5); pos.push(p.x, p.y, p.z); if (i < U && j < Q) { const a = i * (Q + 1) + j; idx.push(a, a + 1, a + Q + 1, a + 1, a + Q + 2, a + Q + 1); } }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const sheet = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e9dfc4', roughness: 0.95, side: THREE.DoubleSide })); sheet.castShadow = sheet.receiveShadow = true; chest.add(sheet); void ot;
      const back = J('neck_01').add(V3(0, 0.015, -0.055)), loop = solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([ow, ow.clone().add(V3(0.005 * m, 0.02, -0.04)), back, op.clone().add(V3(-0.005 * m, 0.02, -0.04)), op]), 24, 0.011, 8), '#e9dfc4'); chest.add(loop);
      this.put(key, [sheet, loop]);
    } });
  }
  /** Move the surface of the face, with everything on it (brows, lashes, teeth, beard, glasses), and light it to match. push(place on the chart) gives metres; null puts it back. */
  reface(push) {
    this.faceBroken = !!push; const { rv, tri } = getBin('base');
    for (const m of this.group.children) {
      const g = m.geometry, A = g?.attributes; if (!m.isSkinnedMesh || !A?.aRest || !(m === this.skin || A.aBlink) || m === this.eyes || this.hair.includes(m)) continue;
      const was = (g.userData.was ??= { p: A.position.array.slice(), n: A.normal.array.slice() }), p = A.position.array, R = A.aRest; p.set(was.p); A.normal.array.set(was.n); A.position.needsUpdate = A.normal.needsUpdate = true; if (!push) continue;
      for (let i = 0; i < R.count; i++) { if (R.getY(i) < 1.39 || R.getZ(i) < 0.02) continue; const d = push([R.getX(i), R.getY(i), R.getZ(i)]); for (let j = 0; j < 3; j++) p[i * 3 + j] += d[j] * this.faceSize; }
      if (m === this.skin) { const P = new Float32Array(13380 * 3); for (let i = rv.length - 1; i >= 0; i--) for (let j = 0; j < 3; j++) P[rv[i] * 3 + j] = p[i * 3 + j]; const N = normals(P, Uint32Array.from(tri, (i) => rv[i])); for (let i = 0; i < rv.length; i++) if (R.getY(i) > 1.38) for (let j = 0; j < 3; j++) A.normal.array[i * 3 + j] = N[rv[i] * 3 + j]; }
    }
  }
  onHead(rest) { this.group.updateMatrixWorld(true); const v = this.vert(rest), p = this.skin.geometry.attributes.position; return V3(p.getX(v), p.getY(v), p.getZ(v)).sub(this.J[this.id.head]); }
  addMask(size = 1) {
    size *= this.faceSize;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.058, 24, 14, 0, 6.3, 0, 1.45).rotateX(Math.PI / 2).scale(0.85 * size, 1.12 * size, 0.8 * size), new THREE.MeshPhysicalMaterial({ color: '#dff1f5', transparent: true, opacity: 0.42, roughness: 0.1, side: THREE.DoubleSide }));
    m.position.copy(this.onHead(MARK.mouth)).add(V3(0, 0.012 * size, -0.012)); const v = solid(new THREE.CylinderGeometry(0.011, 0.013, 0.035, 14).rotateX(Math.PI / 2), '#3b6fb0'); v.position.z = 0.045 * size; m.add(v); this.bone('head').add(m); this.put('mask', m);
  }
  /** Something modelled elsewhere, fixed to the head at a named mark. */
  addToHead(key, model, mark, [x, y, z] = [0, 0, 0], rx = 0) { const h = holder(model), k = this.faceSize; h.position.copy(this.onHead(MARK[mark])).add(V3(x * k, y * k, z * k)); h.scale.setScalar(k); h.rotation.x = rx; this.bone('head').add(h); return this.put(key, h); } // child sizes for children
  /** Prongs under the nose, with tubing over both ears and down to the chest. */
  addCannula() {
    const n = this.onHead(MARK.mouth).add(V3(0, 0.017, 0.004)), mat = new THREE.MeshPhysicalMaterial({ color: '#cfeedd', roughness: 0.15, transparent: true, opacity: 0.75, clearcoat: 1 }), g = holder(), tube = (pts, r) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 8), mat); t.castShadow = true; g.add(t); };
    for (const s of [1, -1]) { const e = this.onHead(side([0.088, 1.552, 0.03], s > 0 ? 'L' : 'R')), c = this.onHead(side([0.06, 1.503, 0.108], s > 0 ? 'L' : 'R')); c.add(V3(0.006 * s, 0, 0.004)); tube([n, n.clone().add(V3(0.014 * s, 0.001, -0.002)), c, e.clone().add(V3(0.004 * s, 0.026, 0)), e.clone().add(V3(0.001 * s, 0.012, -0.024)), e.clone().add(V3(-0.006 * s, -0.045, -0.002)), this.onHead([0.016 * s, 1.43, 0.13]).add(V3(0, -0.018, 0.012))], 0.0019); tube([n.clone().add(V3(0.006 * s, 0, 0)), n.clone().add(V3(0.006 * s, 0.009, -0.004))], 0.002); }
    this.bone('head').add(g); this.put('cannula', g);
  }
  boneOf(r) { return this.bone(boneFor(r)); }
  /** The top of a limb, in the middle of the part, where a tourniquet's rod sits. */
  bandTop(r) { const s = seg(r), m = (s.a + s.b) / 2; return this.chartWorld([0, 1, 2].map((j) => s.o[j] + s.d[j] * m + s.n[j] * 0.09)); }
  /** A nostril bleeding a little. */
  addNoseBlood() { const g = holder(), m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: '#6a0c09', roughness: 0.15, clearcoat: 1 })); m.scale.set(0.0035, 0.009, 0.003).multiplyScalar(this.faceSize); m.position.copy(this.onHead(MARK.mouth)).add(V3(0.008, 0.014, 0.002)); g.add(m); this.bone('head').add(g); this.put('noseblood', g); }
  /** Fluid in and around an open mouth. amount: 0 to 1. */
  addFluid(kind, amount) {
    for (const k of ['fluid', 'fluid1', 'fluid2']) this.remove(k); if (amount < 0.05) return; const g = holder(), blood = kind === 'blood', color = blood ? '#5c0a08' : '#a08a4c', k = 0.55 + 0.45 * amount;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshPhysicalMaterial({ color, roughness: 0.12, clearcoat: 1 })); m.scale.set(0.019 * k, 0.009 * k, 0.012).multiplyScalar(this.faceSize); m.position.copy(this.onHead(MARK.mouth)).add(V3(0, -0.009, -0.021)); g.add(m); this.bone('head').add(g); this.put('fluid', g);
    if (amount > 0.35) [[[0.024, 1.478, 0.142], 0.011], [[0.036, 1.47, 0.128], 0.013]].forEach(([c, r], i) => this.put('fluid' + (i + 1), this.shell([this.skin], (p, n, reg) => reg === 'face' && Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < r + 0.012, 0.0012, { pad: [...c, r * k], color, kind: 'plain', roughness: 0.12 })));
  }
  /** A soft pack resting on the front of a part. */
  addPack(key, r, color, off = 0.024) {
    const g = new THREE.BoxGeometry(0.115, 0.15, 0.022, 14, 18, 3), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i) / 0.0575, y = A.getY(i) / 0.075, k = Math.max(Math.abs(x), Math.abs(y)); A.setZ(i, A.getZ(i) * (1.15 - 0.85 * k ** 5) + 0.0012 * Math.sin(x * 9 + y * 5) - 0.017 * x * x); } g.computeVertexNormals();
    const s = seg(r), m = (s.a + s.b) / 2, rest = [0, 1, 2].map((j) => s.o[j] + s.d[j] * m + s.n[j] * 0.12), n = V3(...s.n), y = V3(...s.d).negate(), x = y.clone().cross(n).normalize(), b = this.boneOf(r), o = solid(g, color); b.updateWorldMatrix(true, false);
    o.position.copy(b.worldToLocal(this.chartWorld(rest))).addScaledVector(n, off); o.scale.setScalar((r === 'neck' ? 0.62 : 1) * (0.4 + 0.6 * this.size)); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n.clone().cross(x), n)); b.add(o); this.put(key, o);
  }
  /** A strip around a part: tourniquet, binder. at: how far along the part, in metres from its middle. */
  addBand(key, r, { at = 0, wide = 0.02, color = '#1b1d1f', off = 0.012, over = true } = {}) {
    const trunk = r === 'pelvis' || r === 'abdomen', s = trunk ? { o: [0, at, 0], d: [0, 1, 0], n: Z } : seg(r), m = trunk ? 0 : (s.a + s.b) / 2 + at, a = m - wide, b = m + wide;
    this.put(key, this.shell(over ? [this.skin, ...this.cloth.filter((c) => c.visible)] : this.layers(r), (p, n, reg) => (trunk ? !/upperArm|forearm|hand/.test(reg) : sameBit(reg, r)) && ((t) => t > a - 0.03 && t < b + 0.03)(dot3([p[0] - s.o[0], p[1] - s.o[1], p[2] - s.o[2]], s.d)), off, { band: { seg: s, a, b }, color, kind: 'plain', roughness: 0.8 }));
  }
  addAedPad(key, spot) {
    const { C } = chart(), v = nearest(Array.isArray(spot) ? spot : AED_SPOTS[spot]) * 3, c = [C[v], C[v + 1], C[v + 2]];
    // On bare skin: a strap in the way comes off on that side. Over cloth only if that is where it was put.
    if (!this.minor && this.under.length && c[2] > 0 && Math.abs(Math.abs(c[0]) - 0.076) < 0.075 && c[1] > 1.235) this.u.uStrap.value.setComponent(c[0] > 0 ? 0 : 1, 1);
    const gone = this.u.uStrap.value, near = (p, d) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < d, on = this.under.filter((m) => { if (!m.visible) return false; const A = m.geometry.attributes.aRest; for (let i = 0; i < A.count; i++) { const p = [A.getX(i), A.getY(i), A.getZ(i)]; if (near(p, 0.05) && !(p[1] > 1.24 && (p[0] > 0 ? gone.x : gone.y) > 0.5)) return true; } return false; });
    this.put(key, this.shell(this.minor ? this.cloth : [this.skin, ...on], (p) => near(p, 0.1), on.length ? 0.013 : 0.008, { pad: [...c, 0.052], color: '#f2f0e6', kind: 'plain', roughness: 0.5 }));
  }
}
const holder = (model) => { const h = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); h.frustumCulled = false; if (model) h.add(model); return h; }; // an empty mesh, so it's removed like everything else
// Soft dark patches on the ground keep people from seeming to float. On Low they stand in for shadows; elsewhere they are fainter, for the light of the sky or a ceiling that a body keeps off the floor.
const PATCH_AT = [['foot_l', 0.13], ['foot_r', 0.13], ['calf_l', 0.13], ['calf_r', 0.13], ['pelvis', 0.27], ['spine_03', 0.27], ['head', 0.15], ['hand_l', 0.09], ['hand_r', 0.09]];
const PATCH_GEO = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), PATCH_MAT = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec3 v; void main() { v = vec3(position.xz, instanceColor.r); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 v; void main() { float k = max(0.0, 1.0 - length(v.xy)); gl_FragColor = vec4(0.0, 0.0, 0.0, k * k * (3.0 - 2.0 * k) * v.z); }' });
const SHADE_MAT = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const PROXY_MAT = new THREE.MeshBasicMaterial();
const solid = (g, color) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.85 })); m.castShadow = m.receiveShadow = true; return m; };
let FR;
/** For each shape vertex, the first drawn vertex that uses it. */
function firstRender() { if (FR) return FR; const { rv } = getBin('base'); FR = new Uint16Array(13380); for (let i = rv.length - 1; i >= 0; i--) FR[rv[i]] = i; return FR; }

/** The rescuer's own left hand, palm down (-y), fingers toward -z, thumb +x. */
let HAND;
export function handGeometry() {
  if (HAND) return HAND;
  const B = getBin('base'), { C, reg } = chart(), j = (n) => { const b = manifest().base.bones.find((x) => x.name === n), v = V3(0, 0, 0); for (const i of b.joint) v.add(V3(C[i * 3], C[i * 3 + 1], C[i * 3 + 2])); return v.divideScalar(b.joint.length); };
  const W = j('hand_l'), u = j('middle_01_l').sub(W).normalize(), w = j('index_01_l').sub(j('pinky_01_l')); w.addScaledVector(u, -w.dot(u)).normalize(); const palm = u.clone().cross(w);
  const N = normals(C, Uint32Array.from(B.tri, (i) => B.rv[i])), map = new Map(), pos = [], nor = [], idx = [], o = W.clone().addScaledVector(u, 0.075);
  const id = (r) => { const v = B.rv[r]; if (!map.has(v)) { map.set(v, map.size); const p = V3(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]).sub(o), n = V3(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); pos.push(p.dot(w), -p.dot(palm), -p.dot(u)); nor.push(n.dot(w), -n.dot(palm), -n.dot(u)); } return map.get(v); };
  const inHand = (r) => { const v = B.rv[r]; return (reg[v] === R.handL || reg[v] === R.forearmL) && V3(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]).sub(W).dot(u) > -0.09; };
  for (let t = 0; t < B.tri.length; t += 3) { const q = [B.tri[t], B.tri[t + 1], B.tri[t + 2]]; if (q.every(inHand)) idx.push(...q.map(id)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return (HAND = g);
}
export { loadLibrary, loadLook } from './assets.js';
