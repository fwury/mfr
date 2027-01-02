// Plays calls from start to finish in a real browser, using only what the game offers on screen, and prints the marking.
//   RAW=1 OUT=/tmp/play node build.js
//   NODE_PATH=$(npm root -g) node tools/playtest/run.mjs /tmp/play wrist:sfa:3 opioid:mfr:4      condition:level:seed, and :firm or :later to have them refuse from the start or partway, or :fire for a spreading fire
// With no calls named, it plays every condition at both levels. Set PART=1/4 to share them between four runs. Needs Playwright.
// TOUCH=phone (or landscape, small, or tablet) follows the tutorial on an emulated phone, tapping only what's on the screen.
// GUIDE=1 follows the tutorial instead: it does only what the card says.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { build } from 'esbuild';
import { CONDITIONS } from '../../src/situations.js';

const { chromium, devices } = createRequire(import.meta.url)('playwright'), here = import.meta.dirname, [dir, ...named] = process.argv.slice(2), [part, of] = (process.env.PART ?? '1/1').split('/').map(Number);
const jobs = named.length ? named : Object.keys(CONDITIONS).flatMap((c, i) => [`${c}:sfa:${i * 7 + 3}`, `${c}:mfr:${i * 11 + 4}`]).filter((_, i) => i % of === part - 1);
const TYPES = { '.html': 'text/html', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const server = createServer(async (q, res) => { const p = normalize(q.url.split('?')[0]).replace(/^(\.\.[/\\])+/, ''); try { const f = p === '/' ? 'index.html' : p, b = await readFile(join(dir, f)); res.setHeader('content-type', TYPES[extname(f)] ?? 'application/octet-stream'); res.end(b); } catch { res.statusCode = 404; res.end(); } }).listen(0);
const facts = (await build({ entryPoints: [join(here, 'facts.js')], bundle: true, format: 'iife', write: false })).outputFiles[0].text;
if (process.env.TOUCH && !['phone', 'landscape', 'small', 'tablet'].includes(process.env.TOUCH)) throw new Error('TOUCH must be phone, landscape, small or tablet');
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] }), touch = process.env.TOUCH && { phone: 'iPhone 13', landscape: 'iPhone 13 landscape', small: 'iPhone SE', tablet: 'iPad (gen 7)' }[process.env.TOUCH], { defaultBrowserType, ...device } = devices[touch] ?? {}, page = await browser.newPage(touch ? { ...device, deviceScaleFactor: 1 } : { viewport: { width: 1366, height: 768 }, ignoreHTTPSErrors: true });
await page.addInitScript(() => localStorage.setItem('onscene.settings', JSON.stringify({ quality: 'low' }))); // nobody is looking, so draw as little as possible
/* VOICES=1 checks that every line is said in a voice of the speaker's own sex, in the browser's voices and the natural ones. */
if (process.env.VOICES) await page.addInitScript(() => {
  localStorage.setItem('onscene.settings', JSON.stringify({ quality: 'low', speakers: true, natural: false })); const MEN = 'easton micah miles alfie russell trevor sterling toby spencer edwin hugh reuben master_aldric'.split(' '), list = [['Samantha', 'en-US'], ['Daniel', 'en-GB'], ['Karen', 'en-AU'], ['Alex', 'en-US'], ['Monica', 'es-ES'], ['Jorge', 'es-ES'], ['Tingting', 'zh-CN'], ['Luciana', 'pt-BR'], ['Majed', 'ar-001']].map(([name, lang]) => ({ name, lang, voiceURI: name })); window.heard = [];
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => list, cancel() {}, speaking: false, speak(u) {
    const O = window.__on, who = O && [...O.npcs, ...(O.mci?.list ?? []).map((c, i) => ({ id: 'casualty', h: c.h }))].find((n) => n.h?.talk === 1.2), p = who?.h.person; if (who) who.h.talk = 1.19; /* so the next speaker isn't taken for them */ setTimeout(() => u.onend?.(), 20); if (!p) return;
    const sex = /Daniel|Alex|Jorge|Majed/.test(u.voice?.name) ? 'male' : 'female', own = O.V.castOf(who.id).own?.voice; window.heard.push({ id: who.partner ? 'partner' : who.id, sex: p.sex, text: u.text, ok: sex === p.sex && p.look.skin[1] === (sex === 'male' ? 'm' : 'f') && (who.id === 'casualty' || MEN.includes(own) === (sex === 'male')), voice: `${u.voice?.name}, ${own}` }); } } });
});
page.on('pageerror', (e) => console.log('ERROR', e.message));
await page.goto(`http://localhost:${server.address().port}/#test`); await page.waitForFunction(() => window.__on && !document.getElementById('go').disabled, null, { timeout: 120000 });
await page.evaluate(() => { window.__on.manual(true); window.__on.S.set.look = 'drag'; const later = window.setTimeout.bind(window); window.__st = later; window.setTimeout = (f, t, ...a) => later(f, (t || 0) / 12, ...a); });
if (process.env.DUMP) await page.evaluate(() => { window.DUMP = 1; }); await page.click('#ground'); await page.addScriptTag({ content: facts }); for (const f of ['rescuer.js', 'follow.js', 'touch.js']) await page.addScriptTag({ path: join(here, f) });
let failed = 0;
for (const j of jobs) {
  const [cond, level, seed, firm] = j.split(':'); let r; try { r = await Promise.race([page.evaluate((o) => (o.touch ? window.playTouch(o) : o.guide ? window.playGuide(o) : window.playCall(o)), { cond, level, seed: +(seed ?? 5), firm, diff: process.env.DIFF, guide: !!process.env.GUIDE, touch: !!process.env.TOUCH }), new Promise((_, no) => setTimeout(() => no(new Error('took too long')), +(process.env.LIMIT ?? 120) * 1000))]); } catch (e) { r = { cond, level, seed, dead: (e.stack ?? e.message).slice(0, 700) }; }
  if (!r.pass) failed++;
  if (process.env.VOICES) { const h = await page.evaluate(() => window.heard.splice(0)), bad = h.filter((x) => !x.ok); console.log(`VOICES ${bad.length ? 'WRONG' : 'right'}: ${h.length} lines by ${[...new Set(h.map((x) => `${x.id} (${x.sex}, ${x.voice})`))].join('; ')}`); bad.slice(0, 8).forEach((x) => console.log('     ' + JSON.stringify(x))); if (bad.length) failed++; }
  console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.total ?? '-'} ${r.cond} ${r.level} seed ${r.seed}, ${r.place ?? ''} ${r.pose ?? ''}/${r.loc ?? ''}, ended ${r.end ?? r.dead} after ${r.mins ?? '?'} min`);
  for (const [k, v] of [['critical', r.crit], ['not credited', r.left], ['notes', r.notes]]) if (v?.length) console.log(`     ${k}: ${v.join('; ')}`); if (process.env.LOG) console.log('     ' + r.log + (r.happened ? '\n     happened: ' + r.happened.join('; ') + '\n     chat: ' + JSON.stringify(r.chat) : ''));
}
console.log(`${jobs.length - failed} of ${jobs.length} passed`); await browser.close(); server.close(); process.exit(failed ? 1 : 0);
