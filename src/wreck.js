// What's left after a stand folds up, a big tent blows down or a car drives into a crowd. Shown away from the people who were hurt; nobody is under it.
//   const w = wreckOf('stand' | 'tent' | 'crash', { seed, low });  group.add(w.group);  w.size: { hw, hd }  w.solids: [{ x, z, hw, hd, yaw }], in its own frame
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCar } from './car.js';

const PI = Math.PI, V = (p) => new THREE.Vector3(...p), maker = (s) => () => ((s = (Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5) | 0), (((s ^ (s >>> 13)) >>> 0) % 1e6) / 1e6);
function bin() {
  const list = [], put = (g, color) => { const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); list.push(g); };
  return { box: (w, h, d, color, at, rot = [0, 0, 0]) => put(new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().compose(V(at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), V([1, 1, 1]))), color),
    bar(a, b, r, color) { const p = V(a), q = V(b), d = q.clone().sub(p); put(new THREE.CylinderGeometry(r, r, d.length(), 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V([0, 1, 0]), d.normalize())).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), color); },
    mesh(m) { const g = mergeGeometries(list); list.forEach((x) => x.dispose()); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, ...m })); } };
}
/** Loose things people dropped: cups, a cap, a folded programme. */
function dropped(b, r, w, d, n) { for (let i = 0; i < n; i++) { const x = (r() - 0.5) * w, z = d * (0.25 + 0.35 * r()), k = Math.floor(r() * 3), c = ['#c8402f', '#e8e2d2', '#2f6aa3', '#e0b63a'][Math.floor(r() * 4)]; if (k === 0) b.bar([x, 0.035, z], [x + 0.10, 0.035, z + 0.05], 0.034, c); else if (k === 1) b.box(0.21, 0.006, 0.15, '#ece7da', [x, 0.006, z], [0, r() * 6, 0]); else b.box(0.17, 0.07, 0.16, c, [x, 0.035, z], [0, r() * 6, 0]); } }

