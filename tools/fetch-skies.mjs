// Downloads photographed CC0 skies from Poly Haven and packs them for the game: assets/skies/<name>.jpg and src/skydata.js.
// Only needed to rebuild those files; the game itself never runs this.
//   npm i --prefix <dir> sharp
//   PARK_DEPS=<dir> node tools/fetch-skies.mjs [download-cache-dir]
import { createRequire } from 'node:module'; import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'; import path from 'node:path'; import { tmpdir } from 'node:os';
const need = createRequire(path.resolve(process.env.PARK_DEPS ?? '.', 'x.cjs')), sharp = need('sharp');
const OUT = new URL('../assets/skies/', import.meta.url).pathname, TMP = path.resolve(process.argv[2] ?? path.join(tmpdir(), 'skies-cache')); await mkdir(OUT, { recursive: true }); await mkdir(TMP, { recursive: true });
/** Our name: theirs, the sun's height in degrees if the picture's own can't be read, and its colour when the camera clipped it. */
const LIST = {
  morning: ['qwantani_puresky', null, [1, 0.86, 0.68]], day: ['kloofendal_48d_partly_cloudy_puresky', null, [1, 0.96, 0.9]], day2: ['sunflowers_puresky', null, [1, 0.955, 0.89]],
  golden: ['table_mountain_1_puresky', null, [1, 0.74, 0.47]], sunset: ['belfast_sunset_puresky', null, [1, 0.62, 0.4]], cloudy: ['farm_field_puresky', null, [1, 0.97, 0.93]],
  overcast: ['kloofendal_overcast_puresky', null, [1, 0.98, 0.95]],
  rain: ['overcast_soil_puresky', null, [1, 0.99, 0.97]], snow: ['snow_field_puresky', null, [1, 0.99, 0.97]], stars: ['kloppenheim_02_puresky', null, [0.8, 0.9, 1]], citynight: ['kloppenheim_07_puresky', null, [0.85, 0.92, 1]],
};
export const TOP = 8, CURVE = 2.4, LOW = -6; // brightest value kept, in middle greys of the sky; the curve of the stored numbers; how far below the horizon the picture goes
const W = 6144, H = Math.round(W / 2 * (90 - LOW) / 180);
async function get(url, name) { const f = path.join(TMP, name); try { if ((await stat(f)).size > 1000) return readFile(f); } catch {} const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); const b = Buffer.from(await r.arrayBuffer()); await writeFile(f, b); return b; }
function readHDR(b, top = 1) {
  let p = 0; const line = () => { let s = ''; while (b[p] !== 10) s += String.fromCharCode(b[p++]); p++; return s; }; while (line() !== ''); const [, h, , w] = line().split(' ').map(Number), H = Math.ceil(h * top), out = new Float32Array(w * H * 3), row = new Uint8Array(w * 4);
  for (let y = 0; y < H; y++) { p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let n = b[p++]; if (n > 128) { const v = b[p++]; n -= 128; while (n--) row[c * w + x++] = v; } else while (n--) row[c * w + x++] = b[p++]; }
    for (let x = 0; x < w; x++) { const e = row[3 * w + x], f = e ? 2 ** (e - 136) : 0; for (let c = 0; c < 3; c++) out[(y * w + x) * 3 + c] = row[c * w + x] * f; } }
  return { w, h, H, out };
}
const SH = (x, y, z) => [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)];
const data = {}, f4 = (x) => +x.toFixed(4);
for (const [name, [theirs, elev, tint]] of Object.entries(LIST)) {
  const url = (k) => `https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/${k}/${theirs}_${k}.hdr`, { w, h, out } = readHDR(await get(url('1k'), `${theirs}_1k.hdr`)), lum = (i) => out[i * 3] * 0.2126 + out[i * 3 + 1] * 0.7152 + out[i * 3 + 2] * 0.0722;
  const up = h / 2, mid = (() => { const a = []; for (let y = 0; y < up; y += 3) for (let x = 0; x < w; x += Math.max(3, Math.round(3 / Math.cos((0.5 - y / h) * Math.PI)))) a.push(lum(y * w + x)); return a.sort((p, q) => p - q)[a.length >> 1]; })();
  // The sun (or moon): the middle of the brightest patch.
  let best = 0; for (let i = 0; i < w * up; i++) if (lum(i) > lum(best)) best = i; { let n = 0, X = 0, Y = 0, Z = 0; const lim = lum(best) * 0.8; for (let i = 0; i < w * up; i++) if (lum(i) >= lim) { const ph = ((i % w + 0.5) / w - 0.5) * 2 * Math.PI, el = (0.5 - (Math.floor(i / w) + 0.5) / h) * Math.PI, c = Math.cos(el); n += c; X += Math.cos(ph) * c * c; Y += Math.sin(el) * c; Z += Math.sin(ph) * c * c; } const q = Math.hypot(X, Y, Z); var sun = [X / q, Y / q, Z / q]; }
  // The light of the sky by itself: the sun's disc, and the glare right round it, are replaced by what is next to them.
  const dir = (x, y) => { const ph = ((x + 0.5) / w - 0.5) * 2 * Math.PI, el = (0.5 - (y + 0.5) / h) * Math.PI, c = Math.cos(el); return [Math.cos(ph) * c, Math.sin(el), Math.sin(ph) * c, c]; }, cap = mid * TOP, sh = Array.from({ length: 9 }, () => [0, 0, 0]), E = [0, 0, 0], S = [0, 0, 0], hor = [0, 0, 0]; let hw = 0;
  for (let y = 0; y < up; y++) for (let x = 0; x < w; x++) { const i = y * w + x, [a, b, c, cs] = dir(x, y), dw = (2 * Math.PI / w) * (Math.PI / h) * cs, k = Math.min(1, cap / Math.max(1e-9, lum(i))), B = SH(a, b, c); for (let q = 0; q < 3; q++) { const v = out[i * 3 + q] * k; S[q] += out[i * 3 + q] * (1 - k) * dw; E[q] += v * b * dw; for (let j = 0; j < 9; j++) sh[j][q] += v * B[j] * dw; if (b < 0.07) hor[q] += v * dw; } if (b < 0.07) hw += dw; }
  const L = E[0] * 0.2126 + E[1] * 0.7152 + E[2] * 0.0722; // everything is given for a sky that puts a light of 1 on level ground
  // Irradiance from the harmonics: each band weighted by the cosine lobe (Ramamoorthi and Hanrahan).
  const A = [Math.PI, ...Array(3).fill(2 * Math.PI / 3), ...Array(5).fill(Math.PI / 4)];
  data[name] = { from: theirs, sun: sun.map(f4), high: +(Math.asin(sun[1]) * 180 / Math.PI).toFixed(1), key: tint, ratio: f4((S[0] * 0.2126 + S[1] * 0.7152 + S[2] * 0.0722) / L), top: f4(cap / L), hor: hor.map((v) => f4(v / hw / L)), sh: sh.map((c, j) => c.map((v) => f4(v * A[j] / L))) };
  { const q = readHDR(await get(url('8k'), `${theirs}_8k.hdr`), (90 - LOW) / 180 + 0.01), px = Buffer.alloc(W * H * 3), k = q.w / W; let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < H; y++) { const sy = (y + 0.5) * k - 0.5, y0 = Math.max(0, Math.floor(sy)), fy = Math.max(0, sy - y0), y1 = Math.min(q.H - 1, y0 + 1); for (let x = 0; x < W; x++) { const sx = (x + 0.5) * k - 0.5, x0 = Math.floor(sx), fx = sx - x0, a = ((x0 + q.w) % q.w) * 3, b = ((x0 + 1) % q.w) * 3; for (let c = 0; c < 3; c++) { const o = q.out, v = (o[y0 * q.w * 3 + a + c] * (1 - fx) + o[y0 * q.w * 3 + b + c] * fx) * (1 - fy) + (o[y1 * q.w * 3 + a + c] * (1 - fx) + o[y1 * q.w * 3 + b + c] * fx) * fy; px[(y * W + x) * 3 + c] = Math.min(255, 255 * Math.min(1, v / cap) ** (1 / CURVE) + rnd()); } } }
    await sharp(px, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:2:0' }).toFile(`${OUT}${name}.jpg`); }
  console.log(name, 'high', data[name].high, 'sun/sky', data[name].ratio, 'top', data[name].top, 'hor', data[name].hor.join(' '), Math.round((await stat(`${OUT}${name}.jpg`)).size / 1024) + ' KB');
}
await writeFile(new URL('../src/skydata.js', import.meta.url), `// Made by tools/fetch-skies.mjs. Measured from photographed skies, all scaled so the sky alone puts a light of 1 on level ground.
// sun: towards the sun or moon. high: degrees. key: its colour. ratio: its measured strength. top: the brightest value in the picture. hor: colour at the horizon. sh: light from the upper half, as nine harmonics ready for a surface direction.
export const TOP = ${TOP}, CURVE = ${CURVE}, LOW = ${LOW};
export const SKIES = {\n${Object.entries(data).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
