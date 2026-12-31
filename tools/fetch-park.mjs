// Downloads the CC0 park assets and converts them to small web files in assets/park/.
// Only needed to rebuild those files; the game itself never runs this.
//   npm i --prefix <dir> @gltf-transform/core @gltf-transform/extensions meshoptimizer sharp
//   PARK_DEPS=<dir> node tools/fetch-park.mjs [download-cache-dir]
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile, stat, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { tmpdir } from 'node:os';
const need = createRequire(path.resolve(process.env.PARK_DEPS ?? '.', 'x.cjs'));
const { Document, NodeIO } = need('@gltf-transform/core');
const { KHRMeshQuantization } = need('@gltf-transform/extensions');
const { MeshoptSimplifier } = need('meshoptimizer');
const sharp = need('sharp');
const OUT = new URL('../assets/park/', import.meta.url).pathname, TMP = path.resolve(process.argv[2] ?? path.join(tmpdir(), 'park-cache'));
const UA = { 'user-agent': 'Mozilla/5.0 (asset fetch script)' };
await mkdir(OUT, { recursive: true }); await mkdir(TMP, { recursive: true }); await MeshoptSimplifier.ready;

/* ---------- downloads ---------- */
async function get(url, name) {
  const p = path.join(TMP, name);
  try { if ((await stat(p)).size) return p; } catch {}
  await mkdir(path.dirname(p), { recursive: true });
  const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(`${r.status} ${url}`);
  await writeFile(p, Buffer.from(await r.arrayBuffer())); return p;
}
const files = async (id) => JSON.parse(await readFile(await get(`https://api.polyhaven.com/files/${id}`, `api/${id}.json`), 'utf8'));
const tex = async (id, map, res = '1k', fmt = 'jpg') => { const f = (await files(id))[map][res][fmt]; return get(f.url, `${id}/${map}_${res}.${fmt}`); };
async function model(id) {
  const g = (await files(id)).gltf['1k'].gltf, p = await get(g.url, `${id}/${id}.gltf`), json = JSON.parse(await readFile(p, 'utf8'));
  const bin = Object.entries(g.include).find(([k]) => k.endsWith('.bin')), b = await readFile(await get(bin[1].url, `${id}/${id}.bin`));
  const read = (i) => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType];
    if (v.byteStride && v.byteStride !== n * T.BYTES_PER_ELEMENT) throw new Error('interleaved data is not supported');
    const o = b.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return new T(b.buffer.slice(o, o + a.count * n * T.BYTES_PER_ELEMENT));
  };
  return (name, prim = 0) => {
    const node = json.nodes.find((n) => n.name === name), pr = json.meshes[node.mesh].primitives[prim];
    return { pos: read(pr.attributes.POSITION), nor: read(pr.attributes.NORMAL), uv: read(pr.attributes.TEXCOORD_0), idx: Uint32Array.from(read(pr.indices)) };
  };
}

