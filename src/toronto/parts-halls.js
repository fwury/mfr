// Shared by the big indoor places: tiled and stone surfaces with their light worked out beforehand, signs drawn into one picture, and station furniture.
// Light: `Shell` multiplies every corner's colour by how much light reaches it from the lamps and windows it's told about, so a hall has pools of light and dark corners without real lamps.
import { pictureSoon } from '../textures.js';
import { roomPane, roomGlass, roomsReady } from '../rooms.js';
import { surface, worn, has, loadSurfaces } from '../surfaces.js';
import * as THREE from 'three';
import { canvasTex } from '../park.js';
import { pane, fetched } from '../kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3, PI = Math.PI;
export const grade = (b, o) => { const q = b.quality ?? o?.quality ?? (b.low ? 'low' : 'high'); return { q, low: b.low || q === 'low', fine: q === 'high' || q === 'ultra', ultra: q === 'ultra' }; };
export const line = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/* ---------- textures: a few files, the rest drawn once and kept ---------- */
const kept = new Map(), once = (k, f) => { if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };
/** The place asks for these by name first ('../toronto/marble'), so by now they are ready to draw. */
const SCANNED = /ashlar|limestone|marble|boards/, file = (f, color = true) => (SCANNED.test(f) ? null : fetched(f.replace('places/', '').replace('toronto/', '../toronto/')) ?? once(f, () => { const { t } = pictureSoon(f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; })); // SCANNED: always from surfaces.js now
const tiling = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const noise = (s) => { let a = s; return () => ((a = (a * 16807) % 2147483647) - 1) / 2147483646; };
/** A drawing in greys, as heights, turned into a normal map. */
function relief(w, h, draw, k = 2) {
  return tiling(canvasTex(w, h, (c) => {
    draw(c); const s = c.getImageData(0, 0, w, h).data, im = c.createImageData(w, h), at = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, a = (at(x - 1, y) - at(x + 1, y)) * k, b = (at(x, y + 1) - at(x, y - 1)) * k, n = Math.hypot(a, b, 1); im.data[i] = 128 + (a / n) * 127; im.data[i + 1] = 128 + (b / n) * 127; im.data[i + 2] = 128 + 127 / n; im.data[i + 3] = 255; } c.putImageData(im, 0, 0);
  }, false));
}
/** Glazed wall tiles: nx by ny in one picture, each a slightly different white, so that any colour can be laid over them. */
function tiles(nx, ny, w, h, { gap = 3, vary = 16, grout = '#8f887c', bond = 0 } = {}) {
  const W = w / nx, H = h / ny, each = (c, f) => { for (let j = 0; j < ny; j++) for (let i = -1; i <= nx; i++) f(i * W + (bond && j % 2 ? W / 2 : 0), j * H, ((i + nx) % nx) + j * 31, c); };
  return { map: tiling(canvasTex(w, h, (c) => { c.fillStyle = grout; c.fillRect(0, 0, w, h); each(c, (x, y, n) => { const v = 255 - noise(n * 977 + 13)() * vary; const g = c.createLinearGradient(x, y, x + W * 0.6, y + H); g.addColorStop(0, `rgb(${v},${v},${v})`); g.addColorStop(1, `rgb(${v - 9},${v - 9},${v - 10})`); c.fillStyle = g; c.fillRect(x + gap / 2, y + gap / 2, W - gap, H - gap); }); })),
    normalMap: relief(w, h, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); each(c, (x, y) => { for (const [d, v] of [[0, 90], [1.5, 190], [3, 255]]) { c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x + gap / 2 + d, y + gap / 2 + d, W - gap - d * 2, H - gap - d * 2); } }); }, 1.6) };
}
const speck = (w, h, base, n, f) => tiling(canvasTex(w, h, (c) => { const r = noise(91); c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) f(c, r); }));
/** What each surface is made of: k is repeats per metre (or [across, up]). */
const STUFF = {
  tile: () => ({ ...once('tile', () => tiles(8, 6, 768, 768)), roughness: 0.2, metalness: 0, k: [1 / 1.2, 1 / 1.2] }), // 15 by 20 cm, upright
  small: () => ({ ...once('small', () => tiles(12, 12, 512, 512, { gap: 4, vary: 30 })), roughness: 0.22, k: [1 / 0.9, 1 / 0.9] }),
  brickwork: () => ({ map: once('brickwork', () => tiling(canvasTex(1024, 1024, (c) => { const q = noise(77), G = 8; c.fillStyle = '#d8d2c6'; c.fillRect(0, 0, 1024, 1024); for (let j = 0; j < 16; j++) for (let i = 0; i < 6; i++) { const w = 1024 / 6, x = i * w + (j % 2 ? w / 2 : 0), y = j * 64, v = 0.72 + q() * 0.5, d = q() < 0.12 ? 0.68 : 1; c.fillStyle = `rgb(${Math.min(255, 178 * v * d)},${92 * v * d},${66 * v * d})`; for (const X of [x, x - 1024]) c.fillRect(X + G / 2, y + G / 2, w - G, 64 - G); } for (let k = 0; k < 9000; k++) { c.fillStyle = q() < 0.5 ? 'rgba(30,14,8,.14)' : 'rgba(255,225,200,.1)'; c.fillRect(q() * 1024, q() * 1024, 2 + q() * 5, 2 + q() * 2); } }))), roughness: 0.92, k: [1 / 1.36, 1 / 1.2] }), // red brick, already coloured: lay it with white or a light tint
  /** Glazed tile in an eight-pointed star pattern, already coloured. 60 cm to a star. */
  stars: () => ({ map: once('stars', () => tiling(canvasTex(512, 512, (c) => { c.fillStyle = '#f1ead9'; c.fillRect(0, 0, 512, 512); const star = (x, y, r, f, k = 0.765) => { c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, q = i % 2 ? r * k : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = f; c.fill(); c.lineWidth = 5; c.strokeStyle = '#f7f2e4'; c.stroke(); }; for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) { const x = i * 256, y = j * 256; star(x, y, 132, '#1f6f86'); star(x, y, 84, '#f3ecd8'); star(x, y, 66, '#174a72'); star(x, y, 30, '#d2a544'); } for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = 128 + i * 256, y = 128 + j * 256; star(x, y, 62, '#2f8f86'); star(x, y, 34, '#f3ecd8'); star(x, y, 20, '#a8482f'); } }))), roughness: 0.22, k: [1 / 1.2, 1 / 1.2] }),
  /** Prayer carpet: a row of arches, each a place for one person, 60 cm by 1.2 m, already coloured. The arches point to z-. */
  rows: () => ({ map: once('rows', () => tiling(canvasTex(512, 512, (c) => { const r = noise(41); c.fillStyle = '#7c1f28'; c.fillRect(0, 0, 512, 512); for (const x of [0, 256]) { c.fillStyle = '#8f2a30'; c.fillRect(x + 16, 40, 224, 440); c.strokeStyle = '#d9b46a'; c.lineWidth = 5; const arch = (k) => { c.beginPath(); c.moveTo(x + 24 + k, 470); c.lineTo(x + 24 + k, 210 + k * 0.3); c.bezierCurveTo(x + 24 + k, 130 + k, x + 90, 120 + k, x + 128, 58 + k * 1.4); c.bezierCurveTo(x + 166, 120 + k, x + 232 - k, 130 + k, x + 232 - k, 210 + k * 0.3); c.lineTo(x + 232 - k, 470); }; arch(0); c.stroke(); arch(16); c.fillStyle = '#6a1822'; c.fill(); c.lineWidth = 2; c.stroke(); c.fillStyle = '#d9b46a'; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.beginPath(); c.ellipse(x + 128 + Math.cos(a) * 15, 250 + Math.sin(a) * 15, 11, 4.5, a, 0, 7); c.fill(); } } c.fillStyle = '#d9b46a'; c.fillRect(0, 488, 512, 6); c.fillRect(0, 14, 512, 6); for (let i = 0; i < 22000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,220,190,.05)' : 'rgba(20,0,0,.08)'; c.fillRect(r() * 512, r() * 512, 2, 3); } }))), roughness: 0.97, k: [1 / 1.2, -1 / 1.2] }),
  terrazzo: () => ({ map: file('toronto/terrazzo_color'), roughness: 0.2, k: [1 / 0.9, 1 / 0.9] }),
  polished: () => STUFF.terrazzo(), // the same, as a floor that shows a faint reflection
  ceiling: () => ({ map: once('ceil', () => speck(256, 256, '#f4f2ec', 900, (c, r) => { c.fillStyle = `rgba(90,86,76,${0.1 + r() * 0.25})`; c.fillRect(r() * 256, r() * 256, 2, 2); c.fillStyle = '#b9b5aa'; c.fillRect(0, 0, 256, 3); c.fillRect(0, 0, 3, 256); })), roughness: 0.95, k: [1 / 0.6, 1 / 0.6] }),
  stone: () => ({ map: file('toronto/limestone_color'), normalMap: file('toronto/limestone_normal', false), roughness: 0.85, k: [0.5, 0.5] }),
  slab: () => STUFF.marble(), // the same, where nothing is reflected
  marble: () => ({ map: file('toronto/marble_color'), normalMap: file('toronto/marble_normal', false), roughness: 0.16, k: [1 / 3.6, 1 / 3.6] }),
  ashlar: () => ({ map: file('toronto/ashlar_color'), normalMap: file('toronto/ashlar_normal', false), roughness: 0.85, k: [1 / 4.8, 1 / 4.8] }),
  concrete: () => ({ map: file('places/concrete_color'), normalMap: file('places/concrete_normal', false), roughness: 0.93, k: [0.35, 0.35] }),
  ballast: () => ({ map: file('places/gravel_color'), normalMap: file('places/gravel_normal', false), roughness: 1, k: [0.7, 0.7] }),
  boards: () => ({ map: file('places/boards_color'), normalMap: file('places/boards_normal', false), roughness: 0.42, k: [0.55, 0.55] }),
  oak: () => ({ map: once('oak', () => speck(256, 512, '#d9d2c8', 420, (c, r) => { const v = 120 + r() * 100; c.fillStyle = `rgba(${v},${v * 0.9},${v * 0.78},0.22)`; const x = r() * 256, y = r() * 512; c.fillRect(x, y - 60, 1 + r() * 2, 60 + r() * 160); c.fillRect(x, y - 572, 1 + r() * 2, 60 + r() * 160); })), roughness: 0.45, k: [1.4, 0.7] }),
  slats: () => ({ map: once('slats', () => tiling(canvasTex(16, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 16, 128); c.fillStyle = '#17140f'; c.fillRect(0, 100, 16, 28); c.fillStyle = '#8d857a'; c.fillRect(0, 94, 16, 6); c.fillStyle = '#c9c1b4'; c.fillRect(0, 0, 16, 5); }))), normalMap: once('slatsN', () => relief(16, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 16, 128); c.fillStyle = '#000'; c.fillRect(0, 98, 16, 28); }, 1.4)), roughness: 0.5, k: [1, 1 / 0.13] }),
  steel: () => ({ map: once('brushed', () => speck(256, 256, '#e9e9e9', 2600, (c, r) => { const v = 205 + r() * 50; c.fillStyle = `rgba(${v},${v},${v},0.4)`; const x = r() * 256, y = r() * 256; c.fillRect(x, y, 90, 1); c.fillRect(x - 256, y, 90, 1); })), roughness: 0.36, metalness: 0.82, k: [1, 1.6] }),
  ribbed: () => ({ normalMap: once('ribs', () => relief(16, 128, (c) => { const g = c.createLinearGradient(0, 0, 0, 128); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? '#fff' : '#222'); c.fillStyle = g; c.fillRect(0, 0, 16, 128); }, 6)), roughness: 0.36, metalness: 0.82, k: [1, 4] }),
  tactile: () => ({ map: once('domeC', () => speck(256, 256, '#fff', 260, (c, r) => { c.fillStyle = `rgba(70,60,30,${r() * 0.12})`; c.beginPath(); c.arc(r() * 256, r() * 256, 2 + r() * 12, 0, 7); c.fill(); })), normalMap: once('domeN', () => relief(256, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const x = 12.8 + i * 25.6, y = 12.8 + j * 25.6, g = c.createRadialGradient(x, y, 3, x, y, 9); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#ccc'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(x - 10, y - 10, 20, 20); } }, 2.4)), roughness: 0.7, k: [1 / 0.6, 1 / 0.6] }),
  plain: () => ({ roughness: 0.72 }), gloss: () => ({ roughness: 0.28 }), bronze: () => ({ roughness: 0.38, metalness: 0.78 }), needle: () => ({ roughness: 0.62, side: THREE.DoubleSide }), cloth: () => ({ roughness: 0.95, side: THREE.DoubleSide }), rubber: () => ({ roughness: 0.6 }),
  glass: () => ({ roughness: 0.04, metalness: 0.3, transparent: true, opacity: 0.27, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }),
  ink: () => ({ roughness: 0.1, metalness: 0.6 }),
};
const BARE = /^(glow|lit|room)$/; // not touched by the worked-out light

/* ---------- geometry ---------- */
/** A box with its edges taken off (44 triangles), so that they catch the light. */
export function chamfer(w, h, d, r = 0.02) {
  const X = w / 2, Y = h / 2, Z = d / 2; r = Math.min(r, X * 0.6, Y * 0.6, Z * 0.6); const p = [], q = [], A = [X, Y, Z];
  const face = (...v) => { const a = new V3(...v[0]), e = new V3(...v[1]).sub(a).cross(new V3(...v[2]).sub(a)), c = v.reduce((s, x) => s.add(new V3(...x)), new V3()); if (e.dot(c) < 0) v.reverse(); e.multiplyScalar(e.dot(c) < 0 ? -1 : 1).normalize(); for (let i = 1; i < v.length - 1; i++) for (const k of [0, i, i + 1]) { p.push(...v[k]); q.push(e.x, e.y, e.z); } };
  const pt = (ax, s, o) => { const v = [0, 0, 0]; v[ax] = s[ax] * A[ax]; for (const k of [0, 1, 2]) if (k !== ax) v[k] = s[k] * (A[k] - r); return o ? v : v; };
  for (const ax of [0, 1, 2]) { const [u, v] = [0, 1, 2].filter((k) => k !== ax); for (const s of [-1, 1]) { const c = (a, b) => { const g = [0, 0, 0]; g[ax] = s; g[u] = a; g[v] = b; return pt(ax, g); }; face(c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const g = (t) => { const s = [0, 0, 0]; s[ax] = t; s[u] = a; s[v] = b; return s; }; face(pt(u, g(-1)), pt(u, g(1)), pt(v, g(1)), pt(v, g(-1))); } }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) face(pt(0, [a, b, c]), pt(1, [a, b, c]), pt(2, [a, b, c]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); return g;
}
/** A moulding: an outline of [out, up] points run along x for length L; it sticks out towards +z. */
export function moulding(pts, L, n = 1) {
  const p = [], q = []; for (let i = 0; i < pts.length - 1; i++) { const [a, y0] = pts[i], [b, y1] = pts[i + 1], l = Math.hypot(b - a, y1 - y0) || 1, N = [0, -(b - a) / l, (y1 - y0) / l]; for (let k = 0; k < n; k++) { const x0 = -L / 2 + (L * k) / n, x1 = x0 + L / n; for (const [x, z, y] of [[x0, a, y0], [x1, a, y0], [x1, b, y1], [x0, a, y0], [x1, b, y1], [x0, b, y1]]) { p.push(x, y, z); q.push(...N); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); return g;
}

/** A surface from flat quads, f(u, v) giving [x, y, z] for u and v from 0 to 1, or a list of quads. Every face is turned towards the point `to(x, y, z)`. */
export function quads(list, to) {
  const p = [], q = [], A = new V3(), B = new V3(), C = new V3(), D = new V3(), N = new V3(), T = new V3();
  for (const [a, b, c, d] of list) { A.set(...a); B.set(...b); C.set(...c); D.set(...d); N.copy(C).sub(A).cross(T.copy(D).sub(B)).normalize(); T.set(...to(...a)).sub(A); const flip = N.dot(T) < 0; if (flip) N.negate(); for (const v of flip ? [A, C, B, A, D, C] : [A, B, C, A, C, D]) { p.push(v.x, v.y, v.z); q.push(N.x, N.y, N.z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); return g;
}
export const sheet = (f, nu, nv, to) => quads(line(nu * nv, (n) => { const i = n % nu, j = Math.floor(n / nu); return [f(i / nu, j / nv), f((i + 1) / nu, j / nv), f((i + 1) / nu, (j + 1) / nv), f(i / nu, (j + 1) / nv)]; }), to);

/** Scanned stone for halls: new Shell(b, { ...o, real: HALL }), after loadSurfaces(HALL_SURFACES). */
export const HALL = { ashlar: ['blocks'], stone: ['limestone'], marble: ['floor', { more: { roughness: 0.4 } }], slab: ['floor', { more: { roughness: 0.55 } }], boards: ['boards', { more: { roughness: 0.75 } }], plaster: ['plaster', { paint: 0.4, dirt: 0.05 }], oak: ['veneer', { paint: 0.75, more: { roughness: 0.8 } }], brickwork: ['brick', { tint: '#ffffff' }] }, HALL_SURFACES = ['blocks', 'limestone', 'floor', 'boards', 'plaster', 'veneer', 'scuffs'];
/** What a hall fetches: pictures it still uses as they were, and more surfaces. */
export const hallNeeds = (kit = [], surfaces = [], more = () => []) => Object.assign([...kit], { flatMap: (f) => [...kit].flatMap(f).concat(loadSurfaces([...HALL_SURFACES, ...surfaces]), more()) });
export class Shell {
  constructor(b, o) { this.b = b; this.real = o?.real ?? null; this.g = grade(b, o); this.parts = new Map(); this.shelf = null; this.lamps = []; }
  /** Any shape, in the builder's present frame. o: rx ry rz, s (scale), uv: 'keep' | 'own' (metres in its own frame) | metres in the room, k, rot, lit: extra brightness, cast */
  put(mat, g, color = '#ffffff', x = 0, y = 0, z = 0, o = {}) {
    if (g.index) g = g.toNonIndexed(); const shade = g.attributes.shade; /* how light each point is, for things that aren't one flat colour */ for (const n of Object.keys(g.attributes)) if (!/^(position|normal|uv)$/.test(n)) g.deleteAttribute(n);
    const k = o.k ?? STUFF[mat]?.().k, own = o.uv === 'own', M = new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), Array.isArray(o.s) ? new V3(...o.s) : new V3(o.s ?? 1, o.s ?? 1, o.s ?? 1)); M.premultiply(this.b.m);
    if (own && k) metric(g, k, o.rot); g.applyMatrix4(M); if (!own && k && o.uv !== 'keep') metric(g, k, o.rot);
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3), v = (o.lit ?? 1) * (o.vary ? 1 + (this.b.rnd() - 0.5) * o.vary : 1); for (let i = 0; i < n; i++) { const q = shade ? v * shade.getX(i) : v; a[i * 3] = c.r * q; a[i * 3 + 1] = c.g * q; a[i * 3 + 2] = c.b * q; } g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const key = mat + (o.cast ? '|c' : o.mirror ? '|m' : ''); if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key).push(g); return this;
  }
  /** A box standing on y. r: how much is taken off its edges. */
  box(mat, w, h, d, color, x = 0, y = 0, z = 0, o = {}) { if (o.solid) this.b.solid(w, d, x, z, o.ry); return this.put(mat, o.r && !this.g.low ? chamfer(w, h, d, o.r) : mat === 'glass' ? pane(w, h, d) : new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, o); }
  /** A wall facing +z with its foot on y, cut into squares small enough to hold the light. */
  wall(mat, w, h, color, x, y, z, o = {}) { const s = (o.cell ?? 1) * (this.g.low ? 1.8 : 1); return this.put(mat, new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / s)), Math.max(1, Math.round(h / s))), color, x, y + h / 2, z, o); }
  floor(mat, w, d, color, x, z, y = 0, o = {}) { const s = (o.cell ?? 0.8) * (this.g.low ? 1.8 : 1); return this.put(mat, new THREE.PlaneGeometry(w, d, Math.max(1, Math.round(w / s)), Math.max(1, Math.round(d / s))).rotateX(o.down ? PI / 2 : -PI / 2), color, x, y, z, o); }
  cyl(mat, r, h, color, x = 0, y = 0, z = 0, o = {}) { if (o.solid) this.b.solid(r * 1.8, r * 1.8, x, z); return this.put(mat, new THREE.CylinderGeometry(o.top ?? r, r, h, o.n ?? 16, o.rows ?? 1, !!o.open), color, x, y + h / 2, z, o); }
  bar(mat, a, c, r, color, o = {}) { const A = new V3(...a), B = new V3(...c), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), o.n ?? 8, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize())); return this.put(mat, g, color, ...A.add(B).multiplyScalar(0.5).toArray(), o); }
  glow(w, h, d, color, x, y, z, k = 1.6, o = {}) { return this.put('glow', new THREE.BoxGeometry(w, h, d), color, x, y, z, { lit: k, ...o }); }
  /** A window with a photographed room behind it; see rooms.js for o. */
  room(w, h, x, y, z, room, o = {}) { if (!roomsReady()) return false; const g = roomPane(w, h, room).applyMatrix4(new THREE.Matrix4().makeRotationY(o.ry ?? 0).setPosition(x, y, z)).applyMatrix4(this.b.m), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); if (!this.parts.has('room')) this.parts.set('room', []); this.parts.get('room').push(g); return true; }
  /** A soft dark patch where something meets the floor. */
  shade(w, d, x, z, y = 0, k = 0.5, ry = 0) { if (!this.g.low) this.put('soft', new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), new THREE.Color(k, k, k), x, y + 0.004, z, { ry, uv: 'keep' }); return this; }
  /** Something drawn on the shared picture of signs. draw(c, w, h) works in pixels. glow: lit from behind. */
  sign(w, h, draw, x, y, z, o = {}) {
    const L = (this.shelf ??= newShelf(this.g.low ? 1024 : 2048)), key = o.key, u = (key && L.done.get(key)) || L.place(w, h, o.res ?? 220, draw); if (key) L.done.set(key, u);
    const g = o.curve ? new THREE.CylinderGeometry(o.curve, o.curve, h, 8, 1, true, -w / o.curve / 2, w / o.curve) : new THREE.PlaneGeometry(w, h), t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, u[0] + t.getX(i) * u[2], u[1] + t.getY(i) * u[3]);
    return this.put(o.as ?? (o.glow ? 'lit' : 'bill'), g, '#ffffff', x, y, z, { uv: 'keep', lit: o.glow || o.lit || 1, ry: o.ry, rx: o.rx, rz: o.rz });
  }
  /** Paint or stains straight on a surface: letters on tile, marks on a floor. Nothing is drawn behind them. */
  mark(w, h, draw, x, y, z, o = {}) { const L = (this.paint ??= newShelf(1024)), keep = this.shelf; this.shelf = L; this.sign(w, h, draw, x, y, z, { res: 200, ...o, as: 'mark' }); this.shelf = keep; return this; }
  /** Where a picture is on the shared sheet, for shapes that aren't flat. */
  art(key, w, h, res, draw) { const L = (this.shelf ??= newShelf(this.g.low ? 1024 : 2048)); if (!L.done.has(key)) L.done.set(key, L.place(w, h, res, draw)); return L.done.get(key); }
  text(t, w, h, x, y, z, o = {}) { return this.sign(w, h, (c, W, H) => words(c, t, W, H, o), x, y, z, { key: `${t}|${w}|${h}|${o.bg}|${o.fg}`, ...o }); }
  /** A lamp for the worked-out light: a point, or a strip from a to c. down: it only shines downwards. */
  lamp(a, c, color, power, o = {}) { const n = c ? Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) / (o.step ?? 2))) : 1, q = new THREE.Color(color), at = new V3(); for (let i = 0; i < n; i++) { const t = c ? (i + 0.5) / n : 0; at.set(...a); if (c) at.lerp(new V3(...c), t); at.applyMatrix4(this.b.m); this.lamps.push({ x: at.x, y: at.y, z: at.z, r: q.r * power / n, g: q.g * power / n, b: q.b * power / n, reach: (o.reach ?? 14) ** 2, soft: o.soft ?? 1.2, down: !!o.down }); } return this; }
  /** Merge everything, with the light worked in. ambient(x, y, z) says how much light there is anyway. calm: how much of the lamps' colour to take out, 0 to 1. */
  finish({ ambient = () => 0.5, max = 2.1, mirror = null, calm = 0 } = {}) {
    mirror = null; // polished floors mirror by themselves now: see mirror() in light.js
    const out = new THREE.Group(), L = this.lamps, cell = 4, grid = new Map(); // lamps by the strip of the hall they reach
    for (const l of L) { const r = Math.sqrt(l.reach); for (let i = Math.floor((l.x - r) / cell); i <= Math.floor((l.x + r) / cell); i++) { if (!grid.has(i)) grid.set(i, []); grid.get(i).push(l); } }
    const mats = new Map();
    for (const [key, list] of this.parts) {
      const [name, flag] = key.split('|'), g = mergeGeometries(list); list.forEach((x) => x.dispose()); if (!BARE.test(name) && name !== 'soft') { const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array;
        for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; let r, gg, bb; r = gg = bb = ambient(x, y, z, N[i], N[i + 1], N[i + 2]); for (const l of grid.get(Math.floor(x / cell)) ?? []) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.reach) continue; const d = Math.sqrt(d2) || 0.01, dot = (dx * N[i] + dy * N[i + 1] + dz * N[i + 2]) / d, k = Math.max(0, 0.18 + 0.82 * dot) * (l.down ? Math.max(0.1, dy / d) : 1) * (1 - d2 / l.reach) / (d2 + l.soft); r += l.r * k; gg += l.g * k; bb += l.b * k; } if (calm) { const m = r * 0.34 + gg * 0.5 + bb * 0.16; r += (m - r) * calm; gg += (m - gg) * calm; bb += (m - bb) * calm; } C[i] *= Math.min(max, r); C[i + 1] *= Math.min(max, gg); C[i + 2] *= Math.min(max, bb); } }
      if (!mats.has(name)) mats.set(name, this.material(name, mirror)); const o = new THREE.Mesh(g, mats.get(name)); o.castShadow = flag === 'c'; o.receiveShadow = !/^(glow|bill|lit|soft)$/.test(name); if (name === 'soft') o.renderOrder = 1; if (name === 'mark') o.renderOrder = 2; if (name === 'glass') o.renderOrder = 3; out.add(o);
      if (mirror?.on && (flag === 'm' || mirror.of?.test(name))) { const m = new THREE.Mesh(g, mats.get(name)); m.scale.y = -1; m.position.y = -0.002; m.renderOrder = -2; out.add(m); }
      if (mirror?.on && mirror.floor === name) o.renderOrder = -1;
    }
    this.b.extras.add(out); return out;
  }
  material(name, mirror) {
    const low = this.g.low;
    if (name === 'room') return roomGlass({ glow: this.roomGlow ?? 0.9 });
    if (name === 'glow') return new THREE.MeshBasicMaterial({ vertexColors: true });
    if (name === 'soft') { const m = new THREE.MeshBasicMaterial({ color: '#000', alphaMap: once('soft', () => canvasTex(64, 64, (c) => { const im = c.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const f = (v) => { const t = Math.min(1, (1 - Math.abs(v / 31.5 - 1)) * 2.2); return t * t * (3 - 2 * t); }, v = 255 * f(x) * f(y), i = (y * 64 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, false)), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); return m; }
    if (name === 'mark') { const t = this.paint.finish(), m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.4, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); m.addEventListener('dispose', () => t.dispose()); return m; }
    if (/^(bill|lit|banner)$/.test(name)) { const t = this.shelf.finish(), m = name === 'banner' ? new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }) : name === 'lit' ? new THREE.MeshBasicMaterial({ map: t, vertexColors: true }) : new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.45 }); m.addEventListener('dispose', () => t.dispose()); return m; }
    const R = this.real?.[name], see = (m) => { if (mirror?.on && mirror.floor === name) { m.transparent = true; m.opacity = mirror.opacity ?? 0.88; } return m; }; if (R && has(R[0])) return see(surface(R[0], { per: this.own?.[name]?.k?.[0] ?? STUFF[name]().k[0], ...R[1] })); if (this.real && !low && /^(bronze|gloss|steel)$/.test(name) && !STUFF[name]().map) return worn(new THREE.MeshStandardMaterial({ vertexColors: true, ...STUFF[name]() }), /bronze|steel/.test(name) ? 0.3 : 0.1);
    const { k, ...s } = STUFF[name](); if (low) delete s.normalMap; const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...s }); if (mirror?.on && mirror.floor === name) { m.transparent = true; m.opacity = mirror.opacity ?? 0.88; } return m;
  }
}
/** Texture coordinates in metres, chosen by the way each triangle faces. */
function metric(g, k, rot) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, uv = new Float32Array((p.length / 3) * 2), [a, b] = k;
  for (let i = 0; i < p.length; i += 9) { const X = Math.abs(n[i] + n[i + 3] + n[i + 6]), Y = Math.abs(n[i + 1] + n[i + 4] + n[i + 7]), Z = Math.abs(n[i + 2] + n[i + 5] + n[i + 8]), ax = Y > X && Y > Z ? 1 : X > Z ? 0 : 2; for (let j = 0; j < 9; j += 3) { const u = ax === 0 ? p[i + j + 2] : p[i + j], v = ax === 1 ? p[i + j + 2] : p[i + j + 1], q = ((i + j) / 3) * 2; uv[q] = (rot ? v : u) * a; uv[q + 1] = (rot ? u : v) * b; } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/* ---------- signs: everything flat with a picture on it shares one texture ---------- */
function newShelf(N) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'); let top = 2, t = null; const rows = [], scale = N / 2048;
  return { done: new Map(), place(w, h, res, draw) {
    let W = Math.max(8, Math.round(w * res * scale)), H = Math.max(8, Math.round(h * res * scale)); const f = Math.min(1, (N - 4) / W); W = Math.round(W * f); H = Math.round(H * f); let q = rows.filter((r) => r.h >= H && r.h < H * 1.6 + 8 && r.x + W + 2 <= N).sort((a, b) => a.h - b.h)[0]; if (!q) { if (top + H > N) q = rows.filter((r) => r.h >= H && r.x + W + 2 <= N).sort((a, b) => a.h - b.h)[0]; if (!q) { if (top + H > N) { console.warn('Sign picture is full'); return [0, 0, 0.001, 0.001]; } q = { y: top, h: H, x: 2 }; rows.push(q); top += H + 4; } } const x = q.x, y = q.y; q.x += W + 4;
    c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, W, H); c.clip(); draw(c, W, H); c.restore(); const u = [(x + 0.5) / N, 1 - (y + H - 0.5) / N, (W - 1) / N, (H - 1) / N]; return u;
  }, finish() { if (!t) { t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } return t; }, used: () => top / N };
}
export const words = (c, t, w, h, { bg = '#1d1f20', fg = '#ffffff', font = 600, size = 0.62, pad = 0.9, left = false, family = 'Archivo, "Helvetica Neue", Arial, sans-serif' } = {}) => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } const L = String(t).split('\n'); let z = (h * size) / L.length; const set = () => (c.font = `${font} ${z}px ${family}`); set(); const m = Math.max(...L.map((x) => c.measureText(x).width)); if (m > w * pad) { z *= (w * pad) / m; set(); } c.fillStyle = fg; c.textAlign = left ? 'left' : 'center'; c.textBaseline = 'middle'; L.forEach((x, i) => c.fillText(x, left ? w * (1 - pad) / 2 : w / 2, h / 2 + (i - (L.length - 1) / 2) * z * 1.2 + z * 0.06)); };

