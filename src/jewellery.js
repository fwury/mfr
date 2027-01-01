// A chain with a plain round pendant. It is made of the body's own surface points, so it breathes and bends with the chest.
import * as THREE from 'three';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// Places on the chart, from the back of the neck, down one side to the pendant, and up the other. x is their left.
const WAY = {
  on: [[0, 1.445, -0.045], [0.052, 1.432, -0.020], [0.066, 1.405, 0.020], [0.054, 1.360, 0.072], [0.034, 1.310, 0.105], [0.015, 1.262, 0.122], [0, 1.232, 0.128], [-0.015, 1.262, 0.122], [-0.034, 1.310, 0.105], [-0.054, 1.360, 0.072], [-0.066, 1.405, 0.020], [-0.052, 1.432, -0.020]],
  aside: [[0, 1.445, -0.045], [0.052, 1.432, -0.020], [0.066, 1.405, 0.020], [0.045, 1.380, 0.062], [0.0, 1.372, 0.078], [-0.045, 1.385, 0.062], [-0.092, 1.398, 0.040], [-0.128, 1.402, 0.012], [-0.150, 1.392, -0.018], [-0.122, 1.405, -0.022], [-0.090, 1.418, -0.026], [-0.050, 1.434, -0.026]],
};
const PENDANT = { on: 6, aside: 8 };
export function necklace(h, o, { worn }) {
  const A = h.skin.geometry.attributes, near = (p) => { const v = h.vert(p); return { p: V3(A.position.getX(v), A.position.getY(v), A.position.getZ(v)), n: V3(A.normal.getX(v), A.normal.getY(v), A.normal.getZ(v)).normalize(), v }; };
  const build = (way) => {
    const N = 150, K = 5, R = 0.00135, out = { pos: [], nor: [], uv: [], rest: [], si: [], sw: [], idx: [] };
    const chart = new THREE.CatmullRomCurve3(WAY[way].map((p) => V3(...p)), true, 'centripetal'), bones = (c) => { out.si.push(...c.b); out.sw.push(...c.w); };
    const spot = (u) => near(chart.getPoint(u).toArray()), put = (p, n, c, v) => { out.pos.push(p.x, p.y, p.z); out.nor.push(n.x, n.y, n.z); out.uv.push(0, 0); out.rest.push(c.x, c.y, c.z); bones(v); };
    // Follow the skin, then smooth: nearest points alone would make the chain zigzag.
    const spots = Array.from({ length: N }, (_, i) => spot(i / N)); let line = spots.map((q) => q.p.clone().addScaledVector(q.n, 0.0036)), ns = spots.map((q) => q.n.clone());
    for (let k = 0; k < 14; k++) { const soft = (L) => L.map((p, i) => p.clone().multiplyScalar(2).add(L[(i + 1) % N]).add(L[(i + N - 1) % N]).multiplyScalar(0.25)); line = soft(line); ns = soft(ns).map((n) => n.normalize()); }
    // How far each point must rise to clear the skin, and which bones carry it, both blended along the chain so neither jumps.
    const need = line.map((p, i) => Math.max(0, 0.0018 - p.clone().sub(spots[i].p).dot(spots[i].n))), wide = need.map((_, i) => Math.max(...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((d) => need[(i + d + N) % N]))), lift = wide.map((_, i) => { let t = 0; for (let d = -4; d <= 4; d++) t += wide[(i + d + N) % N]; return t / 9; });
    const carried = spots.map((_, i) => { const m = new Map(); for (let d = -7; d <= 7; d++) { const v = spots[(i + d + N) % N].v, w = 8 - Math.abs(d); for (let k = 0; k < 4; k++) { const b = A.skinIndex.getComponent(v, k); m.set(b, (m.get(b) ?? 0) + w * A.skinWeight.getComponent(v, k)); } } const top = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((t, x) => t + x[1], 0); while (top.length < 4) top.push([0, 0]); const w = top.map((x) => Math.round(x[1] / sum * 255)); w[0] += 255 - w.reduce((a, b) => a + b, 0); return { b: top.map((x) => x[0]), w }; });
    for (let i = 0; i < N; i++) { // links: the chain is thicker and thinner by turns
      const u = i / N, c = chart.getPoint(u), nn = ns[i], p = line[i].clone().addScaledVector(nn, lift[i]), t = line[(i + 1) % N].clone().sub(line[(i + N - 1) % N]).normalize(), s = t.clone().cross(nn).normalize(), r = R * (i % 2 ? 1.35 : 0.8);
      for (let k = 0; k < K; k++) { const a = (k / K) * Math.PI * 2, n = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(nn, Math.sin(a)); put(p.clone().addScaledVector(n, r), n, c, carried[i]); const j = (i + 1) % N, l = (k + 1) % K; out.idx.push(i * K + k, i * K + l, j * K + k, i * K + l, j * K + l, j * K + k); }
    }
    { const q = near(WAY[way][PENDANT[way]]), c = V3(...WAY[way][PENDANT[way]]), mid = q.p.clone().addScaledVector(q.n, 0.0058).add(V3(0, way === 'on' ? -0.012 : 0, 0)), g = new THREE.CylinderGeometry(0.0105, 0.0105, 0.0022, 28), turn = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), q.n), base = out.pos.length / 3;
      for (let i = 0; i < g.attributes.position.count; i++) put(V3(0, 0, 0).fromBufferAttribute(g.attributes.position, i).applyQuaternion(turn).add(mid), V3(0, 0, 0).fromBufferAttribute(g.attributes.normal, i).applyQuaternion(turn), c, carried[Math.round(PENDANT[way] / WAY[way].length * N)]); for (const i of g.index.array) out.idx.push(base + i); g.dispose(); }
    return { pos: new Float32Array(out.pos), nor: new Float32Array(out.nor), uv: new Float32Array(out.uv), rest: new Float32Array(out.rest), si: new Uint8Array(out.si), sw: new Uint8Array(out.sw), idx: new Uint16Array(out.idx) };
  };
  const mesh = { on: worn(build('on')), aside: worn(build('aside')) }; let state = 'on'; mesh.aside.visible = false; const c = WAY.on[PENDANT.on];
  return { meshes: [mesh.on, mesh.aside], get state() { return state; }, /** Is it in the way of a pad or a hand on the breastbone? */ get inTheWay() { return state === 'on'; }, at: () => h.chartWorld(state === 'aside' ? WAY.aside[PENDANT.aside] : c), move(to) { if (!/^(on|aside|off)$/.test(to) || state === 'off') return false; state = to; mesh.on.visible = to === 'on'; mesh.aside.visible = to === 'aside'; return true; } };
}
