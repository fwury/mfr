// An ordinary Canadian sedan, left-hand drive, with no brand on it, detailed enough to kneel beside. Someone can be sitting in it.
// The front of the car is +z and its left (the driver's side) is +x, the same way round as a person. A seat's place is where the hips go, and the floor is at y = 0, where the feet go.
//   const car = createCar({ color, low, damage });
//   car.doors.FL.open = 0..1      car.glass.FL.break()      car.belt.state = 'on' | 'cut' | 'off'      car.belt.fit(human)      car.damage = 0..1
//   car.key.on = false            car.hazardLights.on = true, with car.tick(seconds)                   car.dispose()
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V3 = THREE.Vector3, { sin, cos, abs, min, max, PI, sqrt } = Math, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const FRONT = 1.42, REAR = -1.33, AXLE = 0.33, ARCH = 0.365, HINGE = 0.94, DRIVER = 0.38;
/** Values between listed ones: [[at, value], …], rising. */
const keyed = (list) => (x) => { let i = 0; while (i < list.length - 2 && x > list[i + 1][0]) i++; const [a, u] = list[i], [b, v] = list[i + 1]; return lerp(u, v, ss(a, b, x) * 0.5 + 0.5 * min(1, max(0, (x - a) / (b - a)))); };

/* ---------- the shape: one outline seen from above, which every panel is cut from ---------- */
const PLAN = [[0, 2.34], [0.3, 2.322], [0.55, 2.255], [0.735, 2.10], [0.838, 1.86], [0.888, 1.42], [0.909, 0.7], [0.915, 0], [0.91, -0.7], [0.892, -1.33], [0.85, -1.86], [0.765, -2.15], [0.58, -2.295], [0.3, -2.338], [0, -2.35]];
const LINE = new THREE.CatmullRomCurve3(PLAN.map(([x, z]) => new V3(x, 0, z))).getPoints(500), AT = [0]; for (let i = 1; i < LINE.length; i++) AT.push(AT[i - 1] + LINE[i].distanceTo(LINE[i - 1]));
const MID = AT[LINE.findIndex((p) => p.z <= 0)], NOSE = MID, TAIL = MID - AT.at(-1); // how far round from the middle of the side
function plan(s) { const w = min(AT.at(-1), max(0, MID - s)); let a = 0, b = AT.length - 1; while (b - a > 1) { const m = (a + b) >> 1; AT[m] <= w ? (a = m) : (b = m); } const k = (w - AT[a]) / (AT[b] - AT[a] || 1); return [lerp(LINE[a].x, LINE[b].x, k), lerp(LINE[a].z, LINE[b].z, k)]; }
const shoulder = keyed([[-2.35, 0.965], [-2.1, 1.0], [-1.6, 1.012], [-0.9, 1.0], [0, 0.985], [0.6, 0.975], [1.05, 0.95], [1.5, 0.885], [2.0, 0.79], [2.34, 0.715]]);
/** A point on the lower body: s round the outline, y up. */
function side(s, y) {
  let [x, z] = plan(s); const nose = ss(1.65, 2.3, z), tail = ss(-1.7, -2.3, z), arch = min(Math.hypot(z - FRONT, y - AXLE), Math.hypot(z - REAR, y - AXLE));
  const w = 1 - 0.05 * ss(0.42, 0.16, y) - 0.035 * ss(0.8, 1.02, y) - 0.011 * ss(0.735, 0.70, y) * ss(0.42, 0.66, y); x = x * w + 0.013 * ss(0.47, 0.37, arch) * ss(0.4, 0.8, x);
  z -= nose * (0.95 * max(0, y - 0.52) ** 2 * 2.2 + 0.05 * ss(0.36, 0.2, y)); z += tail * (0.4 * max(0, y - 0.7) ** 2 + 0.06 * ss(0.4, 0.2, y)); return [x, y, z];
}
const BELT = 0.99, ROOF = 1.47;
/** A point on the pillars and side windows. */
function upper(z, y) { const t = (y - BELT) / (ROOF - BELT); return [(lerp(0.838, 0.632, t) + 0.016 * sin(PI * min(1, max(0, t)))) * (1 - 0.06 * ss(-0.9, -1.8, z) - 0.05 * ss(0.5, 1.15, z)), y, z]; }
const EDGE = Array.from({ length: 401 }, (_, i) => { const s = lerp(TAIL, NOSE, i / 400), y = shoulder(plan(s)[1]), p = side(s, y); return [p[2], p[0], y]; });
/** Half width and height of the shoulder line at z. */
function edge(z) { let i = 1; while (i < EDGE.length - 1 && EDGE[i][0] < z) i++; const a = EDGE[i - 1], b = EDGE[i], k = min(1, max(0, (z - a[0]) / (b[0] - a[0] || 1))); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }

