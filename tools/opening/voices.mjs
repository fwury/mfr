// Records the opening's lines ahead of time, with the same open-source voices the game uses (Phonon, Apache-2.0; see assets/voices/CREDITS.md).
// node tools/opening/voices.mjs <dir> [ids]   makes many takes of every line, measures them, and writes them as .wav with a list, best first.
// The voices can't be told how to say something, so a line is picked from takes: different voice, seed and freedom (temperature).
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import init, { Model } from '../../node_modules/phonon-tts/wasm/phonon_tts.js';

const ROOT = join(import.meta.dirname, '../..'), CACHE = join(ROOT, '.cache/voices'), LIST = JSON.parse(await readFile(join(ROOT, 'tools/voices.json'), 'utf8')), RATE = 24000;
export const LINES = {
  nine: ['Every nine minutes, somewhere in Canada, someone\'s heart stops outside a hospital.', ['delia', 'everly', 'bryony'], [3.8, 6.2]],
  waits: ['Everyone waits for somebody to do something.', ['delia', 'everly', 'bryony'], [1.9, 3.4]],
  somebody: ['Somebody does.', ['delia', 'everly', 'bryony'], [0.7, 1.5]],
  ten: ['Without CPR or a defibrillator, the chance of surviving drops about ten percent every minute.', ['delia', 'everly', 'bryony'], [4.4, 6.6]],
  coming: ['Help is coming. But you were already there.', ['delia', 'everly', 'bryony'], [2, 3.8]],
  needs: ['Someone needs first aid.', ['delia', 'everly', 'bryony'], [1, 2.2]],
  press: ['I\'m going to press hard. It\'ll hurt.', ['juniper', 'zoey', 'miles', 'trevor', 'russell'], [1.5, 2.9]],
  name: ['What\'s your name?', ['everly', 'hugh', 'bryony', 'spencer', 'trevor'], [0.6, 1.5]],
  count: ['One, two, three, four, five, six, seven, eight, nine, ten.', ['brooklyn', 'zoey'], [3, 9]],
  call: ['Hey! Over here!', ['russell', 'easton', 'micah', 'pippa'], [0.8, 2]], over2: ['OVER HERE!!', ['russell', 'easton', 'micah', 'pippa'], [0.5, 1.5]],
  over: ['Over here!', ['russell', 'easton', 'micah', 'sterling', 'pippa'], [0.5, 1.3]],
};
for (const n of 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')) LINES['n_' + n] = [n[0].toUpperCase() + n.slice(1) + '!', ['zoey'], [0.2, 0.9]]; // the count, one number at a time, so each can land on a push
const TEMPS = [0.3, 0.6, 0.9], SEEDS = [11, 23, 37, 58];
async function get(as) { const f = LIST.find((x) => x.as === as), at = join(CACHE, as); let b = await readFile(at).catch(() => null); if (!b) { b = Buffer.from(await (await fetch(f.url)).arrayBuffer()); await mkdir(join(at, '..'), { recursive: true }); await writeFile(at, b); } if (createHash('sha256').update(b).digest('hex') !== f.sha256) throw new Error(as + ' isn\'t the file we expect'); return b; }
export function wav(x, rate = RATE) { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2)); return b; }
/** Cut the silence off both ends. */
export function trim(x) { const n = 240, e = []; for (let i = 0; i + n <= x.length; i += n) { let s = 0; for (let j = 0; j < n; j++) s += x[i + j] ** 2; e.push(Math.sqrt(s / n)); } const top = Math.max(...e), on = (v) => v > top * 0.03, a = Math.max(0, e.findIndex(on) - 3), b = Math.min(e.length, e.length - [...e].reverse().findIndex(on) + 8); return x.slice(a * n, b * n); }
/** Pitch every 10 ms by autocorrelation; 0 where nobody is speaking. */
export function pitch(x, rate = RATE) { const out = [], w = Math.round(rate * 0.04), h = Math.round(rate * 0.01); for (let i = 0; i + 2 * w < x.length; i += h) { let e = 0; for (let j = 0; j < w; j++) e += x[i + j] ** 2; if (e / w < 2e-4) { out.push(0); continue; } let best = 0, at = 0; for (let lag = Math.floor(rate / 400); lag < rate / 65; lag++) { let c = 0, f = 0; for (let j = 0; j < w; j += 2) { c += x[i + j] * x[i + j + lag]; f += x[i + j + lag] ** 2; } const r = (2 * c) / Math.sqrt(e * 2 * f || 1); if (r > best) { best = r; at = lag; } } out.push(best > 0.9 ? rate / at : 0); } return out; }
export function measure(x) { const p = pitch(x).filter(Boolean).sort((a, b) => a - b), q = (k) => p[Math.floor(k * (p.length - 1))] ?? 0, raw = pitch(x).filter(Boolean), third = Math.ceil(raw.length / 4), mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1); return { secs: +(x.length / RATE).toFixed(2), mid: Math.round(q(0.5)), range: +(12 * Math.log2(q(0.9) / (q(0.1) || 1) || 1)).toFixed(1), end: +(12 * Math.log2(mean(raw.slice(-third)) / (mean(raw) || 1) || 1)).toFixed(1), peak: +x.reduce((m, v) => Math.max(m, Math.abs(v)), 0).toFixed(2) }; }

if (process.argv[1] === import.meta.filename) {
  const out = process.argv[2]; if (!out) throw new Error('Where to? node tools/opening/voices.mjs <dir>'); await mkdir(out, { recursive: true });
  await init({ module_or_path: await readFile(join(ROOT, 'node_modules/phonon-tts/wasm/phonon_tts_simd_bg.wasm')) });
  const model = await Model.load(await get('model.q8.gguf'), await get('tokenizer.json'), await get('config.json'), 'q8', 'en', 'default', undefined, 'cpu'), idx = {}, list = [];
  const only = process.argv[3]?.split(','); for (const [id, [text, who, [lo, hi]]] of Object.entries(LINES)) if (!only || only.includes(id)) for (const v of who) {
    idx[v] ??= model.add_voice(await get(`voices/${v}.bin`));
    for (const t of TEMPS) for (const s of SEEDS) {
      model.start_generation(idx[v], text, t, BigInt(s)); const parts = []; while (model.next_chunk() !== undefined) for (let f; (f = await model.generation_step()) !== undefined; ) parts.push(f); model.stop_generation();
      const x = trim(Float32Array.from(parts.flatMap((p) => [...p]))), m = measure(x), name = `${id}-${v}-t${t}-s${s}`; await writeFile(join(out, name + '.wav'), wav(x)); list.push({ id, v, t, s, ok: m.secs >= lo && m.secs <= hi, ...m, file: name + '.wav' });
    }
    console.log(id, v, 'done');
  }
  await writeFile(join(out, `list-${only?.join('+') ?? 'all'}.json`), JSON.stringify(list));
}
