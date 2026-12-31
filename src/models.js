// Medical equipment models, in metres, shared by the scene and the product pictures (viewer-items.js).
import * as THREE from 'three';
import { mesh, std, box, canvasTex } from './park.js';
const V3 = THREE.Vector3, PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const G = (...a) => { const g = new THREE.Group(); g.add(...a); return g; };
const at = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
/** A surface from f(u, v) -> [x, y, z], u and v from 0 to 1. wrap: u joins up with itself. */
function grid(nu, nv, f, wrap = false) {
  const pos = [], uv = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  if (wrap) { const n = g.attributes.normal, a = new V3(), b = new V3(); for (let j = 0; j <= nv; j++) { const p = j * (nu + 1), q = p + nu; a.fromBufferAttribute(n, p).add(b.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, a.x, a.y, a.z); n.setXYZ(q, a.x, a.y, a.z); } }
  return g;
}
const tube = (pts, r, m, seg = 24, sides = 8, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), closed), seg, r, sides, closed), m);
const turn = (P, n, m) => mesh(new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), n), m);
const rod = (r0, r1, h, m, n = 24) => mesh(new THREE.CylinderGeometry(r1, r0, h, n), m); // r0 at the bottom, along +y
/** See-through plastic. It casts a shadow but takes none, which would show its own back wall as noise. */
const clear = (color, opacity, o = {}) => new THREE.MeshPhysicalMaterial({ color, opacity, transparent: true, roughness: 0.12, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 1.5, depthWrite: false, ...o });
const glassy = (o) => { o.receiveShadow = false; return o; };
const steel = () => std('#d3d8da', { metalness: 1, roughness: 0.25 }), brass = () => std('#c39a45', { metalness: 0.95, roughness: 0.3 });
const type = (g, t, x, y, px, col, align = 'left', weight = 700) => { g.fillStyle = col; g.font = `${weight} ${px}px "Liberation Sans", Arial, sans-serif`; g.textAlign = align; g.fillText(t, x, y); };