/* ---------- making panels ---------- */
function clip(poly, axis, at, keep) { const o = [], ok = (p) => (p[axis] - at) * keep >= 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], A = ok(a), B = ok(b); if (A) o.push(a); if (A !== B) { const t = (at - a[axis]) / (b[axis] - a[axis]), p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; p[axis] = at; o.push(p); } } return o; }
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
function shrink(poly, d) { // draw the edges in, to leave a gap between panels
  const k = Math.sign(area(poly)), n = poly.length, q = poly.filter((p, i) => Math.hypot(p[0] - poly[(i + 1) % n][0], p[1] - poly[(i + 1) % n][1]) > 1e-5), dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  return q.map((p, i) => { const a = dir(q[(i + q.length - 1) % q.length], p), b = dir(p, q[(i + 1) % q.length]), x = -a[1] - b[1], y = a[0] + b[0], l = max(0.6, (x * x + y * y) / 2); return [p[0] + (k * d * x) / l, p[1] + (k * d * y) / l]; });
}
const geo = (pos, nor, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); if (!nor) g.computeVertexNormals(); return g; };
function normalAt(S, u, v) { const e = 0.004, a = S(u + e, v), b = S(u - e, v), c = S(u, v + e), d = S(u, v - e), n = new V3(c[0] - d[0], c[1] - d[1], c[2] - d[2]).cross(new V3(a[0] - b[0], a[1] - b[1], a[2] - b[2])); return n.normalize(); }
/** A piece of surface S inside an outline. out: moved off the surface. rim: turned-in edges this deep. */
function panel(S, poly, { cell = 0.07, gap = 0, out = 0, rim = 0, skin = true, edges = () => true } = {}) {
  if (gap) poly = shrink(poly, gap); const pos = [], nor = [], idx = [], seen = new Map();
  const vert = (p) => { const key = `${Math.round(p[0] * 2e4)},${Math.round(p[1] * 2e4)}`; let i = seen.get(key); if (i == null) { const n = normalAt(S, p[0], p[1]), q = S(p[0], p[1]); i = pos.length / 3; seen.set(key, i); pos.push(q[0] + n.x * out, q[1] + n.y * out, q[2] + n.z * out); nor.push(n.x, n.y, n.z); } return i; };
  const lo = [0, 1].map((k) => Math.floor(min(...poly.map((p) => p[k])) / cell)), hi = [0, 1].map((k) => Math.ceil(max(...poly.map((p) => p[k])) / cell)), A = new V3(), B = new V3(), C = new V3(), at = (i, o) => o.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  if (skin) for (let i = lo[0]; i < hi[0]; i++) { const col = clip(clip(poly, 0, i * cell, 1), 0, (i + 1) * cell, -1); if (col.length < 3) continue;
    for (let j = lo[1]; j < hi[1]; j++) { const c = clip(clip(col, 1, j * cell, 1), 1, (j + 1) * cell, -1); if (c.length < 3 || abs(area(c)) < 1e-7) continue;
      for (const t of THREE.ShapeUtils.triangulateShape(c.map((p) => new THREE.Vector2(...p)), [])) { const [a, b, d] = t.map((k) => vert(c[k])); if (a === b || b === d || a === d) continue; at(b, B).sub(at(a, A)); at(d, C).sub(A); B.cross(C); B.x * nor[a * 3] + B.y * nor[a * 3 + 1] + B.z * nor[a * 3 + 2] >= 0 ? idx.push(a, b, d) : idx.push(a, d, b); } } }
  if (rim) poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (!edges(a, b)) return; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12); for (let k = 0; k < n; k++) { const q = [k / n, (k + 1) / n].map((t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]).map((p) => { const m = normalAt(S, ...p), s = new V3(...S(...p)); return [s.clone().addScaledVector(m, out), s.addScaledVector(m, out - rim)]; }); const [p, r] = q[0], [t, u] = q[1], m = t.clone().sub(p).cross(r.clone().sub(p)).normalize(), o = pos.length / 3; for (const v of [p, r, t, u]) { pos.push(v.x, v.y, v.z); nor.push(m.x, m.y, m.z); } idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } });
  return geo(pos, nor, idx);
}
/** A sheet: f(u, v) gives points for u and v from 0 to 1. */
function sheet(f, nu, nv) { const pos = [], idx = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } return geo(pos, null, idx); }
let ROUND = 2; // how finely corners are rounded
const box = (w, h, d, x, y, z, r = 0, rx = 0, ry = 0, rz = 0) => (r ? new RoundedBoxGeometry(w, h, d, ROUND, min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d)).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z);
const tube = (pts, r, n = 24, k = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), n, r, k);
const arc = (z, r, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = lerp(a, b, i / n); return [z + r * cos(t), AXLE + r * sin(t)]; });
/** A flat strap through some points, its face toward `face`. */
function strap(pts, face, w = 0.047, n = 40) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), pos = [], idx = [];
  /** Lie flat against the body wherever we know which way it faces. */
  const near = (p, f) => { let a = null, d = 0.12, w = new V3(); for (const q of pts) if (q.face) { const l = q.distanceTo(p); w.addScaledVector(q.face, 1 / (0.0004 + l * l)); if (l < d) { d = l; a = q; } } return a ? w.normalize() : f; };
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), f = near(p, face(i / n)), s = t.clone().cross(f).normalize(), o = s.clone().cross(t).normalize(); for (const [a, b] of [[-1, 0], [1, 0], [1, -1], [-1, -1]]) { const q = p.clone().addScaledVector(s, (a * w) / 2).addScaledVector(o, b * 0.0016); pos.push(q.x, q.y, q.z); } if (i) { const a = i * 4 - 4; for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; idx.push(a + k, a + k + 4, a + l, a + l, a + k + 4, a + l + 4); } } }
  return geo(pos, null, idx);
}

