// The first aid post: a walk-in tent at events, and a smaller station everywhere else. Each is built with a Build (kit.js), faces +z, and says where the equipment goes.
// b.posts gets { m, yaw, slots, stand, start } for each: m and yaw place this frame in the place. slots: { bag, oxygen, aed, board, ked, chair }, each { x, y, z, yaw, tilt?, roll? } in this frame, turned in the order YXZ.
import * as THREE from 'three';

const PI = Math.PI, GREEN = '#17633a', WHITE = '#eceae2', STEEL = '#c3c9cc', V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- drawings ---------- */
const cross = (c, x, y, s, fill = '#fff') => { c.fillStyle = fill; const t = s * 0.3; c.fillRect(x - t / 2, y - s / 2, t, s); c.fillRect(x - s / 2, y - t / 2, s, t); };
const banner = (c, w, h) => { c.fillStyle = GREEN; c.fillRect(0, 0, w, h); cross(c, h * 0.62, h / 2, h * 0.66); cross(c, w - h * 0.62, h / 2, h * 0.66); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.6}px Archivo, Arial, sans-serif`; c.fillText('FIRST AID', w / 2, h * 0.53); };
const badge = (c, w, h) => { c.fillStyle = GREEN; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = w * 0.02; c.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9); cross(c, w / 2, h / 2, w * 0.62); };
const notice = (c, w, h) => { c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, w, h); c.fillStyle = GREEN; c.fillRect(0, 0, w, h * 0.17); cross(c, w * 0.12, h * 0.085, h * 0.11); c.fillStyle = '#fff'; c.font = `700 ${h * 0.075}px Archivo, Arial, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('NEED HELP?', w * 0.24, h * 0.09); c.fillStyle = '#26302b'; c.font = `600 ${h * 0.058}px Archivo, Arial, sans-serif`; ['Come in and sit down.', 'Nobody here?', 'Someone is on the way.', 'Emergency: call 911'].forEach((t, i) => c.fillText(t, w * 0.08, h * (0.29 + i * 0.12))); c.fillStyle = '#9aa39d'; for (let i = 0; i < 4; i++) c.fillRect(w * 0.08, h * (0.77 + i * 0.05), w * (0.8 - (i % 2) * 0.2), h * 0.012); };
const form = (c, w, h) => { c.fillStyle = '#fffef8'; c.fillRect(0, 0, w, h); c.fillStyle = '#22302a'; c.font = `700 ${h * 0.06}px Arial`; c.fillText('PATIENT REPORT', w * 0.1, h * 0.1); c.strokeStyle = '#8b968f'; c.lineWidth = 2; for (let i = 0; i < 11; i++) { const y = h * (0.18 + i * 0.07); c.beginPath(); c.moveTo(w * 0.1, y); c.lineTo(w * 0.9, y); c.stroke(); } c.strokeStyle = '#2b4f9e'; for (let i = 0; i < 5; i++) { c.beginPath(); for (let x = 0; x < 20; x++) c.lineTo(w * (0.14 + x * 0.014 * (1 + (i % 3) * 0.4)), h * (0.172 + i * 0.07) - Math.abs(Math.sin(x * 2.1 + i)) * h * 0.02); c.stroke(); } };
const label = (t, bg) => (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.min(h * 0.55, (w * 1.45) / t.length)}px Archivo, Arial, sans-serif`; c.fillText(t, w / 2, h * 0.53); };

/* ---------- cloth ---------- */
/** A sheet of cloth from a function: at(u, v) with both 0 to 1 gives a point. */
function sheet(nu, nv, at) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = at(i / nu, j / nv); p.setXYZ(j * (nu + 1) + i, q[0], q[1], q[2]); } g.computeVertexNormals(); return g;
}
const ripple = (x, k = 0) => 0.5 * Math.sin(x * 7.3 + k) + 0.3 * Math.sin(x * 15.1 + k * 2.3) + 0.2 * Math.sin(x * 29 + k * 1.7);
/** A hanging wall, w wide and h high, rippling more towards the bottom, with seams and a hem. */
function wall(b, w, h, color, o = {}) {
  const n = b.low ? 8 : 40, k = o.k ?? 0, off = (u, v) => 0.022 * ripple(u * w, k) * (0.15 + v) + 0.02 * Math.sin(v * PI) * Math.sin(u * PI); b.put(sheet(n, b.low ? 2 : 8, (u, v) => [(u - 0.5) * w, h * (1 - v), off(u, v)]), color, 0, 0, 0, { mat: 'cloth' });
  if (b.low) return; const dark = new THREE.Color(color).multiplyScalar(0.8); for (const s of o.seams ?? [0.33, 0.67]) for (const f of [-1, 1]) b.put(sheet(1, 8, (u, v) => [(s - 0.5) * w + (u - 0.5) * 0.026, h * (1 - v), off(s, v) + f * 0.003]), dark, 0, 0, 0, { mat: 'cloth', noShadow: true });
  for (const f of [-1, 1]) b.put(sheet(n, 1, (u, v) => [(u - 0.5) * w, 0.05 * (1 - v) + 0.004, off(u, 1) + f * 0.003]), dark, 0, 0, 0, { mat: 'cloth', noShadow: true });
}
/** A door flap gathered and tied back to its pole. */
function tied(b, h, color, k = 0) {
  const at = (v) => { const t = (1 - v) * h, d = Math.abs(t - 1.15); return 0.05 + 0.25 * Math.min(1, Math.max(0, (d - 0.04) / 0.75)) ** 1.5 * (t > 1.15 ? 1 : 0.6); }, n = b.low ? 10 : 56; b.put(sheet(n, b.low ? 5 : 18, (u, v) => { const w = at(v), a = u * PI * 9 + k; return [(u - 0.1) * w, (1 - v) * h, 0.3 * w * 0.5 * Math.sin(a) * (0.7 + 0.3 * Math.sin(u * 5 + k))]; }), color, 0, 0, 0, { mat: 'cloth' });
  b.cyl(0.045, 0.045, GREEN, 0.018, 1.128, 0, { mat: 'cloth', n: 12, open: true });
}
/** A roof over w by d: high in the middle, a little slack between its frame, with a valance all round. */
function canopy(b, w, d, eave, rise, color) {
  const W = w / 2 + 0.05, D = d / 2 + 0.05, n = b.low ? 8 : 32, y = (x, z) => { const t = 1 - Math.max(Math.abs(x) / W, Math.abs(z) / D), e = Math.min(1, Math.abs(Math.abs(x) / W - Math.abs(z) / D) * 2.5); return eave + 0.02 + rise * (t - 0.10 * Math.sin(PI * t) * e); };
  b.put(sheet(n, n, (u, v) => { const x = (u - 0.5) * 2 * W, z = (v - 0.5) * 2 * D; return [x, y(x, z), z]; }), color, 0, 0, 0, { mat: 'cloth' });
  if (!b.low) { const q = new THREE.Mesh(sheet(n, n, (u, v) => { const x = (u - 0.5) * 1.99 * W, z = (v - 0.5) * 1.99 * D; return [x, y(x, z) - 0.006, z]; }), new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.BackSide, emissive: color, emissiveIntensity: b.day ?? 0.3 })); q.receiveShadow = false; b.add(q); } // daylight comes through the cloth
  const hem = (L, k, turn, side) => b.at(Math.sin(turn) * side, Math.cos(turn) * side, turn, () => { b.put(sheet(b.low ? 8 : 44, b.low ? 1 : 3, (u, v) => [(u - 0.5) * L, eave + 0.03 - v * (0.27 + 0.02 * Math.cos(u * L * 14)), 0.008 + 0.014 * v * ripple(u * L * 1.4, k)]), color, 0, 0, 0, { mat: 'cloth' }); });
  hem(2 * W, 0, 0, D); hem(2 * W, 2, PI, D); hem(2 * D, 4, PI / 2, W); hem(2 * D, 6, -PI / 2, W);
  if (!b.low) for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.put(sheet(1, 14, (u, v) => { const t = v * 0.985, x = sx * W * t, z = sz * D * t, q = (u - 0.5) * 0.05; return [x + sz * q, y(x, z) + 0.008, z - sx * q]; }), new THREE.Color(color).multiplyScalar(0.84), 0, 0, 0, { mat: 'cloth', noShadow: true }); // taped seams down the hips
}
/** A tall flag on a bent pole. */
export function flag(b) {
  b.cyl(0.2, 0.05, '#2a2e30', 0, 0, 0, { n: 24 }); b.cyl(0.018, 0.12, '#8a9094', 0, 0.05, 0, { mat: 'metal' }); const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push(V(0.3 * Math.max(0, t - 0.72) ** 2 * 12, 0.1 + 2.55 * t - 0.5 * Math.max(0, t - 0.8) ** 2 * 6, 0)); } b.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), b.low ? 10 : 24, 0.011, 7), '#d5dadc', 0, 0, 0, { mat: 'metal' });
  const top = 2.5, bend = (y) => 0.3 * Math.max(0, (y - 0.1) / 2.55 - 0.72) ** 2 * 12, w = (v) => 0.5 * Math.min(1, 0.35 + v * 1.9), tex = (c, W, H) => { c.fillStyle = GREEN; c.fillRect(0, 0, W, H); cross(c, W / 2, H * 0.2, W * 0.56); c.save(); c.translate(W / 2, H * 0.62); c.rotate(-PI / 2); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${W * 0.46}px Archivo, Arial, sans-serif`; c.fillText('FIRST AID', 0, W * 0.02); c.restore(); };
  for (const f of [1, -1]) { b.picture('post:flag', 0.5, 2.05, tex, 0, 0, 0, { rough: 0.9 }); const q = b.extras.children.at(-1), g = sheet(b.low ? 4 : 10, b.low ? 6 : 24, (u, v) => { const y = top - v * 2.05, W = w(v), s = f > 0 ? u : 1 - u; return [bend(y) + 0.012 + s * W, y - s * 0.12 * (1 - v), f * 0.003 + 0.05 * s * Math.sin(y * 3.1 + s * 2)]; }); q.geometry.dispose(); q.geometry = g; q.castShadow = f > 0; }
  b.solid(0.34, 0.34);
}

