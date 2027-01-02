// Shared parts for the waterfront and the building site: textures, city backdrop, landmarks, trees, soft shadows and signs.
// Everything still is merged by material inside a zone. Zones are small enough that the ones behind you, or outside the sun's shadow, aren't drawn.
import { pictureSoon } from '../textures.js';
import { surface, has, loadSurfaces } from '../surfaces.js';
import { plantSeason, plantTrees, loadPlants } from '../plants.js';
import * as THREE from 'three';
import { leaves, clearBelow, HEADROOM } from './parts-downtown.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Build } from '../kit.js';
import { art, canvasTex, metres } from '../park.js';

const V3 = THREE.Vector3, PI = Math.PI, UP = new V3(0, 1, 0);
export const line = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/* ---------- textures ---------- */
const files = new Map();
const file = (f, color) => { if (!files.has(f)) { const o = pictureSoon(`toronto/${f}`); o.t.wrapS = o.t.wrapT = THREE.RepeatWrapping; o.t.anisotropy = 8; if (color) o.t.colorSpace = THREE.SRGBColorSpace; files.set(f, o); } return files.get(f); };
/** Repeats per metre, roughness, whether rain darkens it, normal map or not. */
const MINE = { deck: [0.5, 0.78, 1, 1], granite: [0.25, 0.8, 1, 1], dirt: [0.24, 1, 1, 1], mud: [0.3, 1, 1, 1], form: [0.21, 0.85, 1, 1], ply: [0.41, 0.8, 0, 0], corr: [0.5, 0.55, 0, 1] };
/** The ground textures of a place that world.js should wait for (own) and those from this folder (mine). */
/** surfaces: scanned ones, for a place that calls real() from kit.js. */
export function needs(own, mine, surfaces) { const l = [...own]; l.flatMap = (f) => [...own.map(f).flat(), ...(surfaces ? [loadSurfaces(surfaces), loadPlants(['willow'])] : []), ...mine.flatMap((n) => [file(n + '_color', true).ready, MINE[n][3] && file(n + '_normal').ready])]; return l; }
const blob = (draw, n = 128) => { const t = canvasTex(n, n, draw); return t; };
const kept = {}, keep = (k, f) => (kept[k] ??= f());
const soft = () => keep('soft', () => blob((c, s) => { const r = c.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2); for (const [a, o] of [[0, 1], [0.35, 0.72], [0.7, 0.2], [1, 0]]) r.addColorStop(a, `rgba(255,255,255,${o})`); c.fillStyle = r; c.fillRect(0, 0, s, s); }));
const splash = () => keep('splash', () => blob((c, s) => { let q = 9; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; c.filter = 'blur(3px)'; c.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, r = rnd() * s * 0.24; c.beginPath(); c.ellipse(s / 2 + Math.cos(a) * r * 1.2, s / 2 + Math.sin(a) * r, s * (0.08 + rnd() * 0.12), s * (0.06 + rnd() * 0.09), rnd() * 3, 0, 7); c.fill(); } }, 256));

