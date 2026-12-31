// Stiff things that go round the trunk or the head: a KED and the straps over it, or a strap on a board or a chair.
// They are fitted to the pose someone is in, and pulled straight across hollows as real webbing is, instead of following every curve like cloth.
import * as THREE from 'three';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hull = (P) => { const s = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const o = []; for (const p of L) { while (o.length > 1) { const [a, b] = o.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <= 0) o.pop(); else break; } o.push(p); } o.pop(); return o; }; return [...half(s), ...half([...s].reverse())]; };

/** The trunk or the head as it is posed now, clothes or hair included, in a frame of its own: y up along the body, z to the front. extra: meshes that count as part of it. */
export function posed(h, { part = 'trunk', extra = [] } = {}) {
  h.group.updateMatrixWorld(true); const head = part === 'head', low = h.chartWorld(head ? [0, 1.437, 0.05] : [0, 0.95, 0]), y = h.chartWorld(head ? [0, 1.68, 0.03] : [0, 1.33, -0.02]).sub(low).normalize();
  const f = h.chartWorld(head ? [0, 1.57, 0.147] : [0, 1.15, 0.15]).sub(h.chartWorld(head ? [0, 1.57, -0.07] : [0, 1.15, -0.05])), z = f.addScaledVector(y, -f.dot(y)).normalize(), F = new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(low), I = F.clone().invert(), pts = [], q = V();
  for (const m of [h.skin, ...(head ? h.hair.slice(0, 1) : h.cloth.filter((c) => c.visible))]) {
    const A = m.geometry.attributes, R = A.aRest; if (!R) continue; for (let i = 0; i < R.count; i++) { const X = Math.abs(R.getX(i)), Y = R.getY(i); if (head ? Y < 1.5 || Y > 1.7 || X > 0.12 : Y < 0.86 || Y > 1.36 || X > (Y > 1.2 ? 0.168 : Y > 1.1 ? 0.19 : 0.215)) continue;
      if (!head) { let arm = 0; for (let k = 0; k < 4; k++) if (/arm|hand|clavicle/.test(h.names[A.skinIndex.getComponent(i, k)])) arm += A.skinWeight.getComponent(i, k); if (arm >= 0.25) continue; }
      h.skinned(m, i, q).applyMatrix4(I); pts.push({ skin: m === h.skin, i, y: Y, p: [q.x, q.y, q.z] }); }
  }
  for (const e of extra) e.traverse((m) => { if (!m.isMesh) return; const P = m.geometry.attributes.position; if (!P) return; for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).applyMatrix4(I); pts.push({ skin: false, i: 0, y: 0, tall: true, p: [q.x, q.y, q.z] }); } });
  return { F, pts };
}
/** How far out a tight cover lies, row by row and angle by angle. */
function field(pts, from, to, rows, a0, a1, n, stiff = 3) {
  const rad = [], mid = [], tall = pts.filter((q) => q.tall); // something as tall as the head, like a KED's flaps, has points only at its ends
  for (let r = 0; r < rows; r++) {
    const y = from + ((to - from) * r) / (rows - 1), near = pts.filter((q) => !q.tall && Math.abs(q.y - y) < 0.024), H = hull([...near, ...tall].map((q) => [q.p[0], q.p[2]])), c = H.reduce((s, p) => [s[0] + p[0] / H.length, s[1] + p[1] / H.length], [0, 0]); mid.push([c[0], near.reduce((s, q) => s + q.p[1] / near.length, 0), c[1]]);
    rad.push(Array.from({ length: n + 1 }, (_, k) => { const a = a0 + ((a1 - a0) * k) / n, dx = Math.sin(a), dz = Math.cos(a); let R = 0; for (let e = 0; e < H.length; e++) { const p = H[e], q = H[(e + 1) % H.length], ex = q[0] - p[0], ez = q[1] - p[1], D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) continue; const X = p[0] - c[0], Z = p[1] - c[1], t = (X * ez - Z * ex) / D, u = (X * dz - Z * dx) / D; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) R = Math.max(R, t); } return R; }));
  }
  for (let s = 0; s < stiff; s++) { const was = rad.map((x) => [...x]); for (let r = 0; r < rows; r++) for (let k = 0; k <= n; k++) rad[r][k] = Math.max(was[r][k], (was[Math.min(rows - 1, r + 1)][k] + was[Math.max(0, r - 1)][k] + was[r][Math.max(0, k - 1)] + was[r][Math.min(n, k + 1)]) / 4); }
  return { rad, mid };
}
/** A band from one height on the chart to another. off: how far it stands off; gap: how much of the front stays open, in radians to each side; slats: how many stiff ribs; only: [from, to], just that stretch, 0 being the front; thick: how thick its edge is.
 *  as: what posed() gave, to fit several to the same body. span: [from, to] of something stiff that it belongs to or lies over, so that it follows that instead of the body. */