/* ---------- furniture ---------- */
function foldingChair(b, color = '#2e3438') {
  for (const x of [-0.205, 0.205]) { b.bar([x, 0.01, 0.22], [x, 0.84, -0.2], 0.0115, STEEL); b.bar([x * 0.94, 0.01, -0.22], [x * 0.94, 0.45, 0.17], 0.0115, STEEL); for (const z of [0.22, -0.22]) b.cyl(0.015, 0.02, '#1c1f21', z > 0 ? x : x * 0.94, 0, z, { n: 8 }); }
  b.bar([-0.205, 0.14, 0.154], [0.205, 0.14, 0.154], 0.009, STEEL); b.bar([-0.19, 0.12, -0.12], [0.19, 0.12, -0.12], 0.009, STEEL); b.round(0.4, 0.028, 0.37, 0.013, color, 0, 0.435, 0.0, { n: 2, mat: 'gloss' }); b.round(0.4, 0.19, 0.022, 0.01, color, 0, 0.645, -0.155, { rx: -0.47, mat: 'gloss' }); b.soft(0.3);
}
function cot(b) {
  const L = 1.9, W = 0.7, y = 0.42; for (const x of [-W / 2, W / 2]) b.bar([x, y, -L / 2], [x, y, L / 2], 0.016, STEEL); for (const z of [-L / 2, L / 2]) b.bar([-W / 2, y, z], [W / 2, y, z], 0.016, STEEL);
  for (const z of [-0.72, 0, 0.72]) { b.bar([-W / 2 + 0.03, 0.01, z], [W / 2 - 0.03, y, z], 0.013, STEEL); b.bar([W / 2 - 0.03, 0.01, z + 0.03], [-W / 2 + 0.03, y, z + 0.03], 0.013, STEEL); for (const x of [-1, 1]) b.cyl(0.018, 0.02, '#1c1f21', x * (W / 2 - 0.03), 0, z + (x > 0 ? 0.03 : 0), { n: 8 }); }
  b.round(W - 0.02, 0.08, L - 0.02, 0.03, '#3f5f74', 0, y + 0.005, 0, { mat: 'gloss', n: 3 }); const top = y + 0.088, n = b.low ? 6 : 26; // a paper-white sheet tucked over it, pillow and folded blanket
  b.put(sheet(n, b.low ? 6 : 34, (u, v) => { const x = (u - 0.5) * (W + 0.24), over = Math.max(0, Math.abs(x) - W / 2 + 0.005), z = (v - 0.5) * (L - 0.06), s = Math.sign(x); return [s * Math.min(Math.abs(x), W / 2 - 0.005 + Math.min(over, 0.018)), top - over * 1.25 + (over ? 0 : 0.006 + 0.004 * ripple(z * 2, x * 9)), z + 0.006 * ripple(x * 3, z)]; }), '#f3f3ee', 0, 0, 0, { mat: 'cloth' });
  { const g = new THREE.SphereGeometry(1, b.low ? 10 : 28, b.low ? 6 : 16), p = g.attributes.position, sq = (t, e) => Math.sign(t) * Math.abs(t) ** e; for (let i = 0; i < p.count; i++) { const x = sq(p.getX(i), 0.55), q = sq(p.getZ(i), 0.55); p.setXYZ(i, x * 0.26, p.getY(i) * 0.062 * (1 - 0.35 * Math.hypot(x, q) ** 2) + 0.004 * ripple(x * 2, q * 6), q * 0.17); } g.computeVertexNormals(); b.put(g, '#fbfaf6', 0, top + 0.045, -L / 2 + 0.22, { mat: 'cloth' }); }
  for (let i = 0; i < 4; i++) b.round(0.46 - i * 0.004, 0.024, 0.28 - i * 0.004, 0.011, i % 2 ? '#8d3a34' : '#983f38', 0.004 * (i % 3), top + i * 0.0235, L / 2 - 0.22, { mat: 'cloth', n: 2 }); b.solid(W, L);
}
function table(b, w, d, o = {}) {
  const y = 0.735; b.round(w, 0.04, d, 0.014, '#dcdad2', 0, y - 0.04, 0, { mat: 'gloss', solid: true, n: 2 }); for (const x of [-1, 1]) { for (const z of [-1, 1]) b.bar([x * (w / 2 - 0.1), 0, z * (d / 2 - 0.05)], [x * (w / 2 - 0.16), y - 0.04, z * (d / 2 - 0.08)], 0.013, '#8d9498'); b.bar([x * (w / 2 - 0.11), 0.16, -d / 2 + 0.06], [x * (w / 2 - 0.11), 0.16, d / 2 - 0.06], 0.009, '#8d9498'); }
  if (o.cloth) { const W = w / 2 + 0.006, D = d / 2 + 0.006, n = b.low ? 10 : 60; b.round(w + 0.014, 0.008, d + 0.014, 0.004, o.cloth, 0, y - 0.002, 0, { mat: 'cloth', n: 1 }); const side = (L, D, t, k) => b.at(Math.sin(t) * D, Math.cos(t) * D, t, () => b.put(sheet(n, b.low ? 2 : 6, (u, v) => [(u - 0.5) * 2 * L * (1 + 0.02 * v), y + 0.004 - v * (y - 0.03), v * (0.02 + 0.022 * ripple(u * L * 5, k))]), o.cloth, 0, 0, 0, { mat: 'cloth' })); side(W, D, 0, 1); side(D, W, PI / 2, 2); side(D, W, -PI / 2, 3); }
  return y + (o.cloth ? 0.006 : 0);
}
const clipboard = (b, x, y, z, ry) => b.at(x, z, ry, () => { b.round(0.23, 0.006, 0.32, 0.002, '#7a5534', 0, y, 0); b.picture('post:form', 0.2, 0.27, form, 0, y + 0.0075, 0.012, { flat: true, px: 1400 }); b.round(0.1, 0.016, 0.03, 0.005, '#c9ced1', 0, y + 0.006, -0.14, { mat: 'metal' }); b.bar([0.07, y + 0.013, -0.02], [0.09, y + 0.013, 0.11], 0.004, '#1f3f8f', { mat: 'gloss', n: 8 }); });
const pump = (b, x, y, z) => b.at(x, z, 0.4, () => { b.cyl(0.032, 0.13, '#dff0ef', 0, y, 0, { mat: 'gloss', top: 0.03, n: 18 }); b.cyl(0.031, 0.055, '#2c7fb0', 0, y + 0.035, 0, { mat: 'gloss', top: 0.0315, n: 18 }); b.cyl(0.014, 0.03, '#f4f4f0', 0, y + 0.13, 0, { mat: 'gloss', n: 10 }); b.cyl(0.004, 0.03, '#f4f4f0', 0, y + 0.16, 0, { mat: 'gloss', n: 8 }); b.round(0.02, 0.01, 0.055, 0.004, '#f4f4f0', 0, y + 0.187, 0.015, { mat: 'gloss', n: 1 }); });
const gloves = (b, x, y, z, ry = 0) => b.at(x, z, ry, () => { b.round(0.23, 0.075, 0.12, 0.004, '#3d72b4', 0, y, 0, { n: 1 }); b.picture('post:gloves', 0.2, 0.055, label('GLOVES  M', '#3d72b4'), 0, y + 0.0375, 0.0607, { px: 900 }); b.round(0.11, 0.006, 0.05, 0.003, '#f1f3f4', 0, y + 0.073, 0, { n: 1 }); if (!b.low) b.ball(0.026, '#8fb3dd', 0, y + 0.085, 0, { n: 9, sy: 0.7, sz: 0.6 }); });
const tub = (b, w, h, d, color, text, x, y, z) => b.at(x, z, 0, () => { b.round(w, h, d, 0.014, color, 0, y, 0, { mat: 'gloss', n: 2 }); b.round(w + 0.014, 0.022, d + 0.014, 0.008, '#eef0ee', 0, y + h - 0.004, 0, { mat: 'gloss', n: 1 }); b.picture('post:' + text, w * 0.72, Math.min(0.06, h * 0.42), label(text, '#22312b'), 0, y + h * 0.5, d / 2 + 0.0012, { px: 900 }); });
const sharps = (b, x, y, z) => b.at(x, z, 0.2, () => { b.cyl(0.075, 0.18, '#e8c21a', 0, y, 0, { mat: 'gloss', top: 0.085, n: 22 }); b.cyl(0.088, 0.03, '#c23a2a', 0, y + 0.18, 0, { mat: 'gloss', n: 22 }); b.round(0.07, 0.012, 0.022, 0.004, '#8f2418', 0, y + 0.21, 0, { mat: 'gloss', n: 1 }); b.picture('post:sharps', 0.085, 0.045, label('SHARPS', '#8f2418'), 0, y + 0.1, 0.0825, { px: 1200 }); });
function bin(b) { b.cyl(0.15, 0.5, '#eceeec', 0, 0.03, 0, { mat: 'gloss', top: 0.165, n: 26 }); b.cyl(0.155, 0.03, '#23282a', 0, 0, 0, { n: 26 }); b.cyl(0.17, 0.02, '#c9cfd1', 0, 0.53, 0, { mat: 'metal', n: 26 }); b.put(new THREE.SphereGeometry(0.168, b.low ? 12 : 26, 8, 0, PI * 2, 0, PI / 2).scale(1, 0.3, 1), '#e4e6e4', 0, 0.55, 0, { mat: 'gloss' }); b.round(0.07, 0.014, 0.1, 0.005, '#23282a', 0, 0.02, 0.17, { n: 1 }); b.put(sheet(b.low ? 8 : 30, 2, (u, v) => { const a = u * PI * 2; return [Math.cos(a) * (0.169 + v * 0.008), 0.53 - v * 0.07 - 0.012 * Math.sin(a * 7), Math.sin(a) * (0.169 + v * 0.008)]; }), '#d9a81e', 0, 0, 0, { mat: 'cloth' }); b.solid(0.3, 0.3); }
function water(b) { b.round(0.3, 0.72, 0.3, 0.02, '#f0f1ef', 0, 0, 0, { mat: 'gloss', n: 2 }); b.round(0.2, 0.2, 0.02, 0.01, '#2a3033', 0, 0.44, 0.145, { n: 1 }); for (const [x, c] of [[-0.045, '#2c7fc0'], [0.045, '#e9ebea']]) b.cyl(0.011, 0.045, c, x, 0.545, 0.17, { mat: 'gloss', n: 10 }); b.round(0.16, 0.012, 0.08, 0.004, '#8d9498', 0, 0.45, 0.18, { mat: 'metal', n: 1 }); b.cyl(0.115, 0.28, '#9cc9e6', 0, 0.78, 0, { mat: 'glass', n: 26 }); b.cyl(0.108, 0.2, '#6fb0dc', 0, 0.785, 0, { mat: 'glass', n: 26 }); b.cyl(0.05, 0.06, '#9cc9e6', 0, 0.72, 0, { mat: 'glass', n: 18, top: 0.11 }); b.cyl(0.036, 0.16, '#f4f4f0', 0.19, 0.4, 0.02, { mat: 'gloss', n: 14, top: 0.039 }); b.solid(0.34, 0.34); }
/** Steel shelves, w wide. Answers the height of each. panel: closed sides and back, for indoors. */
function shelves(b, w, { panel = false } = {}) {
  const D = 0.42, Y = [0.1, 0.6, 1.08, 1.52], c = panel ? '#e6e8e6' : '#aab1b5'; for (const x of [-1, 1]) for (const z of [-1, 1]) { b.box(0.03, 1.58, 0.03, c, x * (w / 2 - 0.015), 0, z * (D / 2 - 0.015), { mat: 'metal' }); b.box(0.045, 0.012, 0.045, '#1f2325', x * (w / 2 - 0.015), 0, z * (D / 2 - 0.015)); }
  for (const y of Y) { b.round(w, 0.016, D, 0.005, c, 0, y - 0.016, 0, { mat: panel ? 'gloss' : 'metal', n: 1 }); for (const z of [-D / 2, D / 2]) b.box(w - 0.02, 0.03, 0.008, c, 0, y - 0.03, z * 0.99, { mat: panel ? 'gloss' : 'metal' }); if (!panel && !b.low) for (let i = 1; i < 12; i++) b.box(0.003, 0.0015, D - 0.05, '#7d8589', -w / 2 + (i * w) / 12, y, 0, { noShadow: true }); }
  if (panel) { for (const x of [-1, 1]) b.box(0.012, 1.56, D - 0.02, c, x * (w / 2 + 0.002), 0.01, 0, { mat: 'gloss' }); b.box(w, 1.56, 0.012, '#d9dcd9', 0, 0.01, -D / 2 + 0.01, { mat: 'gloss' }); } else for (const s of [-1, 1]) b.bar([s * (w / 2 - 0.02), 0.2, -D / 2], [-s * (w / 2 - 0.02), 1.45, -D / 2], 0.005, '#8d9498');
  b.solid(w, D); return Y;
}
/** A frame for what is too long for a shelf: a tray at the foot, a padded rail to lean on and pegs to hang from. Board on the left, KED on the right. */
function rack(b) {
  const W = 1.3, c = '#3c4448'; for (const x of [-W / 2, W / 2]) { b.bar([x, 0.03, -0.13], [x, 1.56, -0.13], 0.018, c, { n: 12 }); b.bar([x, 0.03, -0.17], [x, 0.03, 0.22], 0.018, c, { n: 12 }); b.bar([x, 0.55, -0.13], [x, 0.03, 0.14], 0.011, c); for (const z of [-0.17, 0.22]) b.ball(0.024, '#1b1e20', x, 0.026, z, { n: 10 }); }
  for (const y of [0.5, 1.56]) b.bar([-W / 2, y, -0.13], [W / 2, y, -0.13], 0.016, c, { n: 12 }); b.bar([-W / 2 + 0.08, 1.56, -0.13], [W / 2 - 0.08, 1.56, -0.13], 0.03, '#1f2426', { mat: 'matte', n: 14 }); b.round(W, 0.022, 0.26, 0.008, c, 0, 0.035, 0.03, { mat: 'metal', n: 1 }); b.box(W, 0.045, 0.012, c, 0, 0.05, 0.16, { mat: 'metal' });
  for (const x of [0.16, 0.5]) { b.bar([x, 1.3, -0.13], [x, 1.33, -0.02], 0.008, STEEL); b.bar([x, 1.33, -0.02], [x, 1.365, -0.01], 0.008, STEEL); } b.bar([0.08, 1.3, -0.13], [0.62, 1.3, -0.13], 0.011, c);
  b.picture('post:KED', 0.24, 0.07, label('KED', GREEN), 0.33, 1.655, -0.118, { px: 900 }); b.picture('post:BOARD', 0.2, 0.038, label('BOARD', GREEN), -0.36, 0.073, 0.168, { px: 1200 }); b.box(W, 0.1, 0.012, c, 0, 1.605, -0.13, { mat: 'metal' }); for (const x of [-W / 2, W / 2]) b.bar([x, 1.5, -0.13], [x, 1.7, -0.13], 0.014, c);
  b.solid(W + 0.06, 0.44, 0, 0.02);
  const lean = 0.075; return { board: { x: -0.36, y: 0.062 + 0.93 * Math.cos(lean), z: 0.015, yaw: 0, tilt: PI / 2 - lean }, ked: { x: 0.33, y: 0.87, z: -0.055, yaw: 0, tilt: PI / 2 - 0.05 } };
}
/** Loops on a plate by the wall that hold the folded stair chair. */
function chairStop(b) { b.round(0.56, 0.02, 0.3, 0.006, '#3c4448', 0, 0, 0, { mat: 'metal', n: 1 }); b.box(0.56, 0.05, 0.012, '#3c4448', 0, 0.01, 0.15, { mat: 'metal' }); b.solid(0.56, 0.36); }