/* ---------- mesh helpers ---------- */
let s0 = 11; const rnd = () => ((s0 = (s0 * 16807) % 2147483647) - 1) / 2147483646;
/** Split into connected pieces. Vertices at the same place count as joined when weld is true. */
function pieces({ pos, idx }, weld) {
  const n = pos.length / 3, P = new Int32Array(n).map((_, i) => i), find = (a) => { while (P[a] !== a) a = P[a] = P[P[a]]; return a; };
  if (weld) { const seen = new Map(); for (let i = 0; i < n; i++) { const k = `${Math.round(pos[i * 3] * 2e4)},${Math.round(pos[i * 3 + 1] * 2e4)},${Math.round(pos[i * 3 + 2] * 2e4)}`, j = seen.get(k); if (j === undefined) seen.set(k, i); else P[find(i)] = find(j); } }
  for (let t = 0; t < idx.length; t += 3) { const a = find(idx[t]); P[find(idx[t + 1])] = a; P[find(idx[t + 2])] = a; }
  const out = new Map(); for (let t = 0; t < idx.length; t += 3) { const r = find(idx[t]); let l = out.get(r); if (!l) out.set(r, (l = [])); l.push(t); }
  return [...out.values()];
}
/** Swap every modelled leaf for one textured rectangle, keep `count` of them, enlarged to fill in. */
function leafCards(m, count, grow) {
  const all = pieces(m); console.log('  leaves', all.length);
  const keep = all.map((p) => [rnd(), p]).sort((a, b) => a[0] - b[0]).slice(0, count).map((x) => x[1]);
  const c = [0, 0, 0]; for (let i = 0; i < m.pos.length; i++) c[i % 3] += m.pos[i] / (m.pos.length / 3);
  const pos = [], nor = [], uv = [], idx = [];
  for (const p of keep) {
    const vs = [...new Set(p.flatMap((t) => [m.idx[t], m.idx[t + 1], m.idx[t + 2]]))];
    let u0 = 9, u1 = -9, v0 = 9, v1 = -9, mu = 0, mv = 0; const mp = [0, 0, 0];
    for (const i of vs) { const u = m.uv[i * 2], v = m.uv[i * 2 + 1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); mu += u / vs.length; mv += v / vs.length; for (let k = 0; k < 3; k++) mp[k] += m.pos[i * 3 + k] / vs.length; }
    let uu = 1e-12, vv = 1e-12, uw = 0; const up = [0, 0, 0], vp = [0, 0, 0];
    for (const i of vs) { const a = m.uv[i * 2] - mu, b = m.uv[i * 2 + 1] - mv; uu += a * a; vv += b * b; uw += a * b; for (let k = 0; k < 3; k++) { const d = m.pos[i * 3 + k] - mp[k]; up[k] += a * d; vp[k] += b * d; } }
    const det = uu * vv - uw * uw; if (Math.abs(det) < 1e-16) continue;
    const U = up.map((x, k) => ((x * vv - vp[k] * uw) / det) * grow), V = vp.map((x, k) => ((x * uu - up[k] * uw) / det) * grow), at = pos.length / 3;
    for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) {
      const q = mp.map((x, k) => x + U[k] * (u - mu) + V[k] * (v - mv)); pos.push(...q); uv.push(u, v);
      const d = q.map((x, k) => x - c[k]); d[1] = d[1] * 1.1 + 0.9 * Math.hypot(d[0], d[2]) * 0.6 + 0.3; const l = Math.hypot(...d); nor.push(...d.map((x) => x / l));
    }
    idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), idx: Uint32Array.from(idx) };
}
function compact(m) {
  const map = new Map(), idx = new Uint32Array(m.idx.length); m.idx.forEach((v, i) => { let j = map.get(v); if (j === undefined) map.set(v, (j = map.size)); idx[i] = j; });
  const pick = (a, n) => { const o = new Float32Array(map.size * n); for (const [v, j] of map) for (let k = 0; k < n; k++) o[j * n + k] = a[v * n + k]; return o; };
  return { pos: pick(m.pos, 3), nor: pick(m.nor, 3), uv: pick(m.uv, 2), idx };
}
/** Keep the biggest pieces, then reduce to about `tris` triangles. */
function reduce(m, tris, minSize = 0) {
  if (minSize) {
    const keep = pieces(m, false).filter((p) => { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const t of p) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const x = m.pos[m.idx[t + j] * 3 + k]; lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); } return Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) > minSize; });
    m = { ...m, idx: Uint32Array.from(keep.flat().flatMap((t) => [m.idx[t], m.idx[t + 1], m.idx[t + 2]])) };
  }
  m = compact(m); if (m.idx.length / 3 <= tris) return m;
  let [idx] = MeshoptSimplifier.simplify(m.idx, m.pos, 3, tris * 3, 0.02);
  if (idx.length > tris * 3.6) [idx] = MeshoptSimplifier.simplifySloppy(m.idx, m.pos, 3, null, tris * 3, 0.1);
  return compact({ ...m, idx });
}
const move = (m, [x, y, z]) => ({ ...m, pos: m.pos.map((v, i) => v + [x, y, z][i % 3]) });
const tip = (m, deg) => { const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180), f = (a) => a.map((v, i) => (i % 3 === 0 ? v : i % 3 === 1 ? v * c - a[i + 1] * s : a[i - 1] * s + v * c)); return { ...m, pos: f(m.pos), nor: f(m.nor) }; };
const join = (L) => { let o = 0; const idx = []; for (const m of L) { for (const i of m.idx) idx.push(i + o); o += m.pos.length / 3; } const cat = (k) => Float32Array.from(L.flatMap((m) => [...m[k]])); return { pos: cat('pos'), nor: cat('nor'), uv: cat('uv'), idx: Uint32Array.from(idx) }; };

