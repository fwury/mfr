// What people are moved on: a long board, a KED, a stair chair and the paramedics' stretcher. Metres, y up. Someone lying has their head towards -z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const V3 = THREE.Vector3, PI = Math.PI, M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const put = (g, geo, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
/** Join all parts that look the same, so a piece of gear is a handful of things to draw instead of dozens. */
function weld(g) {
  const bins = new Map(); g.updateMatrixWorld(true); for (const o of [...g.children]) { if (!o.isMesh) continue; const m = o.material, key = [m.color.getHexString(), m.roughness, m.metalness, m.side].join(); let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(q.attributes)) if (!/^(position|normal)$/.test(n)) q.deleteAttribute(n); q.applyMatrix4(o.matrix); const b = bins.get(key) ?? { m, list: [], data: {} }; b.list.push(q); Object.assign(b.data, o.userData); bins.set(key, b); o.geometry.dispose(); o.removeFromParent(); }
  for (const { m, list, data } of bins.values()) { const q = put(g, mergeGeometries(list), m); Object.assign(q.userData, data); list.forEach((x) => x.dispose()); } return g;
}
/** A padded or moulded block with soft edges. */
const pad = (g, m, [w, h, d], [x, y, z], r = 0.02, n = 3) => put(g, new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z);
const bar = (g, m, r, ...pts) => put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, 'catmullrom', 0.08), pts.length * 8, r, 8), m);
export const BOARD = { long: 1.86, wide: 0.41, thick: 0.045 };
/** Yellow plastic, with hand holes along both edges. Its top is at y = thick. */
export function longBoard() {
  const g = new THREE.Group(), { long: L, wide: W, thick: T } = BOARD, s = new THREE.Shape(), w = W / 2, h = L / 2;
  s.moveTo(-w * 0.62, -h); s.lineTo(w * 0.62, -h); s.quadraticCurveTo(w * 0.95, -h, w, -h + 0.16); s.lineTo(w, h - 0.3); s.quadraticCurveTo(w * 0.9, h, w * 0.55, h); s.lineTo(-w * 0.55, h); s.quadraticCurveTo(-w * 0.9, h, -w, h - 0.3); s.lineTo(-w, -h + 0.16); s.quadraticCurveTo(-w * 0.95, -h, -w * 0.62, -h);
  const slot = (x, y, a, b) => { const p = new THREE.Path(); p.absellipse(x, y, a, b, 0, PI * 2); s.holes.push(p); }; for (const k of [-1, 1]) for (const y of [-0.62, -0.36, -0.1, 0.16, 0.42, 0.66]) slot(k * (w - 0.042), y, 0.017, 0.062); for (const y of [-h + 0.05, h - 0.05]) slot(0, y, 0.062, 0.016);
  const q = put(g, new THREE.ExtrudeGeometry(s, { depth: T - 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 10 }).rotateX(PI / 2), M('#e9b81f', { roughness: 0.42 }), 0, T - 0.006, 0); q.userData.board = true;
  const deep = M('#c99a12', { roughness: 0.55 }), pin = M('#1f2327', { roughness: 0.5 }), black = M('#23272b', { roughness: 0.9 }); // moulded ribs, the pins that straps clip to, rubber feet at the ends and wear down the middle
  for (const x of [-0.085, 0, 0.085]) put(g, new THREE.BoxGeometry(0.006, 0.0012, 1.16), deep, x, T + 0.0004, 0.06).castShadow = false; for (const z of [-0.52, 0.64]) put(g, new THREE.BoxGeometry(0.176, 0.0012, 0.006), deep, 0, T + 0.0004, z).castShadow = false;
  for (const k of [-1, 1]) for (const z of [-0.62, -0.36, -0.1, 0.16, 0.42, 0.66]) put(g, new THREE.CylinderGeometry(0.0055, 0.0055, 0.036, 8).rotateZ(PI / 2), pin, k * (w - 0.042), T * 0.5, z);
  for (const z of [-h + 0.14, h - 0.2]) for (const k of [-1, 1]) put(g, new THREE.CylinderGeometry(0.02, 0.022, 0.006, 16), black, k * 0.09, 0.002, z); return weld(g);
}
/** A flat strip along some points, its width running along z. */
function ribbon(pts, wide, m) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))).getPoints(30), pos = [], ix = []; c.forEach((p, i) => { pos.push(p.x, p.y, p.z - wide / 2, p.x, p.y, p.z + wide / 2); if (i < c.length - 1) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(ix); G.computeVertexNormals(); return new THREE.Mesh(G, m);
}
/** Where a strap leaves the body and is clipped to the edge of the board, on both sides. half: how wide the body is there; up: how high the strap comes off it. */
export function strapEnds({ z, half, up }) { const g = new THREE.Group(), web = M('#20262c', { side: THREE.DoubleSide, roughness: 0.85 }), e = BOARD.wide / 2 - 0.02; for (const k of [-1, 1]) { g.add(ribbon([[k * half, BOARD.thick + up, z], [k * (half + e) / 2, BOARD.thick + up * 0.45, z], [k * e, BOARD.thick + 0.004, z]], 0.044, web)); put(g, new THREE.BoxGeometry(0.03, 0.014, 0.056), M('#b9bec2', { metalness: 0.7, roughness: 0.35 }), k * e, BOARD.thick + 0.006, z); } return g; }
/** Two foam blocks against the head, with tape over the forehead and the chin. at: middle of the head; half: half its width; brow and chin: points to tape over. */
export function headBlocks({ at, half, brow, chin }) {
  const g = new THREE.Group(), foam = M('#e4572e', { roughness: 0.9 }), tape = M('#f1efe6', { roughness: 0.8, side: THREE.DoubleSide }), H = 0.14, W = 0.09, top = BOARD.thick + H; for (const k of [-1, 1]) pad(g, foam, [W, H, 0.21], [at.x + k * (half + W / 2 - 0.006), BOARD.thick + H / 2, at.z], 0.012);
  for (const p of [brow, chin].filter(Boolean)) { const y = Math.max(p.y + 0.004, top + 0.004), side = (k) => [[at.x + k * (half + W + 0.001), top - 0.06, p.z], [at.x + k * (half + W - 0.008), top + 0.004, p.z], [at.x + k * (half + 0.012), top + 0.008, p.z], [at.x + k * half * 0.62, Math.max(top + 0.01, y - 0.014), p.z]]; g.add(ribbon([...side(-1), [at.x, y, p.z], ...side(1).reverse()], 0.034, tape)); } return g;
}
/** The KED as it comes: a green vest of stiff slats, rolled open and lying flat. */
export function kedFlat() {
  const g = new THREE.Group(), green = M('#2f7d4a', { roughness: 0.85 }), edge = M('#20563a', { roughness: 0.9 }); for (let i = -7; i <= 7; i++) { const body = Math.abs(i) < 6; pad(g, green, [0.0465, 0.022, body ? 0.6 : 0.5], [i * 0.047, 0.012, body ? 0.06 : 0.1], 0.009, 2); if (Math.abs(i) < 4) pad(g, green, [0.0465, 0.022, 0.30], [i * 0.047, 0.012, -0.375], 0.009, 2); }
  pad(g, edge, [0.52, 0.012, 0.022], [0, 0.016, 0.36], 0.005, 1); pad(g, edge, [0.33, 0.012, 0.022], [0, 0.016, -0.52], 0.005, 1); for (const k of [-1, 1]) bar(g, M('#1b1d1f'), 0.007, [k * 0.10, 0.026, -0.2], [k * 0.10, 0.052, -0.14], [k * 0.10, 0.052, -0.04], [k * 0.10, 0.026, 0.02]); // bound edges and lifting loops
  for (const [z, c] of [[-0.1, '#2ea043'], [0.06, '#e8c11c'], [0.22, '#d0342c']]) { put(g, new THREE.BoxGeometry(0.72, 0.006, 0.045), M(c, { roughness: 0.8 }), 0, 0.027, z); put(g, new THREE.BoxGeometry(0.05, 0.012, 0.055), M('#1b1d1f'), 0.2, 0.034, z); } for (const x of [-0.12, 0.12]) put(g, new THREE.BoxGeometry(0.045, 0.006, 0.34), M('#23262a'), x, 0.03, 0.4); return weld(g);
}
/** The two stiff flaps that stand beside the head, made for addToHead. */
export function kedHead() { const g = new THREE.Group(), green = M('#2f7d4a', { roughness: 0.85 }); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const q = put(g, new THREE.BoxGeometry(0.012, 0.24, 0.042), green, k * (0.094 - i * 0.004 + (i === 2 ? -0.004 : 0)), 0, -0.045 + i * 0.044); q.rotation.y = k * (i - 1) * -0.16; } put(g, new THREE.BoxGeometry(0.18, 0.24, 0.012), green, 0, 0, -0.078); return g; }
/** Folds flat for the stairs: two big wheels at the back and handles top and bottom. The seat is 0.4 m up, and whoever sits in it faces +z. */
export function stairChair(folded = false) {
  const g = new THREE.Group(), steel = M('#c9ced2', { metalness: 0.7, roughness: 0.32 }), dark = M('#22262a', { roughness: 0.8 }), red = M('#b3261e', { roughness: 0.75, side: THREE.DoubleSide });
  for (const k of [-1, 1]) { const x = 0.235 * k; bar(g, steel, 0.0125, [x, 0.1, -0.3], [x, 0.4, -0.24], [x, 0.98, -0.3]); bar(g, steel, 0.0115, [x, 0.76, -0.278], [x, 0.80, -0.33], [x, 0.80, -0.46]); /* handles that fold out behind, low enough to lift at chest height */ if (folded) { bar(g, steel, 0.0125, [x, 0.40, -0.215], [x, 0.62, -0.205], [x, 0.86, -0.21]); bar(g, steel, 0.0115, [x * 0.9, 0.40, -0.2], [x * 0.9, 0.2, -0.17], [x * 0.9, 0.07, -0.17]); } else { bar(g, steel, 0.0125, [x, 0.385, -0.22], [x, 0.385, 0.25], [x, 0.09, 0.33]); bar(g, steel, 0.011, [x, 0.36, 0.2], [x, 0.3, 0.45], [x, 0.29, 0.62]); put(g, new THREE.CylinderGeometry(0.016, 0.016, 0.12, 12).rotateX(PI / 2), dark, x, 0.29, 0.62); } put(g, new THREE.CylinderGeometry(0.017, 0.017, 0.11, 12).rotateX(PI / 2), dark, x, 0.80, -0.42);
    put(g, new THREE.TorusGeometry(0.085, 0.017, 10, 26).rotateY(PI / 2), dark, x * 1.09, 0.102, -0.3); put(g, new THREE.CylinderGeometry(0.045, 0.045, 0.02, 14).rotateZ(PI / 2), steel, x * 1.09, 0.102, -0.3); put(g, new THREE.TorusGeometry(0.035, 0.012, 8, 18).rotateY(PI / 2), dark, folded ? x * 0.9 : x, 0.047, folded ? -0.16 : 0.33); }
  if (folded) pad(g, red, [0.44, 0.42, 0.030], [0, 0.625, -0.19], 0.014); else pad(g, red, [0.455, 0.030, 0.42], [0, 0.377, 0.01], 0.014); for (const y of [0.62, 0.76, 0.89]) pad(g, red, [0.455, 0.125, 0.032], [0, y, -0.262 - (y - 0.62) * 0.09], 0.015).rotation.x = -0.09;
  for (const [y, z] of [[0.93, -0.292], [0.46, -0.248]]) bar(g, steel, 0.009, [-0.235, y, z], [0.235, y, z]); if (!folded) for (const k of [-1, 1]) bar(g, steel, 0.008, [k * 0.235, 0.36, -0.2], [k * 0.235, 0.14, 0.31]); // cross bars, and the braces that fold
  { const web = M('#20262c', { roughness: 0.85 }), tab = M('#d8671e', { roughness: 0.5 }); for (const [y, z] of [[0.80, -0.244], [0.415, -0.17]]) for (const k of [-1, 1]) { pad(g, web, [0.045, 0.16, 0.006], [k * 0.19, y - 0.05, z + 0.012], 0.002, 1); pad(g, tab, [0.05, 0.034, 0.014], [k * 0.19, y - 0.13, z + 0.016], 0.005, 2); } } // straps hanging ready
  bar(g, steel, 0.01, [-0.235, 0.1, -0.3], [0.235, 0.1, -0.3]); if (folded) pad(g, dark, [0.40, 0.15, 0.014], [0, 0.26, -0.155], 0.006); else { pad(g, dark, [0.42, 0.014, 0.15], [0, 0.1, 0.39], 0.006); for (let i = 0; i < 5; i++) pad(g, dark, [0.38, 0.005, 0.008], [0, 0.109, 0.34 + i * 0.025], 0.002, 1); pad(g, dark, [0.42, 0.03, 0.01], [0, 0.112, 0.463], 0.004, 1); } return weld(g);
}
/** The paramedics' stretcher, waiting where you came in. The top of the mattress is at y = COT. */
export const COT = 0.62;
export function stretcher() {
  const g = new THREE.Group(), steel = M('#d3d6d8', { metalness: 0.6, roughness: 0.35 }), yellow = M('#e2b713', { roughness: 0.45 }), dark = M('#1f2226', { roughness: 0.8 });
  const vinyl = M('#23406e', { roughness: 0.5 }), piping = M('#182c4d', { roughness: 0.6 }), linen = M('#f2f1ec', { roughness: 0.95 }), web = M('#1b1f23', { roughness: 0.85 }), tab = M('#d8671e', { roughness: 0.5 });
  for (const [z, d] of [[-0.62, 0.68], [0.08, 0.68], [0.69, 0.52]]) { pad(g, vinyl, [0.56, 0.08, d], [0, COT - 0.04, z], 0.024); pad(g, piping, [0.565, 0.007, d - 0.01], [0, COT - 0.04, z], 0.003, 1); } // a mattress in three parts, so the back can be raised
  { const q = pad(g, linen, [0.46, 0.062, 0.30], [0, COT + 0.012, -0.77], 0.030, 5), P = q.geometry.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setY(i, P.getY(i) * (0.72 + 0.28 * Math.min(1, Math.hypot(P.getX(i) / 0.2, P.getZ(i) / 0.12)))); q.geometry.computeVertexNormals(); }
  for (const z of [-0.30, 0.22]) { pad(g, web, [0.585, 0.005, 0.05], [0, COT + 0.002, z], 0.002, 1); for (const k of [-1, 1]) pad(g, web, [0.005, 0.10, 0.05], [k * 0.291, COT - 0.046, z], 0.002, 1); pad(g, tab, [0.055, 0.014, 0.064], [0.05, COT + 0.008, z], 0.005, 2); pad(g, web, [0.03, 0.016, 0.03], [0.05, COT + 0.010, z], 0.004, 1); }
  for (const k of [-1, 1]) { bar(g, yellow, 0.017, [0.29 * k, COT - 0.09, -0.98], [0.29 * k, COT - 0.09, 0.98]); bar(g, steel, 0.015, [0.27 * k, COT - 0.1, -0.72], [0.27 * k, 0.13, 0.62]); bar(g, steel, 0.015, [0.27 * k, COT - 0.1, 0.72], [0.27 * k, 0.13, -0.62]); bar(g, steel, 0.012, [0.3 * k, COT - 0.06, -0.3], [0.3 * k, COT + 0.13, -0.2], [0.3 * k, COT + 0.13, 0.2], [0.3 * k, COT - 0.06, 0.3]); for (const z of [-0.66, 0.66]) { put(g, new THREE.TorusGeometry(0.058, 0.02, 10, 28).rotateY(PI / 2), dark, 0.27 * k, 0.078, z); put(g, new THREE.CylinderGeometry(0.044, 0.044, 0.018, 20).rotateZ(PI / 2), M('#9aa0a3', { metalness: 0.5 }), 0.27 * k, 0.078, z); for (const e of [-1, 1]) pad(g, steel, [0.004, 0.075, 0.026], [0.27 * k + e * 0.025, 0.105, z], 0.001, 1); pad(g, steel, [0.056, 0.006, 0.04], [0.27 * k, 0.142, z], 0.002, 1); } } for (const z of [-0.98, 0.98]) bar(g, yellow, 0.017, [-0.29, COT - 0.09, z], [0.29, COT - 0.09, z]); for (const z of [-0.62, 0.62]) bar(g, steel, 0.013, [-0.27, 0.13, z], [0.27, 0.13, z]); return weld(g);
}
