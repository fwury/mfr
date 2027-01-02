// Trees, bushes, flowers and grass, grown branch by branch in metres, with scanned bark and sprigs rendered from scanned leaves. Every kind shares two pictures and a handful of materials.
//   await loadPlants(['cherry']);                                        // the barks wanted, by their names in surfaces.js
//   plantTrees(b, 'cherry', [[x, z, height, y], …], { clear: 2.3 });     // clear: no leaves lower than this above the ground at the trunk
//   plantBushes(b, 'forsythia', [[x, z, size, y], …]);   plantBeds(b, 'daffodil', [[x, z, height, y], …]);
// Trees further than `far` metres from the middle of things (o.from) get a light version. Made from assets/surfaces/plants.bin by tools/plants.py.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { openPack } from './textures.js';
import { loadSurfaces, surface, has, detail } from './surfaces.js';
import { foliage } from './park.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), PI = Math.PI, { sin, cos, min, max, sqrt, abs, floor, round } = Math, mix = (a, b, t) => a + (b - a) * t;
const dice = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
let sheet = null, waiting = null, big = false;
export const plantsReady = () => !!sheet;
export async function loadPlants(barks = []) {
  const q = detail(), want = q === 'high' || q === 'ultra'; if (!waiting || (want && !big)) { big = want; const k = want ? 'big' : 'small'; waiting = openPack('assets/surfaces/plants.bin').then(async (p) => { const [map, normal] = await Promise.all([p.texture(`${k}.color`, { kind: 'cutout', wrap: false, aniso: q === 'low' ? 2 : 4 }), q === 'low' ? null : p.texture(`${k}.normal`, { kind: 'normal', wrap: false, aniso: 2 })]); sheet = { ...p.info, map, normal }; mats.clear(); }).catch((e) => { waiting = null; throw e; }); }
  await Promise.all([waiting, barks.length && loadSurfaces(barks)]);
}
/** Where a picture lies on the sheet: [u0, v0, u1, v1]. */
const cell = (n) => { const i = sheet.names.indexOf(n), c = i % sheet.cols, r = floor(i / sheet.cols), e = 0.004; return [(c + e) / sheet.cols, 1 - (r + 1 - e) / sheet.rows, (c + 1 - e) / sheet.cols, 1 - (r + e) / sheet.rows]; };
const mats = new Map();
/** Leaves let light through: a leaf lit from behind glows in its own colour. */
function leafage(sway, tint = '#ffffff', through = 0.55, glow = '1.05, 1.0, 0.75') {
  const key = `${sway}|${tint}|${through}|${glow}`; if (mats.has(key)) return mats.get(key); const m = foliage(sheet.map, { normalMap: sheet.normal, normalScale: new THREE.Vector2(0.75, 0.75), color: new THREE.Color(tint), vertexColors: true, roughness: 0.62, envMapIntensity: 1, alphaTest: 0.4 }, sway, true), was = m.onBeforeCompile, id = m.customProgramCacheKey();
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `vec3 irradiance = dotNL * directLight.color;\n\treflectedLight.directDiffuse += max(0.0, 0.25 - 0.75 * dot(geometryNormal, directLight.direction)) * ${through.toFixed(3)} * directLight.color * BRDF_Lambert(material.diffuseColor * vec3(${glow}));`)); };
  m.customProgramCacheKey = () => id + 'plant' + through + glow; mats.set(key, m); return m;
}

/* ---------- shapes ---------- */
class Shape { constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  at(p, n, u, v, c = 1) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(c, c, c); return this.p.length / 3 - 1; }
  done() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); return g; } }