/* Windows of tall buildings: 8 bays by 8 floors, by day and lit. */
const FACE = {
  condo(c, x, y, s, r, i) { const l = 0.72 + r() * 0.4, g = c.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, `rgb(${118 * l},${146 * l},${160 * l})`); g.addColorStop(1, `rgb(${74 * l},${98 * l},${112 * l})`); c.fillStyle = g; c.fillRect(x, y, s, s); if (r() < 0.3) { c.fillStyle = `rgba(226,222,212,${0.25 + r() * 0.4})`; c.fillRect(x + 3, y + 4, s * (0.3 + r() * 0.5), s * 0.86); } c.fillStyle = '#d9dcdb'; c.fillRect(x, y, 3, s); c.fillStyle = 'rgba(40,52,58,.8)'; c.fillRect(x + s / 2, y, 2, s); c.fillStyle = '#e4e5e2'; c.fillRect(x, y + s - 8, s, 8); c.fillStyle = 'rgba(30,40,46,.45)'; c.fillRect(x, y, s, 5); if (i % 4 < 2) { c.fillStyle = 'rgba(186,208,212,.55)'; c.fillRect(x, y + s * 0.56, s, s * 0.32); c.fillStyle = '#c9cfd0'; c.fillRect(x, y + s * 0.55, s, 2); } },
  punched(c, x, y, s, r) { c.fillStyle = `rgb(${206 + r() * 10},${200 + r() * 10},${190 + r() * 8})`; c.fillRect(x, y, s, s); c.fillStyle = 'rgba(90,84,76,.35)'; c.fillRect(x, y + s - 2, s, 2); c.fillStyle = '#8f8a82'; c.fillRect(x + s * 0.17, y + s * 0.2, s * 0.68, s * 0.6); const l = 0.6 + r() * 0.6; c.fillStyle = `rgb(${70 * l},${88 * l},${98 * l})`; c.fillRect(x + s * 0.2, y + s * 0.24, s * 0.62, s * 0.52); if (r() < 0.45) { c.fillStyle = 'rgba(232,226,214,.7)'; c.fillRect(x + s * 0.2, y + s * 0.24, s * 0.62, s * (0.1 + r() * 0.3)); } c.fillStyle = '#d8d4cc'; c.fillRect(x + s * 0.5, y + s * 0.24, 2, s * 0.52); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + s * 0.15, y + s * 0.78, s * 0.72, 3); },
  office(c, x, y, s, r) { const l = 0.8 + r() * 0.3; c.fillStyle = `rgb(${150 * l},${166 * l},${176 * l})`; c.fillRect(x, y, s, s); c.fillStyle = '#e9e9e6'; c.fillRect(x, y + s * 0.66, s, s * 0.34); for (let k = 0; k < 4; k++) { c.fillStyle = '#d2d3d0'; c.fillRect(x + (k * s) / 4, y, 4, s); } },
};
const face = (style) => keep('face' + style, () => { let a = 11; const r = () => (a = (a * 16807) % 2147483647) / 2147483647, S = 512, s = S / 8; const map = canvasTex(S, S, (c) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) FACE[style](c, i * s, j * s, s, r, i, j); }); const lit = canvasTex(256, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (r() < (style === 'office' ? 0.55 : 0.42)) { const w = r(); c.fillStyle = w < 0.7 ? `rgba(255,${196 + r() * 34},${120 + r() * 50},${0.5 + r() * 0.5})` : w < 0.92 ? 'rgba(226,236,255,.75)' : 'rgba(120,170,255,.6)'; if (style === 'punched') c.fillRect(i * 32 + 7, j * 32 + 8, 20, 17); else c.fillRect(i * 32 + 2, j * 32 + 3, r() < 0.5 ? 28 : 14, style === 'office' ? 17 : 25); } }); for (const t of [map, lit]) t.wrapS = t.wrapT = THREE.RepeatWrapping; return { map, lit }; });