/* ---------- oxygen ---------- */
/** A small (D) cylinder lying along x, neck toward +x, resting on y = 0. */
export function oxygenTank({ regulator = true } = {}) {
  const R = 0.0555, g = new THREE.Group(), lie = (o) => { o.rotation.z = -PI / 2; o.position.y = R; g.add(o); return o; };
  lie(turn([[0, -0.206], [0.034, -0.2075], [0.043, -0.21], [0.0505, -0.206], [0.0545, -0.198], [R, -0.188], [R, 0.118]], 44, std('#c2c8ca', { metalness: 0.9, roughness: 0.36 })));
  const P = [[R + 0.0002, 0.118]]; for (let i = 0; i <= 9; i++) { const a = (i / 9) * 1.28; P.push([0.0125 + (R - 0.0123) * Math.cos(a) ** 0.9, 0.15 + 0.052 * Math.sin(a)]); } P.push([0.0185, 0.206], [0.0175, 0.21], [0, 0.21]);
  lie(turn(P, 44, std('#f6f6f2', { roughness: 0.34 })));
  const t = canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#0c7a42'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f4f7f2'; c.lineWidth = 7; c.strokeRect(18, 18, w - 36, h - 36); type(c, 'OXYGEN', 54, 206, 186, '#fff'); type(c, 'COMPRESSED GAS', 58, 292, 58, '#fff'); type(c, 'Medical use. Keep away from', 58, 382, 40, '#dcefe2', 'left', 400); type(c, 'oil, grease and flame.', 58, 434, 40, '#dcefe2', 'left', 400);
    c.save(); c.translate(872, 362); c.rotate(PI / 4); c.fillStyle = '#f2c81c'; c.fillRect(-78, -78, 156, 156); c.strokeStyle = '#1a1a1a'; c.lineWidth = 4; c.strokeRect(-70, -70, 140, 140); c.restore(); type(c, 'OXIDIZER', 872, 370, 28, '#1a1a1a', 'center'); type(c, '5.1', 872, 424, 34, '#1a1a1a', 'center');
  });
  g.add(mesh(grid(12, 16, (u, v) => { const a = -0.22 + v * 1.62, r = R + 0.0005; return [-0.125 + u * 0.205, R + r * Math.sin(a), r * Math.cos(a)]; }), std('#ffffff', { map: t, roughness: 0.42 })));
  // the post valve: a square brass post with a stem for the key
  const B = brass(), post = 0.246; lie(rod(0.0165, 0.0165, 0.01, B)).position.x = 0.2145; g.add(mesh(box(0.054, 0.0235, 0.0235, 0.0028), B, post, R, 0)); lie(rod(0.0075, 0.0065, 0.008, B, 16)).position.x = 0.277; g.add(mesh(box(0.012, 0.0058, 0.0058, 0.0007), steel(), 0.286, R, 0));
  const reg = at(new THREE.Group(), post, R, 0), al = std('#c9ced0', { metalness: 0.92, roughness: 0.3 }), blk = std('#1d2022', { roughness: 0.5 }), S = steel(), side = (o, x, y, z) => { reg.add(at(o, x, y, z, PI / 2)); return o; };
  // yoke around the post
  const f = new THREE.Shape(), hole = new THREE.Path(), [a, b, q] = [0.0255, 0.031, 0.009]; f.moveTo(-a + q, -b); f.lineTo(a - q, -b); f.quadraticCurveTo(a, -b, a, -b + q); f.lineTo(a, b - q); f.quadraticCurveTo(a, b, a - q, b); f.lineTo(-a + q, b); f.quadraticCurveTo(-a, b, -a, b - q); f.lineTo(-a, -b + q); f.quadraticCurveTo(-a, -b, -a + q, -b);
  hole.moveTo(-0.0155, -0.022); hole.lineTo(0.0155, -0.022); hole.lineTo(0.0155, 0.0165); hole.lineTo(-0.0155, 0.0165); hole.closePath(); f.holes.push(hole);
  const yoke = mesh(new THREE.ExtrudeGeometry(f, { depth: 0.02, bevelSize: 0.0014, bevelThickness: 0.0014, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -0.01), al); yoke.rotation.set(0, -PI / 2, 0, 'YXZ'); yoke.rotation.z = PI / 2; reg.add(yoke);
  // T-handle
  side(rod(0.0045, 0.0045, 0.05, S, 14), 0, 0, -0.035); reg.add(at(rod(0.0052, 0.0052, 0.058, S, 16), 0, 0, -0.0605, 0, 0, PI / 2)); for (const s of [-1, 1]) reg.add(mesh(new THREE.SphereGeometry(0.0066, 14, 10), S, s * 0.029, 0, -0.0605));
  // body, flow dial, gauge and barbed outlet
  side(rod(0.0175, 0.0195, 0.052, al, 32), 0, 0, 0.057); side(rod(0.0202, 0.0202, 0.006, std('#0c7a42', { roughness: 0.4, metalness: 0.3 }), 32), 0, 0, 0.08);
  const nums = canvasTex(1024, 96, (c, w, h) => { c.fillStyle = '#1d2022'; c.fillRect(0, 0, w, h); ['0', '1', '2', '4', '6', '8', '10', '15'].forEach((n, i) => { type(c, n, (i + 0.5) * w / 8, 74, 70, '#fff', 'center'); c.fillRect(i * w / 8 - 2, 26, 5, 44); }); });
  const dial = side(mesh(new THREE.CylinderGeometry(0.0225, 0.0225, 0.017, 36, 1, true), std('#ffffff', { map: nums, roughness: 0.5 })), 0, 0, 0.0925); dial.rotation.y = 0.4; side(rod(0.0225, 0.019, 0.004, blk, 36), 0, 0, 0.103);
  const face = canvasTex(256, 256, (c) => { c.fillStyle = '#fbfbf7'; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.lineWidth = 20; [['#c9281e', -135, -95], ['#e6b820', -95, -50], ['#1c9150', -50, 135]].forEach(([k, s, e]) => { c.strokeStyle = k; c.beginPath(); c.arc(0, 0, 88, (s - 90) * PI / 180, (e - 90) * PI / 180); c.stroke(); }); c.strokeStyle = '#15191c'; for (let i = 0; i <= 8; i++) { const w = (-135 + i * 33.75) * PI / 180; c.lineWidth = 6; c.beginPath(); c.moveTo(Math.sin(w) * 102, -Math.cos(w) * 102); c.lineTo(Math.sin(w) * 74, -Math.cos(w) * 74); c.stroke(); } type(c, 'psi', 0, 66, 34, '#15191c', 'center'); c.rotate(100 * PI / 180); c.fillStyle = '#15191c'; c.beginPath(); c.moveTo(-8, 22); c.lineTo(8, 22); c.lineTo(0, -84); c.fill(); c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); });
  const gauge = at(G(at(rod(0.0055, 0.0055, 0.014, S, 14), 0, 0.004, 0), at(rod(0.0215, 0.0215, 0.0125, S, 36), 0, 0.0155, 0), mesh(new THREE.TorusGeometry(0.0203, 0.0016, 8, 36).rotateX(PI / 2), S, 0, 0.0222, 0), mesh(new THREE.CircleGeometry(0.0195, 36).rotateX(-PI / 2), std('#ffffff', { map: face, roughness: 0.25 }), 0, 0.0222, 0)), 0, 0.0165, 0.053, 0.38); reg.add(gauge);
  reg.add(at(turn([[0, -0.016], [0.0062, -0.016], [0.0062, -0.006], [0.0036, -0.005], [0.0036, -0.002], [0.0047, -0.002], [0.0034, 0.003], [0.0047, 0.003], [0.0033, 0.008], [0.0046, 0.008], [0.0028, 0.014], [0.0017, 0.014], [0.0017, 0.004]], 18, S), 0.03, 0, 0.061, 0, 0, -PI / 2));
  reg.visible = regulator; g.add(reg); g.userData = { regulator: reg, outlet: new V3(post + 0.044, R, 0.061) }; return g;
}

