// Shared parts for every place: ground, buildings, stalls, furniture, vehicles. Everything still is merged by material, so a whole place draws in a few dozen calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { art, foliage, canvasTex, metres, model } from './park.js';
import { thinLeaves } from './toronto/parts-downtown.js';
import { vehicle, surfaces, FINISH, SIZE } from './vehicles.js';

const PI2 = Math.PI / 2, V3 = THREE.Vector3, UP = new V3(0, 1, 0), loader = new THREE.TextureLoader(), tex = new Map();
let base = 'assets/places/';
export const setBase = (b) => (base = b);
/** Ground and wall textures, fetched only when a place uses them. */
export async function loadGround(names) {
  await Promise.all(names.flatMap((n) => ['color', 'normal'].map(async (k) => {
    const f = `${n}_${k}`; if (tex.has(f)) return; const t = await loader.loadAsync(`${base}${f}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'color') t.colorSpace = THREE.SRGBColorSpace; tex.set(f, t);
  })));
}
/** One already fetched by loadGround(), or nothing. */
export const fetched = (n) => tex.get(n);
const PARK = { grass: ['grass_color', 'grass_normal'], paving: ['pave_color', 'pave_normal'], brick: ['brick_color', null], wood: ['wood_color', null] };
const pair = (n) => { const p = PARK[n]; return p ? p.map((x) => (x ? art().T[x] : null)) : [tex.get(n + '_color'), tex.get(n + '_normal')]; };
/** Texture repeats per metre, roughness, and a tint that evens out how bright the photographs are. */
const TEX = { grass: [0.42, 1, '#d9d2b0'], paving: [0.5, 0.95, '#ffffff'], brick: [0.55, 0.93, '#ffffff'], wood: [0.6, 0.6, '#ffffff'], asphalt: [0.22, 0.95, '#ffffff'], concrete: [0.35, 0.92, '#ffffff'], snow: [0.3, 0.8, '#ffffff'], sand: [0.6, 1, '#ffffff'], leaves: [0.4, 1, '#ffffff'], boards: [0.55, 0.5, '#ffffff'], tiles: [0.5, 0.35, '#ffffff'], gravel: [0.35, 1, '#ffffff'], plaster: [0.4, 0.95, '#ffffff'] };
const LIFT = { grass: 1.15, brick: 1.1, paving: 1.6 };
const PLAIN = { matte: { roughness: 0.88 }, gloss: { roughness: 0.32, metalness: 0.05 }, metal: { roughness: 0.42, metalness: 0.75 }, cloth: { roughness: 0.95, side: THREE.DoubleSide }, glass: { roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }, dark: { roughness: 0.08, metalness: 0.7, envMapIntensity: 1.3 }, water: { roughness: 0.1, metalness: 0.1 } };

/** Ground that doesn't repeat: a second, shifted copy of the photograph is blended in by patches, and the whole is a little lighter here and darker there. Paving, tiles and boards keep their joints and only get the second part. */
const PATCHY = /^(grass|asphalt|concrete|snow|sand|leaves|gravel|plaster)$/, VARY = { grass: 0.34, plaster: 0.08, tiles: 0.06, boards: 0.12, snow: 0.1, concrete: 0.2 };
function vary(m, t) {
  const patchy = PATCHY.test(t), k = VARY[t] ?? 0.24; m.onBeforeCompile = (s) => {
    s.fragmentShader = `float vh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(vh(i), vh(i + vec2(1, 0)), f.x), mix(vh(i + vec2(0, 1)), vh(i + vec2(1, 1)), f.x), f.y); }\nfloat vMix; vec2 vShift(vec2 u) { return u * 0.83 + vec2(0.37, 0.61); }\n` + s.fragmentShader
      .replace('#include <map_fragment>', `float vA = vn(vMapUv * 0.31), vB = vn(vMapUv * 1.7 + 9.0); vMix = ${patchy ? 'smoothstep(0.36, 0.64, vA * 0.72 + vB * 0.28)' : '0.0'}; vec4 vTex = texture2D(map, vMapUv); ${patchy ? 'vTex = mix(vTex, texture2D(map, vShift(vMapUv)), vMix);' : ''}
        float vC = vn(vMapUv * 0.13 + 3.0) * 0.6 + vB * 0.4; vTex.rgb *= 1.0 + (vC - 0.5) * ${(k * 2).toFixed(2)}; ${t === 'grass' ? 'float vL = dot(vTex.rgb, vec3(0.3, 0.6, 0.1)); vTex.rgb = mix(vTex.rgb, vL * mix(vec3(0.98, 1.06, 0.72), vec3(1.3, 1.12, 0.66), smoothstep(0.4, 0.8, vC)), 0.62);' : ''} diffuseColor *= vTex;`)
      .replace('#include <normal_fragment_maps>', patchy ? THREE.ShaderChunk.normal_fragment_maps.replace(/texture2D\( normalMap, vNormalMapUv \)/g, 'mix(texture2D(normalMap, vNormalMapUv), texture2D(normalMap, vShift(vNormalMapUv)), vMix)') : '#include <normal_fragment_maps>');
  }; m.customProgramCacheKey = () => 'vary' + patchy + k + (t === 'grass'); return m;
}

export class Build {
  constructor({ low = false, wet = 0, rnd }) { Object.assign(this, { low, wet, rnd, parts: new Map(), solids: [], extras: new THREE.Group(), heights: [], m: new THREE.Matrix4(), yaw: 0 }); }
  /** Build something somewhere else: everything placed inside fn is moved and turned with it. */
  at(x, z, yaw, fn, y = 0) { const m = this.m.clone(), a = this.yaw; this.m.multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z)); this.yaw += yaw; fn(this); this.m = m; this.yaw = a; return this; }
  put(g, color, x = 0, y = 0, z = 0, o = {}) {
    if (FINISH[o.mat ?? 'matte'] && !o.tex) return this.raw(finished(g, o.mat ?? 'matte', color), x, y, z, o);
    const k = o.tex ? `${o.tex}:${o.k ?? TEX[o.tex][0]}` : o.mat, q = metres(g, o.tex ? (o.k ?? TEX[o.tex][0]) : 1, o.rot); for (const n of Object.keys(q.attributes)) if (!/^(position|normal|uv)$/.test(n)) q.deleteAttribute(n);
    if (o.own) { const u = q.attributes.uv, p = q.attributes.position; q.computeBoundingBox(); const B = q.boundingBox; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - B.min.x) / (B.max.x - B.min.x), (p.getZ(i) - B.min.z) / (B.max.z - B.min.z)); }
    const c = new THREE.Color(color), n = q.attributes.position.count, a = new Float32Array(n * 3); if (o.tex) c.multiplyScalar(LIFT[o.tex] ?? 1); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3));
    q.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), new V3(1, 1, 1))).applyMatrix4(this.m);
    const key = k + (o.noShadow ? '|n' : ''); if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key).push(q); return this;
  }
  /** A shape that already carries its own colours and finishes (see vehicles.js). Everything of this kind in a place is one draw call. */
  raw(g, x = 0, y = 0, z = 0, o = {}) {
    g.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), new V3(1, 1, 1))).applyMatrix4(this.m);
    const key = 'surface' + (o.noShadow ? '|n' : ''); if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key).push(g); return this;
  }
  /** A box with rounded edges, for cushions, appliances and anything handled. */
  round(w, h, d, r, color, x = 0, y = 0, z = 0, o = {}) { if (o.solid) this.solid(w, d, x, z, o.ry); return this.put(this.low ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, o.n ?? 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), color, x, y + h / 2, z, o); }
  /** Something flat with a picture on it. The picture is drawn once and kept: key names it. draw(c, w, h). glow: lit from behind. */
  picture(key, w, h, draw, x, y, z, o = {}) { const t = picture(key, w, h, draw, o.px), m = o.glow ? new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color().setScalar(o.glow) }) : new THREE.MeshStandardMaterial({ map: t, roughness: o.rough ?? 0.7, side: o.both ? THREE.DoubleSide : THREE.FrontSide }), q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.receiveShadow = !o.glow; if (o.flat) q.geometry.rotateX(-Math.PI / 2); return this.add(q, x, y, z, o.ry ?? 0); }
  /** A soft dark patch where something stands. */
  shade(w, d, x = 0, z = 0, o = {}) { return this.low ? this : this.put(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), '#ffffff', x, o.y ?? 0.006, z, { mat: 'shade', noShadow: true, ry: o.ry, own: true }); }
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
      const m = k === 'surface' ? surfaces() : k === 'shade' ? new THREE.MeshBasicMaterial({ color: '#000', alphaMap: shadeTex(), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) : tx ? vary(new THREE.MeshStandardMaterial({ map: tx[0], normalMap: this.low ? null : tx[1], roughness: wet ? 0.28 : TEX[t][1], vertexColors: true }), t) : new THREE.MeshStandardMaterial({ vertexColors: true, ...PLAIN[k] }); if (wet) m.color.setScalar(0.62);
      const o = new THREE.Mesh(mergeGeometries(list), m); list.forEach((x) => x.dispose()); o.castShadow = !n && k !== 'glass'; o.receiveShadow = true; if (k === 'glass') o.renderOrder = 3; if (k === 'shade') { o.renderOrder = 1; o.receiveShadow = false; } g.add(o);
    }
    return g;
  }
}
/** Give a plain shape its colour and finish, the way vehicles.js does. */
function finished(g, mat, color) {
  const q = g.index ? g.toNonIndexed() : g.clone(), n = q.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3), u = new Float32Array(n * 2), [R, M] = FINISH[mat]; if (g.index) g.dispose(); for (const k of Object.keys(q.attributes)) if (!/^(position|normal)$/.test(k)) q.deleteAttribute(k);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; u[i * 2] = R; u[i * 2 + 1] = M; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return q;
}
let SHADE; const shadeTex = () => (SHADE ??= canvasTex(64, 64, (c, n) => { const im = c.createImageData(n, n), f = (v) => { const t = Math.min(1, (1 - Math.abs(v / 31.5 - 1)) * 1.6); return t * t * (3 - 2 * t); }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, v = 255 * f(x) * f(y); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, false));
const pictures = new Map(), picture = (key, w, h, draw, px = 200) => { if (!pictures.has(key)) pictures.set(key, canvasTex(Math.round(Math.min(1024, w * px)), Math.round(Math.min(1024, h * px)), draw)); return pictures.get(key); };
const signs = new Map();
function sign(t, ratio, { bg = '#24473b', fg = '#f6f4ec', font = 600 } = {}) {
  const key = [t, ratio.toFixed(2), bg, fg].join(); if (signs.has(key)) return signs.get(key);
  const h = 128, w = Math.min(1024, Math.round(h * ratio)), s = canvasTex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; const L = t.split('\n'); let z = (h * 0.62) / L.length; c.font = `${font} ${z}px Archivo, Arial, sans-serif`; const m = Math.max(...L.map((x) => c.measureText(x).width)); if (m > w * 0.9) z *= (w * 0.9) / m; c.font = `${font} ${z}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; L.forEach((x, i) => c.fillText(x, w / 2, h / 2 + (i - (L.length - 1) / 2) * z * 1.2 + z * 0.06)); });
  s.wrapS = s.wrapT = THREE.ClampToEdgeWrapping; signs.set(key, s); return s;
}
const pick = (b, a) => a[Math.floor(b.rnd() * a.length)];
export const CANVAS = ['#b3322b', '#2b5c8a', '#e8e4d8', '#2f6b4a', '#d9a02f', '#6a3f73'], CARS = ['#8f1d1f', '#23374f', '#c9ccce', '#1d1f22', '#e9e9e6', '#4a6a57', '#7c8084', '#a8842f'];

/* ---------- drawings ---------- */
const galley = (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f2dfb4'); q.addColorStop(1, '#7d7f7e'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#aeb3b5'; g.fillRect(0, h * 0.5, w, h * 0.5); g.fillStyle = '#5d6264'; for (let i = 0; i < 5; i++) g.fillRect(i * w * 0.2 + 8, h * 0.56, w * 0.17, h * 0.36); for (let i = 0; i < 24; i++) { g.fillStyle = ['#b8392e', '#e2a52d', '#3f7f5b', '#e9e2d2', '#7a4526'][i % 5]; g.fillRect(10 + i * w * 0.04, h * (0.27 + (i % 2) * 0.02), w * 0.026, h * 0.17); } g.fillStyle = '#7d8385'; g.fillRect(0, h * 0.45, w, 5); for (const [x, c, s, a] of [[0.3, '#24282b', '#8a5a3c', '#c4261d'], [0.68, '#f2efe8', '#d9a98a', '#24282b']]) { g.fillStyle = c; g.beginPath(); g.roundRect(w * x - 34, h * 0.36, 68, h, 18); g.fill(); g.fillStyle = s; g.beginPath(); g.ellipse(w * x, h * 0.23, 17, 21, 0, 0, 7); g.fill(); g.fillStyle = a; g.fillRect(w * x - 19, h * 0.08, 38, 14); } };
const menu = (n) => (g, w, h) => { g.fillStyle = '#1e2422'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd24d'; g.textAlign = 'center'; g.font = `700 ${h * 0.12}px Archivo, Arial, sans-serif`; g.fillText('MENU', w / 2, h * 0.16); for (let i = 0; i < 9; i++) { g.fillStyle = i % 4 ? '#e9e2d0' : '#ffd24d'; g.fillRect(w * 0.1, h * (0.25 + i * 0.078), w * (0.34 + ((i * 7 + n.length) % 5) * 0.055), h * 0.02); g.fillRect(w * 0.78, h * (0.25 + i * 0.078), w * 0.12, h * 0.02); } };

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
  table(b, w = 1.8, d = 0.75, color = '#d9d6cc', x = 0, z = 0) { b.round(w, 0.035, d, 0.012, color, x, 0.715, z, { solid: true, mat: 'gloss', n: 1 }); b.box(w - 0.12, 0.05, 0.02, '#6f7476', x, 0.665, z + d / 2 - 0.1); b.box(w - 0.12, 0.05, 0.02, '#6f7476', x, 0.665, z - d / 2 + 0.1); for (const i of [-1, 1]) for (const j of [-1, 1]) b.bar([x + i * (w / 2 - 0.1), 0, z + j * (d / 2 - 0.06)], [x + i * (w / 2 - 0.12), 0.71, z + j * (d / 2 - 0.1)], 0.015, '#8a8e90'); b.shade(w + 0.5, d + 0.5, x, z); },
  round(b, r = 0.8, cloth = '#ebe6da', o = {}) { // a round table under a cloth that hangs in folds
    b.cyl(r, 0.012, cloth, 0, 0.738, 0, { n: 32, mat: 'cloth' }); { const g = new THREE.CylinderGeometry(r, r * 1.06, 0.6, b.low ? 24 : 72, 3, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + ((0.75 - 0.3 - p.getY(i) - 0.15) / 0.6) * 0.055 * Math.sin(a * 12) + 0.012 * Math.sin(a * 5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); b.put(g, cloth, 0, 0.45, 0, { mat: 'cloth' }); }
    b.solid(r * 1.75, r * 1.75); b.shade(r * 3, r * 3); b.cyl(0.045, 0.2, '#8fae9a', 0, 0.75, 0, { mat: 'gloss', top: 0.07 }); const f = pick(b, ['#c4576a', '#e0b13e', '#f4efe6']); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.03 + 0.012 * i; b.ball(0.05, i % 3 ? f : '#e9e4d6', Math.cos(a) * k, 1.05 - k * 0.6 + (i % 2) * 0.03, Math.sin(a) * k, { n: 7 }); if (i % 2) b.ball(0.055, '#5b7a45', Math.cos(a) * k * 1.2, 0.96, Math.sin(a) * k * 1.2, { n: 6, sy: 0.7 }); }
    for (let i = 0; i < (o.places ?? 6); i++) { const a = i * 1.047 + 0.3, X = Math.cos(a), Z = Math.sin(a); b.cyl(0.125, 0.014, '#f7f5ef', X * r * 0.74, 0.75, Z * r * 0.74, { mat: 'gloss', n: 20, top: 0.135 }); b.cyl(0.08, 0.004, '#e3e0d8', X * r * 0.74, 0.765, Z * r * 0.74, { mat: 'gloss', n: 16 }); if (i % 3) b.ball(0.05, pick(b, ['#a8653a', '#7f9a4e', '#c99a4a']), X * r * 0.74, 0.775, Z * r * 0.74, { n: 8, sy: 0.45 }); b.cyl(0.032, 0.11, '#cfe2e6', Math.cos(a + 0.33) * r * 0.55, 0.75, Math.sin(a + 0.33) * r * 0.55, { mat: 'glass', top: 0.036 }); for (const e of [-0.2, 0.2]) b.box(0.014, 0.004, 0.17, '#c9cdd0', Math.cos(a + e / r / 0.85) * r * 0.76, 0.752, Math.sin(a + e / r / 0.85) * r * 0.76, { mat: 'metal', ry: PI2 - a }); }
  },
  chair(b, color = '#7a2f2a', leg = '#b9a15a') { b.soft(); b.round(0.42, 0.065, 0.42, 0.028, color, 0, 0.385, 0, { mat: 'cloth' }); b.round(0.38, 0.36, 0.04, 0.018, color, 0, 0.53, -0.225, { mat: 'cloth', rx: -0.08 }); for (const x of [-0.19, 0.19]) { b.bar([x, 0, 0.2], [x, 0.4, 0.18], 0.011, leg); b.bar([x, 0, -0.25], [x, 0.42, -0.2], 0.011, leg); b.bar([x, 0.4, -0.2], [x, 0.93, -0.245], 0.011, leg); b.bar([x, 0.38, 0.18], [x, 0.38, -0.2], 0.009, leg); } b.bar([-0.19, 0.93, -0.245], [0.19, 0.93, -0.245], 0.011, leg); },
  picnic(b) { const w = '#8b6a48'; b.box(1.8, 0.05, 0.75, w, 0, 0.72, 0, { tex: 'wood', solid: true }); for (const z of [-0.72, 0.72]) b.box(1.8, 0.05, 0.28, w, 0, 0.4, z, { tex: 'wood' }); for (const x of [-0.65, 0.65]) { b.box(0.07, 0.06, 1.5, w, x, 0.34, 0, { tex: 'wood' }); for (const s of [-1, 1]) b.bar([x, 0, s * 0.55], [x, 0.72, s * 0.2], 0.035, w, { mat: 'matte' }); } },
  bench(b, w = 1.7) { for (const z of [-0.17, -0.055, 0.06, 0.175]) b.box(w, 0.035, 0.1, z > 0 ? '#8d6746' : '#86603f', 0, 0.385, z); for (const y of [0.55, 0.67, 0.79]) b.box(w, 0.09, 0.03, '#8a6442', 0, y, -0.28 - (y - 0.55) * 0.25, { rx: -0.22 }); for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) { const c = '#26292a'; b.bar([x, 0, 0.2], [x, 0.38, 0.16], 0.022, c); b.bar([x, 0, -0.3], [x, 0.38, -0.2], 0.022, c); b.bar([x, 0.37, 0.2], [x, 0.37, -0.24], 0.02, c); b.bar([x, 0.36, -0.22], [x, 0.9, -0.37], 0.02, c); b.bar([x, 0.62, -0.3], [x, 0.6, 0.12], 0.02, c); b.bar([x, 0.6, 0.12], [x, 0.38, 0.17], 0.02, c); } b.shade(w + 0.5, 1); },
  plank(b, w = 2.4, color = '#8b6a48') { b.box(w, 0.06, 0.36, color, 0, 0.36, 0, { tex: 'wood' }); for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) b.box(0.08, 0.36, 0.3, '#4c4f50', x, 0, 0); },
  sofa(b, color = '#5d6b73') {
    const o = { mat: 'cloth' }, d = new THREE.Color(color).multiplyScalar(0.86), l = new THREE.Color(color).multiplyScalar(1.08); b.round(2.36, 0.2, 0.92, 0.04, d, 0, 0.1, -0.12, o); for (const x of [-0.5, 0.5]) { b.round(0.985, 0.17, 0.76, 0.065, l, x, 0.26, 0.02, { ...o, n: 3 }); b.round(0.97, 0.46, 0.2, 0.085, color, x, 0.42, -0.36, { ...o, rx: -0.14, n: 3 }); }
    b.round(2.1, 0.72, 0.18, 0.06, d, 0, 0.14, -0.52, { ...o, solid: true }); for (const x of [-1.1, 1.1]) { b.round(0.22, 0.5, 0.96, 0.08, color, x, 0.12, -0.12, { ...o, solid: true, n: 3 }); for (const z of [-0.48, 0.26]) b.cyl(0.025, 0.1, '#3a2a1c', x * 0.96, 0, z, { top: 0.035, n: 8 }); }
    b.round(0.42, 0.4, 0.14, 0.065, '#c98a2b', -0.74, 0.43, -0.2, { ...o, rx: -0.3, rz: 0.12, n: 3 }); b.round(0.4, 0.38, 0.13, 0.06, '#d9d2c2', 0.76, 0.43, -0.2, { ...o, rx: -0.28, rz: -0.1, n: 3 }); b.shade(2.9, 1.5, 0, -0.1);
  },
  barrier(b, w = 2.2) { const c = '#a9aeb0'; for (const y of [0.15, 1.05]) b.bar([-w / 2, y, 0], [w / 2, y, 0], 0.02, c); for (let i = 0; i <= 10; i++) b.bar([-w / 2 + (w * i) / 10, 0.15, 0], [-w / 2 + (w * i) / 10, 1.05, 0], i % 10 ? 0.007 : 0.02, c, { n: 5 }); for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) b.box(0.05, 0.04, 0.6, c, x, 0, 0, { mat: 'metal' }); b.solid(w, 0.12); },
  cone(b) { b.box(0.36, 0.03, 0.36, '#1d1f20'); b.cyl(0.13, 0.62, '#e2571e', 0, 0.03, 0, { top: 0.025 }); b.cyl(0.092, 0.13, '#f2f2ee', 0, 0.26, 0, { top: 0.072 }); },
  bin(b, color = '#3c5a48') { b.cyl(0.27, 0.82, color, 0, 0.05, 0, { solid: true, top: 0.31, mat: 'gloss', n: 20 }); b.cyl(0.24, 0.05, '#1d2123', 0, 0, 0, { n: 16 }); for (const y of [0.18, 0.72]) b.cyl(0.285 + y * 0.045, 0.03, '#22282a', 0, y, 0, { n: 20 }); b.cyl(0.335, 0.05, '#22282a', 0, 0.87, 0, { n: 20 }); b.put(new THREE.SphereGeometry(0.33, 18, 6, 0, 7, 0, PI2 / 1.25), '#2b3234', 0, 0.86, 0, { mat: 'gloss' }); b.box(0.32, 0.13, 0.06, '#0d0f10', 0, 0.96, 0.27, { rx: -0.45 }); b.shade(1.1, 1.1); },
  toilet(b, color = '#2c6f8f') { const d = new THREE.Color(color).multiplyScalar(0.82); b.box(1.1, 2.05, 1.1, color, 0, 0.1, 0, { solid: true, mat: 'gloss' }); b.box(1.16, 0.12, 1.2, '#4c5356', 0, 0, 0); for (const x of [-0.53, 0.53]) for (const z of [-0.53, 0.53]) b.box(0.09, 2.1, 0.09, d, x, 0.08, z, { mat: 'gloss' }); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) b.box(0.02, 1.5, 0.09, d, e * 0.555, 0.3, -0.33 + i * 0.22, { mat: 'gloss' }); b.slab([[-0.6, 0], [0.6, 0], [0.5, 0.13], [0.2, 0.2], [-0.2, 0.2], [-0.5, 0.13]], 1.2, '#e9ebe8', 0, 2.14, 0, { mat: 'gloss' }); b.box(0.78, 1.84, 0.03, '#e6e9e8', 0, 0.16, 0.555, { mat: 'gloss' }); b.box(0.62, 1.1, 0.02, '#d4d9d8', 0, 0.62, 0.572, { mat: 'gloss' }); b.box(0.05, 0.16, 0.05, '#1f2426', 0.29, 1.02, 0.59); b.box(0.13, 0.07, 0.02, '#1f7a45', 0.27, 1.27, 0.585); for (let i = 0; i < 5; i++) b.box(0.5, 0.012, 0.02, '#23282a', 0, 1.84 + i * 0.028, 0.58); b.cyl(0.05, 0.35, '#e4e6e4', -0.4, 2.2, -0.42, { n: 8 }); b.shade(1.8, 1.8); },
  lamp(b, lit) { const c = '#33383a'; b.cyl(0.13, 0.55, c, 0, 0, 0, { solid: true, mat: 'metal', top: 0.085, n: 10 }); b.cyl(0.16, 0.06, c, 0, 0, 0, { mat: 'metal', n: 10 }); b.cyl(0.062, 5.2, c, 0, 0.5, 0, { mat: 'metal', top: 0.042, n: 10 }); b.bar([0, 5.55, 0], [0, 5.82, 0.55], 0.03, c); b.bar([0, 5.82, 0.55], [0, 5.84, 1.05], 0.03, c); b.round(0.22, 0.08, 0.56, 0.035, c, 0, 5.78, 1.24, { mat: 'metal', n: 1 }); if (lit) b.glow(0.16, 0.02, 0.42, '#ffe2b0', 0, 5.775, 1.24, 3); else b.box(0.16, 0.012, 0.42, '#e4e6e2', 0, 5.77, 1.24, { mat: 'gloss' }); b.shade(0.8, 0.8); },
  crates(b, n = 3) { for (let i = 0; i < n; i++) b.box(0.5, 0.32, 0.38, pick(b, ['#9a7446', '#2f5f8c', '#77543a']), (i % 2) * 0.53, Math.floor(i / 2) * 0.33, 0, { ry: (b.rnd() - 0.5) * 0.2 }); b.solid(1.05, 0.42, 0.26, 0); },
  stall(b, name, color) {
    b.box(3.2, 1, 0.7, '#cbb894', 0, 0, 0.95, { tex: 'wood', solid: true }); b.box(3.3, 0.05, 0.85, '#7a5c3c', 0, 1, 0.95, { tex: 'wood' }); parts.tent(b, 3.4, 2.8, color, { sign: name });
    b.box(3.2, 1.9, 0.05, '#d8d2c4', 0, 0, -1.3, { mat: 'cloth', solid: true }); for (let i = 0; i < 9; i++) b.box(0.18 + b.rnd() * 0.14, 0.12 + b.rnd() * 0.24, 0.18, pick(b, ['#c4452f', '#e0b13e', '#5c8f4a', '#8c4f86', '#d98a3a', '#e9e2d2']), -1.4 + i * 0.35, 1.05, 0.95 + (b.rnd() - 0.5) * 0.3);
  },
  truck(b, name, color) {
    parts.vehicle(b, 'truck', { color, band: '#efe9dc' }); const x = -0.75; b.box(2.4, 0.95, 0.04, '#2b2522', x, 1.4, 1.12); b.picture('galley', 2.36, 0.91, galley, x, 1.875, 1.146, { rough: 0.5 }); for (const [w, h, X, y] of [[2.52, 0.06, 0, 2.33], [2.52, 0.06, 0, 1.36], [0.06, 1.02, -1.23, 1.36], [0.06, 1.02, 1.23, 1.36]]) b.box(w, h, 0.07, '#c5c9ca', x + X, y, 1.14, { mat: 'metal' });
    b.box(2.5, 0.04, 0.42, '#d5d8d8', x, 1.32, 1.34, { mat: 'metal' }); b.box(2.5, 0.04, 0.95, '#f0ece0', x, 2.4, 1.56, { rx: -0.22 }); for (const e of [-1.18, 1.18]) b.bar([x + e, 1.95, 1.14], [x + e, 2.48, 1.98], 0.012, '#c5c9ca'); b.text(name, 2.6, 0.42, x, 2.56, 1.135, { bg: color, fg: '#fff' }); b.text(name, 2.6, 0.5, x, 1.95, -1.135, { bg: color, fg: '#fff', ry: Math.PI }); for (let i = 0; i < 4; i++) b.cyl(0.03, 0.17, ['#b8261c', '#e2a52d', '#3f7f5b', '#f2efe8'][i], x + 0.7 + i * 0.1, 1.36, 1.38, { n: 7, top: 0.018, mat: 'gloss' }); b.picture('board' + name, 0.6, 0.9, menu(name), x + 1.62, 1.75, 1.135);
  },
  /** kind: sedan, hatch, suv, van, taxi, bus, ambulance or truck. The nose points to +x. o.at: a different place in this frame. */
  vehicle(b, kind, o = {}) { const { solid, ...look } = o, [L, W] = SIZE[kind]; b.raw(vehicle(kind, look).clone()); if (solid !== false) { b.solid(L, W); b.shade(L + 0.9, W + 0.9); } },
  /** An ordinary parked car. Left to itself it is sometimes a hatchback or an SUV. */
  car(b, color, o = {}) { const { kind, solid, ...look } = o, r = b.rnd(); parts.vehicle(b, kind ?? (o.hood || r < 0.45 ? 'sedan' : r < 0.68 ? 'hatch' : 'suv'), { color, ...look, solid }); },
  ambulance(b) { parts.vehicle(b, 'ambulance'); for (const s of [1, -1]) b.text('AMBULANCE', 1.7, 0.3, -1.05, 2.08, s * 1.135, { bg: '#f1f0ea', fg: '#1d4f8a', ry: s > 0 ? 0 : Math.PI }); },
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
const TREES = { summer: [0.62, 0.72, 0.5], autumn: [1.6, 0.75, 0.25], evergreen: [0.4, 0.55, 0.42], spring: [0.85, 1.0, 0.45], blossom: [3.6, 2.1, 2.9], red: [1.9, 0.42, 0.22], gold: [2.0, 1.25, 0.3] };
/** list: [x, z, size, y]. season: summer, spring, autumn, red, gold, blossom, evergreen, or winter, which keeps only the branches. */
export function trees(list, season = 'summer') {
  const { T, GEO } = art(), g = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), geo = { trunk: GEO.tree.trunk, branch: GEO.tree.branch, leaf: thinLeaves() };
  const mats = { trunk: new THREE.MeshStandardMaterial({ map: T.bark_color, normalMap: T.bark_normal, roughness: 0.95 }), ...(season === 'winter' ? { branch: new THREE.MeshStandardMaterial({ color: '#6d6152', roughness: 1 }) } : { leaf: foliage(T.leaf, { color: new THREE.Color(...TREES[season]) }, 0.12) }) };
  // Groups of neighbours, so that the ones behind you aren't drawn.
  const near = new Map(); for (const t of list) { const k = list.length < 9 ? 0 : `${Math.floor(t[0] / 34)},${Math.floor(t[1] / 34)}`; if (!near.has(k)) near.set(k, []); near.get(k).push(t); }
  for (const some of near.values()) for (const k of Object.keys(mats)) { const im = new THREE.InstancedMesh(geo[k], mats[k], some.length); some.forEach(([x, z, s, y = 0], i) => { q.setFromAxisAngle(UP, x * 3.7 + z); im.setMatrixAt(i, M.compose(new V3(x, y - 0.06, z), q, new V3(s, s, s))); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); }
  return g;
}
export function shrubs(list) {
  const { T } = art(), m = { shrubLeaf: foliage(T.shrub, { color: new THREE.Color(0.75, 0.88, 0.62) }, 0.012), shrubStem: new THREE.MeshStandardMaterial({ color: '#5e4c3a', roughness: 1 }) }, g = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  ['shrubB', 'shrubA'].forEach((n, w) => { const some = list.filter((_, i) => i % 2 === w); if (some.length) model(n, m).traverse((o) => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, o.material, some.length); some.forEach(([x, z, k, y = 0], i) => im.setMatrixAt(i, M.compose(new V3(x, y - 0.05, z), q.setFromAxisAngle(UP, x * 5), new V3(k, k, k)))); im.castShadow = im.receiveShadow = true; g.add(im); }); });
  return g;
}
let ripple;
export function water(w, d, color, o = {}) {
  ripple ??= (() => { const t = canvasTex(256, 256, (c, n) => { const im = c.createImageData(n, n), W = Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, k = 2 + (i % 13) * 1.7; return [Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k * 1.6), i * 1.3, 1.5 / (2 + k * 0.5)]; }), f = (x, y) => W.reduce((t, [a, b, p, g]) => t + g * Math.sin(((x * a + y * b) / n) * 6.283 + p), 0); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; im.data[i] = 128 + (f(x + 1, y) - f(x - 1, y)) * 90; im.data[i + 1] = 128 + (f(x, y + 1) - f(x, y - 1)) * 90; im.data[i + 2] = 230; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  const n = ripple.clone(); n.repeat.set(w / (o.scale ?? 16), d / (o.scale ?? 11)); n.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0.15, normalMap: n, normalScale: new THREE.Vector2((o.wave ?? 0.5) * 0.6, (o.wave ?? 0.5) * 0.6), transparent: !!o.clear, opacity: o.clear ?? 1 })); m.receiveShadow = true;
  m.material.addEventListener('dispose', () => n.dispose()); m.userData.tick = (t) => { n.offset.set(t * 0.012, t * 0.02); }; return m;
}
/** The thin edge of a wave, running up the sand and back. Lay it along the shore, water towards z-. */
export function foam(w, d = 1.6) {
  const t = canvasTex(512, 128, (c, W, H) => { c.clearRect(0, 0, W, H); for (let j = 0; j < 3; j++) for (let x = 0; x < W; x += 2) { const y = H * (0.7 - j * 0.2) + Math.sin((x / W) * 6.283 * 2 + j) * 7 + Math.sin((x / W) * 6.283 * 7 + j * 2) * 4 + Math.sin((x / W) * 6.283 * 19) * 2; c.fillStyle = `rgba(255,255,255,${0.75 - j * 0.24})`; c.fillRect(x, y, 2, 3 + 5 * Math.abs(Math.sin(x * 0.19 + j)) * (1 - j * 0.25)); } }); t.wrapS = THREE.RepeatWrapping; t.repeat.x = w / 7;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.6 })); m.renderOrder = 1; m.receiveShadow = true; m.material.addEventListener('dispose', () => t.dispose()); let z0 = null; m.userData.tick = (s) => { z0 ??= m.position.z; const k = Math.sin(s * 0.7); m.position.z = z0 + k * 0.32; m.material.opacity = 0.75 + 0.25 * k; t.offset.x = Math.sin(s * 0.13) * 0.04; }; return m;
}
/** A far line of trees or roofs, so the ground doesn't end in nothing. */
export function skyline(kind, color, r = 95, h = 13) {
  const t = canvasTex(2048, 128, (c, w, H) => { c.fillStyle = '#fff'; let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; if (kind === 'town') for (let x = 0; x < w; ) { const W = 30 + rnd() * 70, y = 20 + rnd() * 62; c.fillRect(x, H - y, W, y); x += W * 0.96; } else for (let x = -20; x < w + 20; x += 7) { const y = 34 + 26 * Math.sin(x * 0.0123) + rnd() * 30; c.beginPath(); c.ellipse(x, H - y * 0.72, 9 + rnd() * 13, 9 + rnd() * 12, 0, 0, 7); c.fill(); c.fillRect(x - 9, H - y * 0.72, 18, H); } });
  t.wrapS = THREE.RepeatWrapping; t.repeat.x = 3; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), new THREE.MeshLambertMaterial({ map: t, color, alphaTest: 0.5, side: THREE.BackSide })); m.material.addEventListener('dispose', () => t.dispose()); m.position.y = h / 2 - 0.6; return m;
}
export { pick as choose };
