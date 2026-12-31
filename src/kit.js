// Shared parts for every place: ground, buildings, stalls, furniture, vehicles. Everything still is merged by material, so a whole place draws in a few dozen calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { art, foliage, canvasTex, metres, model } from './park.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), loader = new THREE.TextureLoader(), tex = new Map();
let base = 'assets/places/';
export const setBase = (b) => (base = b);
/** Ground and wall textures, fetched only when a place uses them. */
export async function loadGround(names) {
  await Promise.all(names.flatMap((n) => ['color', 'normal'].map(async (k) => {
    const f = `${n}_${k}`; if (tex.has(f)) return; const t = await loader.loadAsync(`${base}${f}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'color') t.colorSpace = THREE.SRGBColorSpace; tex.set(f, t);
  })));
}
const PARK = { grass: ['grass_color', 'grass_normal'], paving: ['pave_color', 'pave_normal'], brick: ['brick_color', null], wood: ['wood_color', null] };
const pair = (n) => { const p = PARK[n]; return p ? p.map((x) => (x ? art().T[x] : null)) : [tex.get(n + '_color'), tex.get(n + '_normal')]; };
/** Texture repeats per metre, roughness, and a tint that evens out how bright the photographs are. */
const TEX = { grass: [0.5, 1, '#cfd4b4'], paving: [0.5, 0.95, '#ffffff'], brick: [0.55, 0.93, '#ffffff'], wood: [0.6, 0.6, '#ffffff'], asphalt: [0.22, 0.95, '#ffffff'], concrete: [0.35, 0.92, '#ffffff'], snow: [0.3, 0.8, '#ffffff'], sand: [0.6, 1, '#ffffff'], leaves: [0.4, 1, '#ffffff'], boards: [0.55, 0.5, '#ffffff'], tiles: [0.5, 0.35, '#ffffff'], gravel: [0.35, 1, '#ffffff'], plaster: [0.4, 0.95, '#ffffff'] };
const LIFT = { grass: 1.15, brick: 1.1, paving: 1.6 };
const PLAIN = { matte: { roughness: 0.88 }, gloss: { roughness: 0.32, metalness: 0.05 }, metal: { roughness: 0.42, metalness: 0.75 }, cloth: { roughness: 0.95, side: THREE.DoubleSide }, glass: { roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }, dark: { roughness: 0.08, metalness: 0.7, envMapIntensity: 1.3 }, water: { roughness: 0.1, metalness: 0.1 } };

export class Build {
  constructor({ low = false, wet = 0, rnd }) { Object.assign(this, { low, wet, rnd, parts: new Map(), solids: [], extras: new THREE.Group(), heights: [], m: new THREE.Matrix4(), yaw: 0 }); }
  /** Build something somewhere else: everything placed inside fn is moved and turned with it. */
  at(x, z, yaw, fn, y = 0) { const m = this.m.clone(), a = this.yaw; this.m.multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z)); this.yaw += yaw; fn(this); this.m = m; this.yaw = a; return this; }
  put(g, color, x = 0, y = 0, z = 0, o = {}) {
    const k = o.tex ? `${o.tex}:${o.k ?? TEX[o.tex][0]}` : o.mat ?? 'matte', q = metres(g, o.tex ? (o.k ?? TEX[o.tex][0]) : 1, o.rot); for (const n of Object.keys(q.attributes)) if (!/^(position|normal|uv)$/.test(n)) q.deleteAttribute(n);
    const c = new THREE.Color(color), n = q.attributes.position.count, a = new Float32Array(n * 3); if (o.tex) c.multiplyScalar(LIFT[o.tex] ?? 1); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3));
    q.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), new V3(1, 1, 1))).applyMatrix4(this.m);
    const key = k + (o.noShadow ? '|n' : ''); if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key).push(q); return this;
  }
  /** A box standing on y. solid: people walk round it. */
  box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) { if (o.solid) this.solid(w, d, x, z, o.ry); return this.put(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, o); }
  cyl(r, h, color, x = 0, y = 0, z = 0, o = {}) { if (o.solid) this.solid(r * 1.8, r * 1.8, x, z); return this.put(new THREE.CylinderGeometry(o.top ?? r, r, h, o.n ?? 14, 1, !!o.open), color, x, y + h / 2, z, o); }
  /** A bar between two points. */
  bar(a, b, r, color, o = {}) { const A = new V3(...a), B = new V3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), o.n ?? 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize())); return this.put(g, color, ...A.add(B).multiplyScalar(0.5).toArray(), { mat: 'metal', ...o }); }
  ball(r, color, x, y, z, o = {}) { const g = new THREE.SphereGeometry(r, o.n ?? 14, 10); g.scale(1, o.sy ?? 1, o.sz ?? 1); return this.put(g, color, x, y, z, o); }
  /** An outline in x and y, given thickness along z. */
  slab(pts, d, color, x = 0, y = 0, z = 0, o = {}) { return this.put(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth: d, bevelEnabled: !!o.bevel, bevelSize: o.bevel ?? 0, bevelThickness: o.bevel ?? 0, bevelSegments: 2 }).translate(0, 0, -d / 2), color, x, y, z, o); }
  floor(t, w, d, x = 0, z = 0, o = {}) { return this.put(new THREE.PlaneGeometry(w, d, o.seg ?? 1, o.seg ?? 1).rotateX(-Math.PI / 2), o.tint ?? TEX[t][2], x, o.y ?? 0, z, { tex: t, noShadow: true, ...o }); }
  /** Something people can't walk through, in this frame. */
  /** Light furniture: people walk round or past it, but nobody should end up lying under it. */
  soft(r = 0.3) { const p = new V3(0, 0, 0).applyMatrix4(this.m); (this.softs ??= []).push([p.x, p.z, r]); }
  solid(w, d, x = 0, z = 0, ry = 0) { const p = new V3(x, 0, z).applyMatrix4(this.m); this.solids.push({ x: p.x, z: p.z, hw: w / 2, hd: d / 2, yaw: this.yaw + ry }); return this; }
  /** Raised ground: h, or [h at -z, h at +z] (along: 'x' to slope the other way). */
  height(w, d, h, x = 0, z = 0, along = 'z') { const p = new V3(x, 0, z).applyMatrix4(this.m); this.heights.push({ x: p.x, z: p.z, hw: w / 2, hd: d / 2, yaw: this.yaw, h, along }); return this; }
  add(o, x = 0, y = 0, z = 0, ry = 0) { o.position.set(x, y, z); o.rotation.y += ry; o.updateMatrix(); o.applyMatrix4(this.m); this.extras.add(o); return o; }
  text(t, w, h, x, y, z, o = {}) {
    const m = new THREE.MeshStandardMaterial({ map: sign(t, w / h, o), roughness: 0.6, side: o.both ? THREE.DoubleSide : THREE.FrontSide, ...(o.glow && { emissive: '#ffffff', emissiveMap: sign(t, w / h, o), emissiveIntensity: o.glow }) });
    return this.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, o.ry ?? 0);
  }
  glow(w, h, d, color, x, y, z, k = 1.6) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) })); return this.add(m, x, y, z); }
  /** Trees people walk round. */
  grove(list, season) { for (const [x, z, k] of list) this.solid(k * 3, k * 3, x, z); return this.extras.add(trees(list, season)); }
  finish() {
    const g = new THREE.Group(); g.add(this.extras);
    for (const [key, list] of this.parts) {
      const [k, n] = key.split('|'), [t] = k.split(':'), tx = TEX[t] && pair(t), wet = this.wet && /asphalt|paving|concrete|boards|wood|gravel/.test(t);
      const m = new THREE.MeshStandardMaterial(tx ? { map: tx[0], normalMap: this.low ? null : tx[1], roughness: wet ? 0.28 : TEX[t][1], vertexColors: true } : { vertexColors: true, ...PLAIN[k] }); if (wet) m.color.setScalar(0.62);
      const o = new THREE.Mesh(mergeGeometries(list), m); list.forEach((x) => x.dispose()); o.castShadow = !n && k !== 'glass'; o.receiveShadow = true; if (k === 'glass') o.renderOrder = 3; g.add(o);
    }
    return g;
  }
}
const signs = new Map();
function sign(t, ratio, { bg = '#24473b', fg = '#f6f4ec', font = 600 } = {}) {
  const key = [t, ratio.toFixed(2), bg, fg].join(); if (signs.has(key)) return signs.get(key);
  const h = 128, w = Math.min(1024, Math.round(h * ratio)), s = canvasTex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; const L = t.split('\n'); let z = (h * 0.62) / L.length; c.font = `${font} ${z}px Archivo, Arial, sans-serif`; const m = Math.max(...L.map((x) => c.measureText(x).width)); if (m > w * 0.9) z *= (w * 0.9) / m; c.font = `${font} ${z}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; L.forEach((x, i) => c.fillText(x, w / 2, h / 2 + (i - (L.length - 1) / 2) * z * 1.2 + z * 0.06)); });
  s.wrapS = s.wrapT = THREE.ClampToEdgeWrapping; signs.set(key, s); return s;
}
const pick = (b, a) => a[Math.floor(b.rnd() * a.length)];
export const CANVAS = ['#b3322b', '#2b5c8a', '#e8e4d8', '#2f6b4a', '#d9a02f', '#6a3f73'], CARS = ['#8f1d1f', '#23374f', '#c9ccce', '#1d1f22', '#e9e9e6', '#4a6a57', '#7c8084', '#a8842f'];

/* ---------- street and event furniture ---------- */
export const parts = {
  tent(b, w = 3, d = 3, color = '#e8e4d8', o = {}) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.bar([x * w / 2, 0, z * d / 2], [x * w / 2, 2.2, z * d / 2], 0.025, '#d5d8d8'); b.solid(0.12, 0.12, x * w / 2, z * d / 2); }
    const g = new THREE.ConeGeometry(Math.SQRT1_2, 0.85, 4, 1, true).rotateY(Math.PI / 4).scale(w * 1.03, 1, d * 1.03); b.put(g, color, 0, 2.6, 0, { mat: 'cloth' });
    for (const [x, z, W, D] of [[0, d / 2, w, 0.02], [0, -d / 2, w, 0.02], [w / 2, 0, 0.02, d], [-w / 2, 0, 0.02, d]]) b.box(W * 1.02, 0.26, D * 1.02, color, x * 1.01, 1.94, z * 1.01, { mat: 'cloth' });
    if (o.walls) { b.box(w, 2, 0.02, color, 0, 0, -d / 2, { mat: 'cloth', solid: true }); for (const x of [-1, 1]) b.box(0.02, 2, d, color, x * w / 2, 0, 0, { mat: 'cloth', solid: true }); }
    if (o.sign) b.text(o.sign, w * 0.8, 0.24, 0, 2.07, d / 2 + 0.035, { bg: color, fg: /e8|d9/.test(color) ? '#26302b' : '#ffffff' });
  },
  firstAid(b) { parts.tent(b, 4, 3, '#eceae2', { walls: true, sign: 'FIRST AID' }); b.text('+', 0.8, 0.8, 0, 1.3, -1.46, { bg: '#1f7a45' }); parts.table(b, 1.6, 0.7, '#dedbd0', 0.9, -0.9); b.box(1.9, 0.08, 0.7, '#35506b', -0.9, 0.42, -0.9, { solid: true }); for (const x of [-1.7, -0.1]) b.bar([x, 0, -0.9], [x, 0.42, -0.9], 0.03, '#a5a9aa'); b.box(0.4, 0.3, 0.3, '#a3231b', 0.9, 0.75, -0.9, { mat: 'cloth' }); },
  table(b, w = 1.8, d = 0.75, color = '#d9d6cc', x = 0, z = 0) { b.box(w, 0.04, d, color, x, 0.71, z, { solid: true }); for (const i of [-1, 1]) for (const j of [-1, 1]) b.bar([x + i * (w / 2 - 0.1), 0, z + j * (d / 2 - 0.08)], [x + i * (w / 2 - 0.1), 0.71, z + j * (d / 2 - 0.08)], 0.015, '#8a8e90'); },
  round(b, r = 0.8, cloth = '#ebe6da') { b.cyl(r, 0.03, cloth, 0, 0.72, 0, { n: 28, mat: 'cloth' }); b.cyl(r * 0.98, 0.5, cloth, 0, 0.23, 0, { top: r, n: 28, open: true, mat: 'cloth' }); b.solid(r * 1.75, r * 1.75); b.cyl(0.07, 0.22, '#8fae9a', 0, 0.75, 0, { mat: 'gloss' }); b.ball(0.13, pick(b, ['#c4576a', '#e0b13e', '#ffffff']), 0, 1.03, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; b.cyl(0.12, 0.015, '#ffffff', Math.cos(a) * r * 0.72, 0.752, Math.sin(a) * r * 0.72, { mat: 'gloss' }); b.cyl(0.03, 0.12, '#cfe2e6', Math.cos(a + 0.3) * r * 0.55, 0.75, Math.sin(a + 0.3) * r * 0.55, { mat: 'glass' }); } },
  chair(b, color = '#7a2f2a') { b.soft(); b.box(0.42, 0.05, 0.42, color, 0, 0.39, 0, { mat: 'cloth' }); b.box(0.42, 0.42, 0.04, color, 0, 0.48, -0.22, { mat: 'cloth' }); for (const x of [-0.19, 0.19]) { b.bar([x, 0, 0.19], [x, 0.4, 0.19], 0.012, '#b9a15a'); b.bar([x, 0, -0.22], [x, 0.9, -0.22], 0.012, '#b9a15a'); } },
  picnic(b) { const w = '#8b6a48'; b.box(1.8, 0.05, 0.75, w, 0, 0.72, 0, { tex: 'wood', solid: true }); for (const z of [-0.72, 0.72]) b.box(1.8, 0.05, 0.28, w, 0, 0.4, z, { tex: 'wood' }); for (const x of [-0.65, 0.65]) { b.box(0.07, 0.06, 1.5, w, x, 0.34, 0, { tex: 'wood' }); for (const s of [-1, 1]) b.bar([x, 0, s * 0.55], [x, 0.72, s * 0.2], 0.035, w, { mat: 'matte' }); } },
  bench(b, w = 1.7) { for (const z of [-0.17, 0, 0.17]) b.box(w, 0.035, 0.14, '#94683f', 0, 0.385, z, { mat: 'matte' }); for (const y of [0.56, 0.74]) b.box(w, 0.13, 0.03, '#94683f', 0, y, -0.3 - (y - 0.56) * 0.25); for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) { b.box(0.05, 0.38, 0.45, '#26292a', x, 0, -0.03, { mat: 'metal' }); b.bar([x, 0.36, -0.22], [x, 0.88, -0.36], 0.02, '#26292a'); } },
  plank(b, w = 2.4, color = '#8b6a48') { b.box(w, 0.06, 0.36, color, 0, 0.36, 0, { tex: 'wood' }); for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) b.box(0.08, 0.36, 0.3, '#4c4f50', x, 0, 0); },
  sofa(b, color = '#5d6b73') { b.box(2.1, 0.38, 0.8, color, 0, 0.03, -0.05, { mat: 'cloth' }); b.box(2.1, 0.82, 0.22, color, 0, 0.03, -0.5, { mat: 'cloth', solid: true }); for (const x of [-1.1, 1.1]) b.box(0.2, 0.6, 0.95, color, x, 0.03, -0.12, { mat: 'cloth', solid: true }); b.box(0.42, 0.36, 0.12, '#c98a2b', -0.72, 0.42, -0.3, { mat: 'cloth', rx: -0.25 }); },
  barrier(b, w = 2.2) { const c = '#a9aeb0'; for (const y of [0.15, 1.05]) b.bar([-w / 2, y, 0], [w / 2, y, 0], 0.02, c); for (let i = 0; i <= 10; i++) b.bar([-w / 2 + (w * i) / 10, 0.15, 0], [-w / 2 + (w * i) / 10, 1.05, 0], i % 10 ? 0.007 : 0.02, c, { n: 5 }); for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) b.box(0.05, 0.04, 0.6, c, x, 0, 0, { mat: 'metal' }); b.solid(w, 0.12); },
  cone(b) { b.box(0.36, 0.03, 0.36, '#1d1f20'); b.cyl(0.13, 0.62, '#e2571e', 0, 0.03, 0, { top: 0.025 }); b.cyl(0.092, 0.13, '#f2f2ee', 0, 0.26, 0, { top: 0.072 }); },
  bin(b, color = '#3c5a48') { b.cyl(0.29, 0.92, color, 0, 0, 0, { solid: true, top: 0.31, mat: 'gloss' }); b.cyl(0.32, 0.07, '#22282a', 0, 0.9, 0); },
  toilet(b, color = '#2c6f8f') { b.box(1.1, 2.1, 1.1, color, 0, 0.05, 0, { solid: true, mat: 'gloss' }); b.box(1.16, 0.14, 1.16, '#e4e6e4', 0, 2.14, 0); b.box(0.74, 1.8, 0.03, '#dfe3e2', 0, 0.16, 0.56); b.box(0.05, 0.16, 0.05, '#1f2426', 0.28, 1.02, 0.59); },
  lamp(b, lit) { b.cyl(0.09, 0.5, '#33383a', 0, 0, 0, { solid: true, mat: 'metal' }); b.bar([0, 0.4, 0], [0, 5.6, 0], 0.05, '#33383a'); b.bar([0, 5.6, 0], [0, 5.75, 1.1], 0.035, '#33383a'); b.box(0.24, 0.1, 0.55, '#33383a', 0, 5.7, 1.2); if (lit) b.glow(0.18, 0.03, 0.44, '#ffe2b0', 0, 5.68, 1.2, 3); },
  crates(b, n = 3) { for (let i = 0; i < n; i++) b.box(0.5, 0.32, 0.38, pick(b, ['#9a7446', '#2f5f8c', '#77543a']), (i % 2) * 0.53, Math.floor(i / 2) * 0.33, 0, { ry: (b.rnd() - 0.5) * 0.2 }); b.solid(1.05, 0.42, 0.26, 0); },
  stall(b, name, color) {
    b.box(3.2, 1, 0.7, '#cbb894', 0, 0, 0.95, { tex: 'wood', solid: true }); b.box(3.3, 0.05, 0.85, '#7a5c3c', 0, 1, 0.95, { tex: 'wood' }); parts.tent(b, 3.4, 2.8, color, { sign: name });
    b.box(3.2, 1.9, 0.05, '#d8d2c4', 0, 0, -1.3, { mat: 'cloth', solid: true }); for (let i = 0; i < 9; i++) b.box(0.18 + b.rnd() * 0.14, 0.12 + b.rnd() * 0.24, 0.18, pick(b, ['#c4452f', '#e0b13e', '#5c8f4a', '#8c4f86', '#d98a3a', '#e9e2d2']), -1.4 + i * 0.35, 1.05, 0.95 + (b.rnd() - 0.5) * 0.3);
  },
  truck(b, name, color) {
    b.box(4.8, 2.1, 2.1, color, 0, 0.5, 0, { mat: 'gloss', solid: true }); b.box(1.2, 1.5, 2, color, 2.9, 0.5, 0, { mat: 'gloss', solid: true }); b.box(0.06, 0.6, 1.7, '#1a2226', 3.5, 1.3, 0, { mat: 'dark' }); b.box(2.4, 0.95, 0.06, '#3a2f28', -0.4, 1.25, 1.04); b.box(2.5, 0.05, 0.45, '#d5d8d8', -0.4, 1.2, 1.25, { mat: 'metal' }); b.box(2.6, 0.05, 0.9, '#f0ece0', -0.4, 2.3, 1.45, { mat: 'cloth', rx: 0.25 });
    b.text(name, 1.5, 0.34, -0.4, 2.42, 1.07, { bg: color, fg: '#fff' }); for (const x of [-1.5, 2.6]) for (const z of [-0.95, 0.95]) b.put(new THREE.CylinderGeometry(0.4, 0.4, 0.25, 18).rotateX(Math.PI / 2), '#17191a', x, 0.4, z);
  },
  car(b, color, o = {}) { // nose towards +x
    b.slab([[-2.15, 0.28], [2.1, 0.28], [2.2, 0.62], [2.02, 0.8], [1.15, 0.92], [-1.95, 0.95], [-2.2, 0.82]], 1.62, color, 0, 0, 0, { mat: 'gloss', bevel: 0.07 });
    b.slab([[-1.75, 0.92], [1.12, 0.9], [0.4, 1.4], [-1.15, 1.42]], 1.36, '#12181b', 0, 0, 0, { mat: 'dark', bevel: 0.04 }); b.slab([[-1.12, 1.41], [0.37, 1.39], [0.3, 1.46], [-1.05, 1.48]], 1.3, color, 0, 0, 0, { mat: 'gloss', bevel: 0.03 });
    for (const s of [-1, 1]) { b.bar([-0.3, 0.92, s * 0.74], [-0.36, 1.43, s * 0.69], 0.035, color, { mat: 'gloss' }); b.box(0.14, 0.12, 0.2, color, 0.86, 0.95, s * 0.95, { mat: 'gloss' }); b.box(0.06, 0.13, 0.36, '#f4f1e4', 2.13, 0.62, s * 0.58, { mat: 'gloss' }); b.box(0.06, 0.13, 0.32, '#8e1414', -2.22, 0.68, s * 0.6, { mat: 'gloss' }); b.box(0.16, 0.03, 0.02, '#2a2d2f', -0.05, 0.8, s * 0.885); }
    b.box(0.05, 0.16, 0.8, '#1b1e20', 2.2, 0.42, 0); for (const x of [-1.35, 1.32]) for (const z of [-0.8, 0.8]) { b.put(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 20).rotateX(Math.PI / 2), '#151617', x, 0.33, z); b.put(new THREE.CylinderGeometry(0.19, 0.19, 0.235, 12).rotateX(Math.PI / 2), '#a9adaf', x, 0.33, z, { mat: 'metal' }); }
    if (o.hood) b.box(1.1, 0.05, 1.4, color, 1.05, 1.25, 0, { mat: 'gloss', rz: 0.9 }); if (o.solid !== false) b.solid(4.5, 1.85);
  },
  ambulance(b) { b.box(4.2, 2.2, 2.1, '#f1f0ea', -0.8, 0.45, 0, { mat: 'gloss', solid: true }); b.box(1.7, 1.3, 1.95, '#f1f0ea', 2.1, 0.45, 0, { mat: 'gloss', solid: true }); b.box(4.22, 0.3, 2.13, '#d2541f', -0.8, 1.1, 0); b.box(0.5, 0.55, 1.7, '#141a1d', 2.0, 1.5, 0, { mat: 'dark' }); b.text('AMBULANCE', 2, 0.4, -0.8, 2.1, 1.08, { bg: '#f1f0ea', fg: '#1d4f8a' }); for (const s of [-0.6, 0.6]) b.glow(0.3, 0.14, 0.4, '#ff3322', 1.1, 2.75, s, 2); for (const x of [-1.8, 2.1]) for (const z of [-0.95, 0.95]) b.put(new THREE.CylinderGeometry(0.4, 0.4, 0.25, 18).rotateX(Math.PI / 2), '#17191a', x, 0.4, z); },
  tractor(b) {
    const g = '#2e6b2f'; b.box(1.7, 0.6, 0.6, g, 0.75, 0.85, 0, { mat: 'gloss' }); b.box(0.9, 0.5, 0.9, g, -0.45, 0.8, 0, { mat: 'gloss' }); b.box(0.45, 0.5, 0.5, '#1c1e1f', -0.55, 1.3, 0); b.cyl(0.05, 0.8, '#2a2d2e', 1.1, 1.4, 0.18, { mat: 'metal' });
    for (const s of [-1, 1]) { b.put(new THREE.TorusGeometry(0.62, 0.2, 10, 22), '#1a1b1b', -0.6, 0.82, s * 0.78); b.put(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16).rotateX(Math.PI / 2), '#e0b13e', -0.6, 0.82, s * 0.78); b.put(new THREE.TorusGeometry(0.34, 0.12, 8, 18), '#1a1b1b', 1.3, 0.46, s * 0.55); b.put(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14).rotateX(Math.PI / 2), '#e0b13e', 1.3, 0.46, s * 0.55); b.bar([-0.95, 1.2, s * 0.42], [-0.95, 2.25, s * 0.42], 0.03, '#1c1e1f'); }
    b.box(1.1, 0.06, 1.1, g, -0.7, 2.25, 0); b.put(new THREE.TorusGeometry(0.2, 0.018, 6, 18), '#1c1e1f', -0.08, 1.55, 0, { ry: Math.PI / 2, rx: 0.4 }); b.solid(3.4, 2);
  },
  hay(b) { b.put(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 20).rotateX(Math.PI / 2), '#c4a452', 0, 0.62, 0); b.solid(1.2, 1.1); },
  bleachers(b, w = 12, n = 6, color = '#9aa0a3') { for (let i = 0; i < n; i++) { b.box(w, 0.05, 0.32, color, 0, 0.42 + i * 0.4, -i * 0.7, { mat: 'metal' }); b.box(w, 0.04, 0.36, '#6d7376', 0, 0.02 + i * 0.4, -i * 0.7 - 0.36, { mat: 'metal' }); } for (let x = -w / 2; x <= w / 2; x += w / 4) b.box(0.08, 0.4 * n, 0.08, '#6d7376', x, 0, -n * 0.7 + 0.3), b.bar([x, 0.1, 0.1], [x, 0.4 * n, -n * 0.7 + 0.3], 0.04, '#6d7376'); b.bar([-w / 2, 0.4 * n + 0.9, -n * 0.7 + 0.2], [w / 2, 0.4 * n + 0.9, -n * 0.7 + 0.2], 0.03, '#d2b23c'); b.solid(w, n * 0.7 + 0.2, 0, -n * 0.35 + 0.1); },
  steps(b, w, n, color = '#8d9092', rise = 0.18, run = 0.3, o = {}) { for (let i = 0; i < n; i++) { b.box(w, rise * (i + 1), run, color, 0, 0, -i * run - run / 2, o); b.box(w, 0.02, 0.05, '#d9b63a', 0, rise * (i + 1), -i * run - 0.03); } for (const s of [-1, 1]) { b.bar([s * w / 2, 0.95, 0], [s * w / 2, 0.95 + n * rise, -n * run], 0.025, '#3a3f41'); for (let i = 0; i <= n; i += 3) b.bar([s * w / 2, i * rise, -i * run], [s * w / 2, 0.95 + i * rise, -i * run], 0.016, '#3a3f41'); } b.solid(w, n * run, 0, (-n * run) / 2 - 0.05); },
  ladder(b, h = 4.2) { const t = 1.1; for (const x of [-0.2, 0.2]) b.bar([x, 0, t], [x, h, 0], 0.025, '#c9ccce'); for (let y = 0.3; y < h; y += 0.3) b.bar([-0.2, y, t * (1 - y / h)], [0.2, y, t * (1 - y / h)], 0.014, '#c9ccce'); b.solid(0.5, 0.3, 0, t * 0.8); },
  cabinet(b, x, y, z, ry = 0) { b.at(x, z, ry, () => { b.box(0.42, 0.52, 0.16, '#f2f2ee', 0, y, 0); b.text('AED', 0.36, 0.2, 0, y + 0.4, 0.085, { bg: '#0d7a43' }); b.box(0.32, 0.26, 0.02, '#a3231b', 0, y + 0.05, 0.08, { mat: 'gloss' }); }); },
  /** A row of shops along x, facing +z. */
  shops(b, w, names, o = {}) {
    let x = -w / 2; for (const n of names) {
      const W = w / names.length, h = 6.5 + Math.floor(b.rnd() * 3) * 1.4, wall = pick(b, ['brick', 'brick', 'plaster', 'concrete']), tint = pick(b, wall === 'brick' ? ['#f2dccb', '#d6bba8', '#e8cdb4'] : ['#e6ddc9', '#c9d2cf', '#dcc8b8']), c = pick(b, ['#24473b', '#5a2323', '#233a57', '#3a3a3c', '#6b4a24']), cx = x + W / 2;
      b.box(W - 0.05, h, 7, tint, cx, 0, -3.5, { tex: wall, solid: true }); b.box(W + 0.05, 0.3, 7.2, '#777068', cx, h, -3.45);
      b.box(W - 0.8, 2.7, 0.12, c, cx, 0, 0.04); for (const s of [-1, 1]) b.box(W * 0.3, 1.75, 0.06, '#1c2a30', cx + s * W * 0.26, 0.55, 0.09, { mat: 'dark' }); b.box(0.95, 2.2, 0.06, '#1c2a30', cx, 0.05, 0.09, { mat: 'dark' }); b.box(0.05, 0.4, 0.06, '#d8c27a', cx + 0.36, 0.95, 0.14, { mat: 'metal' });
      b.box(W - 0.6, 0.62, 0.16, c, cx, 2.72, 0.06); b.text(n, W - 1.2, 0.46, cx, 3.03, 0.15, { bg: c }); if (b.rnd() < 0.6) b.box(W - 0.7, 0.04, 1.15, pick(b, CANVAS), cx, 2.66, 0.62, { mat: 'cloth', rx: 0.42 });
      for (let y = 4; y < h - 1.4; y += 1.9) for (const s of [-0.28, 0, 0.28]) { b.box(1, 1.4, 0.05, o.lit && b.rnd() < 0.5 ? '#ffdf9e' : '#27343a', cx + s * W, y, 0.01, { mat: 'dark' }); b.box(1.15, 0.09, 0.14, '#d9d4c8', cx + s * W, y - 0.1, 0.03); } x += W;
    }
  },
  /** A room with walls; doors: [side, offset, width, open]. Doors that aren't open have darkness behind them. */
  room(b, w, d, h, o = {}) {
    const { wall = 'plaster', tint = '#e6e0d2', ceil = '#efece4', doors = [], trim = '#c9c2b2' } = o;
    for (const [k, L, x, z, ry] of [['n', w, 0, -d / 2, 0], ['s', w, 0, d / 2, Math.PI], ['w', d, -w / 2, 0, Math.PI / 2], ['e', d, w / 2, 0, -Math.PI / 2]]) b.at(x, z, ry, () => {
      const cuts = doors.filter((q) => q[0] === k).sort((a, c) => a[1] - c[1]); let from = -L / 2;
      for (const [, at, dw, open] of [...cuts, [k, L / 2, 0]]) { const to = at - dw / 2, len = to - from; if (len > 0.05) { b.box(len, h, 0.16, tint, from + len / 2, 0, -0.08, { tex: wall, solid: true, noShadow: true }); b.box(len, 0.1, 0.02, trim, from + len / 2, 0, 0.01); } if (dw) { b.box(dw, h - 2.2, 0.16, tint, at, 2.2, -0.08, { tex: wall, noShadow: true }); for (const s of [-1, 1]) b.box(0.08, 2.2, 0.2, trim, at + s * dw / 2, 0, -0.08); if (!open) b.box(dw, 2.2, 0.03, '#2a2622', at, 0, -0.6, { solid: true }); } from = at + dw / 2; }
    });
    if (ceil) b.box(w + 0.3, 0.1, d + 0.3, ceil, 0, h, 0, { noShadow: true });
  },
  kitchen(b, n = 4, o = {}) { const w = n * 0.62; b.box(w, 0.88, 0.62, o.color ?? '#dcd8cd', 0, 0, 0, { solid: true, mat: 'gloss' }); b.box(w + 0.03, 0.04, 0.66, '#55585a', 0, 0.88, 0.01, { mat: 'gloss' }); b.box(w, 0.7, 0.34, o.color ?? '#dcd8cd', 0, 1.5, -0.14, { mat: 'gloss' }); for (let i = 1; i < n; i++) { b.box(0.012, 0.8, 0.01, '#8f8b80', -w / 2 + i * 0.62, 0.05, 0.312); b.box(0.012, 0.66, 0.01, '#8f8b80', -w / 2 + i * 0.62, 1.52, 0.032); } b.box(0.5, 0.03, 0.4, '#b9bdbf', -w / 2 + 0.7, 0.915, 0, { mat: 'metal' }); b.bar([-w / 2 + 0.7, 0.92, -0.2], [-w / 2 + 0.7, 1.18, -0.12], 0.015, '#c5c8ca'); for (let i = 0; i < 3; i++) b.cyl(0.04, 0.2, pick(b, ['#3f7f4f', '#c4452f', '#e9e2d2', '#365f8c']), w / 2 - 0.2 - i * 0.12, 0.92, -0.15, { mat: 'gloss' }); },
  stove(b) { b.box(0.62, 0.9, 0.62, '#e8e8e4', 0, 0, 0, { solid: true, mat: 'gloss' }); b.box(0.62, 0.02, 0.6, '#1c1e1f', 0, 0.9, 0, { mat: 'gloss' }); b.box(0.46, 0.36, 0.02, '#1c1e1f', 0, 0.32, 0.315, { mat: 'dark' }); b.cyl(0.13, 0.13, '#8d9294', -0.14, 0.92, 0.12, { mat: 'metal' }); b.box(0.62, 0.16, 0.05, '#dcdcd8', 0, 0.92, -0.29); },
  fridge(b) { b.box(0.7, 1.75, 0.68, '#dfe1df', 0, 0, 0, { solid: true, mat: 'gloss' }); b.box(0.7, 0.015, 0.01, '#777', 0, 1.15, 0.345); for (const y of [0.75, 1.3]) b.box(0.03, 0.3, 0.05, '#9da1a2', -0.27, y, 0.36, { mat: 'metal' }); },
  lifeguard(b) { for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) b.bar([x * 1.5, 0, z * 1.5], [x, 1.9, z], 0.04, '#e8e6dc', { mat: 'matte' }); b.box(0.9, 0.06, 0.8, '#c4362b', 0, 1.9, 0); b.box(0.9, 0.7, 0.06, '#c4362b', 0, 1.96, -0.4); b.solid(1.2, 1.2); },
  buoy(b, y = 1.1) { b.box(0.1, 1.7, 0.1, '#e8e6dc', 0, 0, 0, { solid: true }); b.put(new THREE.TorusGeometry(0.3, 0.075, 10, 24), '#e2571e', 0, y + 0.2, 0.1); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; b.ball(0.085, '#f2f2ee', Math.cos(a) * 0.3, y + 0.2 + Math.sin(a) * 0.3, 0.1); } },
  boat(b, L = 11, color = '#b3322b') { b.slab([[-L / 2, 0.55], [-L / 2 + 0.7, 0.05], [L / 2 - 0.7, 0.05], [L / 2, 0.6], [L / 2 - 0.4, 0.42], [-L / 2 + 0.4, 0.42]], 1.05, color, 0, 0, 0, { mat: 'gloss' }); b.box(L - 1.6, 0.04, 0.95, '#3a2c20', 0, 0.42, 0); for (let i = 0; i < L - 2; i++) b.box(0.2, 0.05, 1, '#d9c9a4', -L / 2 + 1.4 + i, 0.46, 0); },
  sled(b, color = '#c4362b') { b.slab([[-0.6, 0.02], [0.45, 0.02], [0.68, 0.24], [0.62, 0.26], [0.42, 0.08], [-0.6, 0.08]], 0.44, color, 0, 0, 0, { mat: 'gloss' }); },
  sleigh(b, color) { parts.sled(b, color); b.box(0.32, 0.5, 0.36, pick(b, ['#2b5c8a', '#6a3f73', '#2f6b4a', '#d9a02f']), -0.15, 0.08, 0, { mat: 'cloth' }); b.box(0.5, 0.16, 0.32, '#22282f', 0.18, 0.1, 0, { mat: 'cloth' }); b.ball(0.13, '#b3322b', -0.12, 0.72, 0); },
  fire(b) { for (let i = 0; i < 12; i++) { const a = i * 0.524; b.ball(0.17, '#77736c', Math.cos(a) * 0.65, 0.08, Math.sin(a) * 0.65, { n: 7 }); } for (let i = 0; i < 4; i++) b.bar([Math.cos(i * 1.57) * 0.4, 0.05, Math.sin(i * 1.57) * 0.4], [0, 0.42, 0], 0.06, '#2d2018', { mat: 'matte' }); b.solid(1.4, 1.4); },
  rock(b, r, x, z, y = 0, color = '#807a70') { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(p.getX(i) * 7.1 + p.getY(i) * 5.3 + p.getZ(i) * 9.7 + r * 13)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); } g.computeVertexNormals(); b.put(g, color, x, y + r * 0.2, z, { ry: b.rnd() * 6 }); if (r > 0.35 && y < 0.6) b.solid(r * 1.5, r * 1.5, x, z); },
};

