// A way around things for walks the game does for you. No graphics, so it can be tested on its own.
const STEP = 0.3;
/** Can you walk straight from a to b? free(x, z) says whether there's room to stand. */
export function clear(a, b, free) { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / 0.12); for (let i = 1; i <= n; i++) if (!free(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false; return true; }
/** Points to walk through to get from a to b, ending as close to b as there's room. Empty if there's no way. reach: how far around to look. */
export function route(a, b, free, reach = Math.hypot(b.x - a.x, b.z - a.z) + 5) {
  const key = (i, j) => i * 4096 + j, at = (i, j) => ({ x: a.x + i * STEP, z: a.z + j * STEP }), far = (i, j) => { const p = at(i, j); return Math.hypot(p.x - b.x, p.z - b.z); };
  const N = Math.ceil(reach / STEP), seen = new Map([[key(0, 0), { i: 0, j: 0, g: 0, f: far(0, 0), from: null }]]), open = [seen.get(key(0, 0))], shut = new Set(); let best = open[0];
  while (open.length && shut.size < 6000) {
    let k = 0; for (let q = 1; q < open.length; q++) if (open[q].f < open[k].f) k = q; const c = open.splice(k, 1)[0], ck = key(c.i, c.j); if (shut.has(ck)) continue; shut.add(ck);
    const d = far(c.i, c.j); if (d < far(best.i, best.j)) best = c; if (d < STEP) { best = c; break; }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const i = c.i + di, j = c.j + dj, id = key(i, j); if (Math.abs(i) > N || Math.abs(j) > N || shut.has(id)) continue; const p = at(i, j); if (!free(p.x, p.z) || (di && dj && !(free(at(c.i, j).x, at(c.i, j).z) && free(at(i, c.j).x, at(i, c.j).z)))) continue;
      const g = c.g + STEP * Math.hypot(di, dj), old = seen.get(id); if (old && old.g <= g) continue; const n = { i, j, g, f: g + far(i, j), from: c }; seen.set(id, n); open.push(n);
    }
  }
  const way = []; for (let c = best; c.from; c = c.from) way.unshift(at(c.i, c.j)); if (!way.length) return [];
  if (clear(way.at(-1), b, free)) way.push({ x: b.x, z: b.z });
  const out = []; let from = a; for (let i = 0; i < way.length; ) { let j = way.length - 1; while (j > i && !clear(from, way[j], free)) j--; out.push(way[j]); from = way[j]; i = j + 1; } return out; // cut the corners you can
}