/* ---------- masks for the face: x across, +y toward the nose bridge, +z away from the face ---------- */
const outline = (a, W, H) => { const s = Math.sin(a), c = Math.cos(a), up = Math.max(0, s); return [W * Math.sign(c) * Math.abs(c) ** 0.92 * (1 - 0.34 * up ** 1.4), H * s]; };
const CURL = 0.009; // how far the sides of a mask wrap back around the cheeks
/** Dome from the rim to a round port. P: [how far it has become the port, height] from the rim up. */
function dome(W, H, P, port, py, m, nose = 0) {
  const c = new THREE.CatmullRomCurve3(P.map(([k, z]) => new V3(k, z, 0)));
  return glassy(mesh(grid(36, 10, (u, v) => { const a = u * PI * 2, q = c.getPoint(v), [x, y] = outline(a, W, H), k = q.x, up = Math.max(0, Math.sin(a)); return [mix(x, port * Math.cos(a), k), mix(y, py + port * Math.sin(a), k), q.y - CURL * (x / W) ** 2 * (1 - k) + nose * up ** 2 * Math.sin(PI * Math.min(1, v * 1.2)) * (1 - k)]; }, true), m));
}
const rimTube = (W, H, r, z, m, sides = 10) => { const p = []; for (let i = 0; i < 28; i++) { const [x, y] = outline((i / 28) * PI * 2, W, H); p.push([x, y, z - CURL * (x / W) ** 2]); } return tube(p, r, m, 44, sides, true); };
/** A limp plastic bag hanging from the origin toward -y, w wide, l long, up to t thick (in z). */
function limpBag(w, l, t, m) {
  const f = (s) => grid(14, 16, (u, v) => { const x = u * 2 - 1, k = mix(0.2, 1, ease(v / 0.2)) * (1 - 0.1 * ease((v - 0.93) / 0.07)), e = Math.min(1, (1 - Math.abs(x)) / 0.35) , n = Math.min(1, (1 - v) / 0.16), d = Math.sqrt(Math.max(0, e * (2 - e) * n * (2 - n))) * mix(0.3, 1, ease(v / 0.35)); return [x * k * w / 2, -v * l, s * (t / 2) * d * (1 + 0.1 * Math.sin(x * 5 + v * 9) + 0.07 * Math.sin(v * 21 - x * 4)) + s * 0.0004]; });
  const a = f(1), b = f(-1), pos = [...a.attributes.position.array, ...b.attributes.position.array], ix = [...a.index.array, ...Array.from(b.index.array, (i) => i + a.attributes.position.count)];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([...a.attributes.normal.array, ...b.attributes.normal.array], 3)); g.setIndex(ix); return glassy(mesh(g, m));
}