/* Station lettering: plain geometric capitals made of circles and straight strokes, one even thickness. Drawn here, so it looks the same on every computer. [width, path] on a square 100 high. */
const ABC = {
  A: [84, 'M4 100L42 4L80 100M18 68H66'], B: [62, 'M8 0V100M8 6H34A21 21 0 0 1 34 48H8M34 48A23 23 0 0 1 34 94H8'], C: [90, 'M85 24A44 44 0 1 0 85 76'], D: [80, 'M8 6V94M8 6H30A44 44 0 0 1 30 94H8'], E: [54, 'M52 6H8V94H52M8 49H46'], F: [52, 'M52 6H8V100M8 49H46'], G: [96, 'M86 24A44 44 0 1 0 92 54H56'], H: [76, 'M8 0V100M68 0V100M8 49H68'], I: [16, 'M8 0V100'], J: [48, 'M40 0V72A20 20 0 0 1 2 80'], K: [70, 'M8 0V100M66 2L10 58M28 42L68 98'], L: [50, 'M8 0V94H50'], M: [96, 'M8 100V8L48 76L88 8V100'], N: [80, 'M8 100V8L72 92V0'], O: [96, 'M48 6A44 44 0 1 0 48 94A44 44 0 1 0 48 6'], P: [60, 'M8 100V6H32A24 24 0 0 1 32 54H8'], Q: [96, 'M48 6A44 44 0 1 0 48 94A44 44 0 1 0 48 6M60 66L92 100'], R: [64, 'M8 100V6H32A24 24 0 0 1 32 54H8M32 54L60 100'], S: [58, 'M52 18A22 22 0 1 0 30 49A22.5 22.5 0 1 1 5 78'], T: [64, 'M0 6H64M32 6V100'], U: [74, 'M8 0V64A29 29 0 0 0 66 64V0'], V: [80, 'M4 0L40 94L76 0'], W: [116, 'M4 0L32 94L58 10L84 94L112 0'], X: [74, 'M6 0L68 100M68 0L6 100'], Y: [74, 'M4 0L37 52L70 0M37 52V100'], Z: [66, 'M4 6H60L6 94H62'], ' ': [38, ''], '-': [40, 'M4 52H36'],
};
export function station(c, t, x, y, h, color, o = {}) {
  const s = h / 100, gap = (o.gap ?? 20), chars = [...t.toUpperCase()], w = chars.reduce((a, k) => a + (ABC[k]?.[0] ?? 40) + gap, -gap) * s; c.save(); c.translate(o.left ? x : x - w / 2, y - h / 2); c.scale(s, s); c.strokeStyle = color; c.lineWidth = o.thick ?? 13; c.lineJoin = 'miter'; c.miterLimit = 3; let at = 0;
  for (const k of chars) { const [W, d] = ABC[k] ?? [40, '']; if (d) { c.save(); c.translate(at, 0); c.stroke(new Path2D(d)); c.restore(); } at += W + gap; } c.restore(); return w;
}
export const stationWidth = (t, h, gap = 20) => ([...t.toUpperCase()].reduce((a, k) => a + (ABC[k]?.[0] ?? 40) + gap, -gap) * h) / 100;