/* ---------- whole posts ---------- */
const shift = (q, x, z) => ({ ...q, x: q.x + x, z: q.z + z });
const note = (b, slots, stand, start) => (b.posts ??= []).push({ m: b.m.clone(), yaw: b.yaw, slots, stand, start });
/** A tent 4 m wide and 3 m deep with its front open to +z. Cot on the left, equipment along the back, desk by the door. */
export function firstAidTent(b) {
  const w = 4, d = 3, h = 2.08, slots = {}; canopy(b, w, d, h, 0.82, WHITE);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const X = x * w / 2, Z = z * d / 2; b.box(0.045, h, 0.045, STEEL, X, 0, Z, { mat: 'metal' }); b.box(0.052, 0.9, 0.052, '#aab1b5', X, 0, Z, { mat: 'metal' }); b.box(0.13, 0.008, 0.13, '#8d9498', X, 0, Z, { mat: 'metal' }); b.solid(0.14, 0.14, X, Z); if (z > 0) { b.round(0.3, 0.1, 0.2, 0.045, '#26302d', X + x * 0.14, 0.008, Z + 0.06, { mat: 'cloth', n: 3 }); b.round(0.27, 0.09, 0.19, 0.042, '#2c3733', X + x * 0.13, 0.1, Z + 0.05, { mat: 'cloth', n: 3, ry: 0.3 }); } }
  const truss = (A, B) => { const n = 4, p = (t, y) => [A[0] + (B[0] - A[0]) * t, y, A[1] + (B[1] - A[1]) * t]; for (let i = 0; i < n; i++) { b.bar(p(i / n, h - 0.02), p((i + 1) / n, h - 0.24), 0.008, STEEL); b.bar(p(i / n, h - 0.24), p((i + 1) / n, h - 0.02), 0.008, STEEL); } }; const X = w / 2, Z = d / 2; truss([-X, -Z], [X, -Z]); truss([-X, Z], [X, Z]); truss([-X, -Z], [-X, Z]); truss([X, -Z], [X, Z]);
  b.bar([0, h - 0.1, 0], [0, h + 0.78, 0], 0.016, STEEL); for (const x of [-1, 1]) for (const z of [-1, 1]) b.bar([0, h + 0.05, 0], [x * X, h - 0.06, z * Z], 0.009, STEEL);
  b.at(0, -Z, 0, () => { wall(b, w, h, WHITE, { k: 1 }); b.solid(w, 0.06); }); for (const x of [-1, 1]) b.at(x * X, 0, PI / 2, () => { wall(b, d, h, WHITE, { k: 3 + x, seams: [0.5] }); b.solid(d, 0.06); });
  for (const x of [-1, 1]) b.at(x * (X - 0.03), Z - 0.01, x > 0 ? PI : 0, () => tied(b, h, '#dfddd4', x));
  b.round(w - 0.1, 0.008, d - 0.06, 0.003, '#5d6a63', 0, 0.001, 0, { n: 1, noShadow: true }); b.round(1.2, 0.009, 0.7, 0.004, '#2b3230', -0.35, 0.009, 1.05, { n: 1, noShadow: true }); // groundsheet and a mat by the door
  b.picture('post:banner', 2.9, 0.24, banner, 0, h - 0.11, Z + 0.088, { px: 340 }); for (const x of [-1, 1]) b.picture('post:badge', 0.62, 0.62, badge, x * (X + 0.045), 1.3, 0.35, { ry: x * PI / 2, px: 420 }); b.picture('post:badge', 0.62, 0.62, badge, 0, 1.3, -Z - 0.045, { ry: PI, px: 420 }); b.picture('post:notice', 0.42, 0.56, notice, -0.98, 1.52, -Z + 0.05, { px: 900 });
  b.at(-1.55, -0.42, 0, () => cot(b)); b.at(-1.5, 0.95, 0.5, () => foldingChair(b));
  b.at(1.14, -1.2, 0, () => { const y = shelves(b, 1.2), z = -1.2, x = 1.14; slots.oxygen = { x: x - 0.1, y: y[0], z: z + 0.04, yaw: 0 }; slots.bag = { x: x - 0.32, y: y[1], z: z + 0.04, yaw: 0 }; slots.aed = { x: x - 0.38, y: y[2], z: z + 0.04, yaw: 0 }; tub(b, 0.5, 0.24, 0.32, '#3d72b4', 'BLANKETS', 0.29, y[1], 0); tub(b, 0.3, 0.19, 0.3, '#2f8a5a', 'DRESSINGS', 0.04, y[2], 0); tub(b, 0.3, 0.19, 0.3, '#c9702a', 'SPLINTS', 0.4, y[2], 0); gloves(b, -0.38, y[3], 0.06); gloves(b, -0.38, y[3] + 0.078, 0.05, 0.06); tub(b, 0.36, 0.16, 0.3, '#8d9498', 'COLLARS', 0.02, y[3], 0); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { b.cyl(0.031, 0.17, '#bfe0ee', 0.3 + i * 0.075, y[3], -0.05 + j * 0.08, { mat: 'glass', n: 12 }); b.cyl(0.014, 0.025, '#2c7fc0', 0.3 + i * 0.075, y[3] + 0.175, -0.05 + j * 0.08, { mat: 'gloss', n: 10 }); } });
  b.at(-0.3, -1.25, 0, () => { const r = rack(b); slots.board = shift(r.board, -0.3, -1.25); slots.ked = shift(r.ked, -0.3, -1.25); });
  b.at(1.76, -0.3, -PI / 2, () => chairStop(b)); slots.chair = { x: 1.64, y: 0.022, z: -0.3, yaw: -PI / 2 };
  b.at(1.3, 1.16, 0, () => { const y = table(b, 1.1, 0.5); clipboard(b, -0.25, y, 0.03, 0.12); pump(b, 0.06, y, -0.12); gloves(b, 0.33, y, -0.14); sharps(b, 0.42, y, 0.1); b.picture('post:badge', 0.3, 0.3, badge, 0, 0.53, 0.262, { px: 420 }); }); b.at(1.25, 0.62, 0, () => foldingChair(b)); b.at(-1.02, 1.28, 0, () => bin(b)); b.at(-1.72, 1.24, 0, () => { }); b.at(2.24, 0.9, PI / 2, () => water(b));
  b.cyl(0.006, 0.2, '#22282a', 0.4, h - 0.14, 0, { n: 6 }); b.cyl(0.07, 0.03, '#2b3133', 0.4, h - 0.16, 0, { n: 20 }); b.glow(0.1, 0.045, 0.1, '#fff3dc', 0.4, h - 0.185, 0, b.night ? 2.6 : 1.1); b.at(-2.45, 1.75, 0, () => flag(b)); b.shade(4.3, 3.3);
  note(b, slots, { x: 0.25, z: -0.1 }, { x: 0.15, z: 2.45 });
}
/** Everything a post needs in 3.3 by 0.6 m, its back to -z: steel shelves indoors, a covered table outdoors. */
export const STATION = { left: -1.72, right: 1.66, back: -0.34, front: 0.34 };
export function station(b, { indoor = false } = {}) {
  const slots = {};
  if (indoor) b.at(-0.98, 0, 0, () => { const y = shelves(b, 1.2, { panel: true }), x = -0.98; slots.oxygen = { x: x - 0.1, y: y[0], z: 0.03, yaw: 0 }; slots.bag = { x: x - 0.32, y: y[1], z: 0.03, yaw: 0 }; slots.aed = { x: x - 0.38, y: y[2], z: 0.03, yaw: 0 }; tub(b, 0.5, 0.24, 0.3, '#3d72b4', 'BLANKETS', 0.29, y[1], 0); tub(b, 0.3, 0.19, 0.28, '#2f8a5a', 'DRESSINGS', 0.04, y[2], 0); tub(b, 0.3, 0.19, 0.28, '#c9702a', 'SPLINTS', 0.4, y[2], 0); b.box(1.22, 0.3, 0.03, GREEN, 0, 1.52, 0.18, { mat: 'gloss' }); b.picture('post:head', 1.2, 0.28, (c, w, h) => { banner(c, w, h); c.fillStyle = GREEN; c.fillRect(0, 0, w, h); cross(c, h * 0.62, h / 2, h * 0.6); c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = `700 ${h * 0.5}px Archivo, Arial, sans-serif`; c.fillText('FIRST AID', h * 1.15, h * 0.53); }, 0, 1.67, 0.197, { px: 620 }); clipboard(b, -0.35, y[3], -0.03, 0.1); gloves(b, 0.2, y[3], -0.08); });
  else { b.at(-0.9, 0, 0, () => { const y = table(b, 1.6, 0.6, { cloth: GREEN }), x = -0.9; slots.bag = { x: x - 0.5, y, z: 0.02, yaw: 0 }; slots.aed = { x: x - 0.1, y, z: 0.05, yaw: 0 }; slots.oxygen = { x: x + 0.38, y, z: 0.06, yaw: 0 }; gloves(b, 0.42, y, -0.2); pump(b, 0.08, y, -0.2); b.picture('post:cloth', 1.3, 0.36, (c, w, h) => { c.fillStyle = GREEN; c.fillRect(0, 0, w, h); cross(c, h * 0.5, h / 2, h * 0.7); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.5}px Archivo, Arial, sans-serif`; c.fillText('FIRST AID', h * 1.02, h * 0.54); }, 0, 0.44, 0.362, { px: 600 }); }); }
  b.at(0.4, -0.02, 0, () => { const r = rack(b); slots.board = shift(r.board, 0.4, -0.02); slots.ked = shift(r.ked, 0.4, -0.02); }); b.at(1.37, -0.04, 0, () => chairStop(b)); slots.chair = { x: 1.37, y: 0.022, z: 0.08, yaw: 0 }; b.shade(3.6, 0.95, -0.03, 0);
  note(b, slots, { x: 0, z: 0.95 }, { x: 0, z: 2.1 });
}
