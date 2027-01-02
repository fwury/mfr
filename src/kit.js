// Shared parts for every place: ground, buildings, stalls, furniture, vehicles. Everything still is merged by material, so a whole place draws in a few dozen calls.
import { picture as packed } from './textures.js';
import { drawBeds, plantSeason } from './plants.js';
import { drawProps, placeProps } from './props.js';
import { surface, has, loadSurfaces } from './surfaces.js';
import { firstAidTent } from './post.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { art, foliage, canvasTex, metres, model } from './park.js';
import { thinLeaves, thinCards, leaves, winterBranches, clearBelow, HEADROOM } from './toronto/parts-downtown.js';
import { tent, table, stall, snowman } from './market.js';
import { crew, galley, vendor } from './faces.js';
import * as fittings from './fittings.js';
import { blaze } from './fire.js';
import { vehicle, surfaces, FINISH, SIZE } from './vehicles.js';
import { models, MODELS } from './scans.js';
import { roomPane, roomGlass, roomsReady } from './rooms.js';

const PI2 = Math.PI / 2, V3 = THREE.Vector3, UP = new V3(0, 1, 0), tex = new Map();
/** Kept for world.js: pictures now come from one pack, see picture() in textures.js. */
export const setBase = () => {};
/** Ground and wall textures, fetched only when a place uses them. */
export async function loadGround(names) {
  await Promise.all(names.flatMap((n) => ['color', 'normal'].map(async (k) => {
    const f = `${n}_${k}`; if (tex.has(f)) return; const t = await packed(f.startsWith('../') ? f.slice(3) : `places/${f}`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'color') t.colorSpace = THREE.SRGBColorSpace; tex.set(f, t);
  })));
}
/** One already fetched by loadGround(), or nothing. */
export const fetched = (n) => tex.get(n);
const PARK = { grass: ['grass_color', 'grass_normal'], paving: ['pave_color', 'pave_normal'], brick: ['brick_color', null], wood: ['wood_color', null] };
/** Surfaces drawn here instead of photographed: suspended ceiling, painted concrete block, small pool tiles, rubber floor, corrugated metal, carpet. */
const DRAWN = {
  ceiling: (c, n) => { c.fillStyle = '#f3f2ee'; c.fillRect(0, 0, n, n); for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(110,106,96,${0.12 + Math.random() * 0.2})`; c.fillRect(Math.random() * n, Math.random() * n, 1.5, 1.5); } c.strokeStyle = '#d3d1ca'; c.lineWidth = 7; for (const k of [0, n / 2, n]) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, n); c.moveTo(0, k); c.lineTo(n, k); c.stroke(); } },
  block: (c, n) => { c.fillStyle = '#f2f1ed'; c.fillRect(0, 0, n, n); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const x = i * n / 4 + (j % 2) * n / 8, y = j * n / 8, v = 236 + Math.floor(Math.random() * 14); c.fillStyle = `rgb(${v},${v},${v - 3})`; c.fillRect(x + 2, y + 2, n / 4 - 4, n / 8 - 4); c.fillStyle = 'rgba(80,78,70,.2)'; c.fillRect(x, y + n / 8 - 2.5, n / 4, 2.5); c.fillRect(x + n / 4 - 2, y, 2, n / 8); } for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(120,116,106,${Math.random() * 0.13})`; c.fillRect(Math.random() * n, Math.random() * n, 2, 2); } },
  mosaic: (c, n) => { c.fillStyle = '#c3cbca'; c.fillRect(0, 0, n, n); for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const v = 238 + Math.floor(Math.random() * 14); c.fillStyle = `rgb(${v - 3},${v},${v})`; c.fillRect(i * n / 12 + 1.5, j * n / 12 + 1.5, n / 12 - 3, n / 12 - 3); } },
  rubber: (c, n) => { c.fillStyle = '#8b8c8d'; c.fillRect(0, 0, n, n); for (let i = 0; i < 4200; i++) { c.fillStyle = ['#a8a9aa', '#6e6f70', '#c2c0ba', '#7d8288'][i % 4]; c.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 3, 1 + Math.random() * 3); } },
  ribs: (c, n) => { for (let i = 0; i < 8; i++) { const g = c.createLinearGradient(i * n / 8, 0, (i + 1) * n / 8, 0); g.addColorStop(0, '#f4f4f2'); g.addColorStop(0.55, '#e4e4e2'); g.addColorStop(0.62, '#a5a6a6'); g.addColorStop(0.9, '#c9caca'); g.addColorStop(1, '#f4f4f2'); c.fillStyle = g; c.fillRect(i * n / 8, 0, n / 8 + 1, n); } },
  straw: (c, n) => { c.fillStyle = '#a98a45'; c.fillRect(0, 0, n, n); for (let i = 0; i < 5200; i++) { const x = Math.random() * n, y = Math.random() * n, a = (Math.random() - 0.5) * (i % 7 ? 0.5 : 2.6), l = 14 + Math.random() * 46; c.strokeStyle = ['#d9bd6c', '#c5a452', '#8b6c31', '#ead48c', '#b39246', '#6f5626'][i % 6]; c.lineWidth = 0.8 + Math.random() * 1.7; for (const dx of [0, n, -n]) for (const dy of x + y < 90 || x + y > 2 * n - 90 || y < 60 || y > n - 60 ? [0, n, -n] : [0]) { c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); c.stroke(); } } },
  carpet: (c, n) => { c.fillStyle = '#c4c0ba'; c.fillRect(0, 0, n, n); for (let i = 0; i < 9000; i++) { const v = 150 + Math.floor(Math.random() * 90); c.fillStyle = `rgba(${v},${v - 3},${v - 8},.5)`; c.fillRect(Math.random() * n, Math.random() * n, 2, 2); } },
}, drawn = (n) => { if (!tex.has('drawn_' + n)) { const t = canvasTex(512, 512, (c, w) => DRAWN[n](c, w)); t.wrapS = t.wrapT = THREE.RepeatWrapping; tex.set('drawn_' + n, t); } return [tex.get('drawn_' + n), null]; };
const pair = (n) => { if (DRAWN[n]) return drawn(n); const p = PARK[n]; return p ? p.map((x) => (x ? art().T[x] : null)) : [tex.get(n + '_color'), tex.get(n + '_normal')]; };
/** Texture repeats per metre, roughness, and a tint that evens out how bright the photographs are. */
const TEX = { grass: [0.42, 1, '#d9d2b0'], paving: [0.5, 0.95, '#ffffff'], brick: [0.55, 0.93, '#ffffff'], wood: [0.6, 0.6, '#ffffff'], asphalt: [0.22, 0.95, '#ffffff'], concrete: [0.35, 0.92, '#ffffff'], snow: [0.3, 0.8, '#ffffff'], sand: [0.6, 1, '#ffffff'], leaves: [0.4, 1, '#ffffff'], boards: [0.55, 0.5, '#ffffff'], tiles: [0.5, 0.35, '#ffffff'], gravel: [0.35, 1, '#ffffff'], plaster: [0.4, 0.95, '#ffffff'], ceiling: [1 / 1.2, 0.95, '#ffffff'], block: [1 / 1.6, 0.6, '#ffffff'], mosaic: [1 / 1.2, 0.3, '#ffffff'], rubber: [0.8, 0.8, '#ffffff'], ribs: [1 / 2, 0.5, '#ffffff'], carpet: [0.9, 1, '#ffffff'], straw: [1.1, 1, '#ffffff'] };
/** Scanned surfaces to stand in for these, once a place has fetched them: b.real = scanned('grass', 'concrete'). */
const SCANS = { grass: ['lawn', { tint: '#dfe6bd', bump: 1.2 }], concrete: ['path', { tint: '#c6c2b8' }], asphalt: ['asphalt', {}], gravel: ['gravel', { tint: '#f4ecdf' }], brick: ['brick', { tint: '#ffffff' }], cloth: ['canvas', {}], leaves: ['leaves', { tint: '#d0b090' }], snow: ['snow', {}], sand: ['sand', { tint: '#dbc7a0' }], wood: ['timber', { paint: 1 }], boards: ['boards', { more: { roughness: 0.8 } }], plaster: ['plaster', { paint: 0.4, dirt: 0.05 }] };
export const scanned = (...names) => Object.fromEntries(names.map((n) => [n, SCANS[n]]));
/** Turns a place over to scanned surfaces and grown plants. */
export const real = (b, ...names) => { b.real = scanned(...names); b.planted = true; };
/** What rooms built with parts.room() fetch. surfaces: more of them, such as 'asphalt:1k'. */
export const roomNeeds = (kit = [], surfaces = []) => Object.assign([...kit], { flatMap: (f) => [...kit].flatMap(f).concat(loadSurfaces(['boards', 'plaster', 'scuffs', ...surfaces])) });
const LIFT = { grass: 1.15, brick: 1.1, paving: 1.6 };
const PLAIN = { matte: { roughness: 0.88 }, gloss: { roughness: 0.32, metalness: 0.05 }, metal: { roughness: 0.42, metalness: 0.75 }, cloth: { roughness: 0.95, side: THREE.DoubleSide, woven: true }, glass: { roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }, dark: { roughness: 0.08, metalness: 0.7, envMapIntensity: 1.3 }, water: { roughness: 0.1, metalness: 0.1 } };