/* ---------- trees, water, distant things ---------- */
const TREES = { summer: [0.62, 0.72, 0.5], autumn: [1.6, 0.75, 0.25], evergreen: [0.4, 0.55, 0.42] };
/** list: [x, z, size, y]. Winter trees keep only their branches. */
export function trees(list, season = 'summer') {
  const { T, GEO } = art(), g = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  const mats = { trunk: new THREE.MeshStandardMaterial({ map: T.bark_color, normalMap: T.bark_normal, roughness: 0.95 }), branch: new THREE.MeshStandardMaterial({ color: '#6d6152', roughness: 1 }), ...(season !== 'winter' && { leaf: foliage(T.leaf, { color: new THREE.Color(...TREES[season]) }, 0.12) }) };
  for (const [k, geo] of Object.entries(GEO.tree)) if (mats[k]) { const im = new THREE.InstancedMesh(geo, mats[k], list.length); list.forEach(([x, z, s, y = 0], i) => { q.setFromAxisAngle(UP, x * 3.7 + z); im.setMatrixAt(i, M.compose(new V3(x, y - 0.06, z), q, new V3(s, s, s))); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); }
  return g;
}
export function shrubs(list) { const { T } = art(), m = { shrubLeaf: foliage(T.shrub, { color: new THREE.Color(0.75, 0.88, 0.62) }, 0.012), shrubStem: new THREE.MeshStandardMaterial({ color: '#5e4c3a', roughness: 1 }) }, g = new THREE.Group(); list.forEach(([x, z, k], i) => { const o = model(i % 2 ? 'shrubA' : 'shrubB', m); o.position.set(x, -0.05, z); o.scale.setScalar(k); o.rotation.y = x * 5; g.add(o); }); return g; }
let ripple;
export function water(w, d, color, o = {}) {
  ripple ??= (() => { const t = canvasTex(256, 256, (c, n) => { const im = c.createImageData(n, n), W = Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, k = 2 + (i % 13) * 1.7; return [Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k * 1.6), i * 1.3, 1.5 / (2 + k * 0.5)]; }), f = (x, y) => W.reduce((t, [a, b, p, g]) => t + g * Math.sin(((x * a + y * b) / n) * 6.283 + p), 0); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; im.data[i] = 128 + (f(x + 1, y) - f(x - 1, y)) * 90; im.data[i + 1] = 128 + (f(x, y + 1) - f(x, y - 1)) * 90; im.data[i + 2] = 230; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  const n = ripple.clone(); n.repeat.set(w / (o.scale ?? 16), d / (o.scale ?? 11)); n.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0.15, normalMap: n, normalScale: new THREE.Vector2((o.wave ?? 0.5) * 0.6, (o.wave ?? 0.5) * 0.6), transparent: !!o.clear, opacity: o.clear ?? 1 })); m.receiveShadow = true;
  m.userData.tick = (t) => { n.offset.set(t * 0.012, t * 0.02); }; return m;
}
/** A far line of trees or roofs, so the ground doesn't end in nothing. */
export function skyline(kind, color, r = 95, h = 13) {
  const t = canvasTex(2048, 128, (c, w, H) => { c.fillStyle = '#fff'; let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; if (kind === 'town') for (let x = 0; x < w; ) { const W = 30 + rnd() * 70, y = 20 + rnd() * 62; c.fillRect(x, H - y, W, y); x += W * 0.96; } else for (let x = -20; x < w + 20; x += 7) { const y = 34 + 26 * Math.sin(x * 0.0123) + rnd() * 30; c.beginPath(); c.ellipse(x, H - y * 0.72, 9 + rnd() * 13, 9 + rnd() * 12, 0, 0, 7); c.fill(); c.fillRect(x - 9, H - y * 0.72, 18, H); } });
  t.wrapS = THREE.RepeatWrapping; t.repeat.x = 3; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), new THREE.MeshLambertMaterial({ map: t, color, alphaTest: 0.5, side: THREE.BackSide })); m.position.y = h / 2 - 0.6; return m;
}
export { pick as choose };
