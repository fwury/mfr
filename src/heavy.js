// Big things lying around the patient that matter to the call: a leaking propane cylinder, and a beam they're pinned under. The rules need no graphics, so they can be tested on their own.
import * as THREE from 'three';

/** Places where a propane cylinder makes sense. */
export const PROPANE = ['fair', 'park', 'waterfront', 'site', 'exhibition', 'carnival', 'backyard', 'cottage', 'orchard', 'winter', 'village'];
/** A shock beside leaking gas can set it off, so some cardiac arrests have a cylinder hissing nearby. */
export const leakFor = (sit, r) => (sit.arrest && !sit.solid && sit.condition === 'arrest' && !sit.trap && PROPANE.includes(sit.place) && r() < 0.35 ? { side: r() < 0.5 ? -1 : 1 } : null);
/** How far from the cylinder a shock is safe, in metres. */
export const CLEAR = 4.5;
/** A weight on the head, neck, chest or belly stops them breathing, so it comes off. On a limb it stays until paramedics are there. */
export const mustLift = (region) => /^(head|face|neck|chest|abdomen)$/.test(region);

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o }), put = (g, geo, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
/** A 20 lb cylinder with its hose cut, venting a cold white mist. userData.tick(t) moves the mist, userData.shut() stops it. */
export function cylinder() {
  const o = new THREE.Group(), white = std('#dfe1dc', { metalness: 0.25, roughness: 0.42 }), dark = std('#2a2c2e'), brass = std('#b08d3c', { metalness: 0.8, roughness: 0.35 }), red = std('#c4261d');
  put(o, new THREE.LatheGeometry([[0, 0.03], [0.11, 0.03], [0.148, 0.075], [0.155, 0.12], [0.155, 0.27], [0.14, 0.33], [0.09, 0.372], [0.03, 0.385], [0, 0.385]].map((p) => new THREE.Vector2(...p)), 28), white);
  put(o, new THREE.CylinderGeometry(0.105, 0.105, 0.035, 24, 1, true), Object.assign(white.clone(), { side: THREE.DoubleSide }), 0, 0.017); put(o, new THREE.CylinderGeometry(0.095, 0.095, 0.085, 24, 1, true, 0.7, 4.9), Object.assign(white.clone(), { side: THREE.DoubleSide }), 0, 0.42);
  put(o, new THREE.CylinderGeometry(0.016, 0.02, 0.07, 12), brass, 0, 0.41); put(o, new THREE.CylinderGeometry(0.011, 0.011, 0.07, 10).rotateX(Math.PI / 2), brass, 0, 0.415, 0.035); put(o, new THREE.CylinderGeometry(0.034, 0.034, 0.018, 10), red, 0, 0.452);
  const hose = new THREE.CatmullRomCurve3([[0, 0.415, 0.07], [0.02, 0.4, 0.17], [0.05, 0.2, 0.24], [0.09, 0.025, 0.32], [0.2, 0.018, 0.4]].map((p) => new THREE.Vector3(...p))); put(o, new THREE.TubeGeometry(hose, 24, 0.0085, 8), dark);
  put(o, new THREE.PlaneGeometry(0.1, 0.1), std('#c9302a', { side: THREE.DoubleSide }), 0, 0.2, 0.157).rotation.z = Math.PI / 4;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const map = new THREE.CanvasTexture(c);
  const mist = Array.from({ length: 18 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); s.userData.p = i / 18; o.add(s); return s; });
  o.userData.tick = (t) => mist.forEach((s, i) => { const p = (t * 0.7 + s.userData.p) % 1; s.position.set(0.21 + p * 0.85 + Math.sin(i * 7 + t) * 0.03, 0.03 + p * 0.08 + Math.abs(Math.sin(i * 3)) * 0.05 * p, 0.41 + p * 0.45 + Math.cos(i * 5 + t * 1.3) * 0.05 * p); s.scale.setScalar(0.05 + p * 0.42); s.material.opacity = 0.62 * (1 - p) ** 0.8 * Math.min(1, p * 12); });
  o.userData.shut = () => { mist.forEach((s) => (s.visible = false)); o.userData.tick = null; }; return o;
}
export const BEAM = { long: 2.7, thick: 0.17 };
/** A heavy squared timber, lying along x with its middle at the origin. */
export function beam(steel) {
  const o = new THREE.Group(), { long: L, thick: d } = BEAM;
  if (steel) { const m = std('#8a4a34', { metalness: 0.35, roughness: 0.7 }); put(o, new THREE.BoxGeometry(L, 0.016, d), m, 0, d / 2 - 0.008); put(o, new THREE.BoxGeometry(L, 0.016, d), m, 0, -d / 2 + 0.008); put(o, new THREE.BoxGeometry(L, d - 0.03, 0.012), m); return o; }
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#a07a4e'; g.fillRect(0, 0, 512, 64); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '70,45,22' : '196,158,108'},${0.1 + r() * 0.25})`; g.lineWidth = 0.5 + r() * 1.6; const y = r() * 64; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(160, y + r() * 8 - 4, 340, y + r() * 8 - 4, 512, y + r() * 5 - 2.5); g.stroke(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; put(o, new THREE.BoxGeometry(L, d, d), new THREE.MeshStandardMaterial({ map, roughness: 0.85 })); return o;
}
