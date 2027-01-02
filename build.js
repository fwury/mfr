// Bundles the game into dist/: index.html, plus the art it loads (people/ and park/).
//   node build.js            build once        OUT=dir  build somewhere else
//   NOVOICES=1 node build.js   leave out the people's voices (75 MB, fetched the first time)
//   node build.js --serve    http://localhost:5173, rebuilt on every refresh
import { build } from 'esbuild';
import { readFile, writeFile, mkdir, cp, readdir } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { join, normalize, extname } from 'node:path';
import { voices } from './tools/voices.mjs';

const ROOT = import.meta.dirname, at = (f) => join(ROOT, f), OUT = process.env.OUT ?? at('dist'), ENTRY = /^(places|items)$/.test(process.env.VIEW) ? `src/viewer-${process.env.VIEW}.js` : process.env.VIEW ? 'src/viewer.js' : 'src/game.js';
/** The lessons' pictures belong to St. John Ambulance, so they aren't in the repository: tools/guide-pictures.mjs makes them from the official PDF. Without them the lessons are text only. NOGUIDE=1 leaves them out. */
const GUIDE = existsSync(at('.cache/guide/packs')) && !process.env.NOGUIDE && !process.env.VIEW;
async function make() {
  const js = await build({ entryPoints: [at(ENTRY)], bundle: true, minify: !process.env.VIEW && !process.env.RAW, format: 'iife', target: 'es2022', write: false, define: { __GUIDE__: String(GUIDE) } });
  const [html, ...css] = await Promise.all(['src/index.html', 'src/style.css', 'src/touch.css'].map((f) => readFile(at(f), 'utf8')));
  const code = js.outputFiles[0].text.replaceAll('</script', '<\\/script');
  const page = process.env.VIEW ? `<!doctype html><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas><script>${code}</script>` : html.replace('/*CSS*/', () => css.join('\n')).replace('/*JS*/', () => code);
  await mkdir(OUT, { recursive: true });
  await writeFile(`${OUT}/index.html`, page);
}
if (GUIDE) await cp(at('.cache/guide/packs'), `${OUT}/assets/guide`, { recursive: true });
// Meshes are gzipped in the repository and published unpacked.
async function art() {
  await cp(at('assets'), `${OUT}/assets`, { recursive: true, filter: (f) => !f.endsWith('.bin') && !f.startsWith(at('assets/models')) /* not used by the game yet */ });
  for (const f of (await readdir(at('assets/people'))).filter((f) => f.endsWith('.bin'))) { const b = await readFile(at(`assets/people/${f}`)); await writeFile(`${OUT}/assets/people/${f}`, b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }
}
await Promise.all([make(), art()]); if (!process.env.VIEW && !process.env.NOVOICES) await voices(OUT);
if (process.argv.includes('--serve')) {
  const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png' };
  createServer(async (q, res) => {
    const p = normalize(decodeURIComponent(q.url.split(/[?#]/)[0])).replace(/^(\.\.[/\\])+/, '');
    try {
      if (p === '/' || p === '/index.html') await make();
      const b = await readFile(join(OUT, p === '/' ? 'index.html' : p)); res.setHeader('content-type', TYPES[extname(p)] ?? 'application/octet-stream'); res.end(b);
    } catch (e) { res.statusCode = e.code === 'ENOENT' ? 404 : 500; res.end(String(e.message)); }
  }).listen(5173, () => console.log('Open http://localhost:5173 (rebuilds on every refresh)'));
} else console.log(`Built ${OUT}/index.html`);