/** A limb: a tapering tube through pts with radii r, bark running along it at its real size. */
function limb(S, pts, r, sides, size, flare = 0) {
  const t = new V3(), a = new V3(), b = new V3(), d = new V3(), q = new V3(), N = new V3(); let v = 0; const rep = max(1, round((2 * PI * r[0]) / size)) * size; pts[1].clone().sub(pts[0]).normalize().cross(abs(pts[1].y - pts[0].y) > 0.9 * pts[1].distanceTo(pts[0]) ? new V3(1, 0, 0) : UP).normalize(); a.copy(pts[1]).sub(pts[0]).cross(new V3(0.31, 0.11, 0.94)).normalize();
  let prev = null; for (let k = 0; k < pts.length; k++) { t.copy(pts[min(k + 1, pts.length - 1)]).sub(pts[max(0, k - 1)]).normalize(); a.addScaledVector(t, -a.dot(t)).normalize(); b.crossVectors(t, a); if (k) v += pts[k].distanceTo(pts[k - 1]); const row = []; for (let s = 0; s <= sides; s++) { const w = (s / sides) * 2 * PI; d.copy(a).multiplyScalar(cos(w)).addScaledVector(b, sin(w)); let R = r[k]; if (flare) { const e = Math.exp(-max(0, pts[k].y) / (flare * 1.1)); R *= 1 + e * (0.5 + 0.34 * sin(w * 5 + 1) + 0.16 * sin(w * 3)) + 0.05 * sin(w * 4 + pts[k].y * 2.2); } row.push(S.at(q.copy(pts[k]).addScaledVector(d, R), N.copy(d), (s / sides) * rep, v)); } if (prev) for (let s = 0; s < sides; s++) S.i.push(prev[s], prev[s + 1], row[s], prev[s + 1], row[s + 1], row[s]); prev = row; }
}
/** A sprig: a card from p along d, `h` long, turned `roll` about d, with its light taken partly from the crown's shape (out). */
function sprig(S, p, d, h, w, roll, rect, out, shade = 1, hang = false, bend = 0) {
  const side = new V3().crossVectors(d, abs(d.y) > 0.95 ? new V3(1, 0, 0) : UP).normalize().applyAxisAngle(d, roll), f = new V3().crossVectors(side, d), n = out.clone().multiplyScalar(0.75).addScaledVector(f, out.dot(f) < 0 ? -0.5 : 0.5).addScaledVector(UP, 0.12).normalize(), K = bend ? 2 : 1, q = new V3(); let was = null;
  for (let k = 0; k <= K; k++) { const t = k / K, v = hang ? mix(rect[3], rect[1], t) : mix(rect[1], rect[3], t), row = [-1, 1].map((e) => S.at(q.copy(p).addScaledVector(d, h * t).addScaledVector(side, (e * w) / 2).addScaledVector(UP, -bend * t * t * h), n, e < 0 ? rect[0] : rect[2], v, shade)); if (was) S.i.push(was[0], was[1], row[1], was[0], row[1], row[0]); was = row; }
}