/* ---------- models ---------- */
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(); doc.createExtension(KHRMeshQuantization).setRequired(true);
function add(name, parts) {
  const node = doc.createNode(name), mesh = doc.createMesh(name); scene.addChild(node.setMesh(mesh)); let tri = 0;
  for (const [mat, m] of Object.entries(parts)) {
    tri += m.idx.length / 3; const big = m.pos.length / 3 > 65535, A = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
    const nor = new Int8Array((m.nor.length / 3) * 4), pos4 = m.pos; m.nor.forEach((v, i) => (nor[Math.floor(i / 3) * 4 + (i % 3)] = Math.round(Math.max(-1, Math.min(1, v)) * 127)));
    const n3 = new Int8Array(m.nor.length).map((_, i) => nor[Math.floor(i / 3) * 4 + (i % 3)]);
    mesh.addPrimitive(doc.createPrimitive().setIndices(A('SCALAR', big ? m.idx : Uint16Array.from(m.idx))).setAttribute('POSITION', A('VEC3', pos4)).setAttribute('NORMAL', A('VEC3', n3).setNormalized(true)).setAttribute('TEXCOORD_0', A('VEC2', m.uv)).setMaterial(doc.createMaterial(mat)));
  }
  console.log(name, Math.round(tri), 'triangles');
}
{
  const t = await model('jacaranda_tree'), n = 'jacaranda_tree_LOD0';
  add('tree', { leaf: leafCards(t(n, 2), 5600, 3.0), branch: reduce(t(n, 0), 3000, 0.9), trunk: reduce(t(n, 1), 1800) });
  const s = await model('searsia_lucida');
  for (const [k, id, leaves] of [['shrubA', 'searsia_lucida_b_LOD0', 2100], ['shrubB', 'searsia_lucida_d_LOD0', 1800]]) add(k, { shrubLeaf: leafCards(s(id, 1), leaves, 2.3), shrubStem: reduce(s(id, 0), 900, 0.25) });
  const b = await model('modular_street_seating'), X = 1.05; // one bench from the kit
  add('bench', {
    benchMetal: join([move(reduce(b('legs_single'), 900), [-0.9 * X, 0, 0]), move(reduce(b('legs_double'), 1100), [0.9 * X, 0, 0]), move(reduce(b('back_support_r'), 700), [-0.72, 0.45, 0]), move(reduce(b('back_support_l'), 700), [0.72, 0.45, 0]), move(reduce(b('arm_rest_01'), 300), [-0.9 * X, 0.45, 0]), move(reduce(b('arm_rest_01'), 300), [0.9 * X, 0.45, 0])]),
    benchWood: join([move(b('seat'), [0, 0.45, 0]), move(tip(b('seat_back'), 80), [0, 0.445, 0])]),
  });
  const l = await model('street_lamp_01'); add('lamp', { lampMetal: reduce(l('street_lamp_01'), 4200), lampGlass: l('street_lamp_01', 1), lampBulb: l('street_lamp_01', 2) });
}
await new NodeIO().registerExtensions([KHRMeshQuantization]).write(path.join(OUT, 'park.glb'), doc);

