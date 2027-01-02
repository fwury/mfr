// Works out lighter versions of every body part and garment, for bystanders and for shadows. Run it after changing any mesh in assets/people/:
//   node tools/light-bodies.mjs        writes assets/people/light.bin and light.json
// The vertices stay the same. Each lighter version is only a shorter list of triangles: "mid" for people a few steps away, "far" for shadows and people further off.
import { readFile, writeFile } from 'node:fs/promises'; import { gunzipSync, gzipSync } from 'node:zlib'; import { join } from 'node:path'; import { MeshoptSimplifier as S } from 'meshoptimizer';
const dir = join(import.meta.dirname, '../assets/people'), man = JSON.parse(await readFile(join(dir, 'people.json'), 'utf8')), T = { f32: Float32Array, u16: Uint16Array, i16: Int16Array, u8: Uint8Array, u32: Uint32Array }; await S.ready;
const bin = async (id, d) => { let b = await readFile(join(dir, id + '.bin')); if (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b); const a = new Uint8Array(b).buffer; return Object.fromEntries(Object.entries(d).map(([k, [at, n, t]]) => [k, new T[t](a, at, n)])); };
const base = await bin('base', man.base.dir), P = base.pos, out = [], index = {}; let at = 0, was = 0, now = 0;
const LEVELS = { mid: [0.36, 0.006], far: [0.12, 0.016] }, BEND = { mid: 0.1, far: 0.06 }; // share of triangles to aim for, and how far the surface may move, as a share of its size
/** How each point follows the bones, so that parts that bend differently are never joined by one big triangle: without this, clothes split at the armpits when someone kneels or reaches. */
function bones(n, of) {
  const all = Array.from({ length: n }, (_, i) => of(i)), sum = {}; for (const w of all) for (const k in w) sum[k] = (sum[k] ?? 0) + w[k]; const use = Object.keys(sum).sort((a, b) => sum[b] - sum[a]).slice(0, 24), A = new Float32Array(n * use.length); all.forEach((w, i) => use.forEach((k, j) => (A[i * use.length + j] = w[k] ?? 0))); return { A, n: use.length };
}
const follow = (list) => { const w = {}; let t = 0; for (const [v, b] of list) for (let k = 0; k < 4; k++) { const x = b * base.ww[v * 4 + k]; if (x > 0) { w[base.wi[v * 4 + k]] = (w[base.wi[v * 4 + k]] ?? 0) + x; t += x; } } for (const k in w) w[k] /= t || 1; return w; };
function add(id, pos, tri, bend) {
  index[id] = {}; for (const [k, [part, err]] of Object.entries(LEVELS)) { const share = k === 'far' && tri.length < 30000 ? part * 1.6 : part; const aim = Math.floor((tri.length * share) / 3) * 3, go = (flags) => S.simplifyWithAttributes(Uint32Array.from(tri), pos, 3, bend.A, bend.n, new Array(bend.n).fill(BEND[k]), null, aim, err, flags)[0]; let t = go(k === 'far' ? ['Prune'] : ['LockBorder']); if (t.length > aim * 1.6) { const u = go(['Prune', 'Permissive']); if (u.length < t.length) t = u; }; const a = Uint16Array.from(t); index[id][k] = [at, a.length]; out.push(a); at += a.length; if (k === 'far') { was += tri.length / 3; now += a.length / 3; } }
}
{ const n = base.rv.length, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) pos[i * 3 + j] = P[base.rv[i] * 3 + j]; add('base', pos, base.tri, bones(n, (i) => follow([[base.rv[i], 1]]))); }
for (const [id, m] of Object.entries(man.items)) {
  if (/hair|beard|brow|lash|teeth|eyes|glasses/.test(m.kind) || !m.dir?.tri) continue; const I = await bin(id, m.dir), s = m.scale.map(([a, b, d], k) => (d ? Math.abs(P[a * 3 + k] - P[b * 3 + k]) / d : 0.1)), v = new Float32Array(m.nv * 3);
  for (let i = 0; i < m.nv; i++) { for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) v[i * 3 + k] += P[I.bi[i * 3 + j] * 3 + k] * I.bb[i * 3 + j]; for (let k = 0; k < 3; k++) v[i * 3 + k] += I.bo[i * 3 + k] * s[k]; }
  const n = I.rv.length, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = v[I.rv[i] * 3 + k]; add(id, pos, I.tri, bones(n, (i) => { const q = I.rv[i] * 3; return follow([0, 1, 2].map((j) => [I.bi[q + j], Math.max(0, I.bb[q + j])])); }));
}
const all = new Uint16Array(at); let o = 0; for (const a of out) { all.set(a, o); o += a.length; }
await writeFile(join(dir, 'light.bin'), gzipSync(Buffer.from(all.buffer), { level: 9 })); await writeFile(join(dir, 'light.json'), JSON.stringify(index));
console.log(`${Object.keys(index).length} meshes. Far: ${was} triangles down to ${now}.`); for (const [id, v] of Object.entries(index)) console.log(id, Object.entries(v).map(([k, x]) => `${k} ${x[1] / 3}`).join('  '));