/** Ground that doesn't repeat: a second, shifted copy of the photograph is blended in by patches, and the whole is a little lighter here and darker there. Paving, tiles and boards keep their joints and only get the second part. */
const PATCHY = /^(grass|asphalt|concrete|snow|sand|leaves|gravel|plaster)$/, VARY = { grass: 0.34, plaster: 0.08, tiles: 0.06, boards: 0.12, snow: 0.1, concrete: 0.2, ceiling: 0.03, block: 0.05, mosaic: 0.06, rubber: 0.08, ribs: 0.05, carpet: 0.08 };
function vary(m, t) {
  const patchy = PATCHY.test(t), uVary = { value: (VARY[t] ?? 0.24) * 2 }; m.onBeforeCompile = (s) => { s.uniforms.uVary = uVary;
    s.fragmentShader = `uniform float uVary; float vh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(vh(i), vh(i + vec2(1, 0)), f.x), mix(vh(i + vec2(0, 1)), vh(i + vec2(1, 1)), f.x), f.y); }\nfloat vMix; vec2 vShift(vec2 u) { return u * 0.83 + vec2(0.37, 0.61); }\n` + s.fragmentShader
      .replace('#include <map_fragment>', `float vA = vn(vMapUv * 0.31), vB = vn(vMapUv * 1.7 + 9.0); vMix = ${patchy ? 'smoothstep(0.36, 0.64, vA * 0.72 + vB * 0.28)' : '0.0'}; vec4 vTex = texture2D(map, vMapUv); ${patchy ? 'vTex = mix(vTex, texture2D(map, vShift(vMapUv)), vMix);' : ''}
        float vC = vn(vMapUv * 0.13 + 3.0) * 0.6 + vB * 0.4; vTex.rgb *= 1.0 + (vC - 0.5) * uVary; ${t === 'grass' ? 'float vL = dot(vTex.rgb, vec3(0.3, 0.6, 0.1)); vTex.rgb = mix(vTex.rgb, vL * mix(vec3(0.98, 1.06, 0.72), vec3(1.3, 1.12, 0.66), smoothstep(0.4, 0.8, vC)), 0.62);' : ''} diffuseColor *= vTex;`)
      .replace('#include <normal_fragment_maps>', patchy ? THREE.ShaderChunk.normal_fragment_maps.replace(/texture2D\( normalMap, vNormalMapUv \)/g, 'mix(texture2D(normalMap, vNormalMapUv), texture2D(normalMap, vShift(vNormalMapUv)), vMix)') : '#include <normal_fragment_maps>');
  }; m.customProgramCacheKey = () => 'vary' + patchy + (t === 'grass'); return m;
}

/** Splits a long list of shapes by where they stand, so that what's behind you isn't drawn. Short lists stay whole, and small groups stay together, to keep the number of draws down. */
const faces = (g) => (g.index ?? g.attributes.position).count / 3;
function byArea(list) {
  if (list.reduce((t, g) => t + faces(g), 0) < 14000) return [list]; const near = new Map(), rest = [], c = new V3(), C = 16; for (const g of list) { g.computeBoundingBox(); g.boundingBox.getCenter(c); const k = `${Math.round(c.x / C)},${Math.round(c.z / C)}`; if (!near.has(k)) near.set(k, []); near.get(k).push(g); }
  const out = []; for (const some of near.values()) (some.reduce((t, g) => t + faces(g), 0) > 4000 ? out : rest).push(some); if (rest.length) out.push(rest.flat()); return out;
}