/** Bag-valve-mask. Origin: middle of the mask's contact plane; the bag leads off toward +z and +y. */
export function bagValveMask() {
  const W = 0.046, H = 0.062, g = new THREE.Group(), blue = std('#2f7fb4', { roughness: 0.4 }), white = std('#eef2f3', { roughness: 0.38 }), pc = clear('#e2f0f4', 0.42);
  g.add(rimTube(W, H, 0.0105, 0.0102, clear('#8fc6e4', 0.72, { depthWrite: true, roughness: 0.2 })), dome(W, H, [[0, 0.013], [0.05, 0.024], [0.2, 0.038], [0.5, 0.05], [0.85, 0.056], [1, 0.059]], 0.0125, 0, clear('#d8edf4', 0.36), 0.006));
  const z = (o, y, k) => { g.add(at(o, 0, y, k, PI / 2)); return o; };
  z(rod(0.0145, 0.0145, 0.013, white), 0, 0.064); z(rod(0.012, 0.012, 0.016, white), 0, 0.077); glassy(z(rod(0.0175, 0.0205, 0.012, pc, 28), 0, 0.087)); glassy(z(rod(0.0205, 0.0205, 0.012, pc, 28), 0, 0.099)); z(rod(0.0135, 0.0135, 0.004, std('#e7b52c', { roughness: 0.6 }), 24), 0, 0.094); z(rod(0.0212, 0.0212, 0.0035, blue, 28), 0, 0.093);
  g.add(at(rod(0.011, 0.0125, 0.02, white, 20), 0, -0.021, 0.099, PI + 0.25)); // breathing-out port
  // bag, leaning 35 degrees toward the top of the head
  const arm = at(new THREE.Group(), 0, 0, 0.099, PI / 2 - 0.61); // its +y runs along the bag
  const P = []; for (let i = 0; i <= 28; i++) { const t = i / 28, e = Math.sin(PI * clamp(t * 0.9 + 0.05)) ** 0.56, rib = t > 0.2 && t < 0.8 ? 0.0009 * Math.cos((t - 0.2) / 0.6 * PI * 14) : 0; P.push([mix(0.016, 0.0605, clamp((e - 0.35) / 0.65)) + rib, 0.03 + t * 0.195]); }
  arm.add(at(rod(0.0165, 0.0165, 0.03, white, 24), 0, 0.017, 0), at(rod(0.0195, 0.0195, 0.007, blue, 28), 0, 0.03, 0), turn(P, 32, new THREE.MeshPhysicalMaterial({ color: '#9cc9e2', roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.2 })), at(rod(0.0215, 0.0215, 0.008, blue, 28), 0, 0.226, 0), at(rod(0.0185, 0.0165, 0.026, white, 28), 0, 0.243, 0));
  // reservoir and oxygen tubing at the far end
  const end = at(new THREE.Group(), 0, 0.256, 0, -0.62), sac = limpBag(0.108, 0.19, 0.046, clear('#e6f3f6', 0.44)); sac.rotation.x = PI; end.add(sac, at(rod(0.0165, 0.013, 0.014, white, 24), 0, 0.002, 0)); arm.add(end);
  arm.add(at(rod(0.0045, 0.0035, 0.018, white, 12), 0.022, 0.245, 0, 0, 0, -PI / 2), tube([[0.028, 0.245, 0], [0.046, 0.246, 0.002], [0.063, 0.225, 0.006], [0.074, 0.19, 0.012], [0.095, 0.17, 0.012]], 0.0031, clear('#a9dcc3', 0.85, { depthWrite: true }), 20, 8));
  g.add(arm); g.userData.reservoir = sac; return g;
}