/* ---------- a place in the making ---------- */
const HORIZON = { morning: '#dfe6e2', day: '#cfdfe8', evening: '#f3c08c', night: '#1c2536' }, GREY = { cloudy: '#ccd2d4', rain: '#a7b0b4', snow: '#dfe4e8' };
export class Town {
  constructor(b, v) {
    this.b = b; this.v = v; this.zones = []; this.mats = new Map(); this.signs = []; const q = b.quality ?? (b.low ? 'low' : 'high'); /** 0 low, 1 medium, 2 high, 3 ultra */ this.q = { low: 0, medium: 1, high: 2, ultra: 3 }[q] ?? 2; this.night = v.time === 'night';
    const g = GREY[v.weather]; this.air = new THREE.Color(g && !this.night ? g : HORIZON[v.time] ?? HORIZON.day).multiplyScalar(g && !this.night ? (v.time === 'evening' ? 0.6 : 0.92) : 0.92); this.thick = this.night ? 0.25 : { cloudy: 0.5, rain: 0.8, snow: 0.8 }[v.weather] ?? 0.36;
  }
  zone(fn) { const z = new Zone(this); this.zones.push(z); fn(z); return this; }
  /** Materials are shared by the whole place. far: how much of the air's colour lies in front (0 to 1); such things don't use the scene's own fog, which would swallow them. */
  mat(name, far = 0) {
    const key = `${name}:${far}`; if (this.mats.has(key)) return this.mats.get(key); const S = { deck: ['timber', { paint: 0.9, more: { color: '#bd9f7c' } }], form: ['concrete', { tint: '#ffffff' }] }[name]; if (S && this.b.planted && has(S[0]) && MINE[name]) { const m = surface(S[0], { per: MINE[name][0], wet: this.b.wet && !!MINE[name][2], ...S[1] }); this.mats.set(key, m); return m; } const M = MINE[name], low = this.q < 1, wet = this.b.wet; let m;
    if (M) { m = new THREE.MeshStandardMaterial({ map: file(name + '_color', true).t, normalMap: M[3] && !low ? file(name + '_normal').t : null, roughness: wet && M[2] ? 0.3 : M[1], metalness: name === 'corr' ? 0.35 : 0, vertexColors: true, side: name === 'corr' ? THREE.DoubleSide : THREE.FrontSide }); if (wet && M[2]) m.color.setScalar(0.62); }
    else if (FACE[name]) { const f = face(name), dim = this.v.dim; m = new THREE.MeshStandardMaterial({ map: f.map, roughness: name === 'punched' ? 0.7 : 0.28, metalness: name === 'punched' ? 0 : 0.25, vertexColors: true, ...(dim && { emissive: '#ffffff', emissiveMap: f.lit, emissiveIntensity: this.night ? 0.85 : 0.5 }) }); if (dim) { m.color.setScalar(this.night ? 0.45 : 0.9); m.userData.lit = true; } }
    else if (name === 'lit') m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: !far });
    else if (name === 'ao') m = new THREE.MeshBasicMaterial({ color: '#0c0f10', map: soft(), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    else if (name === 'pool') m = new THREE.MeshBasicMaterial({ map: soft(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: this.night ? 0.42 : 0.16, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    else if (name === 'puddle') m = new THREE.MeshStandardMaterial({ color: '#30363a', roughness: 0.04, metalness: 0.1, alphaMap: splash(), transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, envMapIntensity: 1.3 });
    else if (name === 'paint') m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    else m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    if (far) { m.fog = false; const k = Math.min(0.94, this.thick * far); if (!m.userData.lit && name !== 'lit') { m.emissive?.copy(this.air).multiplyScalar(k); m.color.multiplyScalar(1 - k); } }
    this.mats.set(key, m); return m;
  }
  /** Signs share one picture, so a street full of them costs one draw. */
  finishSigns(group) {
    const rows = []; let W = 1024, x = 0, y = 0, h = 0; for (const s of this.signs.sort((a, b) => b.px[1] - a.px[1])) { let [w, H] = s.px; if (x + w > W) { x = 0; y += h; h = 0; } s.at = [x, y]; x += w + 2; h = Math.max(h, H + 2); } const Hh = THREE.MathUtils.ceilPowerOfTwo(y + h || 1);
    if (!this.signs.length) return; const map = canvasTex(W, Hh, (c) => { for (const s of this.signs) { c.save(); c.translate(...s.at); c.beginPath(); c.rect(0, 0, ...s.px); c.clip(); s.draw(c, ...s.px); c.restore(); } });
    for (const glow of [false, true]) { const list = this.signs.filter((s) => !!s.glow === glow).flatMap((s) => (s.both ? [0, 1] : [0]).map((k) => { const g = new THREE.PlaneGeometry(s.w, s.h), u = g.attributes.uv, [px, py] = s.px; for (let i = 0; i < 4; i++) u.setXY(i, (s.at[0] + u.getX(i) * px) / W, 1 - (s.at[1] + (1 - u.getY(i)) * py) / Hh); if (k) g.rotateY(PI); return g.applyMatrix4(s.m); })); if (!list.length) continue; const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ map, roughness: 0.6, ...(glow && this.v.dim && { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.9 }) })); m.receiveShadow = true; group.add(m); }
  }
  finish() { for (const z of this.zones) this.b.extras.add(z.finish()); this.finishSigns(this.b.extras); this.zones = []; return this; }
  /** The kit's ring of distant trees stands 95 m away, in front of the city drawn here. Put this in `moving`: it hides the ring on the first frame. */
  noRing() { const e = this.b.extras; let done = 0; return { userData: { tick() { if (done++ > 2) return; const g = e.parent?.parent; g?.children.forEach((o) => { const p = o.geometry?.parameters; if (p?.openEnded && p.radiusTop > 80) o.visible = false; }); } } }; }
}
class Zone extends Build {
  constructor(T) { super({ low: T.b.low, wet: T.b.wet, rnd: T.b.rnd }); this.T = T; this.quality = T.b.quality; this.real = T.b.real; this.planted = T.b.planted; this.own = new Map(); this.solids = T.b.solids; this.heights = T.b.heights; this.softs = T.b.softs ??= []; }
  /** Also takes this folder's textures, tex: 'deck', and materials, mat: 'lit'. o.far: see Town.mat. o.uv: keep the shape's own texture coordinates. */
  put(g, color, x = 0, y = 0, z = 0, o = {}) {
    const n = o.tex ?? o.mat; if (!MINE[n] && !FACE[n] && !/^(lit|ao|pool|puddle|plain|paint)$/.test(n) && !o.far) return super.put(g, color, x, y, z, o);
    const name = MINE[n] || FACE[n] || /^(lit|ao|pool|puddle|paint)$/.test(n) ? n : 'plain', q = o.uv ? (g.index ? g.toNonIndexed() : g) : metres(g, o.k ?? MINE[name]?.[0] ?? 1, o.rot); for (const k of Object.keys(q.attributes)) if (!/^(position|normal|uv)$/.test(k) && !(k === 'color' && o.paint)) q.deleteAttribute(k);
    if (o.du || o.dv) { const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) + (o.du ?? 0), u.getY(i) + (o.dv ?? 0)); }
    if (!o.paint) { const c = new THREE.Color(color).multiplyScalar(o.gain ?? 1), N = q.attributes.position.count, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    q.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), new V3(1, 1, 1))).applyMatrix4(this.m);
    const flat = o.noShadow || o.far || /^(lit|ao|pool|puddle|paint)$/.test(name), key = `${name}|${o.far ?? 0}|${flat ? 1 : 0}`; if (!this.own.has(key)) this.own.set(key, []); this.own.get(key).push(q); return this;
  }
  finish() { const g = super.finish(); for (const [key, list] of this.own) { const [name, far, flat] = key.split('|'), m = new THREE.Mesh(mergeGeometries(list), this.T.mat(name, +far)); list.forEach((x) => x.dispose()); m.castShadow = flat === '0'; m.receiveShadow = !+far && !/lit|ao|pool/.test(name); m.renderOrder = { ao: 1, puddle: 1, pool: 2 }[name] ?? 0; g.add(m); } return g; }
  sign(t, w, h, x, y, z, o = {}) {
    const px = Math.min(110, 900 / w, Math.max(40, 30 / h)), W = Math.max(8, Math.round(w * px)), H = Math.max(8, Math.round(h * px)), { bg = '#24473b', fg = '#f6f4ec', font = 600 } = o, m = this.m.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')).setPosition(x, y, z));
    this.T.signs.push({ w, h, px: [W, H], m, both: o.both, glow: o.glow, draw: o.draw ?? ((c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; const L = t.split('\n'); let k = (h * 0.62) / L.length; const f = () => (c.font = `${font} ${k}px Archivo, Arial, sans-serif`); f(); const wide = Math.max(...L.map((x) => c.measureText(x).width)); if (wide > w * 0.9) k *= (w * 0.9) / wide; f(); c.textAlign = 'center'; c.textBaseline = 'middle'; L.forEach((x, i) => c.fillText(x, w / 2, h / 2 + (i - (L.length - 1) / 2) * k * 1.2 + k * 0.06)); }) }); return this;
  }
  text(t, w, h, x, y, z, o) { return this.sign(t, w, h, x, y, z, o); }
  glow(w, h, d, color, x, y, z, k = 1.6) { return this.put(new THREE.BoxGeometry(w, h, d), color, x, y, z, { mat: 'lit', gain: k }); }
  /** Soft darkness where something meets the ground: the sun's shadow only reaches 10 m from the patient. */
  ao(w, d, x = 0, z = 0, y = 0, ry = 0) { if (this.T.q) this.put(new THREE.PlaneGeometry(w * 1.5, d * 1.5).rotateX(-PI / 2), '#fff', x, y + 0.008, z, { mat: 'ao', uv: true, ry }); return this; }
  pool(r, x, z, y = 0, color = '#ffd9a0') { if (this.T.v.dim) this.put(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-PI / 2), color, x, y + 0.014, z, { mat: 'pool', uv: true }); return this; }
  puddle(w, d, x, z, y = 0, ry = 0) { return this.put(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), '#fff', x, y + 0.01, z, { mat: 'puddle', uv: true, ry }); }
  /** A plan (x, z) raised to a height. */
  plan(pts, h, color, x = 0, y = 0, z = 0, o = {}) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, c]) => new THREE.Vector2(a, -c))), { depth: h, bevelEnabled: !!o.bevel, bevelSize: o.bevel ?? 0, bevelThickness: o.bevel ?? 0, bevelSegments: 1, curveSegments: 6 }).rotateX(-PI / 2); return this.put(g, color, x, y, z, o); }
  /** Rings of points joined up: hulls, towers, domes. paint(i, j) may colour each patch. */
  loft(rings, color, x = 0, y = 0, z = 0, o = {}) {
    const p = [], c = [], A = new V3(), col = new THREE.Color(), n = rings[0].length, tri = (...q) => q.forEach((v) => p.push(...v)), wrap = o.open ? n - 1 : n; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < wrap; j++) { const k = (j + 1) % n, a = rings[i][j], b = rings[i][k], d = rings[i + 1][j], e = rings[i + 1][k]; tri(a, b, e, a, e, d); if (o.paint) { col.set(o.paint(i, j)); for (let q = 0; q < 6; q++) c.push(col.r, col.g, col.b); } }
    if (o.cap) for (const [r, f] of [[rings[0], 1], [rings.at(-1), 0]]) for (let j = 1; j < n - 1; j++) { f ? tri(r[0], r[j + 1], r[j]) : tri(r[0], r[j], r[j + 1]); if (o.paint) { col.set(o.paint(f ? 0 : rings.length - 2, j)); for (let q = 0; q < 3; q++) c.push(col.r, col.g, col.b); } }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (o.paint) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); if (o.smooth) smooth(g); return this.put(g, color, x, y, z, o.paint && !o.far && !o.mat ? { ...o, mat: 'plain' } : o);
  }
  /** A clump of leaves or a flower head: 20 faces, squashed and turned at random. */
  lump(r, color, x, y, z, o = {}) { const g = new THREE.IcosahedronGeometry(r, o.fine ? 1 : 0), p = g.attributes.position; if (o.fine) { for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.24 * Math.abs(Math.sin(p.getX(i) * 9 + p.getY(i) * 13 + p.getZ(i) * 11 + x)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.86, p.getZ(i) * k); } g.computeVertexNormals(); } return this.put(g, color, x, y, z, { noShadow: true, rx: this.rnd() * 6, ry: this.rnd() * 6, ...o }); }
  lathe(pts, color, x = 0, y = 0, z = 0, o = {}) { return this.put(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), o.n ?? 20), color, x, y, z, o); }
  /** A tower with windows all round, floor edges and a roof. Its floors are 3 m. */
  tower(w, d, h, style, tint, x, z, o = {}) {
    const far = o.far, s = 1 / 24, r = () => Math.floor(this.rnd() * 8) / 8, Y = o.y ?? 0; this.put(new THREE.BoxGeometry(w, h, d), tint, x, Y + h / 2, z, { mat: style, k: s, du: r(), dv: ((Y + h / 2) % 3) / 24 + r(), far, noShadow: true }); this.box(w * 1.01, 0.5, d * 1.01, o.trim ?? '#cfd0cc', x, Y + h, z, { far, noShadow: true }); this.box(w * 0.5, 3.4, d * 0.5, o.roof ?? '#a9adad', x + w * 0.08, Y + h + 0.4, z, { far, noShadow: true });
    if (o.edges && this.T.q) { for (let y = 3; y < h; y += o.edges) { this.box(w + 0.9, 0.22, d + 0.9, o.trim ?? '#e2e3df', x, Y + y - 0.2, z, { far, noShadow: true }); if (o.balcony) for (const [a, c] of [[-0.27, 0.34], [0.27, 0.34]]) this.box(w * c, 0.85, d + 1, o.balcony, x + w * a, Y + y + 0.02, z, { far, noShadow: true }); } }
    if (this.T.night && h > 40) this.ball(0.45, '#ff3a24', x, Y + h + 4.4, z, { mat: 'lit', far: 0.1, gain: 2.4, n: 6 }); return this;
  }
}
function smooth(g) { const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = (i) => `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`; for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) ?? [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); m.set(k, v); } for (let i = 0; i < p.count; i++) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); } }