/* ---------- trees ---------- */
// height and spread in metres of the tree as grown; fork: height of the first limbs; limbs: how many and how steep (0 up, 1 level); leaf: size of a sprig
const KINDS = {
  cherry: { h: 6.6, fork: 1.5, limbs: 5, steep: 0.58, r: 0.2, spread: 4.7, leaf: 0.8, pics: ['blossom', 'blossom', 'blossom2'], bark: 'cherry', tint: '#ffffff', rise: 0.24, along: 9, through: 0.6, glow: '1.0, 0.94, 0.96' },
  cherrygreen: { h: 6.6, fork: 1.5, limbs: 5, steep: 0.62, r: 0.2, spread: 4.7, leaf: 0.84, pics: ['elm'], bark: 'cherry', rise: 0.1, along: 8 },
  maple: { h: 13, fork: 2.9, limbs: 7, steep: 0.5, r: 0.27, spread: 4.8, leaf: 1.18, pics: ['maple'], bark: 'willow', barkTint: '#d8d2c8', lead: 1, rise: 0.35, along: 9 },
  oak: { h: 13, fork: 2.9, limbs: 7, steep: 0.68, r: 0.34, spread: 6.2, leaf: 1.15, pics: ['oak'], bark: 'willow', barkTint: '#cfc6b6', lead: 1, rise: 0.2, along: 9 },
  elm: { h: 11, fork: 2.7, limbs: 6, steep: 0.42, r: 0.22, spread: 4.1, leaf: 1.05, pics: ['elm'], bark: 'willow', lead: 1, rise: 0.3, along: 8 },
  spring: { h: 12, fork: 2.9, limbs: 7, steep: 0.5, r: 0.27, spread: 4.8, leaf: 1.2, pics: ['bud'], bark: 'willow', lead: 1, rise: 0.35, along: 9 },
  willow: { h: 9.5, fork: 2.6, limbs: 8, steep: 0.5, r: 0.42, spread: 5.0, leaf: 1.25, pics: ['willow'], bark: 'willow', rise: 0.16, along: 6, hang: true, lead: 1, tint: '#ffffe6', glow: '1.2, 1.15, 0.6', through: 0.8 },
};
for (const [k, pic] of Object.entries({ mapleturn: ['mapleturn', 'mapleturn', 'maplered'], maplered: ['maplered'], maplegold: ['maplegold'] })) KINDS[k] = { ...KINDS.maple, pics: pic }; KINDS.oakbrown = { ...KINDS.oak, pics: ['oakbrown'] }; KINDS.bare = { ...KINDS.maple, pics: [] };
const grown = new Map();
/** One tree: { wood, leaves }, foot at the origin. far: a light version. clear: leave out sprigs that hang lower than this. */
export function grow(kind, seed = 1, { far = 0, clear = 0 } = {}) {
  const key = `${kind}|${seed}|${far}|${clear.toFixed(2)}|${big}`; if (grown.has(key)) return grown.get(key); const K = KINDS[kind], r = dice(seed * 7127 + kind.length * 131), W = new Shape(), L = new Shape(), size = 1.5, mid = new V3(0, mix(K.fork, K.h, 0.42), 0), ends = [];
  const pics = K.pics.map(cell), sides = far ? [5, 4, 3, 3] : [14, 8, 5, 3];
  const go = (p, d, len, rad, lv, drop = 0) => { // one branch, bending as it grows, with the next ones off it
    const n = far ? max(2, 4 - lv) : [9, 7, 5, 4][lv], pts = [p.clone()], rs = [rad], dir = d.clone(), q = p.clone(); const wob = [0.05, 0.16, 0.22, 0.25][lv]; for (let i = 1; i <= n; i++) { const t = i / n; dir.add(new V3((r() - 0.5) * wob, (r() - 0.5) * wob + (lv ? (K.rise * 0.9) / n + (K.hang && lv > 1 ? -0.3 / n : 0) : 0.12 * (1 - dir.y)), (r() - 0.5) * wob)).normalize(); q.addScaledVector(dir, len / n); pts.push(q.clone()); rs.push(rad * mix(1, lv === 0 ? (K.lead ? 0.5 : 0.78) : 0.34, t ** 0.9)); }
    if (lv > 1 && clear && pts.at(-1).y < clear - 0.15) return; if (!(far && lv > 2) && !(far > 1 && lv > 1)) limb(W, pts, rs, sides[lv], size, lv ? 0 : rad); const along = (t) => { const x = t * n, i = min(n - 1, floor(x)); return [pts[i].clone().lerp(pts[i + 1], x - i), pts[i + 1].clone().sub(pts[i]).normalize(), mix(rs[i], rs[i + 1], x - i)]; };
    if (lv >= 2) ends.push([along, len, lv]); if (lv === 3) return; const kids = lv === 0 ? K.limbs : lv === 1 ? 7 : 4, turn = r() * 6.3;
    for (let i = 0; i < kids; i++) { const t = lv === 0 ? (K.lead ? mix(0.34, 0.97, i / (kids - 1)) : mix(0.84, 1, i / (kids - 1))) : mix(0.26, 1, (i + 0.35 * r()) / (kids - 0.65)), [at, head, R] = along(min(1, t)), a = turn + i * 2.399 + (r() - 0.5) * 0.5; const u = new V3(cos(a), 0, sin(a)); u.addScaledVector(head, -u.dot(head)).normalize(); const open = lv === 0 ? (K.lead ? mix(K.steep + 0.3, K.steep - 0.1, t) : K.steep * (0.82 + r() * 0.36)) : 0.5 + r() * 0.28, dd = head.clone().multiplyScalar(cos(open * PI * 0.5)).addScaledVector(u, sin(open * PI * 0.5)); if (lv) dd.y += 0.12; dd.normalize();
      const l = lv === 0 ? K.spread * (K.lead ? mix(1, 0.5, t ** 1.6) * (0.85 + r() * 0.3) : 0.86 + r() * 0.3) : len * mix(0.62, 0.34, t) * (0.85 + r() * 0.35); go(at, dd, l, min(R * 0.92, max(0.006, lv === 0 ? rad * (K.lead ? mix(0.55, 0.34, t) : 0.62) : R * (0.5 + 0.16 * r()))), lv + 1); } };
  const H = K.lead ? K.h * 0.86 : K.fork; go(new V3(0, -0.12, 0), new V3((r() - 0.5) * 0.14, 1, (r() - 0.5) * 0.14).normalize(), H, K.r, 0); // the trunk
  if (pics.length) { const keep = far ? (far > 1 ? 0.13 : 0.42) : big ? 1 : 0.62, grow1 = far ? (far > 1 ? 2.1 : 1.35) : big ? 1 : 1.25, hang = K.hang; for (const [along, len, lv] of ends) { const n = lv === 3 ? 4 : K.along >> 1; for (let i = 0; i < n; i++) { if (r() > keep) continue; const t = lv === 3 ? mix(0.25, 1, (i + r()) / n) : mix(0.35, 1, (i + r()) / n), [p, d] = along(min(1, t)), out = p.clone().sub(mid).multiply(new V3(1, 1.25, 1)); const deep = min(1, out.length() / (K.spread * 0.95)); out.normalize(); const s = K.leaf * grow1 * (0.78 + r() * 0.45), pic = pics[floor(r() * pics.length)], shade = mix(0.62, 1, deep ** 1.5);
    if (hang) { if (r() < 0.45) continue; const l = s * (1.2 + r() ** 0.7 * 3.2) / grow1 ** 0.5, dd = new V3((r() - 0.5) * 0.16 + out.x * 0.1, -1, (r() - 0.5) * 0.16 + out.z * 0.1).normalize(), low = max(0, p.y - l); if (p.y - 0.8 < clear) continue; const L1 = min(l, p.y - clear - r() * 1.1); sprig(L, p, dd, L1, s * 0.7, r() * PI, pic, out, shade, true); continue; }
    const dd = d.clone().addScaledVector(out, 0.55).add(new V3((r() - 0.5) * 1.1, (r() - 0.35) * 0.9, (r() - 0.5) * 1.1)).normalize(); if (min(p.y, p.y + dd.y * s) - 0.3 * s < clear) continue; sprig(L, p, dd, s, s, r() * PI, pic, out, shade); } } }
  const g = { wood: W.done(), leaves: pics.length ? L.done() : null }; grown.set(key, g); return g;
}
/** Puts trees down. list: [x, z, height, y]. o: far (a number: how light, or leave it to `from` [x, z] and `range`), clear, h(x, z) (the ground, where it slopes: leaves keep clear of it uphill too), solid. */
export function plantTrees(b, kind, list, o = {}) {
  const K = KINDS[kind], sets = new Map(), M = new THREE.Matrix4(), q = new THREE.Quaternion(); list.forEach(([x, z, h, y = 0], i) => { const far = o.far ?? (o.from ? (Math.hypot(x - o.from[0], z - o.from[1]) > (o.range ?? 30) ? 1 : 0) : 0), k = h / K.h, seed = 1 + (i % (far > 1 || b.low ? 1 : 3)), up = o.h ? min(o.most ?? 1.3, max(0, ...[1.5, 3, 4].flatMap((R) => [0, 1, 2, 3, 4, 5, 6, 7].map((a) => o.h(x + cos(a * 0.785) * R * k, z + sin(a * 0.785) * R * k) - y)))) : 0, clear = far || !o.clear ? 0 : Math.ceil(((o.clear + up) / k) * 1.5) / 1.5, key = `${seed}|${far}|${clear}`; if (!sets.has(key)) sets.set(key, []); sets.get(key).push([x, y, z, k]); if (!far) { if (o.solid !== false) b.solid(K.r * k * 2.6, K.r * k * 2.6, x, z); if (o.ground !== false) b.shade?.(K.r * k * 9, K.r * k * 9, x, z, { y: y + 0.05 }); } });
  const bark = has(K.bark) ? surface(K.bark, { per: 1, mix: 0, dirt: 0.3 }) : new THREE.MeshStandardMaterial({ color: '#5d5148', roughness: 0.95 }), leaf = K.pics.length && leafage(0.1, o.tint ?? K.tint, K.through, K.glow); if (K.barkTint && has(K.bark)) bark.color.set(K.barkTint);
  for (const [key, some] of sets) { const [seed, far, clear] = key.split('|').map(Number), T = grow(kind, seed, { far: b.low ? max(far, 1) : far, clear }); for (const [g, m, s] of [[T.wood, bark, !far], [T.leaves, leaf, !far]]) if (g) { const im = new THREE.InstancedMesh(g, m, some.length); some.forEach(([x, y, z, k], i) => im.setMatrixAt(i, M.compose(new V3(x, y, z), q.setFromAxisAngle(UP, x * 3.7 + z), new V3(k, k, k)).premultiply(b.m))); im.castShadow = s; im.receiveShadow = true; im.computeBoundingSphere(); im.name = `tree:${kind}`; b.extras.add(im); } }
}