/* ---------- textures ---------- */
const jpg = (src, out, w, q = 80, f = (s) => s) => f(sharp(src).resize(w, w)).jpeg({ quality: q, mozjpeg: true }).toFile(OUT + out);
/** Colour and transparency in one webp. Colour is spread under the edges so no dark fringe shows. */
async function cutout(colour, alpha, out, w, crop) {
  let c = sharp(colour), a = sharp(alpha).greyscale(); const M = await sharp(colour).metadata();
  if (crop) { const r = { left: Math.round(crop[0] * M.width), top: Math.round(crop[1] * M.height), width: Math.round((crop[2] - crop[0]) * M.width), height: Math.round((crop[3] - crop[1]) * M.height) }; c = c.extract(r); a = a.extract(r); }
  const { data: C, info } = await c.removeAlpha().raw().toBuffer({ resolveWithObject: true }), A = await a.raw().toBuffer(), n = info.width * info.height, W = info.width;
  const px = new Float32Array(n * 3), on = new Uint8Array(n); for (let i = 0; i < n; i++) if (A[i * (A.length / n)] > 140) { on[i] = 1; for (let k = 0; k < 3; k++) px[i * 3 + k] = C[i * 3 + k]; }
  for (let pass = 0; pass < 24; pass++) { const add = []; for (let i = 0; i < n; i++) if (!on[i]) { let q = 0, r = [0, 0, 0]; for (const j of [i - 1, i + 1, i - W, i + W]) if (on[j]) { q++; for (let k = 0; k < 3; k++) r[k] += px[j * 3 + k]; } if (q) add.push([i, r.map((x) => x / q)]); } for (const [i, r] of add) { on[i] = 1; px.set(r, i * 3); } }
  let mean = [0, 0, 0], cnt = 0; for (let i = 0; i < n; i++) if (on[i]) { cnt++; for (let k = 0; k < 3; k++) mean[k] += px[i * 3 + k]; } mean = mean.map((x) => x / cnt);
  const O = Buffer.alloc(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) O[i * 4 + k] = on[i] ? px[i * 3 + k] : mean[k]; O[i * 4 + 3] = A[i * (A.length / n)]; }
  await sharp(O, { raw: { width: W, height: info.height, channels: 4 } }).resize(w, crop ? Math.round((w * info.height) / W) : w).webp({ quality: 82, alphaQuality: 90, exact: true }).toFile(OUT + out);
}
// Softer contrast between the stones, so that blood or fluid on the ground is easy to see.
const calm = (s) => s.modulate({ saturation: 0.6 }).linear(0.62, 0.38 * 118);
await jpg(await tex('pavement_03', 'Diffuse', '2k'), 'pave_color.jpg', 2048, 80, calm);
await jpg(await tex('pavement_03', 'nor_gl', '2k'), 'pave_normal.jpg', 2048, 80);
await jpg(await tex('pavement_03', 'arm', '1k'), 'pave_arm.jpg', 1024, 76);
const gz = await get('https://ambientcg.com/get?file=Grass004_1K-JPG.zip', 'Grass004/Grass004_1K-JPG.zip'); execFileSync('unzip', ['-qo', gz, '-d', path.dirname(gz)]);
const G = (await readdir(path.dirname(gz))), gf = (k) => path.join(path.dirname(gz), G.find((f) => f.includes(`_${k}.jpg`)));
await jpg(gf('Color'), 'grass_color.jpg', 1024, 80); await jpg(gf('NormalGL'), 'grass_normal.jpg', 1024, 76);
await cutout(await tex('jacaranda_tree', 'leaves_diff'), await tex('jacaranda_tree', 'leaves_alpha', '1k', 'png'), 'leaf.webp', 1024);
await cutout(await tex('searsia_lucida', 'Diffuse'), await tex('searsia_lucida', 'Alpha', '1k', 'png'), 'shrub.webp', 512);
const rects = [[0.2, 0.75, 0.47, 0.883], [0.575, 0.75, 0.82, 0.853], [0.25, 0.891, 0.5, 0.982], [0.575, 0.884, 0.82, 0.993]];
for (let i = 0; i < 4; i++) await cutout(await tex('grass_medium_01', 'Diffuse', '2k'), await tex('grass_medium_01', 'Alpha', '2k', 'png'), `tuft${i}.webp`, 256, rects[i]);
await jpg(await tex('jacaranda_tree', 'trunk_diff'), 'bark_color.jpg', 512, 78); await jpg(await tex('jacaranda_tree', 'trunk_nor_gl'), 'bark_normal.jpg', 512, 78);
await jpg(await tex('modular_street_seating', 'timber_diff'), 'timber_color.jpg', 1024, 80); await jpg(await tex('modular_street_seating', 'timber_nor_gl'), 'timber_normal.jpg', 512, 80);
await jpg(await tex('street_lamp_01', 'nor_gl'), 'lamp_normal.jpg', 512, 80); await jpg(await tex('street_lamp_01', 'Diffuse'), 'lamp_color.jpg', 512, 80);
await jpg(await tex('hessian_380', 'nor_gl'), 'weave_normal.jpg', 512, 84); await jpg(await tex('denim_fabric_04', 'nor_gl'), 'twill_normal.jpg', 512, 84);
await jpg(await tex('oak_veneer_01', 'Diffuse'), 'wood_color.jpg', 512, 80);
await jpg(await tex('red_brick_03', 'Diffuse'), 'brick_color.jpg', 512, 78);