/** Thin glass as one sheet instead of a box: seen through, every face is drawn in full, and glass is the dearest thing there is to draw. */
export function pane(w, h, d) { const t = Math.min(w, h, d); if (t > 0.05) return new THREE.BoxGeometry(w, h, d); return t === d ? new THREE.PlaneGeometry(w, h) : t === w ? new THREE.PlaneGeometry(d, h).rotateY(Math.PI / 2) : new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2); }
export class Build {
  constructor({ low = false, wet = 0, rnd }) { Object.assign(this, { low, wet, rnd, parts: new Map(), solids: [], extras: new THREE.Group(), heights: [], m: new THREE.Matrix4(), yaw: 0 }); }
  // real: which of TEX to make from scanned surfaces instead, as { grass: ['lawn', { tint }] }. A place sets it, after loadSurfaces().
  // planted: this place has loadPlants() among its needs, so trees and beds are grown by plants.js.
  /** Build something somewhere else: everything placed inside fn is moved and turned with it. */
  at(x, z, yaw, fn, y = 0) { const m = this.m.clone(), a = this.yaw; this.m.multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z)); this.yaw += yaw; fn(this); this.m = m; this.yaw = a; return this; }
  put(g, color, x = 0, y = 0, z = 0, o = {}) {
    if (FINISH[o.mat ?? 'matte'] && !o.tex) return this.raw(finished(g, o.mat ?? 'matte', color), x, y, z, o);
    const k = o.tex ? `${o.tex}:${o.k ?? TEX[o.tex][0]}` : o.mat, q = metres(g, o.tex ? (o.k ?? TEX[o.tex][0]) : 1, o.rot); for (const n of Object.keys(q.attributes)) if (!/^(position|normal|uv)$/.test(n)) q.deleteAttribute(n);
    if (o.own) { const u = q.attributes.uv, p = q.attributes.position; q.computeBoundingBox(); const B = q.boundingBox; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - B.min.x) / (B.max.x - B.min.x), (p.getZ(i) - B.min.z) / (B.max.z - B.min.z)); }
    const c = new THREE.Color(color), n = q.attributes.position.count, a = new Float32Array(n * 3); if (o.tex) c.multiplyScalar(LIFT[o.tex] ?? 1); for (let i = 0; i < n; i++) { const t = o.tone ? o.tone(q.attributes.position.getX(i), q.attributes.position.getY(i), q.attributes.position.getZ(i)) : 1; a[i * 3] = c.r * t; a[i * 3 + 1] = c.g * t; a[i * 3 + 2] = c.b * t; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); // tone: lighter or darker by place, for folds in cloth
    q.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), new V3(1, 1, 1))).applyMatrix4(this.m);
    const key = k + (o.noShadow ? '|n' : ''); if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key).push(q); return this;
  }
  /** A shape that already carries its own colours and finishes (see vehicles.js). Everything of this kind in a place is one draw call. */
  raw(g, x = 0, y = 0, z = 0, o = {}) {
    g.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), new V3(1, 1, 1))).applyMatrix4(this.m);
    const key = 'surface' + (o.noShadow ? '|n' : ''); if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key).push(g); return this;
  }
  /** A detailed model (see scans.js), turned and moved with the rest of this frame. o: color, lit, ry, k (size), at. plain(b): the simpler shape drawn instead if the model can't be had. */
  model(name, o = {}, plain) {
    const here = this.m.clone(), yaw = this.yaw, k = o.k ?? 1; (this.models ??= []).push({ name, color: o.color, lit: o.lit, here, matrix: new THREE.Matrix4().compose(new V3(...(o.at ?? [0, 0, 0])), new THREE.Quaternion().setFromAxisAngle(UP, o.ry ?? 0), new V3(k * (o.long ?? 1), k, k)).premultiply(here),
      plain: plain && (() => { const b = new Build({ low: this.low, wet: this.wet, rnd: () => 0.5 }); b.m = here.clone(); b.yaw = yaw; plain(b); return b.finish(); }) }); return this;
  }
  /** A number from 0 to 1 that belongs to this spot, for choosing among shapes without changing anything else that is left to chance. */
  dice(n = 0) { const e = this.m.elements, v = Math.sin(e[12] * 12.9 + e[14] * 78.2 + n * 37.7 + 1.3) * 43758.5; return v - Math.floor(v); }
  /** A window with a photographed room behind it, facing +z, its middle at x, y, z. room: as for roomPane() in rooms.js. Answers false, having done nothing, if a place hasn't fetched the rooms. b.roomGlow: how bright they look from outside. */
  room(w, h, x, y, z, room, ry = 0) { if (!roomsReady()) return false; const g = roomPane(w, h, room).applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)).applyMatrix4(this.m), key = 'room|n'; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key).push(g); return true; }
  /** A box with rounded edges, for cushions, appliances and anything handled. */
  round(w, h, d, r, color, x = 0, y = 0, z = 0, o = {}) { if (o.solid) this.solid(w, d, x, z, o.ry); return this.put(this.low ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, o.n ?? 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), color, x, y + h / 2, z, o); }
  /** Something flat with a picture on it. The picture is drawn once and kept: key names it. draw(c, w, h). glow: lit from behind. */
  picture(key, w, h, draw, x, y, z, o = {}) { const t = picture(key, w, h, draw, o.px), m = o.glow ? new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color().setScalar(o.glow) }) : new THREE.MeshStandardMaterial({ map: t, roughness: o.rough ?? 0.7, alphaTest: o.cut ? 0.5 : 0, side: o.both ? THREE.DoubleSide : THREE.FrontSide }), q = new THREE.Mesh(o.round ? new THREE.CircleGeometry(w / 2, 32) : new THREE.PlaneGeometry(w, h), m); q.receiveShadow = !o.glow; if (o.flat) q.geometry.rotateX(-Math.PI / 2); return this.add(q, x, y, z, o.ry ?? 0); }
  /** A soft dark patch where something stands. */
  shade(w, d, x = 0, z = 0, o = {}) { return this.low ? this : this.put(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), '#ffffff', x, o.y ?? 0.006, z, { mat: 'shade', noShadow: true, ry: o.ry, own: true }); }
  /** A box standing on y. solid: people walk round it. */
  box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) { if (o.solid) this.solid(w, d, x, z, o.ry); return this.put(o.mat === 'glass' ? pane(w, h, d) : new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, o); }
  cyl(r, h, color, x = 0, y = 0, z = 0, o = {}) { if (o.solid) this.solid(r * 1.8, r * 1.8, x, z); return this.put(new THREE.CylinderGeometry(o.top ?? r, r, h, o.n ?? 14, 1, !!o.open), color, x, y + h / 2, z, o); }
  /** A bar between two points. */
  bar(a, b, r, color, o = {}) { const A = new V3(...a), B = new V3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), o.n ?? 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize())); return this.put(g, color, ...A.add(B).multiplyScalar(0.5).toArray(), { mat: 'metal', ...o }); }
  ball(r, color, x, y, z, o = {}) { const g = new THREE.SphereGeometry(r, o.n ?? 14, Math.min(10, Math.ceil((o.n ?? 14) * 0.7))); g.scale(1, o.sy ?? 1, o.sz ?? 1); return this.put(g, color, x, y, z, o); }
  /** An outline in x and y, given thickness along z. */
  slab(pts, d, color, x = 0, y = 0, z = 0, o = {}) { return this.put(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth: d, bevelEnabled: !!o.bevel, bevelSize: o.bevel ?? 0, bevelThickness: o.bevel ?? 0, bevelSegments: 2 }).translate(0, 0, -d / 2), color, x, y, z, o); }
  floor(t, w, d, x = 0, z = 0, o = {}) { return this.put(new THREE.PlaneGeometry(w, d, o.seg ?? 1, o.seg ?? 1).rotateX(-Math.PI / 2), o.tint ?? (t === 'wood' && this.real?.wood ? '#b39470' : TEX[t][2]), x, o.y ?? 0, z, { tex: t, noShadow: true, ...o }); }
  /** Something people can't walk through, in this frame. */
  /** Light furniture: people walk round or past it, but nobody should end up lying under it. */
  soft(r = 0.3) { const p = new V3(0, 0, 0).applyMatrix4(this.m); (this.softs ??= []).push([p.x, p.z, r]); }
  solid(w, d, x = 0, z = 0, ry = 0) { const p = new V3(x, 0, z).applyMatrix4(this.m); this.solids.push({ x: p.x, z: p.z, hw: w / 2, hd: d / 2, yaw: this.yaw + ry }); return this; }
  /** Raised ground: h, or [h at -z, h at +z] (along: 'x' to slope the other way). */
  height(w, d, h, x = 0, z = 0, along = 'z') { const p = new V3(x, 0, z).applyMatrix4(this.m); this.heights.push({ x: p.x, z: p.z, hw: w / 2, hd: d / 2, yaw: this.yaw, h, along }); return this; }
  add(o, x = 0, y = 0, z = 0, ry = 0) { o.position.set(x, y, z); o.rotation.y += ry; o.updateMatrix(); o.applyMatrix4(this.m); this.extras.add(o); return o; }
  text(t, w, h, x, y, z, o = {}) {
    const m = new THREE.MeshStandardMaterial({ map: sign(t, w / h, o), roughness: 0.6, side: THREE.FrontSide, ...(o.glow && { emissive: '#ffffff', emissiveMap: sign(t, w / h, o), emissiveIntensity: o.glow }) });
    const g = new THREE.PlaneGeometry(w, h); if (o.both) this.at(x, z, (o.ry ?? 0) + Math.PI, () => this.add(new THREE.Mesh(g, m), 0, y, 0.001)); // both: readable from behind as well
    return this.add(new THREE.Mesh(g, m), x, y, z, o.ry ?? 0);
  }
  glow(w, h, d, color, x, y, z, k = 1.6) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) })); return this.add(m, x, y, z); }
  /** Trees people walk round. */
  grove(list, season, o = {}) { for (const [x, z, k] of list) this.solid(k * 3, k * 3, x, z); if (this.planted) return plantSeason(this, list, season, { solid: false, ...o }); return this.extras.add(trees(list, season)); }
  finish() {
    drawProps(this); drawBeds(this); const g = new THREE.Group(); g.add(this.extras); if (this.models) g.add(models(this.models, this.low));
    for (const [key, list] of this.parts) {
      const [k, n] = key.split('|'), [t] = k.split(':'), tx = TEX[t] && pair(t), wet = this.wet && /asphalt|paving|concrete|boards|wood|gravel/.test(t);
      const m = k === 'surface' ? surfaces() : k === 'room' ? roomGlass({ glow: this.roomGlow ?? 0.42 }) : k === 'shade' ? new THREE.MeshBasicMaterial({ color: '#000', alphaMap: shadeTex(), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) : tx && this.real?.[t] && has(this.real[t][0]) ? surface(this.real[t][0], { per: Number(k.split(':')[1]), wet, ...this.real[t][1] }) : tx ? vary(new THREE.MeshStandardMaterial({ map: tx[0], normalMap: this.low ? null : tx[1], roughness: wet ? 0.28 : TEX[t][1], vertexColors: true }), t) : k === 'cloth' && this.real?.cloth && !this.low ? surface('canvas', { per: 1, paint: 0.9, ...this.real.cloth[1], more: { side: THREE.DoubleSide } }) : plain(k, this.low); if (wet && !this.real?.[t]) m.color.setScalar(0.62); if (/^(ceiling|ribs)$/.test(t) && tx) Object.assign(m, { emissive: new THREE.Color('#fff6e8'), emissiveMap: tx[0], emissiveIntensity: t === 'ribs' ? 0.16 : 0.42 }); // a ceiling is lit by what bounces off the floor
      for (const some of byArea(list)) { const o = new THREE.Mesh(mergeGeometries(some), m); some.forEach((x) => x.dispose()); o.castShadow = !n && k !== 'glass'; o.receiveShadow = true; if (k === 'glass') o.renderOrder = 3; if (k === 'shade') { o.renderOrder = 1; o.receiveShadow = false; } g.add(o); }
    }
    // Things drawn many times all carry a colour each, needed or not: with and without are two shaders, and two more for their shadows.
    g.traverse((o) => { if (o.isInstancedMesh && !o.instanceColor) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count * 3).fill(1), 3); }); return g;
  }
}
/** Cloth shows its threads and a few soft creases from close by. */
const weave = () => pictures.get('weave') ?? pictures.set('weave', (() => { const t = canvasTex(512, 512, (c, n) => { const im = c.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = 6.2832 / n, v = 236 + 7 * Math.sin(x * a * 128) * Math.sin(y * a * 128) + (((x * 7919 + y * 104729) % 97) / 97 - 0.5) * 7, i = (y * n + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })()).get('weave');
const plain = (k, low) => { const { woven, ...p } = PLAIN[k], m = new THREE.MeshStandardMaterial({ vertexColors: true, ...p }); if (woven && !low) { m.map = weave(); m.color.setScalar(1.08); } return m; };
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
/** The big SUV only comes in black. */
const dark = (c) => { const q = new THREE.Color(c ?? '#101214'); return q.r + q.g + q.b < 0.14; };
const pick = (b, a) => a[Math.floor(b.rnd() * a.length)];
export const CANVAS = ['#b3322b', '#2b5c8a', '#e8e4d8', '#2f6b4a', '#d9a02f', '#6a3f73'], CARS = ['#8f1d1f', '#23374f', '#c9ccce', '#1d1f22', '#e9e9e6', '#4a6a57', '#7c8084', '#a8842f'];

/* ---------- drawings ---------- */
const outlook = (c, w, h, k) => { let q = 11; const r = () => ((q = (q * 16807) % 2147483647) - 1) / 2147483646, g = c.createLinearGradient(0, 0, 0, h); for (const [t, a] of k === 'night' ? [[0, '#0b1428'], [1, '#2a3552']] : [[0, '#8fbce6'], [0.7, '#e6eef0'], [1, '#d5dcd4']]) g.addColorStop(t, a); c.fillStyle = g; c.fillRect(0, 0, w, h); if (k !== 'night') for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(r() * w, r() * h * 0.45, w * (0.08 + r() * 0.12), h * 0.04, 0, 0, 7); c.fill(); }
  if (k === 'trees') { for (let j = 0; j < 3; j++) for (let i = 0; i < 26; i++) { c.fillStyle = ['#9db58a', '#7d9c68', '#5f8250'][j]; c.beginPath(); c.arc(r() * w, h * (0.62 + j * 0.12) + r() * h * 0.1, h * (0.07 + r() * 0.08), 0, 7); c.fill(); } c.fillStyle = '#7fa05c'; c.fillRect(0, h * 0.9, w, h * 0.1); } else for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const W = w * (0.07 + r() * 0.1), x = r() * w - W / 2, H = h * (0.25 + r() * (j ? 0.25 : 0.45)); c.fillStyle = k === 'night' ? ['#141c30', '#0d1322'][j] : ['#a9b6bf', '#8a7a70'][j]; c.fillRect(x, h - H, W, H); for (let y = h - H + 8; y < h; y += 13) for (let X = x + 5; X < x + W - 5; X += 10) { c.fillStyle = k === 'night' ? (r() < 0.4 ? 'rgba(255,214,140,.85)' : 'rgba(40,54,84,.8)') : 'rgba(70,88,102,.55)'; c.fillRect(X, y, 5, 7); } } };
const painting = (c, w, h, k) => { let q = k * 97 + 5; const r = () => ((q = (q * 16807) % 2147483647) - 1) / 2147483646, P = [['#e9dfc8', '#c4562f', '#2f5a63', '#e0a93f'], ['#dbe4e2', '#48707a', '#274850', '#9fb6a8'], ['#f0e6d6', '#7a8f5a', '#4f6a42', '#c98a4a'], ['#23323f', '#e2c27a', '#b5483a', '#7fa3a8'], ['#efe9dd', '#6a4f7a', '#c9708a', '#e2b45a'], ['#e4ded0', '#3a3f46', '#8a5a3a', '#c9b48a']][k % 6]; c.fillStyle = '#f6f2e8'; c.fillRect(0, 0, w, h); const m = Math.min(w, h) * 0.1; c.save(); c.beginPath(); c.rect(m, m, w - 2 * m, h - 2 * m); c.clip(); c.fillStyle = P[0]; c.fillRect(0, 0, w, h); if (k % 2) for (let i = 0; i < 4; i++) { c.fillStyle = [P[3], P[1], P[2], P[1]][i]; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, h * (0.42 + i * 0.14) + Math.sin(x * 0.02 * (1 + i * 0.4) + k + i) * h * 0.06); c.lineTo(w, h); c.fill(); } else for (let i = 0; i < 9; i++) { c.fillStyle = P[1 + (i % 3)]; c.globalAlpha = 0.8; c.beginPath(); i % 2 ? c.arc(r() * w, r() * h, h * (0.06 + r() * 0.16), 0, 7) : c.rect(r() * w * 0.8, r() * h * 0.8, w * 0.22, h * (0.05 + r() * 0.2)); c.fill(); } c.restore(); };
const menu = (n) => (g, w, h) => { g.fillStyle = '#1e2422'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd24d'; g.textAlign = 'center'; g.font = `700 ${h * 0.12}px Archivo, Arial, sans-serif`; g.fillText('MENU', w / 2, h * 0.16); for (let i = 0; i < 9; i++) { g.fillStyle = i % 4 ? '#e9e2d0' : '#ffd24d'; g.fillRect(w * 0.1, h * (0.25 + i * 0.078), w * (0.34 + ((i * 7 + n.length) % 5) * 0.055), h * 0.02); g.fillRect(w * 0.78, h * (0.25 + i * 0.078), w * 0.12, h * 0.02); } };

/* ---------- street and event furniture ---------- */
export const parts = {
  tent, table, stall, snowman, // see market.js
  vendor, // see faces.js
  ...fittings, // counters, kitchen things, benches, clocks and signs: see fittings.js
  firstAid(b) { firstAidTent(b); }, // see post.js
  round(b, r = 0.8, cloth = '#ebe6da', o = {}) { // a round table under a cloth that hangs in folds
    b.cyl(r, 0.012, cloth, 0, 0.738, 0, { n: 32, mat: 'cloth' }); { const g = new THREE.CylinderGeometry(r, r * 1.06, 0.6, b.low ? 24 : 72, 3, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + ((0.75 - 0.3 - p.getY(i) - 0.15) / 0.6) * 0.055 * Math.sin(a * 12) + 0.012 * Math.sin(a * 5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); b.put(g, cloth, 0, 0.45, 0, { mat: 'cloth' }); }
    b.solid(r * 1.75, r * 1.75); b.shade(r * 3, r * 3); b.cyl(0.045, 0.2, '#8fae9a', 0, 0.75, 0, { mat: 'gloss', top: 0.07 }); const f = pick(b, ['#c4576a', '#e0b13e', '#f4efe6']); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.03 + 0.012 * i; b.ball(0.05, i % 3 ? f : '#e9e4d6', Math.cos(a) * k, 1.05 - k * 0.6 + (i % 2) * 0.03, Math.sin(a) * k, { n: 7 }); if (i % 2) b.ball(0.055, '#5b7a45', Math.cos(a) * k * 1.2, 0.96, Math.sin(a) * k * 1.2, { n: 6, sy: 0.7 }); }
    for (let i = 0; i < (o.places ?? 6); i++) { const a = i * 1.047 + 0.3, X = Math.cos(a), Z = Math.sin(a); b.cyl(0.125, 0.014, '#f7f5ef', X * r * 0.74, 0.75, Z * r * 0.74, { mat: 'gloss', n: 20, top: 0.135 }); b.cyl(0.08, 0.004, '#e3e0d8', X * r * 0.74, 0.765, Z * r * 0.74, { mat: 'gloss', n: 16 }); if (i % 3) b.ball(0.05, pick(b, ['#a8653a', '#7f9a4e', '#c99a4a']), X * r * 0.74, 0.775, Z * r * 0.74, { n: 8, sy: 0.45 }); b.cyl(0.032, 0.11, '#cfe2e6', Math.cos(a + 0.33) * r * 0.55, 0.75, Math.sin(a + 0.33) * r * 0.55, { mat: 'glass', top: 0.036 }); for (const e of [-0.2, 0.2]) b.box(0.014, 0.004, 0.17, '#c9cdd0', Math.cos(a + e / r / 0.85) * r * 0.76, 0.752, Math.sin(a + e / r / 0.85) * r * 0.76, { mat: 'metal', ry: PI2 - a }); }
  },
  chair(b, color = '#7a2f2a', leg = '#b9a15a') { b.soft(); b.round(0.42, 0.065, 0.42, 0.028, color, 0, 0.385, 0, { mat: 'cloth' }); b.round(0.38, 0.36, 0.04, 0.018, color, 0, 0.53, -0.225, { mat: 'cloth', rx: -0.08 }); for (const x of [-0.19, 0.19]) { b.bar([x, 0, 0.2], [x, 0.4, 0.18], 0.011, leg); b.bar([x, 0, -0.25], [x, 0.42, -0.2], 0.011, leg); b.bar([x, 0.4, -0.2], [x, 0.93, -0.245], 0.011, leg); b.bar([x, 0.38, 0.18], [x, 0.38, -0.2], 0.009, leg); } b.bar([-0.19, 0.93, -0.245], [0.19, 0.93, -0.245], 0.011, leg); },
  picnic(b) { const w = '#8b6a48'; b.box(1.8, 0.05, 0.75, w, 0, 0.72, 0, { tex: 'wood', solid: true }); for (const z of [-0.72, 0.72]) b.box(1.8, 0.05, 0.28, w, 0, 0.4, z, { tex: 'wood' }); for (const x of [-0.65, 0.65]) { b.box(0.07, 0.06, 1.5, w, x, 0.34, 0, { tex: 'wood' }); for (const s of [-1, 1]) b.bar([x, 0, s * 0.55], [x, 0.72, s * 0.2], 0.035, w, { mat: 'matte' }); } },
  bench(b, w = 1.7) { b.shade(w + 0.5, 1); b.model('bench_iron', { long: w / 1.7 }, (q) => parts.plainBench(q, w)); },
  plainBench(b, w) { for (const z of [-0.17, -0.055, 0.06, 0.175]) b.box(w, 0.035, 0.1, z > 0 ? '#8d6746' : '#86603f', 0, 0.385, z); for (const y of [0.55, 0.67, 0.79]) b.box(w, 0.09, 0.03, '#8a6442', 0, y, -0.28 - (y - 0.55) * 0.25, { rx: -0.22 }); for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) { const c = '#26292a'; b.bar([x, 0, 0.2], [x, 0.38, 0.16], 0.022, c); b.bar([x, 0, -0.3], [x, 0.38, -0.2], 0.022, c); b.bar([x, 0.37, 0.2], [x, 0.37, -0.24], 0.02, c); b.bar([x, 0.36, -0.22], [x, 0.9, -0.37], 0.02, c); b.bar([x, 0.62, -0.3], [x, 0.6, 0.12], 0.02, c); b.bar([x, 0.6, 0.12], [x, 0.38, 0.17], 0.02, c); } b.shade(w + 0.5, 1); },
  sofa(b, color = '#5d6b73') {
    const o = { mat: 'cloth' }, d = new THREE.Color(color).multiplyScalar(0.86), l = new THREE.Color(color).multiplyScalar(1.08); b.round(2.36, 0.2, 0.92, 0.04, d, 0, 0.1, -0.12, o); for (const x of [-0.5, 0.5]) { b.round(0.985, 0.17, 0.76, 0.065, l, x, 0.26, 0.02, { ...o, n: 3 }); b.round(0.97, 0.46, 0.2, 0.085, color, x, 0.42, -0.36, { ...o, rx: -0.14, n: 3 }); }
    b.round(2.1, 0.72, 0.18, 0.06, d, 0, 0.14, -0.52, { ...o, solid: true }); for (const x of [-1.1, 1.1]) { b.round(0.22, 0.5, 0.96, 0.08, color, x, 0.12, -0.12, { ...o, solid: true, n: 3 }); for (const z of [-0.48, 0.26]) b.cyl(0.025, 0.1, '#3a2a1c', x * 0.96, 0, z, { top: 0.035, n: 8 }); }
    b.round(0.42, 0.4, 0.14, 0.065, '#c98a2b', -0.74, 0.43, -0.2, { ...o, rx: -0.3, rz: 0.12, n: 3 }); b.round(0.4, 0.38, 0.13, 0.06, '#d9d2c2', 0.76, 0.43, -0.2, { ...o, rx: -0.28, rz: -0.1, n: 3 }); b.shade(2.9, 1.5, 0, -0.1);
  },
  barrier(b, w = 2.2) { const c = '#a9aeb0'; for (const y of [0.15, 1.05]) b.bar([-w / 2, y, 0], [w / 2, y, 0], 0.02, c); for (let i = 0; i <= 10; i++) b.bar([-w / 2 + (w * i) / 10, 0.15, 0], [-w / 2 + (w * i) / 10, 1.05, 0], i % 10 ? 0.007 : 0.02, c, { n: 5 }); for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) b.box(0.05, 0.04, 0.6, c, x, 0, 0, { mat: 'metal' }); b.solid(w, 0.12); },
  cone(b) { b.model('cone', {}, parts.plainCone); },
  plainCone(b) { b.box(0.36, 0.03, 0.36, '#1d1f20'); b.cyl(0.13, 0.62, '#e2571e', 0, 0.03, 0, { top: 0.025 }); b.cyl(0.092, 0.13, '#f2f2ee', 0, 0.26, 0, { top: 0.072 }); },
  bin(b, color = '#3c5a48') { b.solid(0.5, 0.5); b.shade(1.1, 1.1); b.model(color === '#2b5c8a' ? 'bin_blue' : 'bin_slat', { ry: b.dice() * 0.4 }, (q) => parts.plainBin(q, color)); },
  plainBin(b, color) { b.cyl(0.27, 0.82, color, 0, 0.05, 0, { solid: true, top: 0.31, mat: 'gloss', n: 20 }); b.cyl(0.24, 0.05, '#1d2123', 0, 0, 0, { n: 16 }); for (const y of [0.18, 0.72]) b.cyl(0.285 + y * 0.045, 0.03, '#22282a', 0, y, 0, { n: 20 }); b.cyl(0.335, 0.05, '#22282a', 0, 0.87, 0, { n: 20 }); b.put(new THREE.SphereGeometry(0.33, 18, 6, 0, 7, 0, PI2 / 1.25), '#2b3234', 0, 0.86, 0, { mat: 'gloss' }); b.box(0.32, 0.13, 0.06, '#0d0f10', 0, 0.96, 0.27, { rx: -0.45 }); b.shade(1.1, 1.1); },
  toilet(b, color = '#2c6f8f') { const d = new THREE.Color(color).multiplyScalar(0.82); b.box(1.1, 2.05, 1.1, color, 0, 0.1, 0, { solid: true, mat: 'gloss' }); b.box(1.16, 0.12, 1.2, '#4c5356', 0, 0, 0); for (const x of [-0.53, 0.53]) for (const z of [-0.53, 0.53]) b.box(0.09, 2.1, 0.09, d, x, 0.08, z, { mat: 'gloss' }); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) b.box(0.02, 1.5, 0.09, d, e * 0.555, 0.3, -0.33 + i * 0.22, { mat: 'gloss' }); b.slab([[-0.6, 0], [0.6, 0], [0.5, 0.13], [0.2, 0.2], [-0.2, 0.2], [-0.5, 0.13]], 1.2, '#e9ebe8', 0, 2.14, 0, { mat: 'gloss' }); b.box(0.78, 1.84, 0.03, '#e6e9e8', 0, 0.16, 0.555, { mat: 'gloss' }); b.box(0.62, 1.1, 0.02, '#d4d9d8', 0, 0.62, 0.572, { mat: 'gloss' }); b.box(0.05, 0.16, 0.05, '#1f2426', 0.29, 1.02, 0.59); b.box(0.13, 0.07, 0.02, '#1f7a45', 0.27, 1.27, 0.585); for (let i = 0; i < 5; i++) b.box(0.5, 0.012, 0.02, '#23282a', 0, 1.84 + i * 0.028, 0.58); b.cyl(0.05, 0.35, '#e4e6e4', -0.4, 2.2, -0.42, { n: 8 }); b.shade(1.8, 1.8); },
  lamp(b, lit) { const c = '#33383a'; b.cyl(0.13, 0.55, c, 0, 0, 0, { solid: true, mat: 'metal', top: 0.085, n: 10 }); b.cyl(0.16, 0.06, c, 0, 0, 0, { mat: 'metal', n: 10 }); b.cyl(0.062, 5.2, c, 0, 0.5, 0, { mat: 'metal', top: 0.042, n: 10 }); b.bar([0, 5.55, 0], [0, 5.82, 0.55], 0.03, c); b.bar([0, 5.82, 0.55], [0, 5.84, 1.05], 0.03, c); b.round(0.22, 0.08, 0.56, 0.035, c, 0, 5.78, 1.24, { mat: 'metal', n: 1 }); if (lit) b.glow(0.16, 0.02, 0.42, '#ffe2b0', 0, 5.775, 1.24, 3); else b.box(0.16, 0.012, 0.42, '#e4e6e2', 0, 5.77, 1.24, { mat: 'gloss' }); b.shade(0.8, 0.8); },
  crates(b, n = 3) { for (let i = 0; i < n; i++) b.box(0.5, 0.32, 0.38, pick(b, ['#9a7446', '#2f5f8c', '#77543a']), (i % 2) * 0.53, Math.floor(i / 2) * 0.33, 0, { ry: (b.rnd() - 0.5) * 0.2 }); b.solid(1.05, 0.42, 0.26, 0); },
  truck(b, name, color) {
    parts.vehicle(b, 'truck', { color, band: '#efe9dc' }); const x = -0.75; b.box(2.4, 0.95, 0.04, '#2b2522', x, 1.4, 1.12); { const n = crew(b, name); b.picture('galley' + n, 2.36, 0.91, galley(n), x, 1.875, 1.146, { rough: 0.5, px: 430 }); } for (const [w, h, X, y] of [[2.52, 0.06, 0, 2.33], [2.52, 0.06, 0, 1.36], [0.06, 1.02, -1.23, 1.36], [0.06, 1.02, 1.23, 1.36]]) b.box(w, h, 0.07, '#c5c9ca', x + X, y, 1.14, { mat: 'metal' });
    b.box(2.5, 0.04, 0.42, '#d5d8d8', x, 1.32, 1.34, { mat: 'metal' }); b.box(2.5, 0.04, 0.95, '#f0ece0', x, 2.4, 1.56, { rx: -0.22 }); for (const e of [-1.18, 1.18]) b.bar([x + e, 1.95, 1.14], [x + e, 2.48, 1.98], 0.012, '#c5c9ca'); b.text(name, 2.6, 0.42, x, 2.56, 1.135, { bg: color, fg: '#fff' }); b.text(name, 2.6, 0.5, x, 1.95, -1.135, { bg: color, fg: '#fff', ry: Math.PI }); for (let i = 0; i < 4; i++) b.cyl(0.03, 0.17, ['#b8261c', '#e2a52d', '#3f7f5b', '#f2efe8'][i], x + 0.7 + i * 0.1, 1.36, 1.38, { n: 7, top: 0.018, mat: 'gloss' }); b.picture('board' + name, 0.6, 0.9, menu(name), x + 1.62, 1.75, 1.135);
  },
  /** kind: sedan, hatch, suv, van, taxi, bus, ambulance or truck. The nose points to +x. o.at: a different place in this frame. */
  vehicle(b, kind, o = {}) {
    const { solid, as, ...look } = o, name = look.hood || look.band ? null : as ?? { sedan: 'sedan', hatch: 'hatch', suv: dark(look.color) ? 'suv' : b.dice() < 0.5 ? 'van' : 'pickup', van: 'delivery', taxi: 'taxi', bus: 'bus', ambulance: 'ambulance' }[kind], [L, W] = name ? MODELS[name] : SIZE[kind], plain = (q) => q.raw(vehicle(kind, look).clone());
    if (name) b.model(name, { color: name === 'ambulance' ? '#d80000' : look.color, lit: look.lit, k: { ambulance: 0.94, delivery: 0.95 }[name] }, plain); else plain(b); if (solid !== false) { b.solid(L, W); b.shade(L + 0.9, W + 0.9); }
  },
  /** An ordinary parked car. Left to itself it is sometimes a hatchback or an SUV. */
  car(b, color, o = {}) { const { kind, solid, ...look } = o, r = b.rnd(), k = kind ?? (o.hood || r < 0.45 ? 'sedan' : r < 0.68 ? 'hatch' : 'suv'), a = { sedan: ['sedan', 'sedan', 'wagon'], hatch: ['hatch', 'compact'], suv: dark(color) ? ['suv', 'suv', 'van', 'pickup'] : ['van', 'pickup'] }[k]; parts.vehicle(b, k, { color, ...look, solid, ...(a && !kind && { as: a[Math.floor(b.dice(r) * a.length)] }) }); },
  ambulance(b) { parts.vehicle(b, 'ambulance'); },
  steps(b, w, n, color = '#8d9092', rise = 0.18, run = 0.3, o = {}) {
    for (let i = 0; i < n; i++) { b.box(w, 0.045, run + 0.03, color, 0, rise * (i + 1) - 0.045, -i * run - run / 2, o); b.box(w, rise, 0.03, new THREE.Color(color).multiplyScalar(0.8), 0, rise * i, -i * run - 0.02, o); b.box(w, 0.012, 0.045, '#d9b63a', 0, rise * (i + 1) - 0.004, -i * run - 0.02); }
    for (const s of [-1, 1]) { b.slab([[0.02, 0], [n * run, 0], [n * run, n * rise], [0.02, rise * 0.9]], 0.05, new THREE.Color(color).multiplyScalar(0.72), s * (w / 2 + 0.01), 0, 0, { ry: Math.PI / 2, ...o }); b.bar([s * w / 2, 0.95, 0], [s * w / 2, 0.95 + n * rise, -n * run], 0.025, '#3a3f41'); for (let i = 0; i <= n; i += 2) b.bar([s * w / 2, i * rise, -i * run], [s * w / 2, 0.95 + i * rise, -i * run], 0.014, '#3a3f41'); } b.solid(w, n * run, 0, (-n * run) / 2 - 0.05); },
  ladder(b, h = 4.2) { const t = 1.1; for (const x of [-0.2, 0.2]) b.bar([x, 0, t], [x, h, 0], 0.025, '#c9ccce'); for (let y = 0.3; y < h; y += 0.3) b.bar([-0.2, y, t * (1 - y / h)], [0.2, y, t * (1 - y / h)], 0.014, '#c9ccce'); b.solid(0.5, 0.3, 0, t * 0.8); },
  cabinet(b, x, y, z, ry = 0) { b.at(x, z, ry, () => { const p = new THREE.Vector3(0, 0, 0.02).applyMatrix4(b.m), q = new THREE.Vector3(0, 0, 1).transformDirection(b.m); (b.aeds ??= []).push({ x: p.x, y: p.y + y - 0.06, z: p.z, dx: q.x, dz: q.z }); }); }, // the cabinet itself is something you can use: see aedbox.js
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
  /** A room with walls; doors: [side, offset, width, open, 'double']. Closed ones have a real door in them. o: wall and ceiling surface, dado: [height, colour] paints the lower wall, ceil: colour or false */
  room(b, w, d, h, o = {}) {
    const { wall = 'plaster', tint = '#e6e0d2', ceil = '#efece4', ceilTex = null, doors = [], trim = '#c9c2b2', dado, door = '#6d5540', k } = o;
    for (const [side, L, x, z, ry] of [['n', w, 0, -d / 2, 0], ['s', w, 0, d / 2, Math.PI], ['w', d, -w / 2, 0, Math.PI / 2], ['e', d, w / 2, 0, -Math.PI / 2]]) b.at(x, z, ry, () => {
      const cuts = doors.filter((q) => q[0] === side).sort((a, c) => a[1] - c[1]); let from = -L / 2;
      for (const [, at, dw, open, kind] of [...cuts, [side, L / 2, 0]]) { const to = at - dw / 2, len = to - from, m = from + len / 2; if (len > 0.05) { b.solid(len, 0.16, m, -0.08); b.put(new THREE.BoxGeometry(len, h, 0.16, b.low ? 1 : Math.max(1, Math.round(len / 1.1)), b.low ? 1 : Math.max(3, Math.round(h / 0.8)), 1), tint, m, h / 2, -0.08, { tex: wall, k, noShadow: true, tone: b.low ? null : (x, y) => 1.03 - 0.17 * Math.exp(-(y + h / 2) / 0.6) - 0.15 * Math.exp(-(h / 2 - y) / 0.9) - 0.16 * Math.exp(-(L / 2 - Math.abs(x + m)) / 0.9) }); b.box(len, 0.12, 0.022, trim, m, 0, 0.011); b.box(len, 0.02, 0.03, trim, m, 0.12, 0.012); if (dado) { b.box(len, dado[0] - 0.14, 0.012, dado[1], m, 0.14, 0.006, { mat: 'gloss' }); b.box(len, 0.05, 0.034, trim, m, dado[0], 0.015); } }
        if (dw) { b.box(dw, h - 2.2, 0.16, tint, at, 2.2, -0.08, { tex: wall, k, noShadow: true }); for (const e of [-1, 1]) b.box(0.09, 2.24, 0.21, trim, at + e * (dw / 2 + 0.02), 0, -0.07); b.box(dw + 0.22, 0.1, 0.21, trim, at, 2.2, -0.07);
          if (!open) { const two = kind === 'double' || dw > 1.35, n = two ? 2 : 1, W = dw / n; for (let i = 0; i < n; i++) { const X = at + (i - (n - 1) / 2) * W, e = n > 1 ? (i ? -1 : 1) : 1; b.box(W - 0.012, 2.19, 0.045, door, X, 0.005, -0.1, { mat: 'gloss' }); if (two) { b.box(W * 0.26, 0.9, 0.05, '#31414a', X, 1.05, -0.1, { mat: 'dark' }); b.box(W - 0.24, 0.05, 0.05, '#c5c9cb', X, 0.98, -0.055, { mat: 'metal' }); } else { for (const [y, H] of [[0.22, 0.72], [1.12, 0.86]]) b.box(W - 0.3, H, 0.052, new THREE.Color(door).multiplyScalar(1.14), X, y, -0.1, { mat: 'gloss' }); b.bar([X + e * (W / 2 - 0.09), 1, -0.03], [X + e * (W / 2 - 0.22), 1, -0.03], 0.011, '#d5d8da'); } b.box(W - 0.05, 0.22, 0.05, '#aeb3b5', X, 0.02, -0.098, { mat: 'metal' }); } b.solid(dw, 0.2, at, -0.1); } } from = at + dw / 2; }
    });
    if (ceil) b.put(new THREE.BoxGeometry(w + 0.3, 0.1, d + 0.3, b.low ? 1 : Math.ceil(w / 1.5), 1, b.low ? 1 : Math.ceil(d / 1.5)), ceilTex ? ceil : new THREE.Color(ceil).multiplyScalar(1.4), 0, h + 0.05, 0, { noShadow: true, ...(ceilTex && { tex: ceilTex }), tone: b.low || !ceilTex ? null : (x, y, z) => 1.02 - 0.16 * Math.exp(-Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z)) / 1.1) });
  },
  /** A window in a wall that faces +z: frame, sill, panes, and what's outside. view: 'city', 'trees' or 'night'. curtain: a colour. */
  window(b, w, h, y, o = {}) {
    const f = o.frame ?? '#f1eee6', night = o.view === 'night'; b.picture('view' + (o.view ?? 'trees'), w, h, (c, W, H) => outlook(c, W, H, o.view ?? 'trees'), 0, y + h / 2, 0.012, { glow: night ? 0.7 : 1.25, px: 170 }); for (const e of [-1, 1]) b.box(0.09, h + 0.18, 0.09, f, e * (w / 2 + 0.03), y - 0.09, 0.03); b.box(w + 0.2, 0.09, 0.09, f, 0, y + h, 0.03); b.box(w + 0.34, 0.05, 0.2, f, 0, y - 0.06, 0.08); const n = Math.max(1, Math.round(w / 0.9)); for (let i = 1; i < n; i++) b.box(0.045, h, 0.05, f, -w / 2 + (w * i) / n, y, 0.03); b.box(w, 0.045, 0.05, f, 0, y + h * 0.62, 0.03);
    if (o.curtain) { b.bar([-w / 2 - 0.3, y + h + 0.16, 0.12], [w / 2 + 0.3, y + h + 0.16, 0.12], 0.014, '#8a7a5a'); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) b.cyl(0.05, h + 0.45, o.curtain, e * (w / 2 + 0.22 - i * 0.075), y - 0.3, 0.11 + (i % 2) * 0.035, { mat: 'cloth', n: 8, open: true }); }
  },
  /** A framed picture. art: 0 to 5. */
  frame(b, w, h, y, art = 0, x = 0) { b.box(w + 0.07, h + 0.07, 0.03, '#3a2c20', x, y - 0.035, 0.015); b.picture('art' + art, w, h, (c, W, H) => painting(c, W, H, art), x, y + h / 2, 0.032, { px: 220 }); },
  kitchen(b, n = 4, o = {}) {
    const w = n * 0.62, c = o.color ?? '#dcd8cd', k = new THREE.Color(c).multiplyScalar(0.8); b.box(w, 0.09, 0.54, '#2a2c2d', 0, 0, -0.03); b.solid(w, 0.62); for (let i = 0; i < n; i++) { const x = -w / 2 + 0.31 + i * 0.62; b.round(0.608, 0.78, 0.6, 0.008, c, x, 0.09, 0, { n: 1, mat: 'gloss' }); b.box(0.46, 0.5, 0.012, k, x, 0.16, 0.301); b.box(0.44, 0.48, 0.014, c, x, 0.17, 0.302, { mat: 'gloss' }); b.box(0.16, 0.015, 0.03, '#b9bdbf', x, 0.79, 0.315, { mat: 'metal' }); b.round(0.608, 0.7, 0.34, 0.008, c, x, 1.5, -0.14, { n: 1, mat: 'gloss' }); b.box(0.46, 0.54, 0.012, k, x, 1.58, 0.032); b.box(0.44, 0.52, 0.014, c, x, 1.59, 0.033, { mat: 'gloss' }); b.box(0.015, 0.14, 0.03, '#b9bdbf', x + 0.25, 1.56, 0.045, { mat: 'metal' }); }
    b.round(w + 0.03, 0.04, 0.66, 0.012, '#55585a', 0, 0.88, 0.01, { mat: 'gloss', n: 1 }); b.box(w, 0.56, 0.012, '#eef0ec', 0, 0.92, -0.3, { tex: 'mosaic', k: 1.6 }); const X = -w / 2 + 0.7; b.box(0.54, 0.012, 0.42, '#c9cdcf', X, 0.915, 0, { mat: 'metal' }); b.box(0.44, 0.012, 0.32, '#7d8284', X, 0.922, 0, { mat: 'metal' }); b.bar([X, 0.92, -0.2], [X, 1.2, -0.2], 0.014, '#d5d8da'); b.bar([X, 1.2, -0.2], [X, 1.16, 0], 0.013, '#d5d8da'); for (let i = 0; i < 3; i++) b.cyl(0.035, 0.18 + (i % 2) * 0.05, pick(b, ['#3f7f4f', '#c4452f', '#e9e2d2', '#365f8c']), w / 2 - 0.2 - i * 0.12, 0.92, -0.17, { mat: 'gloss', top: 0.028 }); if (n > 3) { b.round(0.3, 0.22, 0.2, 0.03, '#c9ccce', w / 2 - 0.75, 0.92, -0.12, { mat: 'metal' }); b.cyl(0.13, 0.05, '#e9e4d6', X + 0.62, 0.92, 0, { mat: 'gloss', top: 0.17, n: 18 }); }
  },
  lifeguard(b) { for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) b.bar([x * 1.45, 0, z * 1.45], [x, 1.9, z], 0.04, '#e8e6dc', { mat: 'gloss' }); for (const y of [0.45, 0.9, 1.35]) { const k = 1.45 - 0.45 * (y / 1.9); b.bar([-0.4 * k, y, 0.4 * k], [0.4 * k, y, 0.4 * k], 0.026, '#e8e6dc', { mat: 'gloss' }); } for (const s of [-1, 1]) { b.bar([s * 0.54, 0.7, 0.54], [s * 0.44, 1.6, -0.44], 0.02, '#e8e6dc', { mat: 'gloss' }); b.box(0.06, 0.05, 0.72, '#c4362b', s * 0.42, 2.18, 0, { mat: 'gloss' }); b.bar([s * 0.42, 1.95, 0.3], [s * 0.42, 2.18, 0.3], 0.018, '#e8e6dc'); } for (let i = 0; i < 5; i++) { b.box(0.86, 0.035, 0.13, '#c4362b', 0, 1.92, -0.3 + i * 0.15, { mat: 'gloss' }); if (i < 4) b.box(0.86, 0.12, 0.03, '#c4362b', 0, 2.05 + i * 0.16, -0.4 - i * 0.03, { mat: 'gloss', rx: -0.18 }); } b.solid(1.2, 1.2); b.shade(1.8, 1.8); },
  buoy(b, y = 1.1) { b.box(0.1, 1.7, 0.1, '#e8e6dc', 0, 0, 0, { solid: true }); b.put(new THREE.TorusGeometry(0.3, 0.075, 10, 24), '#e2571e', 0, y + 0.2, 0.1); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; b.ball(0.085, '#f2f2ee', Math.cos(a) * 0.3, y + 0.2 + Math.sin(a) * 0.3, 0.1); } },
  boat(b, L = 11, color = '#b3322b') { b.slab([[-L / 2, 0.55], [-L / 2 + 0.7, 0.05], [L / 2 - 0.7, 0.05], [L / 2, 0.6], [L / 2 - 0.4, 0.42], [-L / 2 + 0.4, 0.42]], 1.05, color, 0, 0, 0, { mat: 'gloss' }); b.box(L - 1.6, 0.04, 0.95, '#3a2c20', 0, 0.42, 0); for (let i = 0; i < L - 2; i++) b.box(0.2, 0.05, 1, '#d9c9a4', -L / 2 + 1.4 + i, 0.46, 0); },
  sled(b, color = '#c4362b') { b.slab([[-0.6, 0.02], [0.45, 0.02], [0.68, 0.24], [0.62, 0.26], [0.42, 0.08], [-0.6, 0.08]], 0.44, color, 0, 0, 0, { mat: 'gloss' }); },
  sleigh(b, color) { parts.sled(b, color); b.box(0.32, 0.5, 0.36, pick(b, ['#2b5c8a', '#6a3f73', '#2f6b4a', '#d9a02f']), -0.15, 0.08, 0, { mat: 'cloth' }); b.box(0.5, 0.16, 0.32, '#22282f', 0.18, 0.1, 0, { mat: 'cloth' }); b.ball(0.13, '#b3322b', -0.12, 0.72, 0); },
