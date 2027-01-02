// Detailed models by other artists (CC BY and CC0, credited in assets/models/CREDITS.md), made ready by tools/build-models.mjs.
// A set is fetched the first time a place wants one. Everything of one kind in a place is drawn together, so ten parked cars cost about as much as one.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const all = new Map(), sets = new Map(); let base = 'assets/models/';
export const setModels = (b) => { base = b; };
const pane = new THREE.MeshStandardMaterial({ color: '#0b0f11', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.8, envMapIntensity: 1.5, depthWrite: false });
pane.name = 'glass';

/** The picture's surface map says what each spot is: paint that takes a colour (red at 1), a lamp (red at a half), or neither. */
function finish(m, lit) {
  const q = m.clone(); q.roughness = q.metalness = 1; q.envMapIntensity = 1.15; for (const k of ['map', 'metalnessMap', 'normalMap']) if (q[k]) q[k].anisotropy = 8; q.roughnessMap = q.metalnessMap; q.userData.lit = lit;
  q.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `vec4 what = texture2D(metalnessMap, vMetalnessMapUv); float paint = smoothstep(0.62, 0.9, what.r), lens = smoothstep(0.3, 0.42, what.r) * (1.0 - smoothstep(0.58, 0.7, what.r));
    #if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
      diffuseColor.rgb *= mix(vec3(1.0), vColor.rgb, paint);
    #endif`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.24), paint);').replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * lens * ${lit ? '(0.5 + 3.5 * smoothstep(0.35, 0.95, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))))' : '0.06'};`); };
  q.customProgramCacheKey = () => 'model' + !!lit; return q;
}

/** Fetches a set, once. Anything that goes wrong leaves the simpler shapes in place. */
export function loadModels(set) {
  if (!sets.has(set)) sets.set(set, (async () => {
    try { const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}${set}.glb`);
      for (const o of g.scene.children) { const name = o.name.replace(/far$/, '').replace(/[|_]$/, ''), far = /far$/.test(o.name), parts = o.isMesh ? [o] : o.children, M = all.get(name) ?? { mats: {} }; all.set(name, M); o.updateMatrixWorld(true);
        M[far ? 'far' : 'near'] = parts.map((p) => { const geo = p.geometry; if (!p.matrixWorld.equals(new THREE.Matrix4())) { for (const k of ['position', 'normal']) { const a = geo.attributes[k], f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } geo.setAttribute(k, new THREE.BufferAttribute(f, 3)); } geo.applyMatrix4(p.matrixWorld); } return { geo, glass: p.material.name === 'glass' }; });
        const own = parts.find((p) => p.material.name !== 'glass')?.material; M.src ??= own; const b = new THREE.Box3(); for (const q of M.near ?? M.far) { q.geo.computeBoundingBox(); b.union(q.geo.boundingBox); } M.size = b.getSize(new THREE.Vector3()); }
      return true; } catch (e) { console.warn('No models: ' + set, e); sets.delete(set); return false; }
  })()); return sets.get(set);
}
export const hasModel = (name) => all.has(name);
export const modelSize = (name) => all.get(name)?.size;

/** Draws a list of { name, color, lit, matrix }. Ones further than `far` metres from the middle use the lighter shape. */
export function placeModels(list, { far = 32, low = false } = {}) {
  const g = new THREE.Group(), by = new Map(), p = new THREE.Vector3(); g.name = 'models'; for (const q of list) { const M = all.get(q.name); if (!M) continue; p.setFromMatrixPosition(q.matrix); const away = low || Math.hypot(p.x, p.z) > far, k = [q.name, away, !!q.lit].join('|'); if (!by.has(k)) by.set(k, { M, away, lit: !!q.lit, items: [] }); by.get(k).items.push(q); }
  for (const { M, away, lit, items } of by.values()) for (const part of (away ? M.far : M.near) ?? M.near) { const mat = part.glass ? pane : (M.mats[lit] ??= finish(M.src, lit)), m = new THREE.InstancedMesh(part.geo, mat, items.length); items.forEach((q, i) => { m.setMatrixAt(i, q.matrix); if (!part.glass) m.setColorAt(i, new THREE.Color(q.color ?? '#ffffff')); }); m.castShadow = !part.glass; m.receiveShadow = true; m.computeBoundingSphere(); m.userData.shared = true; if (part.glass) m.renderOrder = 2; g.add(m); }
  return g;
}
