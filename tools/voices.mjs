// The people's voices: Phonon (Gradium), which runs in the page. build.js calls this to put it in dist/assets/voices.
// The model is too big for the repository, so it's fetched once into .cache/voices from fixed versions, and checked against tools/voices.json.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, copyFile, rename, rm, stat } from 'node:fs/promises';
import { join, dirname } from 'node:path';

const ROOT = join(import.meta.dirname, '..'), CACHE = join(ROOT, '.cache/voices'), PKG = join(ROOT, 'node_modules/phonon-tts'), PARTS = 3; // a claude.ai page takes files up to 32 MB
const sha = (b) => createHash('sha256').update(b).digest('hex'), have = (f) => stat(f).then(() => true, () => false);
async function fetched(f) {
  const at = join(CACHE, f.as); if (await have(at)) { const b = await readFile(at); if (sha(b) === f.sha256) return b; }
  for (let i = 0; ; i++) try {
    const r = await fetch(f.url); if (!r.ok) throw new Error(`${r.status} for ${f.url}`); const b = Buffer.from(await r.arrayBuffer());
    if (sha(b) !== f.sha256) throw new Error(`${f.as} isn't the file we expect`);
    await mkdir(dirname(at), { recursive: true }); await writeFile(at + '.new', b); await rename(at + '.new', at); return b;
  } catch (e) { if (i >= 4) throw e; await new Promise((r) => setTimeout(r, 2000 * 2 ** i)); }
}
/* The package fetches its weights as one file. Here they come in parts, joined as they arrive. */
const JOIN = `
async function joined(url) {
  const m = /^(.*)#parts=(\\d+)$/.exec(url); if (!m) return fetch(url);
  const rs = await Promise.all(Array.from({ length: +m[2] }, (_, i) => fetch(m[1] + '.' + i + '.bin'))), bad = rs.find((r) => !r.ok); if (bad) return bad;
  const total = rs.reduce((a, r) => a + (+r.headers.get('content-length') || 0), 0); let i = 0, rd = null;
  return new Response(new ReadableStream({ async pull(c) { for (;;) { rd ??= rs[i]?.body.getReader(); if (!rd) return c.close(); const { done, value } = await rd.read(); if (!done) return c.enqueue(value); rd = null; i++; } } }), { headers: total ? { 'content-length': String(total) } : {} });
}`;
const parts = { name: 'parts', setup(b) {
  b.onLoad({ filter: /phonon-tts[\\/]fetch\.js$/ }, async (a) => { const s = await readFile(a.path, 'utf8'), n = s.replace('await fetch(url)', 'await joined(url)'); if (n === s) throw new Error('phonon-tts has changed: look at tools/voices.mjs'); return { contents: n + JOIN, loader: 'js' }; });
  b.onResolve({ filter: /wasm-threads/ }, (a) => ({ path: a.path, external: true })); // needs headers we can't set
} };
export async function voices(out) {
  const list = JSON.parse(await readFile(join(ROOT, 'tools/voices.json'), 'utf8')), to = join(out, 'assets/voices'); await rm(to, { recursive: true, force: true }); await mkdir(to, { recursive: true }); const pack = [];
  await build({ entryPoints: { phonon: join(PKG, 'index.js'), worker: join(PKG, 'worker.js') }, outdir: to, bundle: true, format: 'esm', minify: true, target: 'es2022', plugins: [parts], logLevel: 'error' });
  for (const f of ['phonon_tts_bg.wasm', 'phonon_tts_simd_bg.wasm']) await copyFile(join(PKG, 'wasm', f), join(to, f));
  await writeFile(join(to, 'LICENSES.txt'), (await Promise.all(['LICENSE-APACHE', 'LICENSE-MIT', 'THIRD_PARTY_LICENSES.md'].map((f) => readFile(join(PKG, f), 'utf8')))).join('\n\n' + '='.repeat(80) + '\n\n'));
  for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(async (f) => {
    const b = await fetched(f); if (f.as.startsWith('voices/')) return void pack.push([f.as.slice(7, -4), b]); if (!f.as.endsWith('.gguf')) return writeFile(join(to, f.as), b);
    const size = Math.ceil(b.length / PARTS); for (let n = 0; n < PARTS; n++) await writeFile(join(to, `model.${n}.bin`), b.subarray(n * size, (n + 1) * size));
  }));
  // Every voice in one file, because a claude.ai page can have 512 files: the length of a list, the list of [name, bytes], then the voices.
  pack.sort((a, b) => (a[0] < b[0] ? -1 : 1)); const head = Buffer.from(JSON.stringify(pack.map(([n, b]) => [n, b.length]))), size = Buffer.alloc(4); size.writeUInt32LE(head.length);
  await copyFile(join(ROOT, 'assets/voices/CREDITS.md'), join(to, 'CREDITS.md')); await writeFile(join(to, 'voices.bin'), Buffer.concat([size, head, ...pack.map(([, b]) => b)]));
}
