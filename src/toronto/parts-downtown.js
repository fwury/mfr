// Shared by the downtown Toronto places: photographed materials, painted signs and windows, trees, street furniture, towers on the skyline.
// Everything still is merged by material (class Dress) and repeats are instanced, so a whole street draws in a few dozen calls.
import { picture } from '../textures.js';
import * as THREE from 'three';
import { loadSurfaces, surface, worn, has } from '../surfaces.js';
import { loadProps } from '../props.js';
import { loadPlants, plantsReady, plantTrees, plantBox } from '../plants.js';
import { loadRooms, roomsReady, roomPane, roomGlass } from '../rooms.js';
import { pane, parts as P } from '../kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { art, foliage, metres } from '../park.js';
import { LETTERS } from './signs.js';

const V3 = THREE.Vector3, PI = Math.PI, UP = new V3(0, 1, 0);

/* ---------- textures ---------- */
// name: how many times it repeats per metre, roughness when dry
const SCAN = { brick: [1 / 1.4, 0.92], stone: [1 / 3, 0.95], formed: [1 / 3, 0.88], slabs: [1 / 4.8, 0.86], walk: [1 / 4.8, 0.92], road: [1 / 6, 0.94], deck: [1, 0.8] };
const tex = new Map(), waiting = new Map();
function load(n) {
  if (!waiting.has(n)) waiting.set(n, Promise.all(['color', 'normal'].map((k) => picture(`toronto/${n}_${k}`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'color') t.colorSpace = THREE.SRGBColorSpace; tex.set(`${n}_${k}`, t); }))).catch((e) => { waiting.delete(n); throw e; }));
  return waiting.get(n);
}
/** What a place has to fetch: kit textures by name, and scans from assets/toronto/. loadGround() waits for whatever its list's flatMap returns, so ours go along with it. */
export const needs = (kit, scans, surfaces, barks, props) => Object.assign([...kit], { flatMap: (f) => [...kit].flatMap(f).concat(scans.map(load), surfaces ? [loadSurfaces(surfaces), ...(surfaces.includes('brick') ? [loadRooms()] : [])] : [], barks ? [loadPlants(barks)] : [], props ? [loadProps(props)] : []) });
/** What the street materials are made of in places that use the scanned surfaces: new Dress(b, v, { quality, real: STREET }). Their names are in surfaces.js. */
export const STREET = { brick: 'brick', paint: 'paintedbrick', road: 'asphalt', walk: 'sidewalk', formed: 'concrete', stone: 'limestone' }, STREET_SURFACES = ['brick', 'paintedbrick', 'asphalt', 'sidewalk', 'concrete', 'grunge'];

/** Stands in for a cell of drawn windows: give it to D.card() and a photographed room appears there. room: as for rooms.js. */
export const roomRect = (D, room, draw) => (D.real && roomsReady() ? Object.assign([0, 0, 1, 1], { room }) : draw());
/** What a street of shops fetches: scans it still draws the older way (slabs), more surfaces, more things. */
export const streetNeeds = (scans = [], surfaces = [], props = []) => needs([], scans, [...STREET_SURFACES, ...surfaces], ['willow'], ['aircon', 'table', 'chair', 'croissant', ...props]);