/** A ring of stones with split logs and ash. The flames move, so they come from campfire() below. */
  fire(b) { for (let i = 0; i < 13; i++) { const a = i * 0.483, k = 0.15 + 0.05 * Math.sin(i * 2.7); parts.rock(b, k * 1.15, Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0.03, ['#77736c', '#6a665f', '#858078'][i % 3]); } b.put(new THREE.CircleGeometry(0.58, 18).rotateX(-PI2), '#3a3633', 0, 0.03, 0); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3, c = Math.cos(a), s = Math.sin(a); b.bar([c * 0.5, 0.07, s * 0.5], [-c * 0.05, 0.4, -s * 0.05], 0.055, '#2b2019', { mat: 'matte', n: 7 }); b.bar([c * 0.52, 0.065, s * 0.52], [c * 0.5, 0.08, s * 0.5], 0.05, '#a98259', { mat: 'matte', n: 7 }); } for (let i = 0; i < 7; i++) b.ball(0.05, '#1b1715', Math.cos(i * 2.4) * 0.27, 0.05, Math.sin(i * 2.4) * 0.27, { n: 6, sy: 0.7 }); b.solid(1.4, 1.4); },
  rock(b, r, x, z, y = 0, color = '#807a70') { if (b.planted && placeProps(b, 'rock' + (1 + Math.floor(Math.abs(x * 7.1 + z * 3.3)) % 6), [[x, z, x * 5 + z, y - r * 0.5, r * 0.8]])) return; const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(p.getX(i) * 7.1 + p.getY(i) * 5.3 + p.getZ(i) * 9.7 + r * 13)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); } g.computeVertexNormals(); b.put(g, color, x, y + r * 0.2, z, { ry: b.rnd() * 6 }); if (r > 0.35 && y < 0.6) b.solid(r * 1.5, r * 1.5, x, z); },
};