/** Non-rebreather mask on a face, placed like bagValveMask. The reservoir hangs toward -y. */
export function nonrebreatherFace() {
  const W = 0.045, H = 0.06, g = new THREE.Group(), white = std('#f1f5f3', { roughness: 0.4 }), grn = std('#3f9f70', { roughness: 0.42 });
  g.add(dome(W, H, [[0, 0.002], [0.04, 0.012], [0.14, 0.024], [0.34, 0.036], [0.62, 0.044], [0.88, 0.047], [1, 0.0475]], 0.0105, -0.016, clear('#c4ead6', 0.4), 0.014), glassy(rimTube(W + 0.0015, H + 0.0015, 0.0026, 0.0026, clear('#8fcfae', 0.8, { depthWrite: true }), 8)));
  g.add(at(mesh(box(0.032, 0.006, 0.0014, 0.0006), std('#cfd4d6', { metalness: 0.95, roughness: 0.3 })), 0, 0.0425, 0.0338, -0.72)); // nose clip
  for (const s of [-1, 1]) { const v = at(new THREE.Group(), s * 0.0305, -0.002, 0.0305, 0, s * 0.86); v.add(at(rod(0.0115, 0.0115, 0.0024, white, 28), 0, 0, 0, PI / 2), at(rod(0.0088, 0.0088, 0.0014, grn, 24), 0, 0, 0.0019, PI / 2), at(rod(0.002, 0.002, 0.002, white, 10), 0, 0, 0.003, PI / 2)); g.add(v); }
  // valve connector: from the front of the mask down to the bag, with the oxygen inlet on its side
  g.add(at(rod(0.0115, 0.0115, 0.014, grn, 24), 0, -0.016, 0.0515, PI / 2), mesh(new THREE.SphereGeometry(0.0118, 20, 12), grn, 0, -0.016, 0.058), at(rod(0.0125, 0.0105, 0.034, grn, 24), 0, -0.034, 0.058), mesh(box(0.032, 0.014, 0.017, 0.005), grn, 0, -0.053, 0.058));
  const bag = limpBag(0.092, 0.175, 0.034, clear('#e2f4ea', 0.5)); bag.position.set(0, -0.056, 0.058); g.add(bag);
  g.add(at(rod(0.0045, 0.0035, 0.014, grn, 12), 0.021, -0.053, 0.058, 0, 0, -PI / 2), tube([[0.026, -0.053, 0.058], [0.042, -0.055, 0.058], [0.058, -0.075, 0.055], [0.064, -0.115, 0.05], [0.066, -0.15, 0.046]], 0.0029, clear('#a9dcc3', 0.85, { depthWrite: true }), 20, 8));
  g.userData.bag = bag; return g;
}

