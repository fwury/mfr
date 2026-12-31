// Hats, helmets, hijabs and turbans, and taking them off. h.takeOff('head') moves what is worn only as far as it takes to reach that part:
// a hijab is loosened at the neck, or eased back onto the shoulders, and stays with the person; a visor is lifted before a helmet comes off.
import * as THREE from 'three';
import { manifest, getTex } from './assets.js';

const off = { how: 'off', covers: [] }, plain = (what) => ({ what, steps: [{ covers: ['head'] }, off] });
/** Each stage of taking it off, and what is still covered then. mouth: the airway can't be reached. */
export const HEADWEAR = {
  bike_helmet: plain('bike helmet'), bike_helmet_cracked: { ...plain('bike helmet'), cracked: true }, open_helmet: plain('motorcycle helmet'), hockey_helmet: plain('hockey helmet'), hard_hat: plain('hard hat'),
  full_helmet: { what: 'full-face helmet', steps: [{ covers: ['head', 'face', 'mouth', 'neck'] }, { how: 'visor', covers: ['head', 'mouth', 'neck'] }, off] },
  headscarf: { what: 'headscarf', keeps: true, steps: [{ covers: ['head', 'neck'] }, { how: 'loosened', covers: ['head'] }, { how: 'back', covers: [] }] },
  turban: { what: 'turban', steps: [{ covers: ['head'] }, off] },
  kippah: plain('kippah'), knit_hat: plain('hat'), slouchy_hat: plain('hat'), earflap_hat: plain('hat'), flat_cap: plain('cap'), cap: plain('cap'),
};
for (const k of ['open_helmet', 'hockey_helmet', 'full_helmet']) HEADWEAR[k + '_cracked'] = { ...HEADWEAR[k], cracked: true };
export const HELMETS = ['bike_helmet', 'hockey_helmet', 'open_helmet', 'full_helmet'].flatMap((k) => [k, k + '_cracked']);
/** Hair is out of sight under these, rather than pressed flat. */
export const HIDES_HAIR = /headscarf|turban/;
export const PARTS = ['head', 'face', 'mouth', 'neck'];
/** Which stage reaches a part, from the one it's at now. null: it can already be reached. */
export function nextStep(id, at, part) { const s = HEADWEAR[id]?.steps; if (!s || !s[at].covers.includes(part)) return null; const n = s.findIndex((x, i) => i > at && !x.covers.includes(part)); return n < 0 ? null : n; }

export class Headwear {
  constructor(h, id, mesh, { make, hair, loose }) { Object.assign(this, { h, id, mesh, make, hair, loose, step: 0, ...HEADWEAR[id] }); this.full = mesh.geometry.index; this.worn = hair.map((m) => m.geometry); this.show(0); }
  get covers() { return this.steps[this.step].covers; }
  get extra() { return [this.shield, this.shieldUp, this.drape].filter(Boolean); }
  show(n) {
    this.step = n; const last = n === this.steps.length - 1;
    if (this.id === 'headscarf') { // the hood without what wraps the neck; then only the cloth on the shoulders
      this.mesh.visible = !last; if (n === 1) { if (!this.hood) { const g = this.mesh.geometry, A = g.attributes, o = []; for (let t = 0, ix = this.full.array; t < ix.length; t += 3) { const q = [ix[t], ix[t + 1], ix[t + 2]]; if (!q.some((v) => A.aPart.getX(v) > 0.5 || A.aRest.getY(v) < 1.455)) o.push(...q); } this.hood = new THREE.BufferAttribute(new Uint16Array(o), 1); } this.mesh.geometry.setIndex(this.hood); } else this.mesh.geometry.setIndex(this.full);
      this.drape ??= this.make('headscarf_open', 'drape'); this.drape.visible = n > 0;
    } else this.mesh.visible = !last;
    if (/^full_helmet/.test(this.id)) { this.shield ??= this.make('helmet_visor', 'visor'); this.shieldUp ??= this.make('helmet_visor_up', 'visor'); this.shield.visible = n === 0; this.shieldUp.visible = n === 1; }
    for (const [i, m] of this.hair.entries()) { m.visible = last || !HIDES_HAIR.test(this.id); if (last && !HIDES_HAIR.test(this.id)) m.geometry = this.free ??= this.loose(); else m.geometry = this.worn[i]; } // pressed flat only while the hat is on
  }
  /** The piece itself, to put down beside them, resting on y = 0. A hijab stays on the shoulders, so it has none. */
  prop() {
    if (this.keeps) return null; const g = new THREE.Group(), box = new THREE.Box3(), add = (m, mat) => { const G = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) G.setAttribute(k, m.geometry.attributes[k].clone()); G.setIndex(m.geometry.index.clone()); const o = new THREE.Mesh(G, mat); o.castShadow = o.receiveShadow = true; g.add(o); G.computeBoundingBox(); box.union(G.boundingBox); };
    const M = manifest().items[this.id], d = this.mesh.userData, tint = d.tintA.x >= 0 ? new THREE.Color(...d.tintA.clone().divide(new THREE.Vector3().setScalar(Math.max(0.02, d.meanA.y))).toArray()) : new THREE.Color('#ffffff');
    add(this.mesh, new THREE.MeshStandardMaterial({ map: getTex(M.map), color: tint, roughness: this.mesh.material.roughness, side: THREE.DoubleSide })); if (this.shield) add(this.shield, this.shield.material.clone());
    const c = box.getCenter(new THREE.Vector3()); for (const o of g.children) o.position.set(-c.x, -box.min.y, -c.z); return g;
  }
  dispose() { for (const g of [this.free, ...this.worn]) g?.dispose(); }
}
export const visorMaterial = () => new THREE.MeshPhysicalMaterial({ color: '#20262c', transparent: true, opacity: 0.42, roughness: 0.08, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });

