// Loading pictures for the graphics card: from single files or from packs (one .bin with many pictures), shrunk to the block formats the card reads directly.
// A 2048 picture with its smaller copies takes 22 MB as plain pixels and 2.7 to 5.5 MB this way. The work is done here, in a worker where the page allows one, so nothing is fetched from elsewhere and no code is compiled from text.
//
//   const t = await loadTexture('assets/x/oak.webp', { kind: 'color' });           // or a Blob
//   const p = await openPack('assets/surfaces/street.bin'); await p.texture('brick.color', { kind: 'color' }); p.json('brick'); p.bytes('mesh')
//
// kind: 'color' (sRGB, no see-through), 'cutout' (sRGB with see-through: leaves, labels), 'normal' (only red and green are kept; three.js works out blue), 'data' (linear: roughness, AO, masks).
// max: the longest side to keep, for lighter settings. wrap: false stops it repeating. plain: true leaves it as ordinary pixels. flip: false for pictures that belong to a glTF model.
import * as THREE from 'three';

let can = null;
/** Which block formats this computer reads: { s3tc, rgtc }. */
export function formats() {
  if (can) return can; const g = document.createElement('canvas').getContext('webgl2'); can = { s3tc: !!g?.getExtension('WEBGL_compressed_texture_s3tc') && !!g?.getExtension('WEBGL_compressed_texture_s3tc_srgb'), rgtc: !!g?.getExtension('EXT_texture_compression_rgtc') }; g?.getExtension('WEBGL_lose_context')?.loseContext(); return can;
}
/** Everything the worker needs, in one function that uses nothing outside itself. */
function encoder() {
  const half = (s, w, h, kind) => { const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), d = new Uint8ClampedArray(W * H * 4), sx = w > 1 ? 4 : 0, sy = h > 1 ? w * 4 : 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((h > 1 ? y * 2 : 0) * w + (w > 1 ? x * 2 : 0)) * 4, b = a + sx, c = a + sy, e = c + sx, o = (y * W + x) * 4; if (kind === 'cutout') { const A = s[a + 3], B = s[b + 3], C = s[c + 3], D = s[e + 3], t = A + B + C + D; if (t) for (let k = 0; k < 3; k++) d[o + k] = (s[a + k] * A + s[b + k] * B + s[c + k] * C + s[e + k] * D) / t; else for (let k = 0; k < 3; k++) d[o + k] = (s[a + k] + s[b + k] + s[c + k] + s[e + k]) / 4; d[o + 3] = t / 4; } else for (let k = 0; k < 4; k++) d[o + k] = (s[a + k] + s[b + k] + s[c + k] + s[e + k] + 2) >> 2; } return [d, W, H]; };
  // one channel of a 4 by 4 block, 8 bytes
  const bc4 = (s, at, w, h, x0, y0, ch, out, o) => { let lo = 255, hi = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = s[(Math.min(h - 1, y0 + j) * w + Math.min(w - 1, x0 + i)) * 4 + ch]; at[j * 4 + i] = v; if (v < lo) lo = v; if (v > hi) hi = v; } out[o] = hi; out[o + 1] = lo; if (hi === lo) { for (let i = 2; i < 8; i++) out[o + i] = 0; return; } let a = 0, b = 0; const k = 7 / (hi - lo); for (let i = 0; i < 16; i++) { const q = Math.round((at[i] - lo) * k), c = q === 7 ? 0 : q === 0 ? 1 : 8 - q; if (i < 8) a |= c << (i * 3); else b |= c << ((i - 8) * 3); } out[o + 2] = a & 255; out[o + 3] = (a >> 8) & 255; out[o + 4] = (a >> 16) & 255; out[o + 5] = b & 255; out[o + 6] = (b >> 8) & 255; out[o + 7] = (b >> 16) & 255; };
  // colour of a 4 by 4 block, 8 bytes: two ends on the block's main axis and two steps between
  const px = new Float32Array(48), bc1 = (s, w, h, x0, y0, out, o) => {
    let mr = 0, mg = 0, mb = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const p = (Math.min(h - 1, y0 + j) * w + Math.min(w - 1, x0 + i)) * 4, q = (j * 4 + i) * 3; mr += px[q] = s[p]; mg += px[q + 1] = s[p + 1]; mb += px[q + 2] = s[p + 2]; } mr /= 16; mg /= 16; mb /= 16;
    let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0; for (let i = 0; i < 48; i += 3) { const r = px[i] - mr, g = px[i + 1] - mg, b = px[i + 2] - mb; rr += r * r; rg += r * g; rb += r * b; gg += g * g; gb += g * b; bb += b * b; }
    let vr = 0.6, vg = 1, vb = 0.5; for (let k = 0; k < 4; k++) { const r = vr * rr + vg * rg + vb * rb, g = vr * rg + vg * gg + vb * gb, b = vr * rb + vg * gb + vb * bb, m = Math.max(Math.abs(r), Math.abs(g), Math.abs(b)); if (m < 1e-6) break; vr = r / m; vg = g / m; vb = b / m; } const L = vr * vr + vg * vg + vb * vb;
    let lo = 1e9, hi = -1e9; for (let i = 0; i < 48; i += 3) { const t = ((px[i] - mr) * vr + (px[i + 1] - mg) * vg + (px[i + 2] - mb) * vb) / L; if (t < lo) lo = t; if (t > hi) hi = t; } const n = (hi - lo) / 20; lo += n; hi -= n;
    const c5 = (r, g, b) => (Math.round((Math.min(255, Math.max(0, r)) * 31) / 255) << 11) | (Math.round((Math.min(255, Math.max(0, g)) * 63) / 255) << 5) | Math.round((Math.min(255, Math.max(0, b)) * 31) / 255); let A = c5(mr + vr * hi, mg + vg * hi, mb + vb * hi), B = c5(mr + vr * lo, mg + vg * lo, mb + vb * lo); if (A < B) { const t = A; A = B; B = t; }
    out[o] = A & 255; out[o + 1] = A >> 8; out[o + 2] = B & 255; out[o + 3] = B >> 8; if (A === B) { out[o + 4] = out[o + 5] = out[o + 6] = out[o + 7] = 0; return; }
    const ar = (A >> 11) * 8.226, ag = ((A >> 5) & 63) * 4.048, ab = (A & 31) * 8.226, dr = (B >> 11) * 8.226 - ar, dg = ((B >> 5) & 63) * 4.048 - ag, db = (B & 31) * 8.226 - ab, dd = 3 / (dr * dr + dg * dg + db * db); for (let j = 0; j < 4; j++) { let v = 0; for (let i = 0; i < 4; i++) { const q = (j * 4 + i) * 3, t = Math.round(((px[q] - ar) * dr + (px[q + 1] - ag) * dg + (px[q + 2] - ab) * db) * dd); v |= (t <= 0 ? 0 : t >= 3 ? 1 : t === 1 ? 2 : 3) << (i * 2); } out[o + 4 + j] = v; }
  };
  const one = new Uint8Array(16), block = (s, w, h, kind) => { const bw = (w + 3) >> 2, bh = (h + 3) >> 2, size = kind === 'color' || kind === 'data' ? 8 : 16, out = new Uint8Array(bw * bh * size); let o = 0; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++, o += size) { if (kind === 'normal') { bc4(s, one, w, h, x * 4, y * 4, 0, out, o); bc4(s, one, w, h, x * 4, y * 4, 1, out, o + 8); } else if (kind === 'cutout') { bc4(s, one, w, h, x * 4, y * 4, 3, out, o); bc1(s, w, h, x * 4, y * 4, out, o + 8); } else bc1(s, w, h, x * 4, y * 4, out, o); } return out; };
  /** Leaves get thinner in smaller copies, because their edges blur: bring back as much leaf as the first picture has. */
  const cover = (d) => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 115) n++; return n / (d.length / 4); }, keep = (d, want) => { let a = 0.5, b = 4; for (let k = 0; k < 8; k++) { const m = (a + b) / 2; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] * m > 115) n++; if (n / (d.length / 4) < want) a = m; else b = m; } const q = new Uint8ClampedArray(d); for (let i = 3; i < q.length; i += 4) q[i] = d[i] * b; return q; };
  return (s, w, h, kind, rest) => { const out = [], want = kind === 'cutout' ? cover(s) : 0; for (let first = true; ; first = false) { const d = first || kind !== 'cutout' ? s : keep(s, want); out.push({ data: block(d, w, h, kind), width: w, height: h }); if (w === 1 && h === 1) break; [s, w, h] = half(s, w, h, kind); } return out; };
}
const pixels = async (blob, max, flip, c) => { const b = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), k = Math.min(1, max / Math.max(b.width, b.height)), w = Math.max(4, Math.round(b.width * k)), h = Math.max(4, Math.round(b.height * k)), q = c(w, h), g = q.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; if (flip) g.setTransform(1, 0, 0, -1, 0, h); g.drawImage(b, 0, 0, w, h); b.close(); return { data: g.getImageData(0, 0, w, h).data, width: w, height: h }; };

const jobs = new Map(); let crew = null, next = 0, id = 0;
/** Workers made from our own code. Pages that forbid them get the same work done here, one picture at a time. */
function workers() {
  if (crew) return crew; crew = []; try {
    if (typeof OffscreenCanvas === 'undefined') return crew; const src = `const pixels = ${pixels}, encode = (${encoder})(); onmessage = async (e) => { const { id, blob, kind, max, flip } = e.data; try { const p = await pixels(blob, max, flip, (w, h) => new OffscreenCanvas(w, h)), m = encode(p.data, p.width, p.height, kind); postMessage({ id, m }, m.map((q) => q.data.buffer)); } catch (x) { postMessage({ id, error: String(x) }); } };`, url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    const n = Math.min(4, Math.max(1, (navigator.hardwareConcurrency ?? 4) - 1)); for (let i = 0; i < n; i++) { const w = new Worker(url); w.onmessage = (e) => { const j = jobs.get(e.data.id); jobs.delete(e.data.id); if (e.data.error) j?.here(); else j?.ok(e.data.m); }; w.onerror = (e) => { e.preventDefault?.(); crew = []; for (const j of [...jobs.values()]) j.here(); jobs.clear(); }; crew.push(w); }
  } catch { crew = []; } return crew;
}
let slow = null, line = Promise.resolve(); const here = (blob, kind, max, flip) => (line = line.then(async () => { slow ??= encoder(); await new Promise((r) => setTimeout(r)); const p = await pixels(blob, max, flip, (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })); return slow(p.data, p.width, p.height, kind); }));
const encoded = (blob, kind, max, flip) => { const c = workers(); if (!c.length) return here(blob, kind, max, flip); return new Promise((ok, no) => { const n = ++id; jobs.set(n, { ok, here: () => here(blob, kind, max, flip).then(ok, no) }); c[next++ % c.length].postMessage({ id: n, blob, kind, max, flip }); }); };