/* ---------- sky ---------- */
const HD = 'pretoria_gardens', skyJ = await get(`https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/${HD}.jpg`, `${HD}/${HD}.jpg`);
{ // Everything below 14 degrees under the horizon is hidden by the ground, so it is cut off.
  const m = await sharp(skyJ).metadata(); await sharp(skyJ).extract({ left: 0, top: 0, width: m.width, height: Math.round((m.height * 104) / 180) }).resize(6144, Math.round((3072 * 104) / 180)).jpeg({ quality: 88, mozjpeg: true }).toFile(OUT + 'sky.jpg');
}
function readHDR(b) {
  let p = 0; const line = () => { let s = ''; while (b[p] !== 10) s += String.fromCharCode(b[p++]); p++; return s; };
  while (line() !== ''); const [, h, , w] = line().split(' ').map(Number), out = new Float32Array(w * h * 3), row = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) { p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let n = b[p++]; if (n > 128) { const v = b[p++]; n -= 128; while (n--) row[c * w + x++] = v; } else while (n--) row[c * w + x++] = b[p++]; }
    for (let x = 0; x < w; x++) { const e = row[3 * w + x], f = e ? 2 ** (e - 136) : 0; for (let c = 0; c < 3; c++) out[(y * w + x) * 3 + c] = row[c * w + x] * f; } }
  return { w, h, out };
}
{
  const { w, h, out } = readHDR(await readFile(await tex2hdr())), lum = (i) => out[i * 3] * 0.2126 + out[i * 3 + 1] * 0.7152 + out[i * 3 + 2] * 0.0722;
  let best = 0; for (let i = 0; i < w * h; i++) if (lum(i) > lum(best)) best = i;
  const u = ((best % w) + 0.5) / w, v = (Math.floor(best / w) + 0.5) / h, phi = (u - 0.5) * 2 * Math.PI, el = (0.5 - v) * Math.PI;
  const sun = [Math.cos(phi) * Math.cos(el), Math.sin(el), Math.sin(phi) * Math.cos(el)].map((x) => +x.toFixed(4)), E = [0, 0, 0], LIM = 5;
  const W = 256, H = 128, o = new Float32Array(W * H * 3), k = w / W;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, dw = ((2 * Math.PI) / w) * (Math.PI / h) * Math.sin(((y + 0.5) / h) * Math.PI), s = Math.min(1, LIM / Math.max(1e-6, lum(i))); for (let c = 0; c < 3; c++) { E[c] += out[i * 3 + c] * (1 - s) * dw; o[(Math.floor(y / k) * W + Math.floor(x / k)) * 3 + c] += (out[i * 3 + c] * s) / (k * k); } }
  // Light from below bounces off pale paving here, not off the photographed lawn.
  let sky = 0, ws = 0; for (let y = 0; y < H / 2; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3, a = Math.sin((y / H) * Math.PI); sky += (o[i] * 0.21 + o[i + 1] * 0.72 + o[i + 2] * 0.07) * a; ws += a; } sky /= ws;
  for (let y = H / 2; y < H; y++) { const t = Math.min(1, (y - H / 2) / 7), g = sky * 0.55; for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { const i = (y * W + x) * 3 + c; o[i] += (g * [1.03, 1, 0.95][c] - o[i]) * t; } }
  // Half the blue is taken out of the skylight: blue-tinted shade on skin could be mistaken for cyanosis.
  for (let i = 0; i < W * H * 3; i += 3) { const l = o[i] * 0.2126 + o[i + 1] * 0.7152 + o[i + 2] * 0.0722; for (let c = 0; c < 3; c++) o[i + c] += (l - o[i + c]) * 0.55; }
  const px = Buffer.alloc(W * H * 4); for (let i = 0; i < W * H; i++) { const m = Math.max(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]); if (m < 1e-9) continue; const e = Math.floor(Math.log2(m)) + 1, f = 256 / 2 ** e; for (let c = 0; c < 3; c++) px[i * 4 + c] = Math.min(255, o[i * 3 + c] * f); px[i * 4 + 3] = e + 128; }
  await writeFile(OUT + 'light.hdr', Buffer.concat([Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${H} +X ${W}\n`), px]));
  const inf = { sun, elevation: +((el * 180) / Math.PI).toFixed(1), sunIrradiance: E.map((x) => +x.toFixed(3)), skyMean: +sky.toFixed(3) }; await writeFile(OUT + 'sky.json', JSON.stringify(inf)); console.log(inf);
}
async function tex2hdr() { const f = (await files(HD)).hdri['1k'].hdr; return get(f.url, `${HD}/${HD}_1k.hdr`); }
let total = 0; for (const f of await readdir(OUT)) { const s = (await stat(OUT + f)).size; total += s; console.log(f, Math.round(s / 1024) + ' KB'); } console.log('total', (total / 1048576).toFixed(1), 'MB');