/* ---------- lower things ---------- */
const shapes = new Map(), once = (k, f) => { k += big; if (!shapes.has(k)) shapes.set(k, f()); return shapes.get(k); };
const lay = (b, g, m, list, { shadow = true, cell = 400, name } = {}) => { const near = new Map(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); for (const t of list) { const k = `${floor(t[0] / cell)},${floor(t[1] / cell)}`; if (!near.has(k)) near.set(k, []); near.get(k).push(t); } for (const some of near.values()) { const im = new THREE.InstancedMesh(g, m, some.length); some.forEach(([x, z, k, y = 0, col], i) => { im.setMatrixAt(i, M.compose(new V3(x, y, z), q.setFromAxisAngle(UP, x * 5.3 + z * 2.1), Array.isArray(k) ? new V3(...k) : new V3(k, k, k)).premultiply(b.m)); if (col) im.setColorAt(i, c.set(col)); }); im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); if (name) im.name = name; b.extras.add(im); } };
/** Bushes about `size` metres wide. kind: shrub, forsythia, or the name of any picture. list: [x, z, size, y] */
export function plantBushes(b, kind, list, o = {}) {
  const upright = kind === 'forsythia', g = once(`bush${kind}${b.low}`, () => { const S = new Shape(), r = dice(kind.length * 91 + 3), rect = cell(kind), n = b.low ? 22 : upright ? 40 : 64; for (let i = 0; i < n; i++) { const t = sqrt((i + 0.5) / n), a = i * 2.399, lean = t * (upright ? 0.75 : 1.15), d = new V3(cos(a) * sin(lean), cos(lean), sin(a) * sin(lean)).normalize(), h = upright ? 0.72 : 0.42, p = upright ? new V3(cos(a) * 0.08 * t, -0.02, sin(a) * 0.08 * t) : d.clone().multiplyScalar(0.12 + 0.24 * r()).setY(max(-0.02, d.y * 0.3 * r() + 0.03)); sprig(S, p, d, h * (0.85 + r() * 0.35), h * 0.95, r() * PI, rect, d.clone().setY(d.y * 0.8 + 0.25).normalize(), mix(0.75, 1, t), false, upright ? 0.16 : 0.06); } return S.done(); });
  for (const [x, z, k] of list) if (o.solid !== false && k > 0.75) b.solid(k * 0.9, k * 0.9, x, z); lay(b, g, leafage(0.02, o.tint), list.map(([x, z, k, y]) => [x, z, k * (upright ? 1.05 : 1.3), y]), { name: `bush:${kind}` });
}
/** Clumps that stand on the ground: daffodil, tulip, turf (grass), reeds. list: [x, z, height, y, colour] */
export function plantBeds(b, kind, list, o = {}) {
  const n = o.cards ?? (b.low ? 2 : 3), wide = o.wide ?? 1, g = once(`bed${kind}${n}${wide}`, () => { const S = new Shape(), rect = cell(kind); for (let i = 0; i < n; i++) { const a = (i * PI) / n + 0.3, s = new V3(cos(a), 0, sin(a)), f = new V3(-sin(a), 0, cos(a)).multiplyScalar(0.12 * (i % 2 ? 1 : -1)); const row = (t) => [-1, 1].map((e) => S.at(s.clone().multiplyScalar(e * 0.5 * wide).addScaledVector(f, t).setY(t), new V3(0, 0.97, 0.24), e < 0 ? rect[0] : rect[2], mix(rect[1], rect[3], t), mix(0.72, 1.05, t))), A = row(0), B = row(1); S.i.push(A[0], A[1], B[1], A[0], B[1], B[0]); } return S.done(); });
  lay(b, g, leafage(o.sway ?? 0.03, o.tint, 0.4), list.map(([x, z, h, y = 0, c]) => [x, z, h, y - 0.01, c]), { shadow: !!o.shadow, cell: o.cell ?? 400, name: `bed:${kind}` });
}
/** Spruces and firs: whorls of drooping boughs about a straight trunk. list: [x, z, height, y] */
export function plantSpruces(b, list, o = {}) {
  const make = (light) => once(`spruce${light}${o.trim ?? 0}`, () => { const S = new Shape(), W = new Shape(), r = dice(417), rect = cell('spruce'), rows = light ? 15 : 30; limb(W, [0, 0.25, 0.5, 0.75, 0.98].map((y) => new V3(0, y * 10, 0)), [0.17, 0.13, 0.09, 0.05, 0.01], light ? 5 : 8, 1.5); for (let k = o.trim ?? 0; k < rows; k++) { const t = k / (rows - 1), y = 0.7 + 9 * t ** 0.92, R = 2.5 * (1 - t) ** 0.82 + 0.16, n = max(4, round(mix(light ? 7 : 11, 4, t))); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + k * 1.9 + r() * 0.5, l = R * (0.82 + r() * 0.34), out = new V3(cos(a), 0.42, sin(a)).normalize(), d = new V3(cos(a), mix(-0.14, 0.5, t ** 2) + (r() - 0.5) * 0.14, sin(a)).normalize(); sprig(S, new V3(0, y, 0), d, l, l * (light ? 1.05 : 0.82) + 0.12, (r() - 0.5) * 0.7, rect, out, mix(0.7, 1, r()), false, 0.14 * (1 - t)); } } for (const a of [0, 2.1]) sprig(S, new V3(0, 9.3, 0), UP, 0.9, 0.5, a, rect, UP); return [W.done(), S.done()]; });
  const from = o.from, L = [[], []]; for (const t of list) L[o.far || b.low || (from && Math.hypot(t[0] - from[0], t[1] - from[1]) > 32) ? 1 : 0].push(t); L.forEach((some, light) => { if (!some.length) return; const [w, s] = make(light), at = some.map(([x, z, h, y = 0]) => [x, z, h / 10, y - 0.05]); lay(b, w, has('willow') ? surface('willow', { per: 1, mix: 0 }) : new THREE.MeshStandardMaterial({ color: '#54453a', roughness: 1 }), at, { shadow: false }); lay(b, s, leafage(0.06, o.tint ?? '#ffffff', 0.25), at, { shadow: !light, name: 'tree:spruce' }); }); if (o.solid !== false) for (const [x, z, h] of list) b.solid(max(0.35, h * 0.05), max(0.35, h * 0.05), x, z);
}
/** Mown grass that stands up, over flat or hilly ground: thick near `spots` ([x, z] each) and wherever `edge(x, z)` is true, thin elsewhere. area: [x0, x1, z0, z1]. free(x, z): where it may grow. n: how many tufts to try for. */
export function plantLawn(b, area, n, { free = () => true, edge = () => false, spots = [], h = () => 0, tall = 0.05, within = 9 } = {}) {
  const G = [], r = b.rnd, [x0, x1, z0, z1] = area; if (b.low) n = round(n / 12); for (let i = 0; i < n; i++) { const x = mix(x0, x1, r()), z = mix(z0, z1, r()), e = edge(x, z); if (!e && !free(x, z)) continue; const d = spots.length ? min(...spots.map(([X, Z]) => Math.hypot(x - X, z - Z))) : 0; if (d > within && !e && r() < 0.75) continue; const k = tall * (0.8 + r() * 0.7) * (d < 1.8 ? 0.8 : 1), w = e ? 0.5 : 0.8 + r() * 0.35; G.push([x, z, [w, k, w], h(x, z), ['#e2e8cc', '#d3dcba', '#ebe7cd', '#d9e3bf'][i % 4]]); }
  const g = once(`patch${b.low}`, () => { const S = new Shape(), rect = cell('turf'), q = dice(91); for (let i = 0; i < (b.low ? 5 : 13); i++) { const a = q() * 6.3, X = (q() - 0.5) * 0.85, Z = (q() - 0.5) * 0.85, w = 0.1 + q() * 0.06, v0 = mix(rect[1], rect[3], 0.52), t = (q() - 0.5) * 0.9, H = 0.75 + q() * 0.5, c = 0.9 + q() * 0.2, u0 = mix(rect[0], rect[2], 0.14 + q() * 0.4), u1 = u0 + (rect[2] - rect[0]) * 0.3; const A = [-1, 1].map((e) => S.at(new V3(X + cos(a) * e * w, 0, Z + sin(a) * e * w), UP, e < 0 ? u0 : u1, v0, 0.85 * c)), B = [-1, 1].map((e) => S.at(new V3(X + cos(a) * e * w - sin(a) * t * 0.06, H, Z + sin(a) * e * w + cos(a) * t * 0.06), UP, e < 0 ? u0 : u1, rect[3], 1.1 * c)); S.i.push(A[0], A[1], B[1], A[0], B[1], B[0]); } return S.done(); });
  lay(b, g, leafage(0.01, undefined, 0.35), G, { shadow: false, cell: 14, name: 'bed:lawn' });
}