export function girdle(h, { from, to, off = 0.012, gap = 0, slats = 0, only = null, thick = 0.006, as = posed(h), span = null } = {}) {
  const { F, pts } = as, rows = Math.max(2, Math.ceil((to - from) / 0.022) + 1), a0 = only ? only[0] : gap, a1 = only ? only[1] : 2 * PI - gap, n = only ? 6 : slats ? slats * 6 : 96; let rad = [], mid = [];
  if (span) { // one field for everything on it
    const all = (as.all ??= field(pts, span[0], span[1], 14, 0, 2 * PI, 96, 24)), mix = (u, v, f) => u * (1 - f) + v * f;
    for (let r = 0; r < rows; r++) { const t = Math.max(0, Math.min(1, (from + ((to - from) * r) / (rows - 1) - span[0]) / (span[1] - span[0]))) * 13, i = Math.min(12, Math.floor(t)), f = t - i; mid.push([0, 1, 2].map((k) => mix(all.mid[i][k], all.mid[i + 1][k], f))); rad.push(Array.from({ length: n + 1 }, (_, k) => { const g = (((a0 + ((a1 - a0) * k) / n) / (2 * PI) + 1) % 1) * 96, e = Math.floor(g), at = (row) => mix(all.rad[row][e], all.rad[row][(e + 1) % 96], g - e); return mix(at(i), at(i + 1), f); })); }
  } else ({ rad, mid } = field(pts, from, to, rows, a0, a1, n));
  const A = h.skin.geometry.attributes, bare = pts.filter((q, i) => q.skin && i % 2 === 0), y0 = mid[0][1], y1 = mid[rows - 1][1], cols = n + 1, grid = []; // level edges
  for (let r = 0; r < rows; r++) for (let k = 0; k <= n; k++) {
    const a = a0 + ((a1 - a0) * k) / n, rib = slats ? (k % 6 === 0 ? -0.0035 : k % 6 === 1 || k % 6 === 5 ? 0.0005 : 0.002) : 0, R = rad[r][k] + off + rib, p = [mid[r][0] + Math.sin(a) * R, y0 + ((y1 - y0) * r) / (rows - 1), mid[r][2] + Math.cos(a) * R]; let v = 0, d = 9;
    for (const q of bare) { const e = (q.p[0] - p[0]) ** 2 + (q.p[1] - p[1]) ** 2 + (q.p[2] - p[2]) ** 2; if (e < d) { d = e; v = q.i; } } grid.push({ p, a, v });
  }
  // The bones that carry each point, blended over its neighbours so that nothing steps, and the way back through them to the standing pose
  const T = new THREE.Matrix4(), carried = grid.map((_, g) => {
    const r = Math.floor(g / cols), k = g % cols, w = new Map(), rest = [0, 0, 0]; let N = 0;
    for (let i = -2; i <= 2; i++) for (let j = -4; j <= 4; j++) { const { v } = grid[Math.max(0, Math.min(rows - 1, r + i)) * cols + Math.max(0, Math.min(n, k + j))], f = (3 - Math.abs(i)) * (5 - Math.abs(j)); N += f; for (let b = 0; b < 4; b++) { const id = A.skinIndex.getComponent(v, b); w.set(id, (w.get(id) ?? 0) + f * A.skinWeight.getComponent(v, b)); } rest[0] += f * A.aRest.getX(v); rest[1] += f * A.aRest.getY(v); rest[2] += f * A.aRest.getZ(v); }
    const top = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4); while (top.length < 4) top.push([0, 0]); const S = top.reduce((s, x) => s + x[1], 0), W = top.map((x) => Math.round((x[1] / S) * 255)); W[0] += 255 - W.reduce((x, y) => x + y, 0);
    const M = new THREE.Matrix4(), e = M.elements.fill(0); top.forEach(([b], q) => { if (!W[q]) return; const J = h.J[b]; T.makeTranslation(-J.x, -J.y, -J.z).premultiply(h.bones[b].matrixWorld); for (let x = 0; x < 16; x++) e[x] += (T.elements[x] * W[q]) / 255; });
    return { b: top.map((x) => x[0]), W, rest: rest.map((x) => x / N), back: M.invert().multiply(F) };
  });
  const o = { pos: [], uv: [], rest: [], si: [], sw: [], idx: [] }, P = V(); for (const deep of [0, thick]) grid.forEach(({ p, a }, g) => { const c = carried[g]; P.set(p[0] - Math.sin(a) * deep, p[1], p[2] - Math.cos(a) * deep).applyMatrix4(c.back); o.pos.push(P.x, P.y, P.z); o.rest.push(...c.rest); o.uv.push(0, 0); o.si.push(...c.b); o.sw.push(...c.W); });
  const B = rows * cols, quad = (a, b, c, d) => o.idx.push(a, b, c, b, d, c); for (let r = 0; r + 1 < rows; r++) for (let k = 0; k < n; k++) { const i = r * cols + k; quad(i, i + 1, i + cols, i + cols + 1); quad(B + i + 1, B + i, B + i + cols + 1, B + i + cols); }
  for (let k = 0; k < n; k++) { const t = (rows - 1) * cols + k; quad(B + k, B + k + 1, k, k + 1); quad(t, t + 1, B + t, B + t + 1); } if (only || gap) for (let r = 0; r + 1 < rows; r++) { const i = r * cols, j = i + n; quad(B + i, i, B + i + cols, i + cols); quad(j, B + j, j + cols, B + j + cols); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setIndex(o.idx); g.computeVertexNormals();
  return { pos: new Float32Array(o.pos), nor: new Float32Array(g.attributes.normal.array), uv: new Float32Array(o.uv), rest: new Float32Array(o.rest), si: new Uint8Array(o.si), sw: new Uint8Array(o.sw), idx: new Uint32Array(o.idx) };
}
