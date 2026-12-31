// Injuries that change the shape of the body: dislocated joints, a missing hand or foot, an eye out of its socket. All are set from what there is to see (see setSeen in body.js):
//   joints: ['shoulderL', 'elbowR', 'fingerL', 'kneecapR'],  lost: ['handL', 'footR'],  eyeOut: 'L'
import * as THREE from 'three';
import { WR, D2, dot3 } from './chart.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), low = (s) => s.toLowerCase(), split = (n) => [n.slice(0, -1), n.at(-1)];
export const JOINTS = ['shoulder', 'elbow', 'finger', 'kneecap'], LOST = ['hand', 'foot'];
const shift = (h, bone, x, y, z) => { const b = h.bone(bone), k = h.scale; h.moved.push([b, b.position.clone()]); b.position.add(V3(x * k, y * k, z * k)); };
/** Put every joint back where it belongs. */
export function mend(h) { for (const [b, p] of h.moved ?? []) b.position.copy(p); h.moved = []; h.twist = {}; h.u.uKnee.value.set(0, 0); h.u.uLost.value.set(0, 0, 0, 0); for (const [b] of h.gone ?? []) b.scale.setScalar(1); h.gone = []; h.u.uEyeC.value.z = 0; h.remove('stump'); h.remove('eyeOut'); h.heights.clear(); }
const FIX = {
  shoulder: (h, s, m) => shift(h, 'upperarm_' + s, -0.020 * m, -0.056, 0.046), // the head of the arm bone drops forward, so the shoulder looks square with a hollow under its edge
  elbow: (h, s, m) => { shift(h, 'lowerarm_' + s, 0.006 * m, 0.016, -0.030); }, // the forearm slips back, and the point of the elbow sticks out behind
  finger: (h, s, m) => { shift(h, 'middle_02_' + s, 0, 0.0055, 0.0); h.twist['middle_02_' + s] = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.85 * m)); },
  kneecap: (h, s, m) => (m > 0 ? (h.u.uKnee.value.x = 1) : (h.u.uKnee.value.y = 1)),
};
const flesh = () => { const m = new THREE.MeshStandardMaterial({ color: '#6d1210', roughness: 0.28 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; float hh(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float nn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hh(i), hh(i + vec3(1, 0, 0)), f.x), mix(hh(i + vec3(0, 1, 0)), hh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hh(i + vec3(0, 0, 1)), hh(i + vec3(1, 0, 1)), f.x), mix(hh(i + vec3(0, 1, 1)), hh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }').replace('#include <color_fragment>', '#include <color_fragment>\n{ float n = nn(vO * 260.0), r = length(vO.xz); diffuseColor.rgb *= 0.65 + 0.6 * n; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.004, 0.006), 0.5 * smoothstep(0.5, 0.7, nn(vO * 110.0))); }'); }; return m; };
/** Where the limb ends, on the chart: just above the wrist, and just above the ankle. The skin and clothes past it are left out by the shader. */
export const CUT = { hand: -0.034, foot: 0.122 };
export const LOST_LOOK = `
{ vec3 z = vRest; bool l = z.x > 0.0; if ((l ? uLost.x : uLost.y) > 0.5 && z.y > 0.7 && dot(vec3(abs(z.x), z.yz) - vec3(${WR.join(', ')}), vec3(${D2.join(', ')})) > ${CUT.hand}) discard; if ((l ? uLost.z : uLost.w) > 0.5 && z.y < ${CUT.foot}) discard; }`;
/** The hand or foot is gone. The end is rounded, so a dressing sits on it. */
function lose(h, name) {
  const [k, S] = split(name), hand = k === 'hand', m = S === 'L' ? 1 : -1, bn = (hand ? 'lowerarm_' : 'calf_') + low(S), end = h.bone((hand ? 'hand_' : 'foot_') + low(S)), up = h.bone(bn), J = h.J[h.id[bn]], A = h.skin.geometry.attributes, mid = V3(0, 0, 0), pts = [];
  h.gone.push([end]); end.scale.setScalar(0.001); h.u.uLost.value[hand ? (m > 0 ? 'x' : 'y') : m > 0 ? 'z' : 'w'] = 1;
  for (let i = 0; i < A.aRest.count; i++) { const x = A.aRest.getX(i), y = A.aRest.getY(i), z = A.aRest.getZ(i); if (x * m < 0) continue; const t = hand ? (y > 0.9 && x * m > 0.33 ? dot3([Math.abs(x) - WR[0], y - WR[1], z - WR[2]], D2) - CUT.hand : 9) : y - CUT.foot; if (Math.abs(t) < 0.012) { const p = V3(A.position.getX(i), A.position.getY(i), A.position.getZ(i)); pts.push(p); mid.add(p); } } // the skin all round the cut
  mid.divideScalar(pts.length || 1); const dir = h.J[h.id[(hand ? 'hand_' : 'foot_') + low(S)]].clone().sub(J).normalize(), across = hand ? V3(...[0, 0, 0]).copy(pts.reduce((a, p) => { const q = p.clone().sub(mid); q.addScaledVector(dir, -q.dot(dir)); return q.lengthSq() > a.lengthSq() ? q : a; }, V3(0, 0, 0))).normalize() : V3(1, 0, 0); across.addScaledVector(dir, -across.dot(dir)).normalize(); const back = across.clone().cross(dir); let a = 0, b = 0; for (const p of pts) { const q = p.clone().sub(mid); a = Math.max(a, Math.abs(q.dot(across))); b = Math.max(b, Math.abs(q.dot(back))); }
  const g = new THREE.Group(), red = flesh(), bone = new THREE.MeshStandardMaterial({ color: '#c9b48e', roughness: 0.45 }), marrow = new THREE.MeshStandardMaterial({ color: '#5c1512', roughness: 0.5 }), rise = Math.min(a, b) * 0.34;
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18).scale(a * 0.93, rise, b * 0.93), red));
  for (const [x, z, q] of hand ? [[0.42, 0.05, 0.0056], [-0.45, 0, 0.0044]] : [[0.12, 0.10, 0.0105], [-0.52, -0.22, 0.0046]]) { const y = rise * Math.sqrt(1 - x * x - z * z), c = new THREE.Mesh(new THREE.CylinderGeometry(q, q, 0.008, 18), bone), d = new THREE.Mesh(new THREE.CylinderGeometry(q * 0.55, q * 0.55, 0.0084, 14), marrow); c.position.set(x * a, y - 0.002, z * b); d.position.copy(c.position); g.add(c, d); }
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, dir, back)); if (back.clone().cross(across).dot(dir) < 0) g.scale.z = -1; g.position.copy(mid).sub(J); up.add(g); g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; } }); return g.children.slice();
}
/** One eye hangs on the cheek. Nothing more than that is shown. */
function eyeOut(h, S) {
  const m = S === 'L' ? 1 : -1, head = h.bone('head'), at = (p) => h.onHead(p), gone = [], add = (o) => { head.add(o); gone.push(o); return o; }; h.u.uEyeC.value.z = m;
  const socket = add(new THREE.Mesh(new THREE.SphereGeometry(0.0125 * h.scale, 20, 14), new THREE.MeshStandardMaterial({ color: '#2a0505', roughness: 0.35 }))); socket.position.copy(at([0.0312 * m, 1.5455, 0.1175]));
  const from = at([0.0312 * m, 1.543, 0.129]), to = at([0.037 * m, 1.519, 0.1385]), cord = add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([from, from.clone().lerp(to, 0.45).add(V3(0, 0, 0.0055)), to]), 14, 0.0021, 8), new THREE.MeshStandardMaterial({ color: '#7d1a18', roughness: 0.3 })));
  const ball = add(new THREE.Mesh(new THREE.SphereGeometry(0.0104 * h.scale, 28, 20), new THREE.MeshPhysicalMaterial({ color: '#c39a8c', roughness: 0.16, clearcoat: 1 }))), iris = new THREE.Mesh(new THREE.SphereGeometry(0.01054 * h.scale, 28, 10, 0, Math.PI * 2, 0, 0.5), new THREE.MeshStandardMaterial({ color: '#3b2415', roughness: 0.1 })), pupil = new THREE.Mesh(new THREE.SphereGeometry(0.01068 * h.scale, 20, 6, 0, Math.PI * 2, 0, 0.2), new THREE.MeshStandardMaterial({ color: '#050404', roughness: 0.05 }));
  ball.position.copy(to); ball.add(iris, pupil); ball.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(0.55 * m, -0.62, 0.56).normalize()); void cord; return [...gone, iris, pupil];
}
/** Show everything of this kind there is on them. Children keep their eyes and limbs: none of this is ever drawn on anyone under 18. */
export function reshape(h, v) {
  if (h.moved?.length || h.gone?.length || h.vis.eyeOut || h.u.uKnee.value.lengthSq()) mend(h); h.moved ??= []; h.gone ??= []; h.twist ??= {}; if (h.minor) return;
  for (const n of v.joints ?? []) { const [k, S] = split(n); FIX[k]?.(h, low(S), S === 'L' ? 1 : -1); }
  const ends = (v.lost ?? []).flatMap((n) => lose(h, n)); if (ends.length) h.put('stump', ends); if (v.eyeOut) h.put('eyeOut', eyeOut(h, v.eyeOut)); if (h.moved.length || h.gone.length) { h.heights.clear(); h.setPose(h.poseTarget, true); }
}
