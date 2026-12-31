// Small things a call can leave lying about or stuck in someone. Everything is built here, nothing is borrowed.
import * as THREE from 'three';
import { std, mesh, box } from './park.js';

const V3 = THREE.Vector3, G = (...a) => { const g = new THREE.Group(); g.add(...a); return g; }, at = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
/** What can stick out of a wound: it points along +y, with its foot at the skin. */
export function stuck(kind) {
  if (kind === 'glass') { const s = new THREE.Shape([[-0.016, -0.02], [0.013, -0.02], [0.019, 0.03], [0.003, 0.068], [-0.012, 0.036]].map((p) => new THREE.Vector2(...p))); return G(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 1 }), new THREE.MeshPhysicalMaterial({ color: '#8fc9b4', roughness: 0.04, transparent: true, opacity: 0.62, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 2 }))); }
  if (kind === 'metal') return G(mesh(new THREE.CylinderGeometry(0.0055, 0.0048, 0.1, 14), std('#7d8285', { metalness: 0.85, roughness: 0.42 }), 0, 0.03, 0), mesh(new THREE.CylinderGeometry(0.0062, 0.0058, 0.012, 6), std('#5c5148', { metalness: 0.6, roughness: 0.7 }), 0, 0.076, 0));
  if (kind === 'stick') { const m = std('#6b4a2e', { roughness: 0.95 }), c = new THREE.CatmullRomCurve3([[0, -0.02, 0], [0.002, 0.02, 0.001], [-0.002, 0.055, 0.003], [0.004, 0.095, 0]].map((p) => new V3(...p))); return G(mesh(new THREE.TubeGeometry(c, 20, 0.0058, 8), m), at(mesh(new THREE.CylinderGeometry(0.0018, 0.0028, 0.026, 6), m), 0.009, 0.062, 0, 0, 0, -0.8)); }
  if (kind === 'bowel') { const m = std('#9c5f56', { roughness: 0.4 }), pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(new V3(-0.036 + 0.072 * t, 0.004 + 0.004 * Math.sin(t * 9), 0.014 * Math.sin(t * Math.PI * 3.2))); } return G(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0115, 12), m)); } // smooth and small on purpose
}
/** Small splinters for an eye. */
export const splinter = (kind) => { const o = stuck(kind); o.scale.setScalar(0.34); return o; };
export const finger = () => G(at(mesh(new THREE.CapsuleGeometry(0.0085, 0.048, 6, 14), std('#c58f73', { roughness: 0.55 })), 0, 0.0085, 0, 0, 0, Math.PI / 2), at(mesh(new THREE.SphereGeometry(0.006, 14, 8).scale(1, 0.35, 0.8), std('#e6c3b0', { roughness: 0.25 })), 0.026, 0.0155, 0), at(mesh(new THREE.CylinderGeometry(0.0084, 0.0084, 0.003, 14), std('#5a0f10', { roughness: 0.3 })), -0.0325, 0.0085, 0, 0, 0, Math.PI / 2));
/** Something wrapped up in a towel by whoever found it. What's inside is never shown. */
export const bundle = () => { const m = std('#d9d4c8', { roughness: 0.95 }), r = std('#7d2a24', { roughness: 0.95 }); return G(mesh(box(0.3, 0.09, 0.17, 0.04), m, 0, 0.045, 0), at(mesh(box(0.2, 0.03, 0.18, 0.014), m), 0.03, 0.088, 0.004, 0, 0.3, 0.05), at(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.002, 18), r), -0.08, 0.0915, 0.02)); };
export const tooth = () => { const m = std('#f1ead8', { roughness: 0.22 }); return G(mesh(box(0.0085, 0.0095, 0.006, 0.002), m, 0, 0.004, 0), at(mesh(new THREE.ConeGeometry(0.0036, 0.013, 10), std('#e2cfa6', { roughness: 0.5 })), 0, 0.004, 0.0085, Math.PI / 2)); };
/** Their own bag: the same one in every call. */
export function backpack() {
  const g = new THREE.Group(), a = std('#5b4a66', { roughness: 0.9 }), b = std('#3f3448', { roughness: 0.92 }), z = std('#b9b4bd', { metalness: 0.7, roughness: 0.4 });
  g.add(mesh(box(0.29, 0.38, 0.15, 0.055), a, 0, 0.19, 0), mesh(box(0.22, 0.17, 0.055, 0.025), b, 0, 0.12, 0.092), mesh(box(0.2, 0.006, 0.004, 0.002), z, 0, 0.195, 0.119), mesh(box(0.24, 0.006, 0.004, 0.002), z, 0, 0.3, 0.076));
  g.add(mesh(new THREE.TorusGeometry(0.032, 0.007, 8, 20, Math.PI), b, 0, 0.375, -0.02)); for (const s of [-1, 1]) g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.075 * s, 0.35, -0.07], [0.1 * s, 0.25, -0.12], [0.1 * s, 0.1, -0.1], [0.08 * s, 0.04, -0.07]].map((p) => new V3(...p))), 20, 0.011, 8), b));
  g.children.forEach((m) => { m.rotation.x += 0; }); const o = G(g); g.rotation.x = -0.28; g.position.set(0, 0.0, 0.03); return o;
}
/** A newborn, only ever as a wrapped bundle with a small face and a cap. tint: 0 is bluish, 1 is pink. */
export function newborn() {
  const g = new THREE.Group(), towel = std('#e9e4da', { roughness: 0.95 }), skin = std('#c98f7c', { roughness: 0.6 }), pale = new THREE.Color('#8a86a0'), pink = new THREE.Color('#d9988a');
  const body = mesh(new THREE.CapsuleGeometry(0.07, 0.24, 10, 24).rotateX(Math.PI / 2).scale(1.05, 0.8, 1), towel), head = mesh(new THREE.SphereGeometry(0.052, 28, 20).scale(0.92, 0.96, 1.05), skin), cap = mesh(new THREE.SphereGeometry(0.056, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52).rotateX(0.75), std('#dfe9e2', { roughness: 0.95 })), fold = mesh(new THREE.TorusGeometry(0.06, 0.016, 12, 32), towel), dark = std('#4a2a25');
  head.position.set(0, 0.02, 0.2); cap.position.set(0, 0.024, 0.207); fold.position.set(0, 0.012, 0.155); g.add(body, head, cap, fold);
  for (const x of [-0.018, 0.018]) { const lid = mesh(new THREE.SphereGeometry(0.0055, 10, 6).scale(1.5, 0.28, 0.6), dark); lid.position.set(x, 0.07, 0.196); g.add(lid); }
  const nose = mesh(new THREE.SphereGeometry(0.0062, 10, 8), skin), mouth = mesh(new THREE.SphereGeometry(0.0075, 12, 8).scale(1.3, 0.35, 0.6), std('#8a3d3a')); nose.position.set(0, 0.0735, 0.182); mouth.position.set(0, 0.068, 0.167); g.add(nose, mouth);
  g.userData.tint = (k) => skin.color.copy(pale).lerp(pink, k); g.position.set(0, 0.1, 0.74); return g;
}
export const crumb = () => mesh(new THREE.SphereGeometry(0.013, 12, 8).scale(1, 0.6, 0.8), std('#7a4a2b', { roughness: 0.6 }));
