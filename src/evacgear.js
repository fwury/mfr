// What people are moved on: a long board, a KED, a stair chair and the paramedics' stretcher. Metres, y up. Someone lying has their head towards -z.
import * as THREE from 'three';
const V3 = THREE.Vector3, PI = Math.PI, M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const put = (g, geo, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
const bar = (g, m, r, ...pts) => put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, 'catmullrom', 0.08), pts.length * 8, r, 8), m);
export const BOARD = { long: 1.86, wide: 0.41, thick: 0.045 };
/** Yellow plastic, with hand holes along both edges. Its top is at y = thick. */
export function longBoard() {
  const g = new THREE.Group(), { long: L, wide: W, thick: T } = BOARD, s = new THREE.Shape(), w = W / 2, h = L / 2;
  s.moveTo(-w * 0.62, -h); s.lineTo(w * 0.62, -h); s.quadraticCurveTo(w * 0.95, -h, w, -h + 0.16); s.lineTo(w, h - 0.3); s.quadraticCurveTo(w * 0.9, h, w * 0.55, h); s.lineTo(-w * 0.55, h); s.quadraticCurveTo(-w * 0.9, h, -w, h - 0.3); s.lineTo(-w, -h + 0.16); s.quadraticCurveTo(-w * 0.95, -h, -w * 0.62, -h);
  const slot = (x, y, a, b) => { const p = new THREE.Path(); p.absellipse(x, y, a, b, 0, PI * 2); s.holes.push(p); }; for (const k of [-1, 1]) for (const y of [-0.62, -0.36, -0.1, 0.16, 0.42, 0.66]) slot(k * (w - 0.042), y, 0.017, 0.062); for (const y of [-h + 0.05, h - 0.05]) slot(0, y, 0.062, 0.016);
  const q = put(g, new THREE.ExtrudeGeometry(s, { depth: T - 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 10 }).rotateX(PI / 2), M('#e9b81f', { roughness: 0.42 }), 0, T - 0.006, 0); q.userData.board = true; return g;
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
  const g = new THREE.Group(), foam = M('#e4572e', { roughness: 0.9 }), tape = M('#f1efe6', { roughness: 0.8, side: THREE.DoubleSide }), H = 0.14, W = 0.09, top = BOARD.thick + H; for (const k of [-1, 1]) put(g, new THREE.BoxGeometry(W, H, 0.21), foam, at.x + k * (half + W / 2 - 0.006), BOARD.thick + H / 2, at.z);
  for (const p of [brow, chin].filter(Boolean)) { const y = Math.max(p.y + 0.004, top + 0.004), side = (k) => [[at.x + k * (half + W + 0.001), top - 0.06, p.z], [at.x + k * (half + W - 0.008), top + 0.004, p.z], [at.x + k * (half + 0.012), top + 0.008, p.z], [at.x + k * half * 0.62, Math.max(top + 0.01, y - 0.014), p.z]]; g.add(ribbon([...side(-1), [at.x, y, p.z], ...side(1).reverse()], 0.034, tape)); } return g;
}
/** The KED as it comes: a green vest of stiff slats, rolled open and lying flat. */
export function kedFlat() {
  const g = new THREE.Group(), green = M('#2f7d4a', { roughness: 0.85 }); for (let i = -7; i <= 7; i++) { const body = Math.abs(i) < 6; put(g, new THREE.BoxGeometry(0.044, 0.02, body ? 0.6 : 0.5), green, i * 0.047, 0.012, body ? 0.06 : 0.1); if (Math.abs(i) < 4) put(g, new THREE.BoxGeometry(0.044, 0.02, 0.26), green, i * 0.047, 0.012, -0.38); }
  for (const [z, c] of [[-0.1, '#2ea043'], [0.06, '#e8c11c'], [0.22, '#d0342c']]) { put(g, new THREE.BoxGeometry(0.72, 0.006, 0.045), M(c, { roughness: 0.8 }), 0, 0.027, z); put(g, new THREE.BoxGeometry(0.05, 0.012, 0.055), M('#1b1d1f'), 0.2, 0.034, z); } for (const x of [-0.12, 0.12]) put(g, new THREE.BoxGeometry(0.045, 0.006, 0.34), M('#23262a'), x, 0.03, 0.4); return g;
}
/** The two stiff flaps that stand beside the head, made for addToHead. */
export function kedHead() { const g = new THREE.Group(), green = M('#2f7d4a', { roughness: 0.85 }); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const q = put(g, new THREE.BoxGeometry(0.012, 0.24, 0.042), green, k * (0.094 - i * 0.004 + (i === 2 ? -0.004 : 0)), 0, -0.045 + i * 0.044); q.rotation.y = k * (i - 1) * -0.16; } put(g, new THREE.BoxGeometry(0.18, 0.24, 0.012), green, 0, 0, -0.078); return g; }
/** Folds flat for the stairs: two big wheels at the back and handles top and bottom. The seat is 0.4 m up, and whoever sits in it faces +z. */
export function stairChair() {
  const g = new THREE.Group(), steel = M('#c9ced2', { metalness: 0.7, roughness: 0.32 }), dark = M('#22262a', { roughness: 0.8 }), red = M('#b3261e', { roughness: 0.75, side: THREE.DoubleSide });
  for (const k of [-1, 1]) { const x = 0.235 * k; bar(g, steel, 0.0125, [x, 0.1, -0.3], [x, 0.4, -0.24], [x, 0.98, -0.3], [x, 1.03, -0.4]); bar(g, steel, 0.0125, [x, 0.385, -0.22], [x, 0.385, 0.25], [x, 0.09, 0.33]); bar(g, steel, 0.011, [x, 0.36, 0.2], [x, 0.3, 0.45], [x, 0.29, 0.62]); put(g, new THREE.CylinderGeometry(0.016, 0.016, 0.12, 12).rotateX(PI / 2), dark, x, 0.29, 0.62); put(g, new THREE.CylinderGeometry(0.017, 0.017, 0.11, 12).rotateX(PI / 2.4), dark, x, 1.04, -0.42);
    put(g, new THREE.TorusGeometry(0.085, 0.017, 10, 26).rotateY(PI / 2), dark, x * 1.09, 0.102, -0.3); put(g, new THREE.CylinderGeometry(0.045, 0.045, 0.02, 14).rotateZ(PI / 2), steel, x * 1.09, 0.102, -0.3); put(g, new THREE.TorusGeometry(0.035, 0.012, 8, 18).rotateY(PI / 2), dark, x, 0.047, 0.33); }
  put(g, new THREE.BoxGeometry(0.46, 0.022, 0.42), red, 0, 0.372, 0.01); put(g, new THREE.BoxGeometry(0.46, 0.4, 0.016), red, 0, 0.74, -0.265); bar(g, steel, 0.01, [-0.235, 0.1, -0.3], [0.235, 0.1, -0.3]); put(g, new THREE.BoxGeometry(0.42, 0.015, 0.14), dark, 0, 0.1, 0.39); return g;
}
/** The paramedics' stretcher, waiting where you came in. The top of the mattress is at y = COT. */
export const COT = 0.62;
export function stretcher() {
  const g = new THREE.Group(), steel = M('#d3d6d8', { metalness: 0.6, roughness: 0.35 }), yellow = M('#e2b713', { roughness: 0.45 }), dark = M('#1f2226', { roughness: 0.8 });
  put(g, new THREE.BoxGeometry(0.56, 0.08, 1.92), M('#23406e', { roughness: 0.72 }), 0, COT - 0.04, 0); put(g, new THREE.BoxGeometry(0.5, 0.05, 0.36), M('#f2f1ec', { roughness: 0.95 }), 0, COT + 0.02, -0.72);
  for (const k of [-1, 1]) { bar(g, yellow, 0.017, [0.29 * k, COT - 0.09, -0.98], [0.29 * k, COT - 0.09, 0.98]); bar(g, steel, 0.015, [0.27 * k, COT - 0.1, -0.72], [0.27 * k, 0.13, 0.62]); bar(g, steel, 0.015, [0.27 * k, COT - 0.1, 0.72], [0.27 * k, 0.13, -0.62]); bar(g, steel, 0.012, [0.3 * k, COT - 0.06, -0.3], [0.3 * k, COT + 0.13, -0.2], [0.3 * k, COT + 0.13, 0.2], [0.3 * k, COT - 0.06, 0.3]); for (const z of [-0.66, 0.66]) { put(g, new THREE.TorusGeometry(0.058, 0.02, 10, 22).rotateY(PI / 2), dark, 0.27 * k, 0.078, z); } } for (const z of [-0.98, 0.98]) bar(g, yellow, 0.017, [-0.29, COT - 0.09, z], [0.29, COT - 0.09, z]); for (const z of [-0.62, 0.62]) bar(g, steel, 0.013, [-0.27, 0.13, z], [0.27, 0.13, z]); return g;
}