/* ---------- furniture. s: the Shell, b: the builder ---------- */
const pick = (b, a) => a[Math.floor(b.rnd() * a.length)];
export const F = {
  /** A wheeled suitcase standing up. */
  case(s, b, color, h = 0.6, o = {}) { const w = h * 0.62, d = h * 0.36; s.box('gloss', w, h, d, color, 0, 0.05, 0, { r: 0.05, cast: true }); for (const y of [0.22, 0.5, 0.78]) s.box('gloss', w * 1.01, 0.012, d * 1.01, color, 0, 0.05 + h * y, 0, { lit: 0.6 }); for (const x of [-1, 1]) { for (const z of [-1, 1]) s.box('rubber', 0.03, 0.05, 0.05, '#17181a', x * w * 0.38, 0, z * d * 0.35); if (!o.shut) s.bar('steel', [x * w * 0.25, 0.05 + h, -d * 0.35], [x * w * 0.25, 0.36 + h, -d * 0.35], 0.008, '#b9bcbe', { n: 5 }); } if (!o.shut) s.box('rubber', w * 0.6, 0.03, 0.03, '#1c1d1f', 0, 0.35 + h, -d * 0.35); s.shade(w * 1.7, d * 2.2, 0, 0, 0, 0.5); },
  /** A trunk or box with straps. */
  trunk(s, b, w, h, d, color, x, y, z, ry = 0) { s.box('gloss', w, h, d, color, x, y, z, { ry, r: 0.03, cast: true, vary: 0.2 }); b.at(x, z, ry, () => { for (const k of [-0.28, 0.28]) s.box('plain', 0.045, h + 0.012, d + 0.012, '#3a2a1c', k * w, y - 0.004, 0); s.box('bronze', 0.08, 0.06, 0.02, '#c9a55a', 0, y + h * 0.55, d / 2 + 0.006); }); },
  bin(s, b, color = '#3b4246', o = {}) { s.box('steel', 0.5, 0.95, 0.5, '#9fa4a6', 0, 0, 0, { r: 0.03, solid: true, cast: true }); s.box('gloss', 0.52, 0.16, 0.52, color, 0, 0.95, 0, { r: 0.03, cast: true }); s.box('ink', 0.3, 0.13, 0.02, '#0b0c0d', 0, 0.74, 0.25); s.text(o.label ?? 'LITTER', 0.32, 0.08, 0, 1.03, 0.263, { bg: color, fg: '#fff', res: 160 }); s.shade(0.95, 0.95, 0, 0, 0, 0.6); },
  extinguisher(s, b, y = 0.9) { s.box('steel', 0.34, 0.66, 0.16, '#c5c9cb', 0, y, 0.08, { r: 0.015 }); s.box('ink', 0.26, 0.56, 0.01, '#241313', 0, y + 0.05, 0.162); s.cyl('gloss', 0.065, 0.36, '#c4261d', 0, y + 0.08, 0.12, { n: 12 }); s.text('FIRE', 0.26, 0.09, 0, y + 0.74, 0.02, { bg: '#c4261d', res: 160 }); },
  /** A poster in a steel frame. art(c, w, h) draws it. */
  poster(s, w, h, art, x, y, z, o = {}) { const e = 0.05; s.box('steel', w + e * 2, e, 0.04, '#aeb2b4', x, y - e, z + 0.02, o); s.box('steel', w + e * 2, e, 0.04, '#aeb2b4', x, y + h, z + 0.02, o); for (const k of [-1, 1]) s.box('steel', e, h, 0.04, '#aeb2b4', x + k * (w + e) / 2, y, z + 0.02, o); s.sign(w, h, art, x, y + h / 2, z + 0.015, { res: o.res ?? 170, key: o.key, glow: o.glow }); },
  camera(s, x, y, z, ry = 0) { s.b.at(x, z, ry, () => { s.bar('plain', [0, y, 0], [0, y - 0.18, 0], 0.012, '#d6d6d2', { n: 6 }); s.box('plain', 0.09, 0.09, 0.24, '#e4e4e0', 0, y - 0.27, 0.04, { r: 0.01 }); s.box('ink', 0.06, 0.06, 0.01, '#050505', 0, y - 0.255, 0.165); }); },
  speaker(s, x, y, z) { s.put('plain', new THREE.CylinderGeometry(0.13, 0.07, 0.12, 14), '#dcdad2', x, y - 0.06, z); },
  litter(s, b, n, x, z, w, d, y = 0) { for (let i = 0; i < n; i++) { const X = x + (b.rnd() - 0.5) * w, Z = z + (b.rnd() - 0.5) * d, r = b.rnd(); if (r < 0.4) s.box('plain', 0.1 + b.rnd() * 0.12, 0.004, 0.08 + b.rnd() * 0.1, pick(b, ['#e6e2d6', '#cfd3d2', '#d8c9a4']), X, y + 0.002, Z, { ry: b.rnd() * 6 }); else if (r < 0.7) s.put('plain', new THREE.CylinderGeometry(0.036, 0.028, 0.1, 8).rotateX(PI / 2), pick(b, ['#efece2', '#c4362b', '#3f6f8c']), X, y + 0.034, Z, { ry: b.rnd() * 6 }); else s.put('gloss', new THREE.CylinderGeometry(0.031, 0.031, 0.12, 8).rotateX(PI / 2), pick(b, ['#b9bfc2', '#2f6b4a', '#c98a2b']), X, y + 0.031, Z, { ry: b.rnd() * 6 }); } },
  /** A folding table with a cloth, for a first aid post or a stall. */
  post(s, b) { s.box('cloth', 1.8, 0.74, 0.76, '#f0eee6', 0, 0, 0, { r: 0.02, solid: true, cast: true }); s.text('FIRST AID', 1.3, 0.26, 0, 0.42, 0.386, { bg: '#1f7a45' }); s.box('cloth', 0.44, 0.28, 0.26, '#a3231b', -0.5, 0.74, 0, { r: 0.04, cast: true }); s.box('plain', 0.3, 0.02, 0.21, '#e9e4d4', 0.1, 0.74, 0.08); s.cyl('plain', 0.03, 0.16, '#dfe7ea', 0.55, 0.74, 0.05, { n: 8 }); s.box('gloss', 0.24, 0.1, 0.16, '#2f6fa3', 0.72, 0.74, -0.12, { r: 0.01 }); s.shade(2.5, 1.5, 0, 0, 0, 0.6); s.bar('steel', [0.86, 0, -0.55], [0.86, 2.1, -0.55], 0.015, '#b9bcbe'); s.box('cloth', 0.6, 1.1, 0.01, '#1f7a45', 0.55, 1, -0.55); s.text('+', 0.5, 0.5, 0.55, 1.62, -0.54, { bg: '#1f7a45', size: 1.1 }); },
  aed(s, x, y, z, ry = 0) { s.b.at(x, z, ry, () => { s.box('gloss', 0.42, 0.5, 0.16, '#f2f2ee', 0, y, 0.08, { r: 0.015 }); s.box('ink', 0.34, 0.32, 0.012, '#12211a', 0, y + 0.05, 0.162); s.box('gloss', 0.26, 0.22, 0.02, '#d2541f', 0, y + 0.08, 0.166, { r: 0.01 }); s.text('AED', 0.4, 0.2, 0, y + 0.62, 0.05, { bg: '#0d7a43', glow: 1 }); }); },
};
export const choose = pick;