/* ---------- drawing on canvases ---------- */
export const dice = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
/** One big picture that many small ones are painted into, so that forty signs are one draw call. Kept between calls. */
class Atlas {
  constructor(size, scale) { this.n = size; this.k = scale; this.c = document.createElement('canvas'); this.c.width = this.c.height = size * scale; this.g = this.c.getContext('2d'); this.g.scale(scale, scale); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; this.cells = new Map(); this.rows = []; this.y = 0; }
  cell(key, w, h, draw, k = 1) { // k: drawn smaller than asked for, when the sheet is nearly full
    const had = this.cells.get(key); if (had) return had; const P = 4, w0 = w, h0 = h; w = Math.round(w * k); h = Math.round(h * k); const W = w + P * 2, H = h + P * 2;
    let r = this.rows.find((r) => r.h >= H && r.h < H * 1.5 && r.x + W <= this.n); if (!r) { if (this.y + H > this.n) { if (k > 0.3) return this.cell(key, w0, h0, draw, k * 0.8); console.warn('atlas full', key); return [0, 0, 0.01, 0.01]; } r = { y: this.y, h: H, x: 0 }; this.y += H; this.rows.push(r); }
    const g = this.g, x = r.x + P, y = r.y + P; r.x += W; for (const pad of [P, 0]) { g.save(); g.beginPath(); g.rect(x - pad, y - pad, w + pad * 2, h + pad * 2); g.clip(); g.translate(x - pad, y - pad); g.scale((w + pad * 2) / w0, (h + pad * 2) / h0); draw(g, w0, h0); g.restore(); } // painted twice: first a little larger, so edges don't bleed
    this.t.needsUpdate = true; const q = [x / this.n, 1 - (y + h) / this.n, (x + w) / this.n, 1 - y / this.n]; this.cells.set(key, q); return q;
  }
}
const atlases = new Map();
const atlas = (name, size, scale) => { const k = `${name}:${scale}`; if (!atlases.has(k)) atlases.set(k, new Atlas(size, scale)); return atlases.get(k); };
/** Wipe the shared sheets when a different place is built, so that visiting many of them never fills one up and leaves signs blank. */
let sheetsFor = null;
export function freshSheets(id) { if (id === sheetsFor) return; sheetsFor = id; for (const a of atlases.values()) { a.cells.clear(); a.rows = []; a.y = 0; a.g.clearRect(0, 0, a.n, a.n); a.t.needsUpdate = true; } }
const once = new Map(), canvas = (key, w, h, draw, repeat = true, color = true) => { if (once.has(key)) return once.get(key); const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; once.set(key, t); return t; };
export const FONTS = { ...LETTERS, sans: 'Archivo, "Helvetica Neue", Arial, sans-serif', heavy: '"Arial Black", Archivo, Impact, sans-serif', serif: 'Georgia, "Times New Roman", serif', type: '"Courier New", monospace', slab: 'Rockwell, "Roboto Slab", Georgia, serif', narrow: 'Impact, "Arial Narrow", Archivo, sans-serif' };
/** Text that shrinks to fit. */
export function fit(g, t, x, y, w, size, font = 'sans', o = {}) { g.font = `${o.style ?? ''} ${o.weight ?? 700} ${size}px ${FONTS[font]}`; if (o.space) g.letterSpacing = `${o.space * size}px`; const m = g.measureText(t).width; if (m > w) { size *= w / m; g.font = `${o.style ?? ''} ${o.weight ?? 700} ${size}px ${FONTS[font]}`; if (o.space) g.letterSpacing = `${o.space * size}px`; } g.textAlign = o.align ?? 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); g.letterSpacing = '0px'; return size; }
const grime = (g, w, h, k = 0.12, s = 5) => { const r = dice(s); for (let i = 0; i < (w * h) / 900; i++) { g.fillStyle = `rgba(${r() < 0.7 ? '20,16,10' : '255,250,240'},${r() * k})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 9); } };

/* ---------- materials ---------- */
const PLAIN = { matte: { roughness: 0.82 }, gloss: { roughness: 0.3, metalness: 0.05 }, metal: { roughness: 0.42, metalness: 0.75 }, cloth: { roughness: 0.95, side: THREE.DoubleSide }, dark: { roughness: 0.07, metalness: 0.6 }, glass: { roughness: 0.04, metalness: 0.3, transparent: true, opacity: 0.28, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false } };
const METRE = new Set(Object.keys(SCAN).concat('paint', 'deck'));
const windowsTex = (kind, lit) => canvas(`win:${kind}:${lit}`, 1024, 1024, (g, w, h) => { // 32 bays by 16 floors, so that no two buildings show the same ones
  const r = dice(kind.length * 91 + 7), [wall, pane, mx, my, two] = { grid: ['#9a9d9e', '#45525c', 0.3, 0.36, 1], band: ['#bcb7ac', '#36434d', 0.06, 0.46, 0], glass: ['#6d8290', '#6f8897', 0.06, 0.12, 0], black: ['#2a2d31', '#1a2127', 0.2, 0.24, 0], stone: ['#ab9f8f', '#3a444c', 0.46, 0.38, 1] }[kind], W = 32, H = 64;
  g.fillStyle = lit ? '#000' : wall; g.fillRect(0, 0, w, h); if (!lit) for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},.03)`; g.fillRect(r() * w, r() * h, 4 + r() * 60, 2 + r() * 60); }
  for (let y = 0; y < 16; y++) { const busy = r(); for (let x = 0; x < 32; x++) { const X = x * W + (W * mx) / 2, Y = y * H + H * my * 0.7, A = W * (1 - mx), B = H * (1 - my); if (lit) { if (r() < 0.06 + busy * busy * 0.42) { g.fillStyle = ['#ffd99a', '#ffe9c4', '#e6ecf2', '#ffc877'][Math.floor(r() * 4)]; g.globalAlpha = 0.25 + r() * 0.5; const up = r() < 0.4 ? B * r() * 0.6 : 0; g.fillRect(X, Y + up, A, B - up); g.globalAlpha = 1; } continue; }
    const q = g.createLinearGradient(0, Y, 0, Y + B); q.addColorStop(0, pane); q.addColorStop(1, kind === 'glass' ? '#8fa6b2' : '#5b6972'); g.fillStyle = q; g.fillRect(X, Y, A, B); g.fillStyle = `rgba(${r() < 0.5 ? '225,235,240' : '0,0,0'},${r() * 0.12})`; g.fillRect(X, Y, A, B); if (r() < 0.3) { g.fillStyle = 'rgba(228,222,206,.28)'; g.fillRect(X, Y, A, B * (0.15 + r() * 0.5)); } if (two) { g.fillStyle = wall; g.fillRect(X + A / 2 - 1, Y, 2, B); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X, Y, A, 3); g.fillRect(X, Y, 2, B); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(X - 2, Y + B, A + 4, 3); } }
    if (!lit) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, y * H, w, 1.5); } }
});
const softTex = () => canvas('soft', 64, 64, (g, n) => { const r = g.createLinearGradient(0, 0, 0, n); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(0.35, 'rgba(0,0,0,.26)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); }, false);
const blobTex = () => canvas('blob', 64, 64, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 2, n / 2, n / 2, n / 2); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(0.55, 'rgba(0,0,0,.36)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); }, false);

/** Collects what a place is built from. Uses the same frame as the Build it belongs to, so it works inside b.at(). */
export class Dress {
  constructor(b, v, { quality = 'high', real = null, wear = 1 } = {}) { // wear: how stained and scuffed painted things are
    this.wear = wear;
    const q = b.quality ?? quality; this.lod = { low: 0, medium: 1, high: 2, ultra: 3 }[q] ?? 2; Object.assign(this, { b, v, low: b.low || q === 'low', parts: new Map(), sets: new Map(), zone: '', night: v.time === 'night', dusk: v.time === 'evening', wet: v.weather === 'rain', real }); if (real) b.planted = true;
    const k = this.low ? 0.5 : 1; this.signs = atlas('signs', 2048, k); this.shops = atlas('shops', 2048, k); this.art = atlas('art', 2048, k); this.names = atlas('names', 2720, k);
  }
  /** Skip clutter on slower machines: 1 = medium and up, 2 = high and up. */
  at(l) { return this.lod >= l; }
  material(k) {
    const S = SCAN[k === 'paint' ? 'brick' : k], glow = this.night ? 1.25 : this.dusk ? 0.8 : 0;
    if (this.real?.[k] && has(this.real[k])) { const wall = /brick|paint/.test(k); return surface(this.real[k], { per: S[0], ...(wall && !this.low && { foot: 0.7 }), wet: this.wet && !wall }); }
    if (S) {
      const wet = this.wet && /slabs|walk|road|formed/.test(k), n = k === 'paint' ? 'brick' : k, m = new THREE.MeshStandardMaterial({ map: tex.get(`${n}_color`) ?? null, normalMap: this.low ? null : tex.get(`${n}_normal`) ?? null, roughness: wet ? (k === 'formed' ? 0.6 : 0.24) : S[1], vertexColors: true }); if (wet) m.color.setScalar(0.62); if (k === 'stone') m.normalScale.set(0.8, 0.8);
      if (k === 'brick') { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '{ vec3 t = texture2D(map, vMapUv).rgb; diffuseColor.rgb *= mix(vec3(dot(t, vec3(0.3, 0.6, 0.1))) * vec3(1.18, 1.0, 0.88), t, 0.66) * 1.06; }'); }; m.customProgramCacheKey = () => 'mellowBrick'; }
      if (k === 'paint') { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '{ vec3 t = texture2D(map, vMapUv).rgb; float l = dot(t, vec3(0.33)); diffuseColor.rgb *= clamp(0.62 + l * 2.6, 0.55, 1.08); }'); }; m.customProgramCacheKey = () => 'paintedBrick'; m.roughness = 0.7; }
      return m;
    }
    if (PLAIN[k]) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...PLAIN[k] }); return this.real && !this.low && /^(matte|gloss|metal)$/.test(k) ? worn(m, (k === 'matte' ? 0.45 : 0.3) * this.wear) : m; }
    if (k === 'room') return roomGlass({ glow: this.night ? 0.85 : this.dusk ? 0.7 : 0.42 });
    if (k === 'glow') return new THREE.MeshBasicMaterial({ vertexColors: true });
    if (k === 'signs') return new THREE.MeshStandardMaterial({ map: this.signs.t, vertexColors: true, roughness: 0.55, alphaTest: 0.5, side: THREE.DoubleSide, ...(glow && { emissive: '#ffffff', emissiveMap: this.signs.t, emissiveIntensity: glow * 0.32 }) });
    if (k === 'names') return new THREE.MeshStandardMaterial({ map: this.names.t, vertexColors: true, roughness: 0.5, alphaTest: 0.4, ...(glow && { emissive: '#ffffff', emissiveMap: this.names.t, emissiveIntensity: glow * 0.3 }) });
    if (k === 'nameslit') return new THREE.MeshStandardMaterial({ map: this.names.t, vertexColors: true, roughness: 0.3, alphaTest: 0.4, emissive: '#ffffff', emissiveMap: this.names.t, emissiveIntensity: glow ? glow * 0.95 : 0.16 });
    if (k === 'neon') return new THREE.MeshBasicMaterial({ map: this.names.t, vertexColors: true, alphaTest: 0.35 });
    if (k === 'shops') return new THREE.MeshStandardMaterial({ map: this.shops.t, vertexColors: true, roughness: 0.09, metalness: 0.12, ...(glow ? { emissive: '#ffffff', emissiveMap: this.shops.t, emissiveIntensity: glow * 1.1 } : { emissive: '#ffffff', emissiveMap: this.shops.t, emissiveIntensity: 0.12 }) });
    if (k === 'art') return new THREE.MeshStandardMaterial({ map: this.art.t, vertexColors: true, roughness: 0.8, ...(glow && { emissive: '#000', emissiveMap: this.art.t }) /* gives no light: it lets pictures and lit shops share a shader */ });
    if (k.startsWith('win:')) return new THREE.MeshStandardMaterial({ map: windowsTex(k.slice(4), 0), vertexColors: true, roughness: k === 'win:glass' ? 0.18 : 0.6, metalness: k === 'win:glass' ? 0.5 : 0.1, ...(glow && { emissive: '#ffffff', emissiveMap: windowsTex(k.slice(4), 1), emissiveIntensity: glow * 0.9 }) });
    if (k === 'soft' || k === 'blob') return new THREE.MeshBasicMaterial({ map: k === 'soft' ? softTex() : blobTex(), transparent: true, depthWrite: false, opacity: this.night ? 0.6 : 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (k === 'puddle') return new THREE.MeshStandardMaterial({ map: this.signs.t, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.03, metalness: 0.1, envMapIntensity: 1.7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    if (k === 'stain') return new THREE.MeshStandardMaterial({ map: this.signs.t, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    return this.own?.[k]?.() ?? new THREE.MeshStandardMaterial({ vertexColors: true });
  }
  put(mat, g, color, x = 0, y = 0, z = 0, o = {}) {
    let q = METRE.has(mat) && o.uv !== 'keep' ? metres(g, o.k ?? SCAN[mat === 'paint' ? 'brick' : mat][0], o.rot) : g.index ? g.toNonIndexed() : g; for (const n of Object.keys(q.attributes)) if (!/^(position|normal|uv|room.*)$/.test(n) && !(n === 'color' && o.painted)) q.deleteAttribute(n);
    if (!o.painted) { const c = new THREE.Color(color), n = q.attributes.position.count, a = new Float32Array(n * 3); if (o.bright) c.multiplyScalar(o.bright); for (let i = 0; i < n; i++) a[i * 3] = c.r, a[i * 3 + 1] = c.g, a[i * 3 + 2] = c.b; q.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    q.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), new V3(1, 1, 1))).applyMatrix4(this.b.m);
    const key = `${mat}|${o.zone ?? this.zone}|${o.shadow ? 1 : 0}`; if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key).push(q); return this;
  }
  /** A box standing on y. o.r rounds its edges; o.shadow makes it cast one; o.solid makes people walk round it. */
  box(mat, w, h, d, color, x = 0, y = 0, z = 0, o = {}) { if (o.solid) this.b.solid(w, d, x, z, o.ry); return this.put(mat, o.r && !this.low ? bevel(w, h, d, o.r) : mat === 'glass' ? pane(w, h, d) : new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, o); }
  cyl(mat, r, h, color, x = 0, y = 0, z = 0, o = {}) { if (o.solid) this.b.solid(r * 1.8, r * 1.8, x, z); return this.put(mat, new THREE.CylinderGeometry(o.top ?? r, r, h, o.n ?? 12, 1, !!o.open), color, x, y + h / 2, z, o); }
  bar(a, b, r, color, mat = 'metal', o = {}) { const A = new V3(...a), B = new V3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), o.n ?? 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize())); return this.put(mat, g, color, ...A.add(B).multiplyScalar(0.5).toArray(), o); }
  /** A line that sags, such as a wire. */
  wire(a, b, sag = 0.3, r = 0.012, color = '#17191b', n = 6) { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t); q[1] -= sag * 4 * t * (1 - t); this.bar(p, q, r, color, 'matte', { n: 3 }); p = q; } }
  slab(mat, pts, d, color, x = 0, y = 0, z = 0, o = {}) { const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))); return this.put(mat, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!o.bevel, bevelSize: o.bevel ?? 0, bevelThickness: o.bevel ?? 0, bevelSegments: 1, curveSegments: o.seg ?? 6 }).translate(0, 0, -d / 2), color, x, y, z, o); }
  floor(mat, w, d, x = 0, z = 0, o = {}) { return this.put(mat, new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), o.color ?? '#ffffff', x, o.y ?? 0, z, o); }
  /** A picture from an atlas on a flat card facing +z. */
  card(mat, rect, w, h, x, y, z, o = {}) { if (rect.room && this.room(w, h, x, y, z, { width: Math.max(w + 2.4, 4.4), y: 0.6 + h / 2, ...rect.room }, { ry: o.ry })) return this; const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; if (o.flat) g.rotateX(-PI / 2); for (let i = 0; i < u.count; i++) u.setXY(i, rect[0] + (rect[2] - rect[0]) * u.getX(i), rect[1] + (rect[3] - rect[1]) * u.getY(i)); return this.put(mat, g, o.color ?? '#ffffff', x, y, z, o); }
  /** A window with a photographed room behind it, in places with scanned surfaces; see rooms.js for o.room. False if there are no rooms to show. */
  room(w, h, x, y, z, room, o = {}) { if (!this.real || !roomsReady()) return false; this.put('room', roomPane(w, h, room), o.color ?? '#ffffff', x, y, z, o); return true; }
  /** Painted sign. draw(g, w, h) fills it, or give text with colours. px: pixels per metre. */
  sign(t, w, h, x, y, z, o = {}) {
    const px = o.px ?? 110, W = Math.round(Math.min(1000, w * px)), H = Math.round(h * px), { bg = '#24473b', fg = '#f6f1e2', font = 'sans', edge } = o;
    const r = this.signs.cell(`${o.key ?? t}:${w.toFixed(2)}:${h.toFixed(2)}:${bg}:${fg}`, W, H, o.draw ?? ((g) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); if (edge) { g.strokeStyle = edge; g.lineWidth = Math.max(2, H * 0.05); g.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H * 0.86); } g.fillStyle = fg; const L = t.split('\n'); L.forEach((s, i) => fit(g, s, W / 2, H * ((i + 0.5) / L.length) * 0.94 + H * 0.04, W * 0.88, (H * 0.68) / L.length, font, o)); grime(g, W, H, 0.07); }));
    return this.card(o.mat ?? 'signs', r, w, h, x, y, z, o);
  }
  /** Soft darkness where something meets the ground: a strip along x, fading towards +z, or a round blob. */
  ao(w, d, x, z, o = {}) { if (this.low) return this; const g = new THREE.PlaneGeometry(w, d).rotateX(-PI / 2).translate(0, 0, d / 2); return this.put('soft', g, '#fff', x, o.y ?? 0.012, z, o); }
  blob(w, d, x, z, o = {}) { return this.low ? this : this.put('blob', new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), '#fff', x, o.y ?? 0.012, z, o); }
  /** An unseen block that casts the shadow of something detailed. */
  shade(w, h, d, x = 0, y = 0, z = 0) { return this.box('shade', w, h, d, '#000', x, y, z, { shadow: true, zone: 's' }); }
  /** Something repeated: list = [[material, geometry]]; the returned function puts one down. */
  many(key, make) { if (!this.sets.has(key)) this.sets.set(key, { make, at: [], tint: [] }); const s = this.sets.get(key); return (x, y, z, ry = 0, k = 1, color = '#ffffff') => { s.at.push(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), new V3(k, k, k)).premultiply(this.b.m)); s.tint.push(new THREE.Color(color)); return this; }; }
  finish() {
    const out = [], cache = new Map(), mat = (k) => { if (!cache.has(k)) cache.set(k, k === 'shade' ? new THREE.MeshBasicMaterial({ vertexColors: true, colorWrite: false, depthWrite: false }) : this.material(k)); return cache.get(k); };
    for (const [key, list] of this.parts) { const [k, , s] = key.split('|'), m = new THREE.Mesh(mergeGeometries(list), mat(k)); list.forEach((g) => g.dispose()); m.castShadow = s === '1'; m.receiveShadow = !/glow|shade|soft|blob/.test(k); if (/soft|blob|stain|puddle/.test(k)) m.renderOrder = 1; if (k === 'glass') m.renderOrder = 3; m.name = key; out.push(m); }
    for (const [key, s] of this.sets) if (s.at.length) for (const [k, g, o = {}] of s.make()) { const im = new THREE.InstancedMesh(o.painted || g.attributes.color ? g : white(g), typeof k === 'string' ? mat(k) : k, s.at.length); s.at.forEach((m, i) => { im.setMatrixAt(i, m); if (o.tint) im.setColorAt(i, s.tint[i]); }); im.castShadow = !!o.shadow; im.receiveShadow = true; im.name = key; out.push(im); }
    if (this.night && !this.wet && this.v.weather !== 'snow') for (const [k, m] of cache) if (/^(win:|steel|rib|arches|clock|glow)/.test(k)) m.fog = false; // lit windows carry on a clear night
    out.forEach((o) => this.b.extras.add(o)); return out;
  }
}
const white = (g) => { const n = g.attributes.position.count; return g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); };
/** A box with chamfered edges: enough to catch the light, at 44 triangles. */
function bevel(w, h, d, r) {
  r = Math.min(r, w / 2.1, h / 2.1, d / 2.1); const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.moveTo(-x, -h / 2).lineTo(x, -h / 2).lineTo(w / 2, -y).lineTo(w / 2, y).lineTo(x, h / 2).lineTo(-x, h / 2).lineTo(-w / 2, y).lineTo(-w / 2, -y);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -d / 2);
}
/** Several geometries, each with a colour, as one. list: [geometry, colour, x, y, z, rx, ry, rz] */
export function join(list) { return mergeGeometries(list.map(([g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0]) => { const q = g.index ? g.toNonIndexed() : g, k = new THREE.Color(c), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(1, 1, 1))); })); }
export const stick = (a, b, r, n = 5) => { const A = new V3(...a), B = new V3(...b); return new THREE.CylinderGeometry(r, r, A.distanceTo(B), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize())).translate(...A.add(B).multiplyScalar(0.5).toArray()); };