/** A stand of benches: one end still up, the rest folded down like a fan, with boards and rails thrown forward. */
function stand(r, low) {
  const b = bin(), W = 7.2, rows = 6, bays = 4, bw = W / bays, seat = '#a3a9ac', foot = '#73797c', rail = '#c9a63a', post = '#5d6366';
  for (let k = 0; k < bays; k++) { const x = -W / 2 + bw * (k + 0.5), fall = [0, 0.55, 1, 0.9][k], lean = fall * 0.9, tip = (k === 1 ? -0.20 : 0.05 * (r() - 0.5)) * fall; // how far this bay has come down
    for (let i = 0; i < rows; i++) { const up = 0.42 + i * 0.4, y = up * (1 - fall * 0.80) + fall * 0.10 * r(), z = -i * 0.7 + 0.9 + fall * (0.55 + 0.18 * i) * 0.6, j = () => (r() - 0.5) * 0.34 * fall;
      b.box(bw * 0.98, 0.05, 0.30, seat, [x + j() * 0.5, y + 0.02, z + j()], [lean * 0.35 + j(), j() * 0.7, tip + j() * 0.4]); b.box(bw * 0.98, 0.04, 0.34, foot, [x + j() * 0.5, Math.max(0.04, y - 0.36 * (1 - fall * 0.7)), z - 0.36 + j()], [lean * 0.4 + j(), j() * 0.6, tip + j() * 0.3]); }
    for (const e of [-1, 1]) { const X = x + e * bw * 0.46; for (let i = 0; i < rows; i += low ? 2 : 1) { const h = (0.4 + i * 0.4) * (1 - fall * 0.72), z = -i * 0.7 + 0.8 + fall * 0.4; b.bar([X, 0.02, z - fall * 0.5 * r()], [X + fall * 0.5 * (r() - 0.5), h, z + fall * 0.8], 0.026, post); if (i) b.bar([X, 0.05, z + 0.7], [X + fall * 0.4 * (r() - 0.5), h, z + fall * 0.5], 0.018, post); } } }
  b.bar([-W / 2, 2.75, -2.7], [-W / 2 + bw, 2.72, -2.7], 0.026, rail); b.bar([-W / 2, 2.0, -2.7], [-W / 2, 2.75, -2.7], 0.026, rail); b.bar([-W / 2 + bw, 2.72, -2.7], [-W / 2 + bw * 1.9, 0.75, -1.9], 0.026, rail); b.bar([-W / 2 + bw * 1.9, 0.75, -1.9], [0.9, 0.22, -0.6], 0.026, rail); b.bar([1.0, 0.34, -1.5], [W / 2 + 0.1, 0.60, -0.9], 0.026, rail); // the back rail, bent
  for (let i = 0; i < 6; i++) { const x = -0.6 + r() * 4.2; b.box(bw * (0.6 + 0.4 * r()), 0.045, 0.28, i % 2 ? seat : foot, [x, 0.03 + 0.13 * r(), 1.9 + r() * 0.8], [(r() - 0.5) * 0.2, (r() - 0.5) * 1.9, (r() - 0.5) * 0.16]); }
  dropped(b, r, W * 0.9, 5, low ? 5 : 12); return { meshes: [b.mesh({ roughness: 0.55, metalness: 0.35 })], size: { hw: W / 2 + 0.2, hd: 2.9 }, solids: [{ x: 0, z: -0.25, hw: W / 2, hd: 2.75, yaw: 0 }], shift: 0.25 };
}
/** A big striped tent, flat but for the two poles that still prop it up. */
function tent(r, low) {
  const b = bin(), W = 7.4, L = 5.6, nx = low ? 46 : 92, nz = low ? 36 : 72, g = new THREE.PlaneGeometry(W, L, nx, nz).rotateX(-PI / 2), P = g.attributes.position, C = new Float32Array(P.count * 2), red = new THREE.Color(['#b3372f', '#2f5f8f', '#2f7a55'][Math.floor(r() * 3)]), white = new THREE.Color('#ebe5d6'), a = r() * 6;
  const props = [[-1.7, 0.4, 1.55, 1.9], [1.5, -0.7, 0.95, 1.6], [2.6, 1.1, 0.42, 0.8], [-0.2, 1.6, 0.34, 0.9]], h0 = (x, z) => { let h = 0; for (const [X, Z, H, R] of props) { const d = Math.hypot(x - X, (z - Z) * 1.1) / R; h = Math.max(h, H * Math.max(0, 1 - d) ** 1.35 + 0.10 * H * Math.exp(-d * d)); } return h; };
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), z = P.getZ(i); const u = x / (W / 2), v = z / (L / 2), edge = Math.max(Math.abs(u), Math.abs(v)), along = (x / W + 0.5) * 12; x += 0.35 * Math.sin(z * 1.1 + a) * (0.4 + 0.6 * Math.abs(u)); z += 0.30 * Math.sin(x * 1.3 + a * 2) * (0.4 + 0.6 * Math.abs(v));
    let h = h0(x, z); for (const [X, Z, H, R] of props.slice(0, 2)) { const d = Math.hypot(x - X, z - Z), t = Math.atan2(z - Z, x - X); h += 0.055 * H * Math.sin(t * 9 + a) * Math.exp(-((d / R - 0.7) ** 2) * 5); } // folds running down from each pole
    h += (0.055 * Math.abs(Math.sin(x * 3.1 + 1.4 * Math.sin(z * 2.0 + a))) + 0.040 * Math.abs(Math.sin(z * 4.3 + 1.2 * Math.sin(x * 2.6)))) * Math.min(1, (1 - edge) * 5 + 0.25); P.setXYZ(i, x, 0.018 + h, z); C.set([along, 0.86 + 0.14 * Math.min(1, h * 2.2)], i * 2); }
  g.setAttribute('aStripe', new THREE.BufferAttribute(C, 2)); g.deleteAttribute('uv'); g.computeVertexNormals(); const cloth = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: white, roughness: 0.88, side: THREE.DoubleSide }));
  cloth.material.onBeforeCompile = (q) => { q.uniforms.uDye = { value: red }; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aStripe; varying vec2 vStripe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStripe = aStripe;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vStripe; uniform vec3 uDye;').replace('#include <color_fragment>', '#include <color_fragment>\n { float e = abs(fract(vStripe.x * 0.5) - 0.5) * 2.0 - 0.5, f = fwidth(vStripe.x) + 0.004; diffuseColor.rgb = mix(diffuseColor.rgb, uDye, smoothstep(-f, f, e)) * vStripe.y; }'); };
  const pole = '#c9cdcd'; b.bar([-1.7, 0.9, 0.4], [-1.45, 2.0, 0.62], 0.042, pole); b.bar([-2.9, 0.05, 2.2], [0.9, 0.12, 3.15], 0.042, pole); b.bar([3.2, 0.06, -2.4], [4.1, 0.9, -0.3], 0.034, pole); b.bar([1.5, 0.75, -0.7], [2.3, 1.35, -1.2], 0.042, pole); // broken poles, one through the canvas
  for (const [x, z, X, Z] of [[-3.6, -2.4, -4.3, -3.0], [3.5, 2.5, 4.3, 2.9], [-3.6, 2.3, -4.2, 3.1], [0.4, -2.8, 0.7, -3.6]]) { b.bar([x, 0.05, z], [(x + X) / 2 + 0.2, 0.012, (z + Z) / 2], 0.009, '#e6dfc8'); b.bar([(x + X) / 2 + 0.2, 0.012, (z + Z) / 2], [X, 0.012, Z], 0.009, '#e6dfc8'); b.bar([X, 0.02, Z], [X + 0.18, 0.05, Z + 0.10], 0.014, '#7a7f80'); } // slack ropes, pegs pulled out
  for (let i = 0; i < 4; i++) { const x = -2.4 + i * 1.5 + r() * 0.5, z = 3.35 + r() * 0.35, q = r() * 6, c = Math.cos(q), s = Math.sin(q), at = (X, Y, Z) => [x + X * c + Z * s, Y, z - X * s + Z * c]; b.box(0.40, 0.025, 0.40, '#d8d3c5', at(0, 0.24, 0), [1.35, q, 0]); b.box(0.40, 0.30, 0.025, '#d8d3c5', at(0, 0.06, -0.30), [1.35, q, 0]); for (const e of [-1, 1]) { b.bar(at(e * 0.21, 0.03, -0.45), at(e * 0.21, 0.05, 0.45), 0.012, '#8b9092'); b.bar(at(e * 0.19, 0.04, 0.2), at(e * 0.19, 0.44, 0.02), 0.012, '#8b9092'); } } // folding chairs on their backs
  dropped(b, r, W * 0.8, 6.2, low ? 4 : 10); return { meshes: [cloth, b.mesh({ roughness: 0.6, metalness: 0.15 })], size: { hw: W / 2 + 0.8, hd: L / 2 + 0.9 }, solids: [{ x: 0, z: 0, hw: W / 2 + 0.3, hd: L / 2 + 0.3, yaw: 0 }] };
}
export function wreckOf(kind, { seed = 1, low = false } = {}) {
  const r = maker((seed ^ 0x2f6e2b1) | 1), group = new THREE.Group(); for (let i = 0; i < 5; i++) r();
  if (kind === 'crash') { const car = createCar({ color: ['#8c9196', '#39424c', '#7d2a2a', '#d9d9d4'][Math.floor(r() * 4)], damage: 0.45, low, seed }); group.add(car.group); return { group, size: { hw: 1.0, hd: 2.45 }, solids: [{ x: 0, z: 0, hw: 0.95, hd: 2.35, yaw: 0 }] }; }
  const w = { stand, tent }[kind]?.(r, low); if (!w) return null; for (const m of w.meshes) { m.castShadow = m.receiveShadow = true; group.add(m); } return { group, size: w.size, solids: w.solids };
}
/** The clearest place for it: near enough to see at once, clear of the way in and of the patient. free(x, z, r), avoid: points that must stay reachable in a straight line from the patient. */
export function placeWreck({ hw, hd }, free, avoid = []) {
  let best = null; const clear = (x, z, c, s) => { for (let i = -1; i <= 1; i += 0.25) for (let j = -1; j <= 1; j += 0.25) { const X = i * hw, Z = j * hd; if (!free(x + X * c + Z * s, z - X * s + Z * c, 0.35)) return false; } return true; };
  const near = (x, z, c, s) => { let m = 9; for (const [ax, az] of [[0, 0], ...avoid]) for (let t = 0; t <= 1; t += 0.05) { const dx = ax * t - x, dz = az * t - z, X = Math.abs(dx * c - dz * s) - hw, Z = Math.abs(dx * s + dz * c) - hd; m = Math.min(m, Math.hypot(Math.max(0, X), Math.max(0, Z))); } return m; };
  for (let R = 4.5; R < 13; R += 0.75) for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, x = Math.sin(a) * R, z = Math.cos(a) * R; for (const turn of [0, PI / 2]) { const yaw = a + PI + turn, c = Math.cos(yaw), s = Math.sin(yaw); if (near(x, z, c, s) < 1.7 || !clear(x, z, c, s)) continue; const score = R + (turn ? 0.8 : 0); if (!best || score < best.score) best = { x, z, yaw, score }; } if (best && best.score < R - 0.8) return best; }
  return best;
}