export function createCar({ color = '#5d6d7c', low = false, damage = 0, seed = 3 } = {}) {
  const group = new THREE.Group(), std = (o) => new THREE.MeshStandardMaterial(o), cell = low ? 0.2 : 0.09; ROUND = low ? 1 : 2; let rs = seed * 7919 + 1; const rnd = () => ((rs = (rs * 48271) % 2147483647) / 2147483647);
  const M = {
    paint: std({ color, metalness: 0.35, roughness: 0.27, envMapIntensity: 1.25, side: THREE.DoubleSide }), trim: std({ vertexColors: true, roughness: 0.68, side: THREE.DoubleSide }), cloth: std({ vertexColors: true, roughness: 0.96, side: THREE.DoubleSide }),
    metal: std({ vertexColors: true, metalness: 0.85, roughness: 0.3 }), glass: std({ color: '#1d2a2c', transparent: true, opacity: 0.3, roughness: 0.04, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false }),
    lens: std({ vertexColors: true, roughness: 0.12, envMapIntensity: 1.4 }), amber: std({ color: '#b8691a', roughness: 0.25, emissive: '#ff6a00', emissiveIntensity: 0 }),
  };
  const bins = new Map(), add = (part, mat, g, tone) => {
    g = g.index ? g : (g.setIndex([...Array(g.attributes.position.count).keys()]), g); g.deleteAttribute('uv'); g.deleteAttribute('uv1');
    if (M[mat].vertexColors) { const c = new THREE.Color(tone ?? '#1a1b1d'), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) c.toArray(a, i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    const k = part + '|' + mat; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(g);
  };
  const mirror = (g) => { g = g.clone().scale(-1, 1, 1); const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } return g; };
  /** The same on both sides. In a door, each side goes to its own door. */
  const both = (part, mat, g, tone) => { g = g.index ? g : (g.setIndex([...Array(g.attributes.position.count).keys()]), g); const m = mirror(g); { const n = m.attributes.normal, a = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -a.getX(i), a.getY(i), a.getZ(i)); } add(part === 'door' ? 'FL' : part, mat, g, tone); add(part === 'door' ? 'FR' : part, mat, m, tone); };
  const P = (S, poly, o) => panel(S, poly, { cell, ...o }), top = (a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const s = lerp(a, b, i / n); return [s, shoulder(plan(s)[1])]; });
  const GREY = '#77756f', DARK = '#232427', BLACK = '#0c0d0e', SEAT = '#6b6a68', GAP = 0.0028;

  /* outside, lower */
  const half = sqrt(ARCH ** 2 - 0.13 ** 2), low_ = Math.asin(0.13 / ARCH), CUT = 1.985, door = [[HINGE, 0.275], ...top(HINGE, -0.24, 8), [-0.24, 0.275]];
  both('body', 'paint', P(side, [[HINGE, 0.2], ...top(HINGE, CUT, 10), [CUT, 0.2], [FRONT + half, 0.2], ...arc(FRONT, ARCH, -low_, PI + low_), [FRONT - half, 0.2]], { gap: GAP, rim: 0.03 }));
  const R2 = 0.395, a2 = Math.acos(0.205 / R2); both('body', 'paint', P(side, [[-1.125, AXLE + R2 * sin(a2)], ...top(-1.125, -CUT, 10), [-CUT, 0.2], [REAR - half, 0.2], ...arc(REAR, ARCH, PI + low_, -low_), ...arc(REAR, R2, -0.14, a2, 8)], { gap: GAP, rim: 0.03 }));
  both('body', 'paint', P(side, [[-0.25, 0.275], ...top(-0.25, -1.12, 8), ...arc(REAR, R2, a2, -0.14, 8)], { gap: GAP, rim: 0.04 }));
  both('body', 'trim', P(side, [[HINGE - 0.005, 0.17], [HINGE - 0.005, 0.27], [-0.945, 0.27], [-0.945, 0.17]], { rim: 0.05 }), '#17181a');
  both('body', 'paint', P(side, [[CUT, 0.2], ...top(CUT, NOSE, 12), [NOSE, 0.2]], { gap: 0 }));
  both('body', 'paint', P(side, [[-CUT, 0.2], ...top(-CUT, TAIL, 12), [TAIL, 0.2]], { gap: 0 }));
  both('body', 'trim', P(side, door, { skin: false, rim: 0.085, edges: (a, b) => min(a[1], b[1]) < 0.9 }), '#2b2d30'); // the door opening
  both('body', 'trim', P(side, [[-CUT, 0.18], [-CUT, 0.33], [TAIL, 0.36], [TAIL, 0.18]], { out: 0.004 }), '#17181a'); both('body', 'trim', P(side, [[CUT + 0.02, 0.17], [CUT + 0.02, 0.235], [NOSE, 0.235], [NOSE, 0.17]], { out: 0.006 }), '#17181a');
  // face: grille, intake, lamps
  both('body', 'trim', P(side, [[NOSE - 0.50, 0.60], [NOSE - 0.42, 0.655], [NOSE, 0.662], [NOSE, 0.44], [NOSE - 0.36, 0.44]], { out: 0.004 }), BLACK); for (let i = 0; i < 5; i++) both('body', 'metal', P(side, [[NOSE - 0.45 + 0.012 * i, 0.625 - i * 0.04], [NOSE, 0.632 - i * 0.04], [NOSE, 0.623 - i * 0.04], [NOSE - 0.445 + 0.012 * i, 0.616 - i * 0.04]], { out: 0.008 }), '#6e7376');
  both('body', 'trim', P(side, [[NOSE - 0.74, 0.27], [NOSE - 0.68, 0.36], [NOSE, 0.365], [NOSE, 0.26]], { out: 0.004 }), BLACK);
  const lamp = [[2.02, 0.722], [NOSE - 0.53, 0.672], [NOSE - 0.48, 0.60], [NOSE - 0.62, 0.585], [2.10, 0.635]]; both('body', 'lens', P(side, lamp, { out: 0.005 }), '#20252a'); both('body', 'lens', P(side, shrink(lamp, 0.016), { out: 0.008 }), '#c9d3da');
  for (const s of [NOSE - 0.62, NOSE - 0.78]) { const p = side(s, 0.64); both('body', 'metal', new THREE.SphereGeometry(0.031, low ? 10 : 18, low ? 6 : 10).scale(1, 0.8, 0.45).rotateY(Math.atan2(p[0], 2.6)).translate(p[0], p[1], p[2] + 0.004), '#f3f6f8'); }
  both('body', 'amber', P(side, [[2.03, 0.627], [2.10, 0.622], [NOSE - 0.64, 0.573], [NOSE - 0.64, 0.558], [2.04, 0.61]], { out: 0.007 }));
  const tail = [[-1.99, 0.93], [TAIL + 0.36, 0.90], [TAIL + 0.30, 0.79], [-2.02, 0.80]]; both('body', 'lens', P(side, tail, { out: 0.006 }), '#5d0a0c'); both('body', 'lens', P(side, [[-2.03, 0.905], [TAIL + 0.39, 0.878], [TAIL + 0.38, 0.86], [-2.035, 0.885]], { out: 0.010 }), '#c0181c'); both('body', 'amber', P(side, [[-2.04, 0.84], [TAIL + 0.36, 0.835], [TAIL + 0.34, 0.812], [-2.05, 0.815]], { out: 0.010 }));
  both('body', 'trim', P(side, [[-CUT, 0.605], [-CUT, 0.60], [TAIL, 0.60], [TAIL, 0.605]], { out: 0.002 }), BLACK); both('body', 'trim', P(side, [[TAIL + 0.52, 0.79], [TAIL + 0.514, 0.79], [TAIL + 0.44, 0.605], [TAIL + 0.446, 0.605]], { out: 0.002 }), BLACK); // bumper and boot lines
  both('body', 'trim', P(side, [[TAIL + 0.19, 0.76], [TAIL, 0.76], [TAIL, 0.64], [TAIL + 0.19, 0.64]], { out: 0.004 }), BLACK); both('body', 'lens', P(side, [[TAIL + 0.152, 0.745], [TAIL, 0.745], [TAIL, 0.655], [TAIL + 0.152, 0.655]], { out: 0.009 }), '#e9ecec'); both('body', 'lens', P(side, [[NOSE - 0.152, 0.40], [NOSE, 0.40], [NOSE, 0.31], [NOSE - 0.152, 0.31]], { out: 0.012 }), '#e9ecec');

  /* outside, upper */
  const N = low ? 8 : 18, cover = (z0, z1, c0, c1, way) => sheet((u, v) => { const w = 1 - (1 - u) ** 2, z = lerp(z0, z1, w), [e, y] = edge(z), t = lerp(c0, c1, v), crown = 0.052 * sqrt(max(0, 1 - w ** 7)); return [t * e, y + crown * (1 - abs(t) ** 3.4) + 0.006 * ss(0.62, 0.54, abs(t)) * (1 - w ** 4), z]; }, N, way);
  const zn = EDGE.at(-1)[0], zt = EDGE[0][0]; add('body', 'paint', cover(1.09, zn, -0.845, 0.845, N)); both('body', 'paint', cover(1.045, zn, 0.85, 1, 4)); add('body', 'paint', cover(-1.70, zt, 0.86, -0.86, N)); both('body', 'paint', cover(-1.70, zt, 1, 0.865, 4));
  const roof = (d, w = 1) => sheet((u, v) => { const x = (v * 2 - 1) * 0.632 * w, z = lerp(0.45 - 0.07 * (x / 0.63) ** 2, -1.04 + 0.05 * (x / 0.63) ** 2, u), k = 1 - abs(v * 2 - 1) ** 2.6; return [x, ROOF - 0.004 + 0.058 * k * (0.55 + 0.45 * sin(PI * min(1, max(0, u * 0.9 + 0.08)))) - d, z]; }, N, N);
  add('body', 'paint', roof(0)); add('body', 'cloth', roof(0.035, 0.97), '#a9a69e');
  const pillars = [[[1.115, 0.965], [0.45, ROOF], [0.33, 1.432], [0.945, 0.985]], [[0.46, ROOF + 0.002], [-1.05, ROOF + 0.002], [-1.0, 1.432], [0.33, 1.432]], [[-1.0, 1.432], [-1.05, ROOF], [-1.78, 0.985], [-1.27, 0.985]]];
  for (const p of pillars) { both('body', 'paint', P(upper, p)); both('body', 'cloth', P(upper, shrink(p, -0.012), { out: -0.028 }), '#8f8c85'); }
  const ledge = (a, b) => sheet((u, v) => { const z = lerp(a, b, u), p = side(z, shoulder(z)), q = upper(z, BELT); return [lerp(p[0], q[0], v), lerp(p[1], q[1], v) + 0.007 * sin(PI * v), lerp(plan(z)[1], z, v)]; }, 14, 4);
  both('body', 'paint', ledge(1.115, HINGE)); both('body', 'paint', ledge(-0.245, -1.78)); both('door', 'paint', ledge(HINGE - 0.004, -0.236));
  const screen = (z0, y0, z1, y1, bow, w0, w1, bulge) => sheet((u, v) => { const t = v * 2 - 1; return [t * lerp(w0, w1, u), lerp(y0, y1, u) + bulge * sin(PI * u), lerp(z0, z1, u) - bow * t * t * (1 - 0.35 * u)]; }, 12, 16);
  const shield = screen(1.19, 0.985, 0.45, ROOF + 0.02, 0.13, 0.755, 0.605, 0.03), back = screen(-1.80, 1.02, -1.05, ROOF + 0.02, -0.08, 0.735, 0.60, 0.035); add('body', 'glass', shield); add('body', 'glass', back);
  add('body', 'trim', sheet((u, v) => { const t = v * 2 - 1; return [t * 0.80, 0.982 - 0.018 * u, lerp(1.20, 1.07, u) - 0.12 * t * t]; }, 2, 14), '#141517'); for (const x of [0.36, -0.30]) add('body', 'trim', tube([[x, 1.0, 1.17], [x - 0.25, 1.01, 1.17], [x - 0.52, 1.01, 1.125]], 0.007, 10, 5), BLACK);

  /* the front doors, and the back ones, which stay shut */
  const frame = [[HINGE - 0.025, BELT], [0.325, 1.43], [-0.235, 1.43], [-0.235, BELT]], win = [[0.845, BELT], [0.30, 1.398], [-0.185, 1.398], [-0.185, BELT]];
  const strips = [[frame[0], frame[1], win[1], win[0]], [frame[1], frame[2], win[2], win[1]], [frame[2], frame[3], win[3], win[2]]]; for (const s of strips) both('door', 'trim', P(upper, s, { rim: 0.03 }), '#141517');
  both('door', 'paint', P(side, door, { gap: GAP, rim: 0.065 })); const card = shrink(door, 0.012); both('door', 'trim', P(side, card, { out: -0.066 }), '#55565a'); both('door', 'cloth', P(side, [[0.80, 0.70], [0.80, 0.90], [-0.18, 0.92], [-0.18, 0.70]], { out: -0.071 }), '#7a7976');
  both('door', 'trim', box(0.06, 0.045, 0.62, 0.815, 0.70, 0.22, 0.02), '#2a2b2d'); both('door', 'trim', box(0.05, 0.10, 0.70, 0.815, 0.36, 0.33, 0.02), '#2a2b2d'); both('door', 'metal', box(0.012, 0.022, 0.09, 0.822, 0.82, 0.56, 0.006), '#b9bdc0'); // armrest, pocket, inside handle
  for (const [part, z] of [['door', -0.12], ['body', -1.0]]) { const p = side(z, 0.86); both(part, 'paint', box(0.02, 0.026, 0.17, p[0] + 0.024, 0.862, z, 0.01)); both(part, 'trim', box(0.006, 0.05, 0.13, p[0] + 0.001, 0.858, z, 0.003), BLACK); }
  both('door', 'paint', box(0.20, 0.13, 0.10, 0.985, 1.065, 0.80, 0.045, 0, 0.12)); both('door', 'trim', box(0.10, 0.03, 0.06, 0.875, 1.012, 0.80, 0.014), BLACK); both('door', 'metal', box(0.165, 0.10, 0.004, 0.982, 1.066, 0.748, 0.002, 0, 0.12), '#d5dde2'); both('door', 'amber', box(0.10, 0.010, 0.006, 1.0, 1.07, 0.852, 0.003, 0, 0.16));
  const rear = [[-0.25, BELT], [-0.25, 1.43], [-0.985, 1.43], [-1.255, BELT]], rwin = [[-0.30, BELT], [-0.30, 1.398], [-0.965, 1.398], [-1.205, BELT]]; for (let i = 0; i < 3; i++) both('body', 'trim', P(upper, [rear[i], rear[i + 1], rwin[i + 1], rwin[i]], { rim: 0.03 }), '#141517'); both('body', 'glass', P(upper, rwin, { out: -0.012 }));
  both('body', 'trim', P(side, shrink([[-0.25, 0.275], ...top(-0.25, -1.12, 8), ...arc(REAR, R2, a2, -0.14, 8)], 0.01), { out: -0.07 }), '#3a3b3e');
  both('body', 'cloth', P(upper, [[-0.29, 0.95], [-0.29, 1.44], [-0.19, 1.44], [-0.19, 0.95]], { out: -0.035 }), '#8f8c85'); both('body', 'trim', box(0.07, 0.72, 0.13, 0.815, 0.61, -0.255, 0.02), '#4b4c50'); both('body', 'trim', box(0.075, 0.10, 1.20, 0.845, 0.225, 0.345, 0.02), '#2c2d30');

  /* underneath, and inside */
  add('body', 'trim', box(1.46, 0.02, 2.2, 0, 0.0, -0.2), '#2a2b2d'); both('body', 'trim', box(0.02, 0.24, 2.2, 0.735, 0.12, -0.2), '#070808'); both('body', 'trim', box(0.12, 0.015, 1.2, 0.79, 0.225, 0.345), '#3a3b3e'); add('body', 'trim', box(1.7, 0.95, 0.02, 0, 0.47, 0.985), '#101112'); add('body', 'trim', box(1.5, 0.75, 0.02, 0, 0.45, -1.28), '#101112');
  add('body', 'trim', box(1.02, 0.42, 1.08, 0, 0.42, 1.58), '#0b0c0d'); add('body', 'trim', box(1.1, 0.5, 0.9, 0, 0.48, -1.75), '#0b0c0d');
  for (const z of [FRONT, REAR]) both('body', 'trim', new THREE.CylinderGeometry(0.372, 0.372, 0.36, low ? 16 : 28, 1, false, 0, PI * 2).rotateZ(PI / 2).translate(0.62, AXLE + 0.012, z), '#0a0b0c');
  add('body', 'trim', box(0.20, 0.32, 1.15, 0, 0.30, 0.22, 0.03), '#3d3e42'); add('body', 'trim', box(0.16, 0.05, 0.34, 0, 0.49, -0.22, 0.02), '#33343a'); add('body', 'metal', box(0.045, 0.012, 0.10, 0, 0.465, 0.42, 0.005), '#9da2a6'); add('body', 'trim', box(0.035, 0.11, 0.035, 0, 0.51, 0.42, 0.015), BLACK); both('body', 'trim', new THREE.CylinderGeometry(0.037, 0.037, 0.02, 18).translate(0.038, 0.465, 0.24), BLACK);
  const seat = (x) => {
    const s = (g, c = SEAT) => add('body', 'cloth', g, c); s(box(0.36, 0.15, 0.52, x, 0.395, 0.10, 0.055, -0.05)); for (const k of [-1, 1]) { s(box(0.10, 0.17, 0.50, x + k * 0.205, 0.40, 0.09, 0.045, -0.05), '#4a4a4b'); s(box(0.10, 0.52, 0.15, x + k * 0.20, 0.79, -0.205, 0.045, -0.07), '#4a4a4b'); }
    s(box(0.36, 0.64, 0.12, x, 0.79, -0.215, 0.05, -0.07)); s(box(0.42, 0.13, 0.11, x, 1.10, -0.245, 0.05, -0.07), '#4a4a4b'); s(box(0.26, 0.17, 0.10, x, 1.265, -0.262, 0.045, -0.04)); for (const k of [-1, 1]) add('body', 'metal', new THREE.CylinderGeometry(0.007, 0.007, 0.1, 8).translate(x + k * 0.06, 1.17, -0.255), '#b9bdc0'); add('body', 'trim', box(0.46, 0.28, 0.46, x, 0.18, 0.08, 0.02), '#17181a');
  }; seat(DRIVER); seat(-DRIVER); add('body', 'cloth', box(1.40, 0.18, 0.50, 0, 0.38, -0.86, 0.06, -0.06), SEAT); add('body', 'cloth', box(1.40, 0.66, 0.16, 0, 0.74, -1.15, 0.06, -0.22), SEAT); add('body', 'trim', box(1.42, 0.02, 0.5, 0, 1.0, -1.45), '#222326');
  { const sh = new THREE.Shape([[-1.16, 0.975], [-0.80, 0.985], [-0.66, 0.955], [-0.61, 0.90], [-0.635, 0.80], [-0.70, 0.71], [-0.74, 0.60], [-0.98, 0.56], [-1.16, 0.6]].map((p) => new THREE.Vector2(...p))); add('body', 'trim', new THREE.ExtrudeGeometry(sh, { depth: 1.62, bevelEnabled: false, steps: 1 }).rotateY(PI / 2).translate(-0.81, 0, 0), '#4b4c50'); }
  add('body', 'trim', box(0.40, 0.09, 0.20, DRIVER, 0.985, 0.74, 0.04, 0.12), '#1b1c1e'); add('body', 'lens', box(0.32, 0.075, 0.01, DRIVER, 0.945, 0.635, 0.004, 0.25), '#0b1114'); add('body', 'lens', box(0.25, 0.145, 0.016, 0, 0.99, 0.655, 0.006, 0.14), '#0a0e11'); add('body', 'trim', box(0.27, 0.165, 0.014, 0, 0.99, 0.664, 0.006, 0.14), BLACK);
  for (const x of [0.71, 0.17, -0.17, -0.71]) { add('body', 'trim', box(0.12, 0.055, 0.012, x, 0.868, 0.622, 0.005, -0.28), BLACK); for (let i = 0; i < 3; i++) add('body', 'metal', box(0.108, 0.004, 0.006, x, 0.853 + i * 0.014, 0.613 + i * 0.002, 0), '#5d6266'); } add('body', 'trim', box(0.42, 0.006, 0.01, -0.40, 0.80, 0.632), BLACK); for (const x of [-0.045, 0, 0.045]) add('body', 'metal', new THREE.CylinderGeometry(0.015, 0.017, 0.02, 16).rotateX(PI / 2).translate(x, 0.775, 0.632), '#a5aaad');
  add('body', 'trim', box(0.13, 0.05, 0.012, DRIVER + 0.02, 0.17, 0.80, 0.01, 0.5), BLACK); add('body', 'trim', box(0.055, 0.13, 0.012, DRIVER - 0.12, 0.13, 0.82, 0.01, 0.5), BLACK); add('body', 'trim', box(0.21, 0.065, 0.03, 0, 1.38, 0.47, 0.014, 0.1), BLACK); add('body', 'metal', box(0.19, 0.05, 0.004, 0, 1.38, 0.453, 0.001, 0.1), '#d5dde2');

  /* the steering wheel, tipped toward the driver */
  { const tip = -0.42, on = (g) => g.rotateX(tip).translate(DRIVER, 0.825, 0.50); add('body', 'trim', on(new THREE.TorusGeometry(0.183, 0.0145, low ? 8 : 12, low ? 28 : 56)), '#151618'); add('body', 'trim', on(box(0.145, 0.115, 0.05, 0, -0.005, 0.012, 0.024)), '#1e1f22'); for (const [a, l] of [[0, 0.17], [PI, 0.17], [-PI / 2, 0.17]]) add('body', 'trim', on(box(l, 0.032, 0.014, l / 2, 0, 0.012, 0.006).rotateZ(a)), '#1e1f22'); for (const k of [-1, 1]) add('body', 'metal', on(box(0.05, 0.022, 0.006, k * 0.098, 0.003, -0.002, 0.003)), '#54585c');
    add('body', 'trim', box(0.10, 0.10, 0.22, DRIVER, 0.79, 0.62, 0.035, -0.42), '#17181a'); for (const k of [-1, 1]) add('body', 'trim', tube([[DRIVER + k * 0.05, 0.80, 0.575], [DRIVER + k * 0.15, 0.825, 0.565]], 0.0075, 4, 6), BLACK); }

  /* wheels */
  { const n = low ? 20 : 40, tyre = new THREE.LatheGeometry([[0.205, -0.10], [0.225, -0.108], [0.30, -0.104], [0.323, -0.088], [0.33, -0.05], [0.33, 0.05], [0.323, 0.088], [0.30, 0.104], [0.225, 0.108], [0.205, 0.10]].map((p) => new THREE.Vector2(...p)), n).rotateZ(-PI / 2), rim = new THREE.LatheGeometry([[0.05, 0.05], [0.17, 0.035], [0.205, 0.055], [0.222, 0.10], [0.214, 0.104], [0.198, 0.085], [0.19, -0.09]].map((p) => new THREE.Vector2(...p)), n).rotateZ(-PI / 2);
    for (const z of [FRONT, REAR]) { const at = (g) => g.translate(0.765, AXLE, z); both('body', 'trim', at(tyre.clone()), '#131415'); both('body', 'metal', at(rim.clone()), '#2f3336'); both('body', 'metal', at(new THREE.CylinderGeometry(0.15, 0.15, 0.02, n).rotateZ(PI / 2)), '#4a4d50');
      for (let i = 0; i < 10; i++) both('body', 'metal', at(box(0.020, 0.170, 0.024, 0.077, 0.122, 0, 0.007, 0, 0, 0.09).rotateX((floor5(i) + (i % 2 ? 0.075 : -0.075)))), '#b4babf'); both('body', 'metal', at(new THREE.CylinderGeometry(0.034, 0.046, 0.03, 20).rotateZ(-PI / 2).translate(0.083, 0, 0)), '#a4aaae'); } }
  function floor5(i) { return (Math.floor(i / 2) * 2 * PI) / 5; }

  /* put the pieces together, with as few draws as possible */
  const parts = { body: new THREE.Group(), FL: new THREE.Group(), FR: new THREE.Group() }, PIVOT = { FL: [0.86, 0, HINGE], FR: [-0.86, 0, HINGE] }, dents = [];
  for (const [k, list] of bins) { const [part, mat] = k.split('|'), g = mergeGeometries(list); list.forEach((x) => x.dispose()); const m = new THREE.Mesh(g, M[mat]); m.castShadow = mat !== 'glass' && mat !== 'amber'; m.receiveShadow = mat !== 'glass'; if (mat === 'glass') m.renderOrder = 3; if (PIVOT[part]) g.translate(...PIVOT[part].map((v) => -v)); else dents.push({ g, base: g.attributes.position.array.slice(), nor: g.attributes.normal.array.slice() }); parts[part].add(m); }
  for (const k in parts) group.add(parts[k]); for (const k in PIVOT) parts[k].position.set(...PIVOT[k]);

  /* doors and side windows */
  const doors = {}, glass = {}, bits = new THREE.MeshStandardMaterial({ color: '#cfe3de', roughness: 0.08, transparent: true, opacity: 0.8, envMapIntensity: 1.6 }), bit = new THREE.BoxGeometry(0.0055, 0.0055, 0.004);
  for (const [k, m] of [['FL', 1], ['FR', -1]]) {
    let v = 0; doors[k] = { group: parts[k], get open() { return v; }, set open(x) { v = min(1, max(0, x)); parts[k].rotation.y = -m * v * 1.18; }, /** What it blocks when it's open, or null. */ get solid() { if (v < 0.15) return null; const a = v * 1.18, l = 1.18; return { x: m * (0.86 + (sin(a) * l) / 2), z: HINGE - (cos(a) * l) / 2, hw: 0.06, hd: l / 2, yaw: -m * a }; } };
    let pane = P(upper, win, { out: -0.012 }); if (m < 0) { pane = mirror(pane); pane.computeVertexNormals(); } pane.translate(...PIVOT[k].map((x) => -x)); const g = new THREE.Mesh(pane, M.glass); g.renderOrder = 3; parts[k].add(g);
    const n = low ? 60 : 190, ledge_ = new THREE.InstancedMesh(bit, bits, n), road = new THREE.InstancedMesh(bit, bits, n), o = new THREE.Object3D(); ledge_.visible = road.visible = false; ledge_.frustumCulled = road.frustumCulled = false;
    for (let i = 0; i < n; i++) { const z = lerp(0.80, -0.17, rnd()), q = upper(z, BELT); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.scale.setScalar(0.6 + rnd() * 0.9); o.position.set(m * (q[0] + (rnd() - 0.45) * 0.055), BELT + 0.006 + rnd() * 0.006, z).sub(parts[k].position); if (i < n * 0.2) o.position.y += rnd() * 0.012; o.updateMatrix(); ledge_.setMatrixAt(i, o.matrix); const r = rnd() ** 0.6; o.position.set(m * (0.93 + r * 0.5), 0.005, 0.32 + (rnd() - 0.5) * 1.1 * (0.5 + r)); o.updateMatrix(); road.setMatrixAt(i, o.matrix); }
    parts[k].add(ledge_); group.add(road); let gone = false; const set = (b) => { gone = b; g.visible = !b; ledge_.visible = road.visible = b; }; glass[k] = { pane: g, get broken() { return gone; }, break: () => set(true), mend: () => set(false) };
  }

  /* the driver's belt */
  const web = std({ color: '#2d2f34', roughness: 0.8, side: THREE.DoubleSide }); // drawn a few centimetres nearer than it is, so breathing and loose clothes never poke through
  web.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 near = projectionMatrix * vec4(mvPosition.xyz * (1.0 - 0.04 / max(0.2, length(mvPosition.xyz))), 1.0); gl_Position.z = near.z / near.w * gl_Position.w; }'); };
  const red = std({ color: '#b01e1a', roughness: 0.5 }), beltG = new THREE.Group(); group.add(beltG); const v = (x, y, z) => new V3(DRIVER + x, y, z), BUCKLE = v(-0.225, 0.50, -0.03), HIGH = v(0.275, 1.19, -0.215), LOW = v(0.245, 0.42, -0.07);
  const shape0 = { shoulder: [v(0.17, 1.13, -0.03), v(0.11, 1.075, 0.10), v(0.0, 0.93, 0.185), v(-0.11, 0.76, 0.17)], lap: [v(-0.14, 0.62, 0.13), v(0.0, 0.63, 0.165), v(0.14, 0.62, 0.13)] }; let shape = shape0, state = 'on';
  const buckle = new THREE.Mesh(box(0.05, 0.085, 0.024, 0, 0, 0, 0.007), std({ color: '#131416', roughness: 0.5 })), button = new THREE.Mesh(box(0.034, 0.016, 0.026, 0, 0.036, 0, 0.004), red), reel = new THREE.Mesh(box(0.028, 0.075, 0.05, HIGH.x + 0.018, HIGH.y, HIGH.z, 0.01), std({ color: '#1b1c1e', roughness: 0.6 })); buckle.add(button); buckle.position.copy(BUCKLE).add(new V3(0, -0.035, 0)); buckle.rotation.set(0.1, 0.5, 0.12); beltG.add(buckle, reel);
  const straps = new THREE.Group(); beltG.add(straps); const out = (t) => new V3(0.25 - 0.5 * t, 0.15, 1);
  function drawBelt() {
    straps.children.forEach((m) => m.geometry.dispose()); straps.clear(); const put = (pts, face, n) => { const m = new THREE.Mesh(strap(pts, face, 0.047, n), web); m.castShadow = m.receiveShadow = true; straps.add(m); }, S = shape.shoulder, L = shape.lap;
    if (state === 'on') { put([HIGH, ...S, BUCKLE], out, 56); put([BUCKLE.clone().add(new V3(0, 0, 0.006)), ...L, LOW], (t) => new V3(-0.5 + t, 0.5, 1), 40); }
    else if (state === 'cut') { const h = Math.ceil(S.length / 2), e = S[h - 1], l = L.length - 2; put([HIGH, ...S.slice(0, h), e.clone().add(new V3(0.012, -0.035, 0.014))], out, 36); put([S.at(-2), S.at(-1).clone().add(new V3(-0.02, -0.04, 0.0)), BUCKLE], out, 20); put([L[l].clone().add(new V3(-0.03, 0.004, 0.012)), ...L.slice(l), LOW], (t) => new V3(0.3, 0.5, 1), 18); }
    else put([HIGH, v(0.285, 0.95, -0.20), v(0.285, 0.66, -0.175), LOW], () => new V3(-1, 0, 0.5), 24);
  }
  const belt = { group: beltG, get state() { return state; }, set state(s) { state = s; drawBelt(); }, get button() { return button.getWorldPosition(new V3()); },
    /** Lay it over whoever is sitting there, once the car and the person are in place. */
    fit(h) {
      group.updateWorldMatrix(true, true); h.group.updateMatrixWorld(true); const pos = new V3(), worn = (h.cloth ?? []).filter((c) => c.visible);
      const over = (x, y, more) => { // just outside whatever they're wearing there, measured along the way their chest faces
        const skin = h.chartWorld([x, y, 0.2]), way = skin.clone().sub(h.chartWorld([x, y, -0.15])).normalize(); let far = 0;
        for (const c of worn) { const A = c.geometry.attributes.aRest; for (let i = 0; i < A.count; i++) if (A.getZ(i) > 0.02 && abs(A.getX(i) - x) < 0.035 && abs(A.getY(i) - y) < 0.03) far = max(far, h.skinned(c, i, pos).sub(skin).dot(way)); }
        const e = (dx, dy) => h.chartWorld([x + dx, y + dy, 0.2]), n = e(0.035, 0).sub(e(-0.035, 0)).cross(e(0, 0.035).sub(e(0, -0.035))).normalize().add(way).normalize(), q = beltG.worldToLocal(skin.addScaledVector(way, min(0.07, far) + more)); q.face = n.transformDirection(beltG.matrixWorld.clone().invert()); return q; };
      const S = [], L = []; for (let i = 0; i <= 6; i++) { const k = i / 6; S.push(over(lerp(0.125, -0.10, k), lerp(1.365, 1.0, k), 0.015 + 0.012 * sin(PI * min(1, 0.12 + k * 0.8)))) /* room to breathe */; } for (let i = 0; i <= 4; i++) L.push(over(lerp(-0.13, 0.13, i / 4), 0.955, 0.016));
      const sh = h.chartWorld([0.135, 1.42, 0.02]); S.unshift(beltG.worldToLocal(sh).add(new V3(0, 0.022, 0))); shape = { shoulder: S, lap: L }; drawBelt();
    } }; drawBelt();

  /* key, hazard lights */
  const keyG = new THREE.Group(); { const k = (g, c, o) => { const m = new THREE.Mesh(g, std({ color: c, roughness: 0.4, ...o })); keyG.add(m); }; k(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 18).rotateZ(PI / 2), '#8f959a', { metalness: 0.8 }); k(box(0.045, 0.034, 0.011, -0.032, 0, 0, 0.005), '#111214'); k(new THREE.TorusGeometry(0.011, 0.0013, 6, 18).rotateY(PI / 2).translate(-0.056, -0.008, 0), '#b9bdc0', { metalness: 0.9 }); k(box(0.006, 0.05, 0.026, -0.058, -0.042, 0, 0.003), '#8d2f22'); keyG.position.set(DRIVER - 0.057, 0.765, 0.60); group.add(keyG); }
  let running = true, blinking = false; const key = { group: keyG, get on() { return running; }, set on(b) { running = b; keyG.rotation.x = b ? 0 : 1.2; } }, hazardLights = { get on() { return blinking; }, set on(b) { blinking = b; if (!b) M.amber.emissiveIntensity = 0; } };

  /* a crash from the front */
  const cracks = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#dfe9e8', transparent: true, opacity: 0.6 })); cracks.visible = false; group.add(cracks);
  { const f = (u, t) => [t * lerp(0.755, 0.605, u), lerp(0.985, ROOF + 0.02, u) + 0.03 * sin(PI * u) + 0.004, lerp(1.19, 0.45, u) - 0.13 * t * t * (1 - 0.35 * u) + 0.004], pts = [], u0 = 0.42, t0 = 0.45, ray = []; for (let i = 0; i < 17; i++) { let a = (i / 17) * 2 * PI + rnd() * 0.25, q = [u0, t0]; const l = 3 + Math.floor(rnd() * 5), r = [q]; for (let j = 1; j <= l; j++) { a += (rnd() - 0.5) * 0.35; const n = [q[0] + sin(a) * 0.085, q[1] + cos(a) * 0.10]; if (n[0] < 0.02 || n[0] > 0.98 || abs(n[1]) > 0.97) break; pts.push(...f(...q), ...f(...n)); q = n; r.push(q); } ray.push(r); } ray.forEach((r, i) => { const s = ray[(i + 1) % ray.length]; for (let j = 1; j < min(r.length, s.length, 5); j++) if (rnd() < 0.75) pts.push(...f(...r[j]), ...f(...s[j])); }); cracks.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); }
  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.17, low ? 14 : 28, low ? 10 : 20), std({ color: '#d9d8d2', roughness: 0.95, side: THREE.DoubleSide })); { const p = bag.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), r = Math.hypot(x, y), hang = max(0, -y) * 0.75; p.setXYZ(i, x * (1 + 0.08 * sin(a * 5)) * (1 - hang * 0.8), y - hang * 0.45, p.getZ(i) * (0.13 + 0.05 * sin(a * 7 + r * 40)) + 0.018 * sin(a * 9) * (r / 0.17)); } bag.geometry.computeVertexNormals(); bag.geometry.rotateX(-0.2).translate(DRIVER, 0.80, 0.455); } bag.visible = false; bag.castShadow = bag.receiveShadow = true; group.add(bag);
  let hurt = 0; const noise = (x, y, z) => sin(x * 9.1 + y * 5.3 + 1.7) * sin(z * 11.7 + x * 3.9) + 0.5 * sin(y * 23 + z * 19 + x * 27);
  function dent(d) {
    hurt = min(1, max(0, d)); for (const { g, base, nor } of dents) { const p = g.attributes.position, a = p.array;
      if (!hurt) { a.set(base); g.attributes.normal.array.set(nor); } else { for (let i = 0; i < a.length; i += 3) { const x = base[i], y = base[i + 1], z = base[i + 2], k = ss(1.12, 2.3, z); let X = x, Y = y, Z = z; if (z > 1.12) { const wheel = Math.hypot(z - FRONT, y - AXLE) < 0.345 && abs(x) > 0.6 ? 0.25 : 1, off = 1 + 0.3 * x; Z = z - hurt * wheel * k * 0.50 * off; const f = hurt * wheel * k, n = noise(x, y, z); X += f * 0.035 * n * (abs(x) > 0.3 ? 1 : 0.5) + f * 0.05 * x * ss(0.4, 0.8, y); Z += f * 0.05 * noise(y, x, z); if (y > 0.68) Y += hurt * (0.17 * Math.exp(-(((z - 1.72) / 0.23) ** 2)) * (1 - 0.35 * x * x) + 0.022 * n * k); else Y += f * 0.02 * n; } a[i] = X; a[i + 1] = Y; a[i + 2] = Z; }
        g.computeVertexNormals(); const N2 = g.attributes.normal.array; for (let i = 0; i < a.length; i += 3) if (base[i + 2] <= 1.12) { N2[i] = nor[i]; N2[i + 1] = nor[i + 1]; N2[i + 2] = nor[i + 2]; } }
      p.needsUpdate = g.attributes.normal.needsUpdate = true; g.computeBoundingSphere(); }
    cracks.visible = hurt > 0.3; bag.visible = hurt > 0.45;
  }
  if (damage) dent(damage);

  const tick = (t) => { if (blinking) M.amber.emissiveIntensity = t % 0.75 < 0.38 ? 2.2 : 0; };
  return { group, doors, glass, belt, key, hazardLights, seat: { FL: { x: DRIVER, y: 0, z: 0, yaw: 0 }, FR: { x: -DRIVER, y: 0, z: 0, yaw: 0 } }, solids: [{ x: 0, z: 0, hw: 0.9, hd: 2.33, yaw: 0 }], get damage() { return hurt; }, set damage(d) { dent(d); }, tick,
    /** Put the car round someone whose hips are at the middle of the world, facing yaw. */
    around(which = 'FL', yaw = 0) { const s = this.seat[which]; group.rotation.y = yaw; group.position.set(-(s.x * cos(yaw) + s.z * sin(yaw)), 0, s.x * sin(yaw) - s.z * cos(yaw)); return this; },
    dispose() { const mats = new Set(); group.removeFromParent(); group.traverse((o) => { o.geometry?.dispose(); if (o.material) mats.add(o.material); o.isInstancedMesh && o.dispose(); }); mats.forEach((m) => m.dispose()); } };
}