/* ---------- trees ---------- */
const thinned = new Map();
/** A plant made of leaf cards, with only one card in every so many kept, each made larger to fill the gap: far fewer triangles, and much the same from a few metres away. */
export function thinCards(g, every, grow) {
  const key = g.uuid + every; if (thinned.has(key)) return thinned.get(key); const q = g.index ? g.toNonIndexed() : g.clone(), p = q.attributes.position, out = {}, take = [], c = new V3(), v = new V3();
  for (let i = 0; i + 5 < p.count; i += 6) if ((i / 6) % every === 0) take.push(i);
  for (const k of ['position', 'normal', 'uv']) { const a = q.attributes[k], n = a.itemSize, f = new Float32Array(take.length * 6 * n); take.forEach((s, i) => { for (let j = 0; j < 6; j++) for (let e = 0; e < n; e++) f[(i * 6 + j) * n + e] = a.getComponent(s + j, e); }); out[k] = new THREE.BufferAttribute(f, n); }
  for (let i = 0; i < take.length; i++) { c.set(0, 0, 0); for (let j = 0; j < 6; j++) c.add(v.fromBufferAttribute(out.position, i * 6 + j)); c.multiplyScalar(1 / 6); for (let j = 0; j < 6; j++) { v.fromBufferAttribute(out.position, i * 6 + j).sub(c).multiplyScalar(grow).add(c); out.position.setXYZ(i * 6 + j, v.x, v.y, v.z); } }
  // Each card's own shade: dim in the heart and under the crown, sunlit and a little yellower outside and on top.
  out.position.needsUpdate = true; const B = new THREE.Box3().setFromBufferAttribute(out.position), m = B.getCenter(new V3()), h = B.getSize(new V3()).multiplyScalar(0.5), col = new Float32Array(take.length * 18);
  for (let i = 0; i < take.length; i++) { c.set(0, 0, 0); for (let j = 0; j < 6; j++) c.add(v.fromBufferAttribute(out.position, i * 6 + j)); c.multiplyScalar(1 / 6).sub(m).divide(h); const r = Math.min(1, c.length()), u = Math.sin(i * 91.7) * 43758.5, w = u - Math.floor(u), L = Math.min(1.02, (0.62 + 0.3 * r * r + 0.16 * c.y) * (0.86 + 0.28 * w)), y = 0.07 * (w - 0.5) + 0.07 * Math.max(0, c.y); for (let j = 0; j < 6; j++) { col[i * 18 + j * 3] = L * (1 + 2 * y); col[i * 18 + j * 3 + 1] = L * (1 + y); col[i * 18 + j * 3 + 2] = L * (1 - 4 * Math.max(0, y)); } }
  out.color = new THREE.BufferAttribute(col, 3);
  const t = new THREE.BufferGeometry(); for (const k in out) t.setAttribute(k, out[k]); thinned.set(key, t); return t;
}
/** How high leaves start over places where people walk, in metres. */
export const HEADROOM = 2.3;
/** A tree of cards without the cards that hang lower than y (in the shape's own units). For a tree of size k, y is HEADROOM / k. */
export function clearBelow(g, y) {
  y = Math.ceil(y * 2) / 2; const key = `${g.uuid}above${y}`; if (thinned.has(key)) return thinned.get(key); if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, take = []; for (let i = 0; i + 5 < p.count; i += 6) { let low = Infinity; for (let j = 0; j < 6; j++) low = Math.min(low, p.getY(i + j)); if (low >= y) take.push(i); } if (take.length * 6 === p.count || !take.length) { thinned.set(key, g); return g; }
  const t = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], n = a.itemSize, f = new Float32Array(take.length * 6 * n); take.forEach((s, i) => { for (let j = 0; j < 6 * n; j++) f[i * 6 * n + j] = a.array[s * n + j]; }); t.setAttribute(k, new THREE.BufferAttribute(f, n)); } thinned.set(key, t); return t;
}
/** The park's tree with a third of its leaves; far: with a tenth. */
export const thinLeaves = (far) => (far ? thinCards(art().GEO.tree.leaf, 11, 3.1) : thinCards(art().GEO.tree.leaf, 3, 1.75));
/** The bare branches of a winter tree with the finest twigs left out: the biggest pieces that make up `keep` of its triangles. */
let fewer = null; export function winterBranches(keep = 0.42) {
  const g = art().GEO.tree.branch; if (fewer?.userData.of === g.uuid) return fewer; const p = g.attributes.position, I = g.index ? g.index.array : Uint32Array.from({ length: p.count }, (_, i) => i), up = new Map(), id = new Int32Array(p.count), root = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2000)).join(); if (!up.has(k)) { up.set(k, root.length); root.push(root.length); } id[i] = up.get(k); }
  const find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { const a = find(id[I[i]]); root[find(id[I[i + 1]])] = a; root[find(id[I[i + 2]])] = a; }
  const piece = new Map(), A = new V3(), B = new V3(), C = new V3(); for (let i = 0; i < I.length; i += 3) { const r = find(id[I[i]]); if (!piece.has(r)) piece.set(r, { area: 0, tri: [] }); const q = piece.get(r); q.tri.push(I[i], I[i + 1], I[i + 2]); A.fromBufferAttribute(p, I[i]); q.area += B.fromBufferAttribute(p, I[i + 1]).sub(A).cross(C.fromBufferAttribute(p, I[i + 2]).sub(A)).length(); }
  const out = []; for (const q of [...piece.values()].sort((a, b) => b.area - a.area)) { if (out.length + q.tri.length > I.length * keep && out.length) break; for (const v of q.tri) out.push(v); } fewer = new THREE.BufferGeometry(); for (const k in g.attributes) fewer.setAttribute(k, g.attributes[k].clone()); fewer.setIndex(out); fewer.userData.of = g.uuid; fewer.userData.pieces = piece.size; return fewer;
}
/** The cards of leaves used for every tree: see park.js. */
export const leaves = foliage;
const LEAF = { summer: [0.6, 0.78, 0.34], autumn: [1.7, 0.95, 0.3] };
/** Street trees. list: [x, z, size, y]. Winter trees keep only their branches. */
export function streetTrees(D, list, season) {
  list = list.map(([x, z, s, ...a]) => [x, z, Math.max(s, 0.27), ...a]); // no smaller than lets people walk under the leaves
  if (D.real && plantsReady()) { plantTrees(D.b, { spring: 'spring', autumn: 'maplegold', winter: 'bare' }[season] ?? 'elm', list.map(([x, z, s, y = 0]) => [x, z, s * 24, y - 0.04]), { clear: HEADROOM + 0.1, solid: false, ground: false }); for (const [x, z, , y = 0] of list) { D.b.solid(0.5, 0.5, x, z); D.blob(4.6, 4.6, x, z, { y: y + 0.014 }); } return; }
  const { T, GEO } = art(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), S = [['trunk', GEO.tree.trunk, new THREE.MeshStandardMaterial({ map: T.bark_color, normalMap: D.low ? null : T.bark_normal, roughness: 0.95 })]];
  if (season === 'winter') S.push(['branch', winterBranches(), new THREE.MeshStandardMaterial({ color: '#6d6152', roughness: 1 })]); else S.push(['leaf', clearBelow(thinLeaves(), HEADROOM / Math.min(...list.map((t) => t[2]))), leaves(T.leaf, { color: new THREE.Color(...LEAF[season]), vertexColors: true }, 0.12)]);
  for (const [, g, m] of S) { const im = new THREE.InstancedMesh(g, m, list.length); list.forEach(([x, z, s, y = 0], i) => { const p = new V3(x, y - 0.04, z).applyMatrix4(D.b.m); im.setMatrixAt(i, M.compose(p, q.setFromAxisAngle(UP, x * 3.7 + z), new V3(s, s, s))); }); im.castShadow = im.receiveShadow = true; D.b.extras.add(im); }
  for (const [x, z, , y = 0] of list) { D.b.solid(0.5, 0.5, x, z); D.blob(4.6, 4.6, x, z, { y: y + 0.014 }); }
}