/* ---------- collar ---------- */
/** Rigid neck collar around the y axis, front at +z. Origin: middle of the neck. */
export function cervicalCollar() {
  const foam = std('#5f7f9c', { roughness: 0.95, side: THREE.DoubleSide }), shell = std('#f3f4f1', { roughness: 0.36, side: THREE.DoubleSide }), g = new THREE.Group();
  // a: angle from the front. Low under the chin at the chest, high at the jaw angles and the back of the head.
  const front = (a) => ease((Math.cos(a) - 0.2) / 0.8), top = (a) => 0.047 + 0.012 * Math.exp(-(((Math.abs(a) - 1.15) / 0.5) ** 2)) + 0.014 * ease((-Math.cos(a) - 0.2) / 0.8) + 0.008 * front(a), low = (a) => -0.032 - 0.024 * front(a) - 0.016 * ease((-Math.cos(a) - 0.3) / 0.7);
  const place = (a, v, off) => { const f = front(a), r = 0.066 + off + 0.03 * f * ease((v - 0.62) / 0.38) + 0.007 * f * ease((0.3 - v) / 0.3) + 0.004 * ease((v - 0.75) / 0.25) * (1 - f); return [Math.sin(a) * r, mix(low(a), top(a), v), Math.cos(a) * r * (1 + 0.05 * f)]; };
  /** One padded panel: closed outline in (a, v), optional round hole, thick from offset o0 to o1. */
  const panel = (a0, a1, v0, v1, cr, holeR, o0, o1, m, cy = 0.45) => {
    const N = 52, M = 6, C = (a0 + a1) / 2, A = (a1 - a0) / 2, hA = holeR / 0.07, hV = holeR / 0.105, rim = [], pt = (i, k) => { const [p, q] = rim[i % N], w = k; return holeR ? [mix(C + Math.cos(q[2]) * hA, p, w), mix(cy + Math.sin(q[2]) * hV, q[0], w)] : [mix(C, p, w), mix((v0 + v1) / 2, q[0], w)]; };
    for (let i = 0; i < N; i++) { const t = (i / N) * PI * 2, c = Math.cos(t), s = Math.sin(t), n = cr, k = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n), x = C + A * c * k, y = (v0 + v1) / 2 + ((v1 - v0) / 2) * s * k; rim.push([x, [y, 0, t]]); }
    const s = (off) => grid(N, M, (u, v) => place(...pt(Math.round(u * N), v), off), true), edge = (k) => grid(N, 1, (u, v) => place(...pt(Math.round(u * N), k), mix(o0, o1, v)));
    const o = G(mesh(s(o1), m), mesh(edge(1), m)); if (m === foam) o.add(mesh(s(o0), m)); if (holeR) o.add(mesh(edge(0), m)); return o;
  };
  g.add(panel(-1.9, 1.9, 0, 1, 9, 0.0165, 0, 0.0075, foam, 0.42), panel(PI - 1.45, PI + 1.45, 0, 0.98, 9, 0, 0.001, 0.0085, foam));
  g.add(panel(-1.72, 1.72, 0.07, 0.945, 7, 0.0205, 0.0076, 0.0098, shell, 0.42), panel(PI - 1.22, PI + 1.22, 0.09, 0.92, 7, 0, 0.0088, 0.011, shell));
  // height adjusters and hook-and-loop straps at the sides
  for (const s of [-1, 1]) {
    g.add(mesh(grid(16, 2, (u, v) => { const p = place(s * mix(1.02, 2.3, u), 0.4 + 0.24 * v, 0.0122 + 0.0006 * Math.sin(u * 9)); return p; }), new THREE.MeshStandardMaterial({ color: '#1b1d1f', roughness: 0.92, side: THREE.DoubleSide })));
    const [x, y, z] = place(s * 0.66, 0.6, 0.0112); const k = at(rod(0.0062, 0.0055, 0.005, std('#2f7fb4', { roughness: 0.45 }), 20), x, y, z); k.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(Math.sin(s * 0.66), 0, Math.cos(s * 0.66))); g.add(k);
  }
  return g;
}