/* ---------- trees, water, distant things ---------- */
const TREES = { summer: [0.52, 0.7, 0.3], autumn: [1.6, 0.75, 0.25], evergreen: [0.4, 0.55, 0.42], spring: [0.85, 1.0, 0.45], blossom: [3.6, 2.1, 2.9], red: [1.9, 0.42, 0.22], gold: [2.0, 1.25, 0.3] };
/** list: [x, z, size, y]. season: summer, spring, autumn, red, gold, blossom, evergreen, or winter, which keeps only the branches. */
export function trees(list, season = 'summer', { plain = false } = {}) { // plain: one mesh each for trunks and leaves by area, for places that thin or join them themselves
  const { T, GEO } = art(), g = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), geo = { trunk: GEO.tree.trunk, branch: season === 'winter' ? winterBranches() : null, leaf: thinLeaves() };
  const mats = { trunk: new THREE.MeshStandardMaterial({ map: T.bark_color, normalMap: T.bark_normal, roughness: 0.95 }), ...(season === 'winter' ? { branch: new THREE.MeshStandardMaterial({ color: '#6d6152', roughness: 1 }) } : { leaf: leaves(T.leaf, { color: new THREE.Color(...TREES[season]).multiplyScalar(1.02), vertexColors: true }, 0.12) }) };
  // Groups of neighbours, so that the ones behind you aren't drawn, and far ones have fewer, larger leaves.
  const near = new Map(), C = 22; for (const t of list) { const k = list.length < 5 ? 0 : `${Math.floor(t[0] / C)},${Math.floor(t[1] / C)}`; if (!near.has(k)) near.set(k, []); near.get(k).push(t); }
  const far = thinLeaves(true); for (const some of near.values()) { const c = new V3(); for (const [x, z, , y = 0] of some) c.add(new V3(x, y + 1.6, z)); c.multiplyScalar(plain ? 0 : 1 / some.length); const lod = new THREE.LOD(); lod.position.copy(c);
    const put = (geo, m) => { const im = new THREE.InstancedMesh(geo, m, some.length); some.forEach(([x, z, s, y = 0], i) => { q.setFromAxisAngle(UP, x * 3.7 + z); im.setMatrixAt(i, M.compose(new V3(x, y - 0.06, z).sub(c), q, new V3(s, s, s))); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); return im; };
    for (const k of Object.keys(mats)) if (k !== 'leaf') { const im = put(geo[k], mats[k]); im.position.copy(c); g.add(im); } if (mats.leaf && plain) g.add(put(geo.leaf, mats.leaf)); else if (mats.leaf) { const y = HEADROOM / Math.min(...some.map((t) => t[2])); lod.addLevel(put(clearBelow(geo.leaf, y), mats.leaf), 0); lod.addLevel(put(clearBelow(far, y), mats.leaf), 27); g.add(lod); } }
  return g;
}
export function shrubs(list) {
  const { T } = art(), m = { shrubLeaf: foliage(T.shrub, { color: new THREE.Color(0.75, 0.88, 0.62) }, 0.012), shrubStem: new THREE.MeshStandardMaterial({ color: '#5e4c3a', roughness: 1 }) }, g = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  ['shrubB', 'shrubA'].forEach((n, w) => { const some = list.filter((_, i) => i % 2 === w); if (some.length) model(n, m).traverse((o) => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry.attributes.position.count > 1500 ? thinCards(o.geometry, 3, 1.7) : o.geometry, o.material, some.length); some.forEach(([x, z, k, y = 0], i) => im.setMatrixAt(i, M.compose(new V3(x, y - 0.05, z), q.setFromAxisAngle(UP, x * 5), new V3(k, k, k)))); im.castShadow = im.receiveShadow = true; g.add(im); }); });
  return g;
}
let ripple; const flow = { value: 0 };
/** Water: three sets of small waves running across each other, calmer with distance. Nearly all of what you see is reflection, so `color` is only what shows when you look straight down. wave: how rough, scale: metres across the largest waves, clear: how see-through, for pools. */
export function water(w, d, color, o = {}) {
  ripple ??= (() => { const t = canvasTex(256, 256, (c, n) => { const im = c.createImageData(n, n), W = Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, k = 2 + (i % 13) * 1.7; return [Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k * 1.6), i * 1.3, 1.5 / (2 + k * 0.5)]; }), f = (x, y) => W.reduce((t, [a, b, p, g]) => t + g * Math.sin(((x * a + y * b) / n) * 6.283 + p), 0); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; im.data[i] = 128 + (f(x + 1, y) - f(x - 1, y)) * 90; im.data[i + 1] = 128 + (f(x, y + 1) - f(x, y - 1)) * 90; im.data[i + 2] = 230; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(o.clear ? 1 : 0.42), roughness: 0.07, metalness: 0, normalMap: ripple, transparent: !!o.clear, opacity: o.clear ?? 1 }), S = (o.scale ?? 14) * 0.5, A = (o.wave ?? 0.5) * 0.42;
  m.onBeforeCompile = (p) => { p.uniforms.uFlow = flow; p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWaterP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWaterP = (modelMatrix * vec4(transformed, 1.0)).xyz;'); p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWaterP; uniform float uFlow;').replace('#include <normal_fragment_maps>', `{ vec2 P = vWaterP.xz / ${S.toFixed(2)}; float far = length(vViewPosition), t = uFlow;
    vec2 e = (texture2D(normalMap, P + vec2(0.021, 0.013) * t).xy - 0.5) + (texture2D(normalMap, mat2(0.8, -0.6, 0.6, 0.8) * P * 2.7 - vec2(0.031, 0.05) * t).xy - 0.5) * 0.8 + (texture2D(normalMap, mat2(0.5, 0.87, -0.87, 0.5) * P * 0.31 + vec2(0.009, -0.007) * t).xy - 0.5) * 0.7; e *= ${A.toFixed(3)} / (1.0 + far * 0.035);
    normal = normalize((viewMatrix * vec4(normalize(vec3(-e.x, 1.0, -e.y)), 0.0)).xyz); }\n#undef USE_NORMALMAP_TANGENTSPACE\n#include <normal_fragment_maps>`); }; m.customProgramCacheKey = () => `water${S}|${A}`;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); g.receiveShadow = true; g.userData.tick = (t) => { flow.value = t % 3600; }; return g;
}
/** The thin edge of a wave, running up the sand and back. Lay it along the shore, water towards z-. */
export function foam(w, d = 1.6) {
  const t = canvasTex(512, 128, (c, W, H) => { c.clearRect(0, 0, W, H); for (let j = 0; j < 3; j++) for (let x = 0; x < W; x += 2) { const y = H * (0.7 - j * 0.2) + Math.sin((x / W) * 6.283 * 2 + j) * 7 + Math.sin((x / W) * 6.283 * 7 + j * 2) * 4 + Math.sin((x / W) * 6.283 * 19) * 2; c.fillStyle = `rgba(255,255,255,${0.75 - j * 0.24})`; c.fillRect(x, y, 2, 3 + 5 * Math.abs(Math.sin(x * 0.19 + j)) * (1 - j * 0.25)); } }); t.wrapS = THREE.RepeatWrapping; t.repeat.x = w / 7;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.6 })); m.renderOrder = 1; m.receiveShadow = true; m.material.addEventListener('dispose', () => t.dispose()); let z0 = null; m.userData.tick = (s) => { z0 ??= m.position.z; const k = Math.sin(s * 0.7); m.position.z = z0 + k * 0.32; m.material.opacity = 0.75 + 0.25 * k; t.offset.x = Math.sin(s * 0.13) * 0.04; }; return m;
}
/** Moving flames for a ring of stones or a brazier: add what it returns to the place's `moving`. */
export function campfire(b, x, y, z, r = 0.17) { const f = blaze({ low: b.low, light: 4 }); f.userData.size(r); // a small, clean fire: only a few pale puffs of smoke
  f.traverse((m) => { const k = m.geometry?.attributes.aKind, s = m.geometry?.attributes.aSeed; if (!k) return; const keep = []; let puffs = 0; for (let i = 0; i < k.count; i++) if (k.getX(i) !== 1 || puffs++ < 3) keep.push(i); m.geometry.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(keep.map((i) => k.getX(i))), 1)); m.geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(keep.flatMap((i) => [s.getX(i), s.getY(i), s.getZ(i), s.getW(i)])), 4)); m.geometry.instanceCount = keep.length; });  b.add(f, x, y, z); return f; }
