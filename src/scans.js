// Detailed models by other artists (CC BY and CC0, credited in assets/models/CREDITS.md), made ready by tools/build-models.mjs.
// A set is fetched the first time a place wants one. Everything of one kind in a place is drawn together, so ten parked cars cost about as much as one.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const all = new Map(), sets = new Map(), waiting = new Set(); let base = 'assets/models/';
export const setModels = (b) => { base = b; };
const pane = new THREE.MeshStandardMaterial({ color: '#0b0f11', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.8, envMapIntensity: 1.5, depthWrite: false });
pane.name = 'glass';

/** The picture's surface map says what each spot is: paint that takes a colour (red at 1), a lamp (red at a half), or neither. */
function finish(m, lit, pics) {
  const q = m.clone(); q.map = pics.map; q.metalnessMap = pics.metalnessMap; q.normalMap = pics.normalMap ?? null; q.roughness = q.metalness = 1; q.envMapIntensity = 1.15; q.roughnessMap = q.metalnessMap; q.userData.lit = lit;
  q.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `vec4 what = texture2D(metalnessMap, vMetalnessMapUv); float paint = smoothstep(0.62, 0.9, what.r), lens = smoothstep(0.3, 0.42, what.r) * (1.0 - smoothstep(0.58, 0.7, what.r));
    #if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
      diffuseColor.rgb *= mix(vec3(1.0), vColor.rgb, paint);
    #endif`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.24), paint);').replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * lens * ${lit ? '(0.5 + 3.5 * smoothstep(0.35, 0.95, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))))' : '0.06'};`); };
  q.customProgramCacheKey = () => 'model' + !!lit; return q;
}

/** Pictures stay packed until something wearing them is placed: a set holds far more than one street needs. On Low they are unpacked small, without the bumps. */
class Packed {
  constructor(p) { this.p = p; this.name = 'EXT_texture_webp'; }
  loadTexture(i) { const d = this.p.json.textures[i], im = this.p.json.images[d.extensions?.EXT_texture_webp?.source ?? d.source], t = new THREE.Texture(); t.flipY = false; t.userData.open = async () => new Blob([await this.p.getDependency('bufferView', im.bufferView)], { type: im.mimeType }); return Promise.resolve(t); }
}
const SMALL = 512;
async function pictures(src, low) {
  const out = {}, how = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; await Promise.all(['map', 'metalnessMap', 'normalMap'].map(async (k) => { const t = src[k]; if (!t || (low && k === 'normalMap')) return; let im = await createImageBitmap(await t.userData.open(), how);
    if (low && im.width > SMALL) { const less = await createImageBitmap(im, { ...how, resizeWidth: SMALL, resizeHeight: Math.round(SMALL * im.height / im.width), resizeQuality: 'medium' }); im.close(); im = less; }
    const q = t.clone(); q.source = new THREE.TextureSource(im); q.colorSpace = k === 'map' ? THREE.SRGBColorSpace : THREE.NoColorSpace; q.generateMipmaps = true; q.minFilter = THREE.LinearMipmapLinearFilter; q.anisotropy = low ? 2 : 8; q.needsUpdate = true; out[k] = q; })); return out;
}

/** Which file each model is in. Sizes are in metres, for what people have to walk round: along the nose, and across without the mirrors. */
export const MODELS = { sedan: [4.75, 1.9], compact: [3.75, 1.7], hatch: [4.1, 1.75], suv: [4.95, 2], wagon: [4.7, 1.9], pickup: [5.4, 2], van: [5, 1.95], ambulance: [6.2, 2.3], bus: [12.1, 2.8], taxi: [5.2, 1.95], delivery: [5.4, 2.1] };
const setOf = (name) => (MODELS[name] ? 'vehicles' : 'street');

/** Fetches a set, once. Anything that goes wrong leaves the simpler shapes in place. */
export function loadModels(set) {
  if (!sets.has(set)) sets.set(set, (async () => {
    try { const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register((p) => new Packed(p)).loadAsync(`${base}${set}.glb`);
      for (const o of g.scene.children) { const name = o.name.replace(/far$/, '').replace(/[|_]$/, ''), far = /far$/.test(o.name), parts = o.isMesh ? [o] : o.children, M = all.get(name) ?? { mats: {}, pics: {} }; all.set(name, M); o.updateMatrixWorld(true);
        M[far ? 'far' : 'near'] = parts.map((p) => { const geo = p.geometry; if (!p.matrixWorld.equals(new THREE.Matrix4())) { for (const k of ['position', 'normal']) { const a = geo.attributes[k], f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } geo.setAttribute(k, new THREE.BufferAttribute(f, 3)); } geo.applyMatrix4(p.matrixWorld); } return { geo, glass: p.material.name === 'glass' }; });
        const own = parts.find((p) => p.material.name !== 'glass')?.material; M.src ??= own; const b = new THREE.Box3(); for (const q of M.near ?? M.far) { q.geo.computeBoundingBox(); b.union(q.geo.boundingBox); } M.size = b.getSize(new THREE.Vector3()); }
      return true; } catch (e) { console.warn('No models: ' + set, e); sets.delete(set); return false; }
  })()); return sets.get(set);
}
/** Draws a list of { name, color, lit, matrix } into a group. Ones far from `from` use the lighter shape. */
function draw(g, list, { low, from: [fx, fz] }) {
  const by = new Map(), p = new THREE.Vector3(); for (const q of list) { p.setFromMatrixPosition(q.matrix); const away = low || Math.hypot(p.x - fx, p.z - fz) > (MODELS[q.name] ? 28 : 45), k = [q.name, away, !!q.lit].join('|'); if (!by.has(k)) by.set(k, { M: all.get(q.name), away, lit: !!q.lit, items: [] }); by.get(k).items.push(q); }
  for (const { M, away, lit, items } of by.values()) for (const part of (away ? M.far : M.near) ?? M.near) { const mat = part.glass ? pane : (M.mats[[lit, low]] ??= finish(M.src, lit, M.pics[low])), m = new THREE.InstancedMesh(part.geo, mat, items.length); items.forEach((q, i) => { m.setMatrixAt(i, q.matrix); if (!part.glass) m.setColorAt(i, new THREE.Color(q.color ?? '#ffffff')); }); m.castShadow = !part.glass; m.receiveShadow = true; m.computeBoundingSphere(); m.name = 'model'; if (part.glass) m.renderOrder = 2; g.add(m); }
}
/** A group that fills itself with models once they have arrived. Each: { name, color, lit, matrix, plain }. plain() draws a simpler shape, used if the model can't be had. */
export function models(list, low) {
  const g = new THREE.Group(), from = { at: null }; low = !!low; g.name = 'models';
  const wait = (async () => { const names = [...new Set(list.map((q) => q.name))]; await Promise.all([...new Set(names.map(setOf))].map(loadModels)); await Promise.all(names.map(async (n) => { const M = all.get(n); if (M) try { M.pics[low] ??= await ((M.opening ??= {})[low] ??= pictures(M.src, low)); } catch (e) { console.warn('No pictures: ' + n, e); all.delete(n); } })); })();
  const job = { from, done: wait.then(() => { draw(g, list.filter((q) => all.has(q.name)), { low, from: from.at ?? [0, 0] }); for (const q of list) if (!all.has(q.name)) { const o = q.plain?.(); if (o) g.add(o); } waiting.delete(job); }) }; waiting.add(job); return g;
}
/** Waits until everything placed so far is drawn. from: where the patient is, in the place's own coordinates. */
export async function settled(from) { const all = [...waiting]; for (const j of all) j.from.at ??= from; await Promise.all(all.map((j) => j.done)); }
