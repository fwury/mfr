// Injuries that change the shape of the body: dislocated joints, a missing hand or foot, an eye out of its socket. All are set from what there is to see (see setSeen in body.js):
//   joints: ['shoulderL', 'elbowR', 'fingerL', 'kneecapR'],  lost: ['handL', 'footR', 'shinL'],  partly: ['handR', 'footL'],  cramp: 1,  eyeOut: 'L'
import * as THREE from 'three';
import { WR, D2, dot3 } from './chart.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), low = (s) => s.toLowerCase(), split = (n) => [n.slice(0, -1), n.at(-1)];
export const JOINTS = ['shoulder', 'elbow', 'finger', 'kneecap'], LOST = ['hand', 'foot', 'shin'];
const shift = (h, bone, x, y, z) => { const b = h.bone(bone), k = h.scale; h.moved.push([b, b.position.clone()]); b.position.add(V3(x * k, y * k, z * k)); };
/** Put every joint back where it belongs. */
export function mend(h) { for (const [b, p] of h.moved ?? []) b.position.copy(p); h.moved = []; h.twist = {}; h.u.uKnee.value.set(0, 0); h.u.uLost.value.set(0, 0, 0, 0); h.u.uShin.value.set(0, 0); for (const [b] of h.gone ?? []) b.scale.setScalar(1); h.gone = []; h.u.uEyeC.value.z = 0; h.remove('stump'); h.remove('eyeOut'); h.heights.clear(); }
const turn = (a) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...a)), bent = (h) => Object.keys(h.twist).length > 0;
const FIX = {
  shoulder: (h, s, m) => shift(h, 'upperarm_' + s, -0.020 * m, -0.056, 0.046), // the head of the arm bone drops forward, so the shoulder looks square with a hollow under its edge
  elbow: (h, s, m) => { shift(h, 'lowerarm_' + s, 0.006 * m, 0.016, -0.030); }, // the forearm slips back, and the point of the elbow sticks out behind
  finger: (h, s, m) => { shift(h, 'middle_02_' + s, 0, 0.0055, 0.0); h.twist['middle_02_' + s] = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.85 * m)); },
  kneecap: (h, s, m) => (m > 0 ? (h.u.uKnee.value.x = 1) : (h.u.uKnee.value.y = 1)),
};
const flesh = () => { const m = new THREE.MeshStandardMaterial({ color: '#6d1210', roughness: 0.28 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; float hh(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float nn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hh(i), hh(i + vec3(1, 0, 0)), f.x), mix(hh(i + vec3(0, 1, 0)), hh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hh(i + vec3(0, 0, 1)), hh(i + vec3(1, 0, 1)), f.x), mix(hh(i + vec3(0, 1, 1)), hh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }').replace('#include <color_fragment>', '#include <color_fragment>\n{ float n = nn(vO * 260.0), r = length(vO.xz); diffuseColor.rgb *= 0.65 + 0.6 * n; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.004, 0.006), 0.5 * smoothstep(0.5, 0.7, nn(vO * 110.0))); }'); }; return m; };
/** Where the limb ends, on the chart: just above the wrist, and just above the ankle. The skin and clothes past it are left out by the shader. */
export const CUT = { hand: -0.034, foot: 0.122, shin: 0.335 };
export const LOST_LOOK = `
{ vec3 z = vRest; bool l = z.x > 0.0; if ((l ? uLost.x : uLost.y) > 0.5 && z.y > 0.7 && dot(vec3(abs(z.x), z.yz) - vec3(${WR.join(', ')}), vec3(${D2.join(', ')})) > ${CUT.hand}) discard; if ((l ? uLost.z : uLost.w) > 0.5 && z.y < ${CUT.foot}) discard; if ((l ? uShin.x : uShin.y) > 0.5 && z.y < ${CUT.shin}) discard; }`;
/** Partly severed: a deep cut most of the way round, just above the wrist or ankle. Goes on the skin only. */
export const PARTLY = `
{ vec3 z = vRest; bool l = z.x > 0.0; float a = l ? uLost.x : uLost.y, b = l ? uLost.z : uLost.w, t = 9.0; if (a < -0.5 && z.y > 0.7) t = dot(vec3(abs(z.x), z.yz) - vec3(${WR.join(', ')}), vec3(${D2.join(', ')})) - (${CUT.hand}); if (b < -0.5 && z.y < 0.3) t = z.y - ${CUT.foot};
  if (t < 1.0) { t += 0.005 * (n3(z * 85.0) - 0.5) + 0.0025 * (n3(z * 240.0) - 0.5); float w = 0.0085 * smoothstep(-0.55, 0.0, sin(atan(z.z - (z.y < 0.3 ? 0.0 : 0.16), abs(z.x) - (z.y < 0.3 ? 0.19 : 0.41)) + 0.6) + 0.35), e = abs(t); vec3 c = diffuseColor.rgb; c = mix(c, c * vec3(1.05, 0.55, 0.52), 0.7 * (1.0 - smoothstep(w, w + 0.012, e)) * step(0.001, w)); float in_ = 1.0 - smoothstep(w - 0.0012, w, e); c = mix(c, mix(vec3(0.055, 0.0, 0.002), vec3(0.33, 0.02, 0.022), smoothstep(0.1, 0.8, e / max(w, 1e-4))), in_ * step(0.001, w)); diffuseColor.rgb = c; gWet = max(gWet, in_ * step(0.001, w)); gH -= 0.004 * in_ * step(0.001, w); } }`;
/** The way a ring of points faces, on the side of aim. */
function level(pts, mid, aim) {
  const u = V3(1, 0, 0).addScaledVector(aim, -aim.x), v = V3(0, 0, 0); if (u.lengthSq() < 0.1) u.set(0, 0, 1).addScaledVector(aim, -aim.z); u.normalize(); v.crossVectors(aim, u);
  const ring = pts.map((p) => p.clone().sub(mid)).map((q) => [Math.atan2(q.dot(v), q.dot(u)), q]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), n = V3(0, 0, 0), c = V3(0, 0, 0); ring.forEach((q, i) => n.add(c.crossVectors(q, ring[(i + 1) % ring.length]))); return n.lengthSq() > 0 ? n.normalize().multiplyScalar(Math.sign(n.dot(aim)) || 1) : aim;
}
/** The hand or foot is gone. The end is rounded, so a dressing sits on it. */
function lose(h, name) {
  const [k, S] = split(name), hand = k === 'hand', shin = k === 'shin', m = S === 'L' ? 1 : -1, bn = (hand ? 'lowerarm_' : 'calf_') + low(S), next = (hand ? 'hand_' : 'foot_') + low(S), end = h.bone(next), up = h.bone(bn), J = h.J[h.id[bn]], A = h.skin.geometry.attributes, mid = V3(0, 0, 0), pts = [];
  h.gone.push([end]); end.scale.setScalar(0.001); if (shin) h.u.uShin.value[m > 0 ? 'x' : 'y'] = 1; else h.u.uLost.value[hand ? (m > 0 ? 'x' : 'y') : m > 0 ? 'z' : 'w'] = 1;
  const far = (i) => { const x = A.aRest.getX(i), y = A.aRest.getY(i), z = A.aRest.getZ(i); return x * m < 0 ? 9 : hand ? (y > 0.9 && x * m > 0.33 ? dot3([Math.abs(x) - WR[0], y - WR[1], z - WR[2]], D2) - CUT.hand : 9) : y - CUT[k]; }, ix = h.skin.geometry.index.array;
  for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) { const i = ix[t + e], j = ix[t + ((e + 1) % 3)], a = far(i), b = far(j); if (a === 9 || b === 9 || a * b > 0 || a === b) continue; const u = a / (a - b), p = V3(A.position.getX(i), A.position.getY(i), A.position.getZ(i)).lerp(V3(A.position.getX(j), A.position.getY(j), A.position.getZ(j)), u); pts.push(p); mid.add(p); } // where the skin crosses the cut, all the way round
  mid.divideScalar(pts.length || 1); const aim = hand ? h.J[h.id[next]].clone().sub(J).normalize() : V3(0, -1, 0), dir = level(pts, mid, aim), across = hand ? V3(...[0, 0, 0]).copy(pts.reduce((a, p) => { const q = p.clone().sub(mid); q.addScaledVector(dir, -q.dot(dir)); return q.lengthSq() > a.lengthSq() ? q : a; }, V3(0, 0, 0))).normalize() : V3(1, 0, 0); across.addScaledVector(dir, -across.dot(dir)).normalize(); const back = across.clone().cross(dir); let a = 0, b = 0; for (const p of pts) { const q = p.clone().sub(mid); a = Math.max(a, Math.abs(q.dot(across))); b = Math.max(b, Math.abs(q.dot(back))); }
  const g = new THREE.Group(), red = flesh(), bone = new THREE.MeshStandardMaterial({ color: '#c9b48e', roughness: 0.45 }), marrow = new THREE.MeshStandardMaterial({ color: '#5c1512', roughness: 0.5 }), rise = Math.min(a, b) * 0.40;
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18).scale(a * 0.985, rise, b * 0.985), red));
  for (const [x, z, q] of hand ? [[0.42, 0.05, 0.0056], [-0.45, 0, 0.0044]] : (shin ? [[-0.10, 0.30, 0.0130], [0.42, -0.05, 0.0056]] : [[0.12, 0.10, 0.0105], [-0.52, -0.22, 0.0046]])) { const y = rise * Math.sqrt(1 - x * x - z * z), c = new THREE.Mesh(new THREE.CylinderGeometry(q, q, 0.008, 18), bone), d = new THREE.Mesh(new THREE.CylinderGeometry(q * 0.55, q * 0.55, 0.0084, 14), marrow); c.position.set(x * a, y - 0.002, z * b); d.position.copy(c.position); g.add(c, d); }
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, dir, back)); if (back.clone().cross(across).dot(dir) < 0) g.scale.z = -1; g.position.copy(mid).sub(J).addScaledVector(dir, 0.0015); up.add(g); g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; } }); return g.children.slice();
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
  if (h.moved?.length || h.gone?.length || (h.twist && bent(h)) || h.vis.eyeOut || h.u.uKnee.value.lengthSq()) mend(h); h.moved ??= []; h.gone ??= []; h.twist ??= {}; if (h.minor) return;
  for (const n of v.joints ?? []) { const [k, S] = split(n); FIX[k]?.(h, low(S), S === 'L' ? 1 : -1); }
  for (const n of v.partly ?? []) { const [k, S] = split(n), hand = k === 'hand', m = S === 'L' ? 1 : -1; h.u.uLost.value[hand ? (m > 0 ? 'x' : 'y') : m > 0 ? 'z' : 'w'] = -1; h.twist[(hand ? 'hand_' : 'foot_') + low(S)] = turn(hand ? [0, 0, -0.55 * m] : [0.35, 0, 0.45 * m]); } // it hangs at an angle
  if (v.cramp) for (const [s, m] of [['l', 1], ['r', -1]]) { h.twist['hand_' + s] = turn([0, 0, -0.95 * m * v.cramp]); for (const f of ['index', 'middle', 'ring', 'pinky']) { h.twist[f + '_01_' + s] = turn([0, 0, -0.75 * m * v.cramp]); for (const j of [2, 3]) h.twist[`${f}_0${j}_${s}`] = turn([0, 0, 0.16 * m * v.cramp]); } } // wrists and knuckles bent, fingers straight and together
  const ends = (v.lost ?? []).flatMap((n) => lose(h, n)); if (ends.length) h.put('stump', ends); if (v.eyeOut) h.put('eyeOut', eyeOut(h, v.eyeOut)); if (h.moved.length || h.gone.length || bent(h)) { h.heights.clear(); h.setPose(h.poseTarget, true); }
}