/* ---------- street furniture ---------- */
export const street = {
  /** Post and ring, as cast for Toronto's sidewalks. */
  ring(D) { return D.many('ring', () => [['metal', join([[new THREE.CylinderGeometry(0.032, 0.04, 0.95, 8), '#5a5f62', 0, 0.475, 0], [new THREE.SphereGeometry(0.045, 8, 6), '#5a5f62', 0, 0.97, 0], [new THREE.TorusGeometry(0.2, 0.022, 5, 14), '#5a5f62', 0, 0.66, 0]]), { shadow: true }]]); },
  /** Answers a function that stands a bicycle there, wheels along x. Which one depends on the spot. */
  bike(D) { const KINDS = ['bike_cruiser', 'bike_road', 'bike_blue', 'bike_city', 'bike_fixie']; return (x, y, z, ry = 0, k = 1, color) => { D.b.at(x, z, ry, () => D.b.model(KINDS[Math.floor(D.b.dice(x) * (D.b.low ? 3 : 5) /* the last two don't simplify well */)], { color, k }), y); return D; }; },
  /** Newspaper and flyer boxes. */
  box(D) { return D.many('news', () => [['gloss', join([[new THREE.BoxGeometry(0.46, 0.78, 0.4), '#ffffff', 0, 0.62, 0], [new THREE.BoxGeometry(0.48, 0.05, 0.42), '#dddddd', 0, 1.03, 0], [new THREE.BoxGeometry(0.1, 0.24, 0.1), '#777777', 0, 0.12, 0], [new THREE.BoxGeometry(0.4, 0.03, 0.34), '#777777', 0, 0.015, 0]]), { tint: true, shadow: true }], ['dark', join([[new THREE.BoxGeometry(0.36, 0.42, 0.02), '#1a2226', 0, 0.72, 0.2]])]]); },
  hydrant(D, x, z, y = 0) { D.b.at(x, z, 0, () => { D.b.solid(0.3, 0.3); D.b.model('hydrant', {}, (b) => b.cyl(0.12, 0.7, '#c9a227', 0, 0, 0, { mat: 'gloss' })); D.blob(0.8, 0.8, 0, 0); }, y); },
  /** Litter and recycling, two flaps and a bill on the side. */
  bin(D, x, z, ry = 0, y = 0) { D.b.at(x, z, ry, () => { D.box('gloss', 1.0, 1.22, 0.62, '#5b6468', 0, 0.06, 0, { solid: true, r: 0.05, shadow: true }); D.box('gloss', 1.04, 0.06, 0.66, '#3d4447', 0, 1.27, 0, { r: 0.02 }); for (const [i, c] of [[-1, '#2b5c8a'], [1, '#3a3f42']]) { D.box('matte', 0.38, 0.18, 0.02, c, i * 0.24, 0.98, 0.315); D.box('matte', 0.3, 0.09, 0.02, '#0f1112', i * 0.24, 1.02, 0.322); } D.sign('RECYCLE     LITTER', 0.88, 0.09, 0, 0.88, 0.318, { bg: '#5b6468', px: 180 }); D.box('metal', 0.42, 0.72, 0.012, '#8d9497', -0.24, 0.12, 0.314); D.box('metal', 0.42, 0.72, 0.012, '#8d9497', 0.24, 0.12, 0.314); D.blob(1.6, 1.2, 0, 0); }, y); },
  planter(D, x, z, w = 1.6, d = 1.6, y = 0, o = {}) { D.b.at(x, z, 0, () => { D.box('formed', w, 0.55, d, '#ffffff', 0, 0, 0, { solid: true, r: 0.03, shadow: true }); D.box('matte', w - 0.2, 0.02, d - 0.2, o.snow ? '#eef2f5' : '#3b2f25', 0, 0.55, 0); D.blob(w * 1.7, d * 1.7, 0, 0); if (!o.snow) flowers(D, w - 0.3, d - 0.3, 0.56); }, y); },
  /** Slatted bench on concrete feet. */
  bench(D, o = {}) { if (o.back !== false) { D.b.model('bench_slat', { long: 1.9 / 1.7 }, (b) => P.plainBench(b, 1.9)); D.blob(2.5, 1.1, 0, 0); return; } const w = 1.9; for (let i = 0; i < 5; i++) D.box('matte', w, 0.035, 0.085, i % 2 ? '#8a6242' : '#94694a', 0, 0.4, -0.2 + i * 0.1, { r: 0.008, shadow: true }); if (o.back !== false) for (const y of [0.56, 0.68, 0.8]) D.box('matte', w, 0.085, 0.03, '#8f6546', 0, y, -0.27 - (y - 0.56) * 0.22, { r: 0.008, rx: -0.2 }); for (const x of [-0.72, 0.72]) { D.box('metal', 0.05, 0.4, 0.42, '#3b4144', x, 0, 0, { shadow: true }); if (o.back !== false) D.bar([x, 0.4, -0.22], [x, 0.9, -0.36], 0.018, '#3b4144'); } D.blob(2.5, 1.1, 0, 0); },
  /** A tall pole with an arm; the lamp is lit after dark. */
  pole(D, x, z, ry, o = {}) { D.b.at(x, z, ry, () => { const h = o.h ?? 8.2, c = o.color ?? '#6e7579'; D.cyl('metal', 0.13, h, c, 0, 0, 0, { top: 0.075, n: 10, solid: true, shadow: true }); D.cyl('metal', 0.19, 0.5, c, 0, 0, 0, { top: 0.15, n: 10 }); if (o.arm !== 0) { const a = o.arm ?? 2.2; D.bar([0, h - 0.5, 0], [0, h + 0.05, a * 0.5], 0.035, c); D.bar([0, h + 0.05, a * 0.5], [0, h + 0.1, a], 0.03, c); D.box('gloss', 0.26, 0.09, 0.62, '#53595c', 0, h + 0.05, a + 0.2, { r: 0.03 }); D.box('glow', 0.18, 0.02, 0.44, D.night || D.dusk ? '#ffe3b5' : '#d8dcdc', 0, h + 0.035, a + 0.2, { bright: D.night || D.dusk ? 3 : 0.7 }); } D.blob(0.9, 0.9, 0, 0); }, o.y ?? 0); },
  patchwork(D, x, z, y) { D.cyl('metal', 0.33, 0.012, '#4a4e50', x, y, z, { n: 20 }); D.cyl('metal', 0.27, 0.014, '#393c3e', x, y, z, { n: 16 }); },
};
/** A bed of leaves and small flowers, as crossed cards. */
export function flowers(D, w, d, y, color = null) { if (D.real) { D.box('matte', w * 0.94, 0.1, d * 0.94, '#33291f', 0, y - 0.04, 0); return plantBox(D.b, w, d, y + 0.04, { tall: 0.4 }); }
  if (!D.at(1)) return D.box('matte', w, 0.16, d, '#5d7a45', 0, y, 0); const r = D.b.rnd, n = Math.round(w * d * (D.lod > 1 ? 11 : 6)); D.box('matte', w * 0.94, 0.1, d * 0.94, '#43592f', 0, y, 0);
  for (let i = 0; i < n; i++) { const x = (r() - 0.5) * w * 0.9, z = (r() - 0.5) * d * 0.9, h = 0.14 + r() * 0.2, c = color ?? ['#d8465a', '#e9b53c', '#f3eee6', '#8c5fb5', '#e2733c'][Math.floor(r() * 5)]; D.put('matte', new THREE.ConeGeometry(0.11, h, 5).rotateX(PI), ['#57793f', '#6b8a48', '#48692f'][i % 3], x, y + h / 2 + 0.02, z); if (i % 2) D.put('matte', new THREE.IcosahedronGeometry(0.05 + r() * 0.03, 0), c, x + 0.03, y + h + 0.03, z); }
}
/** Leaflets, cups, puddles and oil on the ground. [x0, x1, z0, z1] */
export function litter(D, [x0, x1, z0, z1], n, y = 0.006) { if (!D.at(1)) return; const r = D.b.rnd; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), k = r(); if (k < 0.3) D.cyl('matte', 0.035, 0.1, ['#f1ece0', '#b8392e', '#3c6f8a'][i % 3], x, y - 0.015, z, { rx: PI / 2, ry: r() * 6, n: 7, top: 0.045 }); else if (k < 0.75) D.box('matte', 0.05 + r() * 0.12, 0.004, 0.04 + r() * 0.1, ['#e9e4d6', '#c9b48c', '#8f9b6a', '#a8653a'][i % 4], x, y, z, { ry: r() * 6 }); else D.box('matte', 0.016, 0.006, 0.05, '#d9c9a4', x, y, z, { ry: r() * 6 }); } }
export function stain(D, kind, w, d, x, z, o = {}) {
  const s = Math.floor((o.seed ?? 1) % 3), r = D.signs.cell(`stain:${kind}${s}`, 128, 128, (g, n) => { const R = dice(s * 77 + kind.length * 13); g.clearRect(-4, -4, n + 8, n + 8); const c = { puddle: '20,24,28', oil: '10,10,12', patch: '26,26,28', salt: '236,240,244' }[kind]; if (kind === 'tyre') { for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(12,12,13,${0.05 + R() * 0.08})`; const y = n * (0.24 + R() * 0.52), h = 2 + R() * 9, x = R() * n * 0.5; g.fillRect(x, y, n * (0.3 + R() * 0.5), h); } return; } if (kind === 'gum') { for (let i = 0; i < 16; i++) { const q = 1 + R() * 1.5; g.fillStyle = R() < 0.7 ? 'rgba(38,36,34,.55)' : 'rgba(214,208,196,.5)'; g.beginPath(); g.ellipse(6 + R() * (n - 12), 6 + R() * (n - 12), q, q * (0.7 + R() * 0.3), R() * 3, 0, 7); g.fill(); } return; } if (kind === 'patch') { g.fillStyle = `rgba(${c},.55)`; g.fillRect(6, 9, n - 12, n - 18); g.strokeStyle = 'rgba(8,8,8,.8)'; g.lineWidth = 3; g.strokeRect(6, 9, n - 12, n - 18); return; } for (let i = 0; i < 26; i++) { const a = R() * 6.28, q = R() * n * 0.24, rad = n * (0.08 + R() * 0.14), X = n / 2 + Math.cos(a) * q * 1.2, Y = n / 2 + Math.sin(a) * q, G = g.createRadialGradient(X, Y, 0, X, Y, rad); G.addColorStop(0, `rgba(${c},.2)`); G.addColorStop(kind === 'puddle' ? 0.8 : 0.4, `rgba(${c},.14)`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(0, 0, n, n); } });
  return D.card(kind === 'puddle' ? 'puddle' : 'stain', r, w, d, x, o.y ?? 0.008, z, { flat: true, ry: o.ry ?? 0 });
}

/* ---------- the city beyond ---------- */
/** A tower block with a photograph's worth of windows. floor: metres per eight storeys in the picture. */
export function block(D, kind, w, h, d, x, z, o = {}) {
  const k = o.k ?? 1 / 52, y = o.y ?? 0, ry = o.ry ?? 0, H = (n) => { const q = Math.sin(x * 12.9 + z * 78.2 + w * 3.7 + n * 37.7) * 43758.5; return q - Math.floor(q); }, far = { zone: 'far', ry }, bare = o.cap === false, TRIM = { grid: '#8b8e90', band: '#a9a499', glass: '#5d6f7b', black: '#24272b', stone: '#a1958a' }[kind] ?? '#8b8e90', tint = new THREE.Color(o.color ?? '#ffffff'), trim = '#' + new THREE.Color(TRIM).multiply(tint).getHexString();
  const at = (X, Z) => [x + X * Math.cos(ry) + Z * Math.sin(ry), z - X * Math.sin(ry) + Z * Math.cos(ry)];
  // tall ones step back once, or carry a slimmer crown; each shows a different part of the same picture of windows
  const step = !bare && h > 34 && H(1) < 0.62 ? 0.5 + 0.34 * H(2) : 1, A = 0.74 + 0.14 * H(3), B = 0.74 + 0.14 * H(4), ox = (H(5) - 0.5) * (1 - A) * w * 0.9, oz = (H(6) - 0.5) * (1 - B) * d * 0.9, U = Math.floor(H(7) * 32) / 32, V = Math.floor(H(8) * 16) / 16;
  const tower = (W, T, D2, X, y0, Z) => { const g = new THREE.BoxGeometry(W, T, D2).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const side = Math.abs(n.getX(i)) > 0.5, top = Math.abs(n.getY(i)) > 0.5; u.setXY(i, top ? 0.01 : (side ? p.getZ(i) + 7 : p.getX(i)) * k * 0.75 + 0.5 + U, top ? 0.01 : (p.getY(i) + T / 2 + y0) * k + V); } const [a, c] = at(X, Z); D.put(`win:${kind}`, g, o.color ?? '#ffffff', a, y + y0 + T / 2, c, far); };
  const slab = (W, T, D2, X, y0, Z, c = trim) => { const [a, e] = at(X, Z); D.box('matte', W, T, D2, c, a, y + y0, e, far); };
  tower(w, h * step, d, 0, 0, 0); if (step < 1) tower(w * A, h * (1 - step), d * B, ox, h * step, oz); if (bare) return; const [cw, cd, cx, cz] = step < 1 ? [w * A, d * B, ox, oz] : [w, d, 0, 0];
  slab(w + 0.5, 0.9, d + 0.5, 0, h * step - 0.15, 0); if (step < 1) slab(cw + 0.5, 0.9, cd + 0.5, cx, h - 0.15, cz); // parapets
  if (h > 16) { slab(cw * (0.4 + 0.2 * H(9)), 2.6 + 1.6 * H(10), cd * 0.5, cx + cw * 0.12 * (H(11) - 0.5), h + 0.6, cz, '#7d8286'); if (D.at(1)) { slab(cw * 0.16, 1.4, cd * 0.2, cx - cw * 0.34, h + 0.6, cz + cd * 0.24, '#9aa0a3'); if (h > 48 && H(12) < 0.5) { const [a, e] = at(cx, cz); D.cyl('metal', 0.16, 8 + 6 * H(13), '#b9bec0', a, y + h + 3, e, { n: 5, zone: 'far', top: 0.05 }); } } slab(w + 1.0, 0.5, d + 1.0, 0, 4.6, 0); } // plant rooms, a mast, a canopy line over the street
  if (D.at(1) && h > 22 && kind !== 'glass') { const n = kind === 'band' ? 0 : 2 + Math.round(H(14) * 2); for (let i = 0; i <= n; i++) for (const e of [-1, 1]) slab(0.7, h * step, 0.5, (i / Math.max(1, n) - 0.5) * (w - 0.7), 0, e * (d / 2 + 0.12)); } // piers that catch the light
}
/** The CN Tower. h: how tall to make it, which sets how far off it seems. */
export function cnTower(D, x, z, h) {
  const k = h / 553, c = '#a9a59d', P = [[33, 0], [17, 60], [11, 180], [8.2, 330], [8, 335]], ring = (r, y0, y1, r1, col, n = 20, m = 'matte') => D.cyl(m, r * k, (y1 - y0) * k, col, x, y0 * k, z, { top: r1 * k, n, zone: 'far' });
  for (let a = 0; a < 3; a++) for (let i = 0; i < 4; i++) { const [r0, y0] = P[i], [r1, y1] = P[i + 1], s = new THREE.CylinderGeometry(1, 1, 1, 4, 1).rotateY(PI / 4); const p = s.attributes.position; for (let j = 0; j < p.count; j++) { const top = p.getY(j) > 0, r = top ? r1 : r0; p.setXYZ(j, (p.getX(j) > 0 ? 1 : 0) * r * k, (top ? y1 : y0) * k, Math.sign(p.getZ(j)) * (top ? 3 : 4.2) * k); } s.computeVertexNormals(); D.put('matte', s, c, x, 0, z, { ry: (a * 2 * PI) / 3 + 0.5, zone: 'far' }); } // three legs, narrowing as they rise
  ring(6.5, 0, 335, 5.5, c, 6); ring(9, 328, 338, 20, '#c9c6be'); ring(20, 338, 346, 21.5, '#e9e7e1'); ring(21.5, 346, 351, 20, '#39434b', 20, 'dark'); ring(20, 351, 356, 20, '#d5d2ca'); ring(19, 356, 362, 15, '#39434b', 20, 'dark'); ring(15, 362, 368, 6, '#cfccc4'); ring(5.5, 368, 443, 4, c, 8); ring(8, 443, 451, 7, '#c9c6be'); ring(3.4, 451, 490, 2.6, '#e4e2dc', 8); ring(2.2, 490, 530, 1.4, '#e4e2dc', 6); ring(1, 530, 553, 0.3, '#e4e2dc', 5);
  if (D.night || D.dusk) { ring(21.8, 346, 348, 21.8, '#ff5a3c', 20, 'glow'); ring(5.7, 380, 440, 4.4, '#7a2f4c', 8, 'glow'); ring(1.6, 549, 553, 1.6, '#ff3020', 6, 'glow'); }
}
/** World.js rings every outdoor place with a painted skyline 95 m away, which would cut through ours. Call on the first tick. */
export function dropFar(b) { const g = b.extras.parent?.parent; for (const o of [...(g?.children ?? [])]) if (o.geometry?.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop > 60 && o.material?.isMeshLambertMaterial) { o.visible = false; } }
export { canvas, tex as scans };
