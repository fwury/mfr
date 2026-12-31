// Small things caught in or on the body: an embedded fish hook, and a ring on a swollen finger. Set from what there is to see (setSeen in body.js):
//   stuck: [{ kind: 'hook', at: [x, y, z], line?: true }, { kind: 'ring', side: 'L', finger: 'ring', swollen: 0 to 1 }]
import * as THREE from 'three';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/** A steel hook, sunk past its barb: only the shank, the eye and the start of the bend show. +y points out of the skin. */
export function hook(line = true) {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#8f969c', metalness: 0.85, roughness: 0.28 }), tube = (p, r, n = 40, m = steel) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n, r, 8), m); o.castShadow = true; g.add(o); return o; };
  const pts = [V3(-0.0185, 0.0135, 0), V3(-0.012, 0.0112, 0), V3(-0.004, 0.0078, 0)]; for (let i = 0; i <= 10; i++) { const a = 1.95 - (i / 10) * 3.5; pts.push(V3(0.0008 + 0.0052 * Math.cos(a), 0.0022 + 0.0052 * Math.sin(a), 0)); } tube(pts, 0.00062);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.0016, 0.0005, 8, 18), steel); eye.position.set(-0.0199, 0.0141, 0); eye.castShadow = true; g.add(eye);
  if (line) tube([V3(-0.0205, 0.0148, 0), V3(-0.03, 0.02, 0.004), V3(-0.041, 0.014, 0.012), V3(-0.046, 0.003, 0.024)], 0.00022, 30, new THREE.MeshStandardMaterial({ color: '#dfe6e2', transparent: true, opacity: 0.75, roughness: 0.2 }));
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.0021, 14, 8).scale(1.2, 0.35, 1), new THREE.MeshPhysicalMaterial({ color: '#6a0c09', roughness: 0.15, clearcoat: 1 })); red.position.set(0.0055, 0.0003, 0); g.add(red); return g;
}
/** A plain gold band that fits this finger where it is worn, on its bone. */
export function ring(h, S, finger) {
  const s = S.toLowerCase(), a = h.id[`${finger}_01_${s}`], b = h.id[`${finger}_02_${s}`], A = h.J[a], d = h.J[b].clone().sub(A), len = d.length(), G = h.skin.geometry.attributes, pts = []; d.normalize();
  for (let i = 0; i < G.position.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (G.skinIndex.getComponent(i, k) === a || G.skinIndex.getComponent(i, k) === b) w += G.skinWeight.getComponent(i, k); if (w < 0.6) continue; const p = V3(G.position.getX(i), G.position.getY(i), G.position.getZ(i)).sub(A), t = p.dot(d); if (t > len * 0.42 && t < len * 0.72) pts.push(p.addScaledVector(d, -t)); }
  const mid = pts.reduce((m, p) => m.add(p), V3(0, 0, 0)).divideScalar(pts.length || 1), far = pts.map((p) => p.distanceTo(mid)).sort((x, y) => x - y), r = far[Math.floor(far.length * 0.92)] ?? 0.008;
  const o = new THREE.Mesh(new THREE.TorusGeometry(r + 0.0006, 0.0011, 10, 44).scale(1, 1, 2), new THREE.MeshStandardMaterial({ color: '#d2a544', metalness: 0.9, roughness: 0.22 })); o.castShadow = true; o.position.copy(mid).addScaledVector(d, len * 0.57); o.quaternion.setFromUnitVectors(V3(0, 0, 1), d); h.bones[a].add(o); return { mesh: o, r };
}
/** How far each part of the finger swells: the ring stays its own size and bites in. */
export function swell(h, S, finger, k) { const s = S.toLowerCase(), n = 1 + 0.5 * k; h.bone(`${finger}_02_${s}`).scale.setScalar(n); h.bone(`${finger}_03_${s}`).scale.setScalar(1 / (1 + 0.16 * k)); h.bone(`${finger}_01_${s}`).scale.setScalar(1 + 0.03 * k); }