/* ---------- landmarks ---------- */
/** The CN Tower in true metres (553 m), scaled by k. Three legs run into a six-sided shaft; the pod, upper pod and mast follow. */
export function cnTower(z, x, Z, k, o = {}) {
  const far = o.far ?? 0.8, T = z.T, night = T.night, conc = '#c9c5bb', S = (n) => n * k, at = { far }, legs = (y) => { const t = Math.min(1, y / 335), R = S(10 + 23 * (1 - t) ** 1.9), w = S(4.4 - 1.2 * t), c = S(8.4 - 1.6 * t), ring = []; for (let i = 0; i < 3; i++) { const a = (i * 2 * PI) / 3 + 0.5, u = [Math.cos(a), Math.sin(a)], s = [-u[1], u[0]], a2 = a + PI / 3; ring.push([u[0] * R - s[0] * w, S(y), u[1] * R - s[1] * w], [u[0] * R + s[0] * w, S(y), u[1] * R + s[1] * w]); for (const q of [-0.42, 0.42]) ring.push([Math.cos(a2 + q) * c, S(y), Math.sin(a2 + q) * c]); } return ring.reverse(); };
  z.at(x, Z, o.yaw ?? 0, () => {
    z.loft([0, 14, 34, 60, 95, 140, 200, 270, 338].map(legs), conc, 0, 0, 0, at); const L = (p, c, m = {}) => z.lathe(p.map(([r, y]) => [S(r), S(y)]), c, 0, 0, 0, { n: T.q ? 28 : 16, ...at, ...m });
    for (let i = 0; i < 3; i++) { const a = (i * 2 * PI) / 3 + 0.5 + PI / 3; z.bar([Math.cos(a) * S(8.1), 0, Math.sin(a) * S(8.1)], [Math.cos(a) * S(6.6), S(334), Math.sin(a) * S(6.6)], S(1.5), '#6d7f88', { n: 4, mat: 'plain', far }); }
    L([[6, 331], [12, 334], [16.5, 336.5], [18.6, 340], [18, 343.5], [15.6, 345]], '#f2f1ec'); L([[15.6, 345], [19.6, 346.5]], '#8b8f8e'); L([[19.6, 346.5], [20.2, 350.5]], '#27363f'); L([[20.2, 350.5], [20.4, 352]], '#d6d5cf'); L([[20.4, 352], [20.4, 355.6]], '#2d3f49'); L([[20.4, 355.6], [18.5, 357.4], [18.2, 361], [14.2, 361.4], [13.6, 365.5], [6, 367]], '#cfcdc6');
    L([[5.6, 365], [5, 400], [4.4, 443]], conc, { n: 6 }); L([[4.4, 441], [7.8, 444], [8.4, 446.4]], '#dedcd5'); L([[8.4, 446.4], [8.5, 449.8]], '#2d3f49'); L([[8.5, 449.8], [7, 452.5], [3.6, 455]], '#dedcd5'); L([[2.7, 455], [2.6, 480], [2.1, 480.2], [2, 503], [1.5, 503.2], [1.4, 527], [0.8, 527.2], [0.7, 553]], '#ecebe6', { n: 8 });
    if (T.v.dim) { const lit = { mat: 'lit', far: 0.1, gain: night ? 1.5 : 0.9 }; L([[20.35, 347.4], [20.6, 350]], '#ffe0a8', lit); L([[20.7, 352.4], [20.7, 355]], '#ffd08a', lit); L([[8.7, 447], [8.7, 449.4]], '#ffe0a8', lit); if (night) { for (let i = 0; i < 3; i++) { const a = (i * 2 * PI) / 3 + 0.5 + PI / 3; z.bar([Math.cos(a) * S(9.8), S(6), Math.sin(a) * S(9.8)], [Math.cos(a) * S(8.2), S(332), Math.sin(a) * S(8.2)], S(0.8), '#ff2f3c', { n: 4, mat: 'lit', far: 0.1, gain: 1.1 }); } L([[5.7, 368], [4.6, 440]], '#c81f38', { ...lit, n: 6, gain: 0.55 }); L([[18.8, 338], [18.9, 342.6]], '#ff4350', { ...lit, gain: 1.3 }); for (const y of [480, 520, 553]) z.ball(S(2), '#ff3a24', 0, S(y), 0, { mat: 'lit', far: 0.1, gain: 2.6, n: 6 }); } }
  });
}
/** The ballpark with the roof that opens: a round concrete drum under four white shells, one stepping over the next. True metres, scaled by k. */
export function stadium(z, x, Z, k, yaw = 0, far = 0.7) {
  const S = (n) => n * k, n = 18, shell = (a, b, W, H, end) => { const rings = []; for (let i = 0; i <= 7; i++) { const s = a + ((b - a) * i) / 7, f = end ? Math.sqrt(Math.max(0.0001, 1 - Math.max(0, (Math.abs(s) - 22) / 82) ** 2)) : 1; rings.push(line(n + 1, (j) => { const t = (PI * j) / n; return [S(s), S(30 + Math.sin(t) * H * f), S(Math.cos(t) * W * f)]; })); } if (b < a) rings.reverse(); z.loft(rings, '#f0f1ee', 0, 0, 0, { open: true, far, smooth: true }); };
  z.at(x, Z, yaw, () => {
    z.cyl(S(106), S(30), '#b9b5ab', 0, 0, 0, { n: 40, far }); z.cyl(S(106.5), S(5), '#3b4c55', 0, S(12), 0, { n: 40, far }); z.cyl(S(108), S(3), '#d7d4cb', 0, S(27), 0, { n: 40, far }); for (let i = 0; i < 26; i++) { const a = i * 0.2417; z.box(S(3), S(28), S(3), '#d0ccc2', Math.cos(a) * S(106), 0, Math.sin(a) * S(106), { far, ry: -a }); }
    shell(8, 104, 96, 48, 1); shell(-14, 34, 98, 52); shell(-36, 0, 100, 55); shell(-8, -106, 102, 57, 1); for (const [s, W, H] of [[34, 98, 52], [0, 100, 55]]) z.loft([0, 1].map((e) => line(n + 1, (j) => { const t = (PI * j) / n; return [S(s), S(30 + Math.sin(t) * (H - e * 4)), S(Math.cos(t) * (W - e * 3))]; })), '#9fa5a6', 0, 0, 0, { open: true, far });
    if (z.T.v.dim) z.cyl(S(106.8), S(4), '#ffd9a0', 0, S(12.5), 0, { n: 40, mat: 'lit', far: 0.1, gain: z.T.night ? 0.8 : 0.5, open: true });
  });
}
/** The bank towers of the financial district, seen from a distance. Colours of stone, steel and gold glass; no names. */
export function downtown(z, x, Z, yaw = 0, far = 1) { z.at(x, Z, yaw, () => { for (const [a, c, w, d, h, s, t] of [[-20, 6, 9, 9, 39, 'office', '#f4f2ec'], [-9, 12, 9, 8, 29, 'office', '#4a4f52'], [-2, 2, 8, 8, 34, 'office', '#b06a58'], [-31, 0, 7, 9, 25, 'office', '#e8c06a'], [9, 9, 8, 8, 33, 'condo', '#cfdfe6'], [17, 1, 9, 7, 24, 'office', '#5b6064'], [-41, 8, 8, 8, 28, 'condo', '#dfe8ea'], [27, 8, 7, 7, 27, 'condo', '#b9cfd9'], [-50, 2, 8, 7, 19, 'punched', '#e2d6c2'], [36, 3, 8, 8, 20, 'punched', '#d8cfc4']]) { z.put(new THREE.BoxGeometry(w, h, d), t, a, h / 2, c, { mat: s, k: 1 / 9, far, du: a * 0.13 }); z.box(w * 0.7, 1.1, d * 0.7, '#b9bcba', a, h, c, { far }); } z.bar([-20, 39, 6], [-20, 47, 6], 0.16, '#e4e4e0', { mat: 'plain', far, n: 4 }); }); }

