// Room around the patient. No graphics, so it can be tested on its own. Solids are boxes: { x, z, hw, hd, yaw }.
const hits = (q, x, z, r) => { const dx = x - q.x, dz = z - q.z, c = Math.cos(q.yaw ?? 0), s = Math.sin(q.yaw ?? 0); return Math.abs(dx * c - dz * s) < q.hw + r && Math.abs(dx * s + dz * c) < q.hd + r; };
const BODY = [-0.95, -0.5, 0, 0.5, 0.95], SIDE = [-0.7, -0.25, 0.25, 0.7];
/** How much is in the way of someone lying at p with their head towards -z, turned by yaw. 0 is clear all round. Things in the body count far more than a lost side to kneel on. */
export function crowding(p, solids, free = () => true) {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), ok = (x, z, r, low) => { const X = p.x + x * c + z * s, Z = p.z - x * s + z * c; return free(X, Z) && !solids.some((q) => (low || !q.low) && hits(q, X, Z, r)); };
  const body = BODY.filter((z) => !ok(0, z, 0.25, true)).length, [l, r] = [-0.62, 0.62].map((x) => SIDE.filter((z) => !ok(x, z, 0.24)).length), head = !ok(0, -1.38, 0.26);
  return body * 20 + Math.max(0, Math.min(l, r)) * 6 + Math.max(l, r) * 1.5 + (head ? 4 : 0);
}
/** The closest place and direction with the most room, or null if it's fine where it is. level: whether the floor there is the same height. */
export function makeRoom(p, solids, bounds, level = () => true, lanes) {
  const near = solids.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(q.hw, q.hd) + 5.5), [x0, x1, z0, z1] = bounds ?? [-1e9, 1e9, -1e9, 1e9], inside = (x, z) => x > x0 && x < x1 && z > z0 && z < z1 && level(x, z);
  const now = crowding(p, near, inside); if (!now) return null; const stuck = near.some((q) => !q.low && hits(q, p.x, p.z, 0.15)); let best = { ...p, v: now, k: now };
  for (let R = 0; R < 3.1; R += 0.3) for (let i = 0; i < (R ? 16 : 1); i++) { const a = (i * Math.PI) / 8, x = p.x + Math.cos(a) * R, z = p.z + Math.sin(a) * R; if (!inside(x, z)) continue;
    if (R && !stuck) { let wall = false; for (let q = 0.3; q <= R && !wall; q += 0.15) wall = near.some((o) => !o.low && hits(o, p.x + Math.cos(a) * q, p.z + Math.sin(a) * q, 0.1)); if (wall) continue; } // not through a wall
    if (R && lanes?.some((L) => Math.abs(z - L.a[1]) < 2 && Math.abs(p.z - L.a[1]) >= 2)) continue;
    for (const t of [0, 0.35, -0.35, 0.8, -0.8, 1.2, -1.2, Math.PI / 2]) { const k = { x, z, yaw: p.yaw + t }, v = crowding(k, near, inside), cost = v + R * 1.1 + Math.abs(t) * 0.8; if (cost < best.k) best = { ...k, v, k: cost }; } }
  return best.v < now ? { x: best.x, z: best.z, yaw: best.yaw } : null;
}
