// Furniture, planters, rocks and other things from scans, each drawn many times in one call.
//   await loadProps();   placeProps(b, 'chair', [[x, z, turn, y, scale, colour], …], { solid: [0.4, 0.4], soft: 0.3 });
// Names and sizes: tools/props.mjs, which makes assets/surfaces/props.bin and wildprops.bin. Foot at the origin, metres.
import * as THREE from 'three';
import { openPack } from './textures.js';
import { detail } from './surfaces.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), made = new Map(); let packs = null, size = 0;
/** Kept apart, so that a street doesn't fetch rocks and a wood doesn't fetch tables. */
const WILD = /^(rock\d|stump|picnic|crate|box|ladder|basket)$/;
/** Which pictures to fetch: names of things, or everything if left out. */
export async function loadProps(names) {
  const q = detail(), max = q === 'low' ? 256 : q === 'medium' ? 512 : 1024; if (max > size) { size = max; made.clear(); } const all = !names, want = [false, true].filter((w) => all || names.some((n) => WILD.test(n) === w)); packs ??= new Map(); await Promise.all(want.map(async (w) => packs.set(w, await openPack(`assets/surfaces/${w ? 'wildprops' : 'props'}.bin`)))); const pics = new Map();
  await Promise.all((names ?? [...packs.values()].flatMap((p) => Object.keys(p.info))).filter((n) => !made.has(n)).map(async (n) => { const pack = packs.get(WILD.test(n)), I = pack.json(n); if (!I) throw new Error(`No thing called ${n}`);
    const get = (k, kind) => { if (!k) return null; if (!pics.has(k)) pics.set(k, pack.texture(k, { kind, max: kind === 'data' ? max / 2 : max, flip: false, aniso: 4 })); return pics.get(k); }, parts = await Promise.all(I.parts.map(async (p, i) => {
      const [map, normal, arm] = await Promise.all([get(p.pic.color, p.cut ? 'cutout' : 'color'), q === 'low' ? null : get(p.pic.normal, 'normal'), q === 'low' ? null : get(p.pic.arm, 'data')]), raw = (k, A) => { const b = pack.bytes(`${n}.${i}.${k}`); return new A(b.slice().buffer); };
      const P = raw('p', Int16Array), N = raw('n', Int8Array), g = new THREE.BufferGeometry(), pos = new Float32Array(P.length), nor = new Float32Array(N.length); for (let k = 0; k < P.length; k++) { pos[k] = I.lo[k % 3] + ((P[k] + 32767) / 65534) * I.box[k % 3]; nor[k] = N[k] / 127; } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(raw('u', Float32Array), 2)); g.setIndex(new THREE.BufferAttribute(raw(q === 'low' ? 'l' : 'i', p.big ? Uint32Array : Uint16Array), 1));
      const m = new THREE.MeshStandardMaterial({ map, normalMap: normal, roughnessMap: arm, metalnessMap: arm, aoMap: arm, roughness: arm ? 1 : 0.7, metalness: arm ? 1 : 0, side: p.both ? THREE.DoubleSide : THREE.FrontSide, ...(p.cut && { alphaTest: 0.45 }) }); return [g, m]; })); made.set(n, { ...I, parts }); }));
}
export const hasProp = (n) => made.has(n);
/** How big a thing is: [x, y, z] in metres. */
export const sizeOf = (n) => made.get(n).box;
/** Puts things down, in the builder's present frame. list: [x, z, turn, y, scale (a number or [x, y, z]), colour over its own]. solid: [w, d] people walk round. soft: nobody lies under it. Returns false, having done nothing, if it hasn't been loaded. */
export function placeProps(b, name, list, o = {}) {
  if (!made.has(name)) return false; const key = `${name}|${o.shadow === false ? 0 : 1}`; b.things ??= new Map(); if (!b.things.has(key)) b.things.set(key, []); const q = new THREE.Quaternion();
  for (const [x, z, a = 0, y = 0, k = 1, col] of list) { b.things.get(key).push([new THREE.Matrix4().compose(new V3(x, y, z), q.setFromAxisAngle(UP, a), Array.isArray(k) ? new V3(...k) : new V3(k, k, k)).premultiply(b.m), col]); if (o.solid) b.solid(o.solid[0], o.solid[1], x, z, a); if (o.soft) b.at(x, z, 0, () => b.soft(o.soft)); } return true;
}
/** Draws all that was put down: one call for each kind and material. Build.finish() does this. */
export function drawProps(b) {
  for (const [key, list] of b.things ?? []) { const [name, shadow] = key.split('|'), c = new THREE.Color(), tinted = list.some((t) => t[1]); for (const [g, m] of made.get(name).parts) { const im = new THREE.InstancedMesh(g, m, list.length); list.forEach(([M, col], i) => { im.setMatrixAt(i, M); if (tinted) im.setColorAt(i, c.set(col ?? '#ffffff')); }); im.castShadow = shadow === '1' && !b.low; im.receiveShadow = true; im.computeBoundingSphere(); im.name = `prop:${name}`; b.extras.add(im); } } b.things = null;
}