/** People in the distance on real seats, for a place's `crowd`: list = [[x, z, 1 or -1 for facing z+ or z-, or 0 and then an angle: 0 is z+, PI / 2 is x+], …], and n of them are taken. The seats are about 0.4 m high. */
export function sitters(list, n, r) { const left = [...list], out = []; while (out.length < n && left.length) { const [x, z, f, a] = left.splice(Math.floor(r() * left.length), 1)[0]; out.push({ x, z, w: 0.01, d: 0, n: 1, kind: 'sit', seats: 0.01, rows: [z], face: a ?? (f > 0 ? 'z+' : 'z-') }); } return out; }
/** A far line of trees or roofs, so the ground doesn't end in nothing. */
export function skyline(kind, color, r = 95, h = 13) {
  const t = canvasTex(2048, 128, (c, w, H) => { c.fillStyle = '#fff'; let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; if (kind === 'town') for (let x = 0; x < w; ) { const W = 30 + rnd() * 70, y = 20 + rnd() * 62; c.fillRect(x, H - y, W, y); x += W * 0.96; } else for (let x = -20; x < w + 20; x += 7) { const y = 34 + 26 * Math.sin(x * 0.0123) + rnd() * 30; c.beginPath(); c.ellipse(x, H - y * 0.72, 9 + rnd() * 13, 9 + rnd() * 12, 0, 0, 7); c.fill(); c.fillRect(x - 9, H - y * 0.72, 18, H); } });
  t.wrapS = THREE.RepeatWrapping; t.repeat.x = 3; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), new THREE.MeshLambertMaterial({ map: t, color, alphaTest: 0.5, side: THREE.BackSide })); m.material.addEventListener('dispose', () => t.dispose()); m.position.y = h / 2 - 0.6; return m;
}
export { pick as choose };