/** A texture from a file's address or a Blob. See the top of this file. */
export async function loadTexture(src, { kind = 'color', max = 4096, wrap = true, aniso = 8, plain = false, flip = true } = {}) {
  const blob = typeof src === 'string' ? await fetch(src).then((r) => { if (!r.ok) throw new Error(`${src}: ${r.status}`); return r.blob(); }) : src, f = formats(), block = !plain && (kind === 'normal' ? f.rgtc : f.s3tc); let t;
  if (block) { const m = await encoded(blob, kind, max, flip); t = new THREE.CompressedTexture(m, m[0].width, m[0].height, kind === 'normal' ? THREE.RED_GREEN_RGTC2_Format : kind === 'cutout' ? THREE.RGBA_S3TC_DXT5_Format : THREE.RGB_S3TC_DXT1_Format); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; }
  else { const c = document.createElement('canvas'), p = await pixels(blob, max, flip, (w, h) => Object.assign(c, { width: w, height: h })); t = new THREE.DataTexture(new Uint8Array(p.data.buffer), p.width, p.height, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; }
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (kind === 'color' || kind === 'cutout') t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}

const packs = new Map();
/** A pack made by tools/pack.py. The file is fetched once. */
export function openPack(url) {
  if (!packs.has(url)) packs.set(url, fetch(url).then(async (r) => {
    if (!r.ok) throw new Error(`${url}: ${r.status}`); const a = await r.arrayBuffer(), v = new DataView(a); if (v.getUint32(0, true) !== 0x314b4150) throw new Error(`${url} is not a pack`); const n = v.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(a, 8, n))), base = 8 + n + ((4 - (n % 4)) % 4), made = new Map(), at = (k) => { const q = head.files[k]; if (!q) throw new Error(`${url} has no ${k}`); return q; };
    const pack = { names: Object.keys(head.files), info: head.info ?? {}, has: (k) => k in head.files, bytes: (k) => { const q = at(k); return new Uint8Array(a, base + q.at, q.size); }, json: (k) => head.info?.[k], /** An ordinary texture, left uncompressed, for what was made before this loader: set flipY, wrapping and so on yourself. */ picture: async (k) => { const b = await createImageBitmap(new Blob([pack.bytes(k)], { type: at(k).type }), { colorSpaceConversion: 'none' }), c = Object.assign(document.createElement('canvas'), { width: b.width, height: b.height }); c.getContext('2d').drawImage(b, 0, 0); b.close(); const t = new THREE.Texture(c); t.needsUpdate = true; return t; }, /** Each picture is made once for each size asked for. */ texture(k, o = {}) { const key = `${k}:${o.max ?? 0}:${o.kind ?? 'color'}:${o.flip ?? true}`; if (!made.has(key)) made.set(key, loadTexture(new Blob([pack.bytes(k)], { type: at(k).type }), o)); return made.get(key); } }; return pack;
  }).catch((e) => { packs.delete(url); throw e; })); return packs.get(url);
}

/** A picture from the days before surfaces.js, still used here and there, such as 'toronto/slabs_color' or 'places/tiles_normal'. They are in one pack (tools/pack-old.py), and those that streets and parks use in surfaces' small one. */
export const picture = (name) => openPack(/^toronto\/(slabs|granite)_|^places\/(plaster|boards)_/.test(name) ? 'assets/surfaces/small.bin' : 'assets/places/pictures.bin').then((p) => p.picture(name));
/** The same as a texture to use at once; it fills in when it arrives. ready: when it has. */
export function pictureSoon(name) { const t = new THREE.Texture(), ready = picture(name).then((q) => { t.image = q.image; t.needsUpdate = true; }).catch((e) => console.warn(e.message)); return { t, ready }; }
