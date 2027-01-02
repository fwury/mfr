// Loads the files made by tools/build_people.py: meshes, shape targets and textures.
import { BEARDS, CUTS } from './cuts.js';
import * as THREE from 'three';

let base = '', man, tex = new Map(), bins = new Map();
const loader = new THREE.TextureLoader();
export const manifest = () => man;

async function bytes(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2);
  if (h[0] !== 0x1f || h[1] !== 0x8b) return b; // some servers unpack it on the way
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
const TYPES = { f32: Float32Array, u16: Uint16Array, i16: Int16Array, u8: Uint8Array, u32: Uint32Array };
async function bin(name, dir) {
  const b = await bytes(`${base}${name}.bin`), o = {};
  for (const [k, [at, n, t]] of Object.entries(dir)) o[k] = new TYPES[t](b, at, n);
  return o;
}
const once = (map, key, make) => { if (!map.has(key)) map.set(key, make().then((v) => (map.set(key, v), v), (e) => { map.delete(key); throw e; })); return Promise.resolve(map.get(key)); };
export const getBin = (n) => bins.get(n);
export const getTex = (n) => tex.get(n);
const loadBin = (n, dir) => once(bins, n, () => bin(n, dir));
const loadTex = (f, color = true) => once(tex, f, () => loader.loadAsync(base + f).then((t) => {
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = f.startsWith('weave') ? 1 : 8; return t;
}));

export async function loadLibrary(url, onProgress = () => {}) {
  base = url; let n = 0; const step = (p) => p.then((v) => (onProgress(++n / 7), v));
  man = await step((await fetch(base + 'people.json')).json());
  await Promise.all([step(loadBin('base', man.base.dir)), step(loadBin('targets', man.targets.dir)), ...['weave_a.jpg', 'weave_b.jpg'].map((f) => loadTex(f, false)), ...['soft_bra', 'briefs', 'boxers'].map(loadItem), ...['eyes', 'teeth', 'eyelashes'].map((i) => step(loadItem(i)))]);
  await loadLight(); onProgress(1);
}
let light = null;
/** Shorter triangle lists for bystanders ('mid') and for shadows and far-off people ('far'), made by tools/light-bodies.mjs. Without them everyone is simply drawn in full. */
async function loadLight() { try { const [d, b] = await Promise.all([fetch(base + 'light.json').then((r) => (r.ok ? r.json() : null)), bytes(base + 'light.bin')]); light = d && { d, b: new Uint16Array(b) }; } catch { light = null; } }
export const lightTri = (id, k) => { const e = light?.d[id]?.[k]; return e ? light.b.subarray(e[0], e[0] + e[1]) : null; };
async function loadItem(id) {
  const m = man.items[id];
  await Promise.all([loadBin(id, m.dir), m.map && loadTex(m.map), m.normal && loadTex(m.normal, false), m.bump && loadTex(m.bump, false)]);
}
/** Pieces that are only seen once something else has been moved. */
const VISOR = ['helmet_visor', 'helmet_visor_up'], WITH = { full_helmet: VISOR, full_helmet_cracked: VISOR, headscarf: ['headscarf_open'], parka: ['low_collar'], puffer: ['low_collar'], rain_jacket: ['low_collar'], hivis_jacket: ['low_collar'] };
/** Everything one person needs; afterwards they can be built at once. */
export async function loadLook(l) {
  await Promise.all([loadTex(man.skins[l.skin].map), loadTex(man.eyes[l.eyes]), ...[CUTS[l.hair] ? null : l.hair, BEARDS[l.beard] ? null : l.beard, l.brow, l.glasses, ...l.clothes.flatMap((c) => [c.id, ...(WITH[c.id] ?? [])])].filter(Boolean).map(loadItem)]);
}