/* ---------- trees, boats, birds ---------- */
/** The park's tree with fewer, larger leaves: about a fifth of the triangles. */
const lean = (n) => keep('lean' + n, () => { const g = art().GEO.tree.leaf.clone(), ix = g.index, p = g.attributes.position, P = new Float32Array(p.count * 3), out = [], k = Math.sqrt(n) * 0.98; for (let i = 0; i < p.count; i++) { P[i * 3] = p.getX(i); P[i * 3 + 1] = p.getY(i); P[i * 3 + 2] = p.getZ(i); } for (let q = 0; q * 6 < ix.count; q += n) { const v = [ix.getX(q * 6), ix.getX(q * 6 + 1), ix.getX(q * 6 + 2), ix.getX(q * 6 + 5)]; for (let a = 0; a < 3; a++) { const c = v.reduce((t, i) => t + P[i * 3 + a], 0) / 4; for (const i of v) P[i * 3 + a] = c + (P[i * 3 + a] - c) * k; } for (let j = 0; j < 6; j++) out.push(ix.getX(q * 6 + j)); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(out); return g; });
const LEAVES = { summer: [0.55, 0.72, 0.42], autumn: [1.9, 0.5, 0.2], willow: [0.75, 0.88, 0.45], dark: [0.42, 0.56, 0.38] };
/** list: [x, z, size, y]. Drawn in small groups, so those out of view, or out of reach of the sun's shadow, cost nothing. solid: people walk round them. */
export function maples(z, list, colour = 'summer', o = {}) {
  if (z.T.b.planted) { const b = z.T.b, was = b.m, L = list.map(([x, Z, s, y = 0]) => { const p = new V3(x, y, Z).applyMatrix4(z.m ?? was); return [p.x, p.z, s, p.y]; }); b.m = new THREE.Matrix4(); if (colour === 'willow') plantTrees(b, 'willow', L.map(([x, Z, s, y]) => [x, Z, s * 15, y - 0.05]), { clear: HEADROOM, solid: false, far: o.far ? 1 : undefined, ground: false }); else plantSeason(b, L, z.T.v.season === 'autumn' ? 'autumn' : 'summer', { solid: false, ground: false, ...(o.far && { far: 1 }) }); b.m = was; for (const [x, Z, s, y = 0] of list) { if (!o.far && !o.free) z.solid(0.5, 0.5, x, Z); z.ao(s * 9, s * 9, x, Z, y); } return; }
  const { T, GEO } = art(), low = z.T.q < 1, k = LEAVES[z.T.v.season === 'autumn' && colour === 'summer' ? 'autumn' : colour], M = new THREE.Matrix4(), q = new THREE.Quaternion();
  const mats = (z.T.treeMats ??= { trunk: new THREE.MeshStandardMaterial({ map: T.bark_color, normalMap: low ? null : T.bark_normal, roughness: 0.95 }), branch: new THREE.MeshStandardMaterial({ color: '#6d6152', roughness: 1 }) }), leaf = (z.T.leafMats ??= {})[k] ??= leaves(T.leaf, { color: new THREE.Color(...k) }, 0.12), left = [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  while (left.length) { const some = left.splice(0, o.group ?? 3); for (const [geo, m] of [[GEO.tree.trunk, mats.trunk], ...(z.T.q > 1 && !o.far ? [[GEO.tree.branch, mats.branch]] : []), [o.far ? lean(low ? 9 : 7) : clearBelow(lean(low ? 9 : z.T.q > 1 ? 3 : 5), HEADROOM / Math.min(...some.map((t) => t[2]))), leaf]]) { const im = new THREE.InstancedMesh(geo, m, some.length); some.forEach(([x, Z, s, y = 0], i) => { q.setFromAxisAngle(UP, x * 3.7 + Z); im.setMatrixAt(i, M.compose(new V3(x, y - 0.06, Z).applyMatrix4(z.m), q, new V3(s, s, s))); }); im.castShadow = !o.far; im.receiveShadow = !o.far; im.computeBoundingSphere(); z.extras.add(im); } }
  for (const [x, Z, s, y = 0] of list) { if (!o.far && !o.free) z.solid(0.5, 0.5, x, Z); z.ao(s * 9, s * 9, x, Z, y); }
}
/** One shape many times over: geometry from fn, which builds it at the origin. list: [x, z, yaw, y, tint] */
export function repeat(z, list, fn, o = {}) { const t = new Zone(z.T); t.solids = []; t.heights = []; t.softs = []; fn(t); for (const [x, Z, a = 0, y = 0] of list) for (const q of t.models ?? []) { const M = new THREE.Matrix4().makeRotationY(a).setPosition(x, y, Z).premultiply(z.m); (z.models ??= []).push({ ...q, plain: null, matrix: q.matrix.clone().premultiply(M) }); } t.models = null; const g = t.finish(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new V3(1, 1, 1), up = z.yaw; g.updateMatrixWorld(true); for (const m of [...g.children, ...g.children[0].children]) if (m.isMesh) { const im = new THREE.InstancedMesh(m.geometry, m.material, list.length); list.forEach(([x, Z, a = 0, y = 0, tint], i) => { im.setMatrixAt(i, M.compose(new V3(x, y, Z).applyMatrix4(z.m), q.setFromAxisAngle(UP, a + up), one)); if (tint) im.setColorAt(i, new THREE.Color(tint)); }); im.castShadow = m.castShadow && !o.noShadow; im.receiveShadow = m.receiveShadow; im.computeBoundingSphere(); z.extras.add(im); } }
/** The far shore: a low line of trees, painted once and bent round the lake. */
export function farShore(T, { r = 118, h = 3.4, y = -1.4, from = PI * 0.52, arc = PI * 0.96, color = '#4d6347', far = 0.75 } = {}) {
  const t = keep('shore', () => { const x = canvasTex(2048, 64, (c, w, H) => { let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let L = 0; L < 3; L++) { for (let x = -10; x < w + 10; x += 4) { const y = (H * 0.2 + 10 * Math.sin(x * 0.011 + L) + 7 * Math.sin(x * 0.037 + L * 2) + rnd() * 9) * (1 - L * 0.24) + 6, g = 150 + L * 34 + rnd() * 26; c.fillStyle = `rgb(${g},${g},${g})`; c.beginPath(); c.ellipse(x, H - y * 0.7, 4 + rnd() * 6, 4 + rnd() * 6, 0, 0, 7); c.fill(); c.fillRect(x - 4, H - y * 0.7, 8, H); } } c.fillStyle = 'rgb(214,206,180)'; c.fillRect(0, H - 4, w, 4); }); x.wrapS = THREE.RepeatWrapping; return x; });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 60, 1, true, from, arc), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(color).multiplyScalar(T.night ? 0.12 : T.v.time === 'evening' ? 0.6 : 0.95).lerp(T.air, Math.min(0.9, T.thick * far)), alphaTest: 0.5, side: THREE.BackSide, fog: false })); m.position.y = y + h / 2; T.b.extras.add(m); return m;
}
/** A handful of sails far out, drifting. */
export function sails(T, list, y) { const z = new Zone(T); for (const [x, Z, k = 1, c = '#f6f4ee'] of list) z.at(x, Z, x * 0.3, () => { z.plan([[-2.2 * k, 0], [-1.7 * k, 0.55 * k], [1.2 * k, 0.6 * k], [2.8 * k, 0], [1.2 * k, -0.6 * k], [-1.7 * k, -0.55 * k]], 0.55 * k, '#f2f1ec', 0, 0, 0, { far: 0.4 }); z.slab([[0.1, 1], [0.1, 8.4], [-2.3, 1.1]].map((p) => p.map((n) => n * k)), 0.03, c, 0, 0, 0, { far: 0.4 }); z.slab([[0.3, 1], [0.3, 7.2], [2.6, 0.8]].map((p) => p.map((n) => n * k)), 0.03, c, 0, 0, 0.1, { far: 0.4 }); }, 0); const g = z.finish(); g.position.y = y; T.b.extras.add(g); g.userData.tick = (t) => { g.position.x = 9 * Math.sin(t * 0.012); g.position.y = y + 0.05 * Math.sin(t * 0.9); }; return g; }
/** Gulls, wheeling. */
export function gulls(T, n = 7, x = 0, z = -14, y = 11) {
  const s = [[0, 0, 0.16, 0, 0, -0.2, 0.42, 0.1, 0.02], [0.42, 0.1, 0.02, 0, 0, -0.2, 0, 0, 0.16], [0.42, 0.1, 0.08, 0.42, 0.1, -0.08, 0.95, 0.02, -0.14]], p = s.flatMap((t) => [...t, ...t.map((v, i) => (i % 3 ? v : -v))]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: T.night ? '#5a6068' : '#f4f5f4', emissive: T.night ? '#000' : '#8a9094', side: THREE.DoubleSide }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new V3(), S = new V3(); m.frustumCulled = false; T.b.extras.add(m);
  m.userData.tick = (t) => { for (let i = 0; i < n; i++) { const r = 7 + (i % 4) * 5, a = t * (0.16 + (i % 3) * 0.05) * (i % 2 ? 1 : -1) + i * 2.4; P.set(x + Math.cos(a) * r * 1.6 + i * 2, y + (i % 5) * 1.7 + Math.sin(t * 0.4 + i) * 0.8, z + Math.sin(a) * r); q.setFromEuler(e.set(0, -a + (i % 2 ? 0 : PI), i % 2 ? 0.35 : -0.35, 'YXZ')); S.set(1, 1 + 2.6 * Math.sin(t * 5 + i * 1.7) * Math.max(0, Math.sin(t * 0.7 + i)), 1); m.setMatrixAt(i, M.compose(P, q, S)); } m.instanceMatrix.needsUpdate = true; }; return m;
}
