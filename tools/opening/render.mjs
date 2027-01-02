// Films the opening: every frame drawn at the best quality, however long it takes, then made into the video the game plays.
//   RAW=1 NOVOICES=1 OUT=/tmp/play node build.js                                   a test build, for its art
//   node tools/opening/render.mjs film /tmp/play /tmp/frames 0-25 lake,queen       about 6 s a frame without a graphics card. Frames that are there already are kept
//   node tools/opening/render.mjs film /tmp/play /tmp/frames 25-43 site,food,crash,queen
//   node tools/opening/render.mjs video /tmp/frames assets/opening/film.mp4
// Q=quality  FPS=30  SCALE=1.25 (drawn larger, then shrunk, for clean edges)  CALM=1 for the version with less movement  RATE=3500k (about 19 MB)  TEST=1 also makes a .webm, since Playwright's Chromium can't play an .mp4
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { mkdir, writeFile, readdir } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { join } from 'node:path';
import { build } from 'esbuild'; import { serve } from './serve.mjs';
const [, , what, ...args] = process.argv, { Q = 'ultra', FPS = '30', SCALE = '1.25', CALM, TEST } = process.env, fps = +FPS, W = 1920, H = 1080, PIC = 872; // the picture between the bars, 2.2 to 1
if (what === 'film') {
  const [dir, out, range, names] = args, [from, to] = range.split('-').map(Number), tag = `film-${from}`, { chromium } = createRequire(import.meta.url)('playwright'); await mkdir(out, { recursive: true });
  const js = (await build({ entryPoints: [join(import.meta.dirname, 'page.js')], bundle: true, format: 'esm', target: 'es2022', write: false, define: { __GUIDE__: 'false' } })).outputFiles[0].text.replaceAll('</script', '<\\/script');
  await writeFile(join(dir, `${tag}.html`), `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#000}canvas{display:block;width:100vw;height:100vh}.opening p,.opening button,.opening .bar{display:none!important}</style><canvas id=view></canvas><div id=menu></div><script>{ let n = 7, from = () => ((n = (n * 48271) % 2147483647) / 2147483647); Math.random = () => from(); window.reseed = (f) => { from = f; }; }</script><script type=module>${js}</script>`);
  const srv = await serve(dir), b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] }), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +SCALE }); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/${tag}.html?q=${Q}${CALM ? '&calm' : ''}`); await p.waitForFunction(() => window.ready, null, { timeout: 600000 }); await p.evaluate((o) => F.load(o), names?.split(',') ?? null);
  await p.evaluate(([z, fps]) => { for (let f = 0; f < z; f++) F.pass(f / fps); }, [Math.max(0, Math.round(from * fps) - 10), fps]); // everything that happened before, without drawing it, so it joins up with the part filmed before this one
  const a = Math.round(from * fps), z = Math.round(to * fps), t0 = Date.now(); let n = 0;
  for (let f = Math.max(0, a - 10); f < z; f++) { // a little before the start, so a dissolve has something to dissolve from
    const file = join(out, `${String(f).padStart(5, '0')}.png`), next = join(out, `${String(f + 12).padStart(5, '0')}.png`); if (f >= a && existsSync(file) && existsSync(next)) { await p.evaluate((t) => F.pass(t), f / fps); continue; }
    if (!(await p.evaluate((t) => F.go(t), f / fps))) throw new Error(`It stopped at ${f / fps}`); if (f < a || existsSync(file)) continue;
    await p.screenshot({ path: file, clip: { x: 0, y: (H - PIC) / 2, width: W, height: PIC } }); if (++n % 30 === 0) console.log(tag, (f / fps).toFixed(1) + 's', ((Date.now() - t0) / 1000 / n).toFixed(1) + 's a frame', 'left: ' + Math.round(((z - f) * (Date.now() - t0)) / n / 60000) + ' min');
  }
  console.log(tag, 'done'); await b.close(); srv.close();
} else {
  const [dir, out] = args, all = (await readdir(dir)).filter((f) => f.endsWith('.png')).sort(); all.forEach((f, i) => { if (+f.slice(0, 5) !== i) throw new Error(`Frame ${i} is missing`); });
  const ff = (o) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', FPS, '-i', join(dir, '%05d.png'), '-vf', `scale=${W}:${PIC}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-an', '-map_metadata', '-1', ...o], { stdio: 'inherit' });
  const rate = process.env.RATE ?? '3500k', log = join(dir, 'pass'), x264 = ['-c:v', 'libx264', '-preset', 'veryslow', '-profile:v', 'high', '-level', '4.0', '-refs', '4', /* what older phones can play */ '-b:v', rate, '-maxrate', '8M', '-bufsize', '12M', '-g', FPS * 2, '-passlogfile', log]; ff([...x264, '-pass', '1', '-f', 'null', '-']); ff([...x264, '-pass', '2', '-movflags', '+faststart', out]); // twice, so the busy moments get what the still ones don't need
  if (TEST) ff(['-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', '-row-mt', '1', '-cpu-used', '5', out.replace(/\.mp4$/, '.webm')]);
}