/* ---------- tourniquet ---------- */
/** Windlass tourniquet, folded and lying flat on y = 0, the band along x. */
export function tourniquetStrap() {
  const g = new THREE.Group(), w = 0.038, t = 0.0022, web = canvasTex(64, 64, (c) => { c.fillStyle = '#33383d'; c.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 4) for (let x = 0; x < 64; x += 8) { c.fillStyle = (x / 8 + y / 4) % 2 ? '#454b51' : '#24282c'; c.fillRect(x, y, 7, 3); } }); web.wrapS = web.wrapT = THREE.RepeatWrapping; web.repeat.set(110, 110);
  const cloth = std('#ffffff', { map: web, roughness: 0.88 }), blk = std('#2b3034', { roughness: 0.36 }), white = std('#f4f5f2', { roughness: 0.7 });
  // two legs of one band, folded over at C; each leg stops at the crease
  const C = [0.108, 0.004], d1 = [-1, 0], a2 = PI + 0.56, d2 = [Math.cos(a2), Math.sin(a2)], e = [d2[0] - d1[0], d2[1] - d1[1]], leg = (d, len, y, tip = 0) => { const n = [-d[1], d[0]], q = new THREE.Shape(), end = (s) => { const den = d[0] * e[1] - d[1] * e[0], k = -(n[0] * s * e[1] - n[1] * s * e[0]) / den; return [C[0] + n[0] * s + d[0] * k, C[1] + n[1] * s + d[1] * k]; }, far = (s, l) => [C[0] + n[0] * s + d[0] * l, C[1] + n[1] * s + d[1] * l]; const p = tip ? [end(-w / 2), far(-w / 2, len - 0.012), far(-w / 5, len), far(w / 5, len), far(w / 2, len - 0.012), end(w / 2)] : [end(-w / 2), far(-w / 2, len), far(w / 2, len), end(w / 2)]; p.forEach((v, i) => (i ? q.lineTo(...v) : q.moveTo(...v))); return mesh(new THREE.ExtrudeGeometry(q, { depth: t, bevelEnabled: true, bevelSize: 0.0004, bevelThickness: 0.0004, bevelSegments: 1 }).rotateX(-PI / 2), tip === 2 ? std('#c8372b', { roughness: 0.8 }) : cloth, 0, y, 0); };
  g.add(leg(d2, 0.205, 0.0005, 1), leg(d1, 0.225, 0.0034)); // tail underneath, then the band
  const top = 0.0062; // a second layer of the band, looped round at the far end
  g.add(mesh(box(0.205, 0.0024, w, 0.001), cloth, -0.012, top + 0.0012, -0.004), at(rod(0.0036, 0.0036, w, cloth, 14), -0.1155, 0.0052, -0.004, PI / 2));
  // buckle
  for (const x of [0.07, 0.086, 0.1]) g.add(mesh(box(0.0055, 0.0075, 0.053, 0.002), blk, x, 0.0085, -0.004)); for (const z of [-0.0285, 0.0205]) g.add(mesh(box(0.0355, 0.0085, 0.0055, 0.002), blk, 0.085, 0.0082, z));
  // base plate, windlass rod through its slots, and the clip that locks it
  g.add(mesh(box(0.128, 0.0034, 0.0345, 0.0014), blk, -0.026, top + 0.0042, -0.004));
  const y = top + 0.0125, R = 0.0052, P = [[0, -0.07]]; for (let i = 0; i <= 28; i++) { const s = -0.07 + i * 0.005; P.push([R * (Math.abs(s) > 0.022 ? 1 + 0.09 * (i % 2) : 0.92) * (i === 0 || i === 28 ? 0.75 : 1), s]); } P.push([0, 0.07]); g.add(at(turn(P, 18, std('#646c73', { roughness: 0.32 })), -0.03, y, -0.004, 0, 0, PI / 2));
  g.add(mesh(box(0.013, 0.013, 0.021, 0.004), cloth, -0.03, top + 0.0105, -0.004)); // inner band looped over the rod
  for (const s of [-1, 1]) g.add(tube([[0, 0, 0.0155 * s], [0, 0.011, 0.0165 * s], [0, 0.0185, 0.0115 * s], [0, 0.0205, 0.0045 * s]].map(([a, b, c]) => [a + 0.018, b + top + 0.005, c - 0.004]), 0.0036, blk, 14, 8)); g.add(mesh(box(0.02, 0.007, 0.036, 0.0025), blk, 0.018, top + 0.0068, -0.004));
  // time tag, open beside the clip
  const tag = canvasTex(256, 384, (c, W, H) => { c.fillStyle = '#f7f7f3'; c.fillRect(0, 0, W, H); type(c, 'TIME', W / 2, 140, 90, '#17191b', 'center'); c.fillRect(34, 268, W - 68, 7); type(c, ':', W / 2, 256, 80, '#17191b', 'center'); }); g.add(mesh(new THREE.BoxGeometry(0.036, 0.0012, 0.052).translate(0, 0, 0.025), [white, white, std('#ffffff', { map: tag, roughness: 0.7 }), white, white, white], 0.018, 0.0105, 0.013)); g.children.at(-1).rotation.x = 0.17;
  return g;
}
