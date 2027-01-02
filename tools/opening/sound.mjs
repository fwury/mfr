// Mixes the opening's whole soundtrack into one small file: node tools/opening/sound.mjs <takes dir> <recordings dir> <out.mp3>
// takes: from tools/opening/voices.mjs. recordings: the CC0 clips listed in assets/opening/CREDITS.md, as <number>.wav. The rest is made here, from noise and tones. No music.
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { T, SAID, LENGTH, BEAT, pushes } from '../../src/opening-script.js';
import { wav } from './voices.mjs';

const SR = 44100, N = Math.ceil((LENGTH + 1) * SR), [, , TAKES, REC, OUT] = process.argv, ROOT = join(import.meta.dirname, '../..'), around = (k) => join(ROOT, `assets/sounds/around/${k}.mp3`), PICK = JSON.parse(await readFile(join(import.meta.dirname, 'picked.json'), 'utf8'));
const mix = [new Float32Array(N), new Float32Array(N)], wet = [new Float32Array(N), new Float32Array(N)];
const db = (v) => 10 ** (v / 20), rnd = ((s) => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0) / 2 ** 32)(77), noise = () => rnd() * 2 - 1;
const decode = (f, ss = 0, len = 60, chain = 'anull') => { const b = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(ss), '-t', String(len), '-i', f, '-af', chain, '-ac', '2', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }), x = new Float32Array(b.buffer, b.byteOffset, b.length >> 2), n = x.length >> 1; return [0, 1].map((c) => Float32Array.from({ length: n }, (_, i) => x[i * 2 + c])); };
const env = (pts) => (t) => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t < pts[i][0]) { const u = (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u * u * (3 - 2 * u); } return pts.at(-1)[1]; };
/** Lay a sound down. v: dB, pan: -1 to 1, room: dB of it that goes to the reverb, e: loudness over film time. */
function put(x, t, v = 0, { pan = 0, room = -60, e = null, fade = 0.005 } = {}) { const [l, r] = x.length === 2 && x[0].length !== undefined ? x : [x, x], a = db(v), i0 = Math.round(t * SR), n = l.length, f = fade * SR, L = Math.cos((pan + 1) * Math.PI / 4) * 1.414, R = Math.sin((pan + 1) * Math.PI / 4) * 1.414, w = db(room); for (let i = 0; i < n; i++) { const j = i0 + i; if (j < 0 || j >= N) continue; const g = a * Math.min(1, i / f, (n - i) / f) * (e ? e(j / SR) : 1); mix[0][j] += l[i] * g * L; mix[1][j] += r[i] * g * R; wet[0][j] += l[i] * g * w * L; wet[1][j] += r[i] * g * w * R; } }
const make = (secs, f) => Float32Array.from({ length: Math.round(secs * SR) }, (_, i) => f(i / SR, i));
/** A filter that rings at one pitch. f may change with time. */
function band(x, f, q, kind = 'bp') { let lo = 0, bd = 0; const fq = typeof f === 'function' ? f : () => f; return x.map((v, i) => { const g = Math.tan(Math.PI * Math.min(fq(i / SR), SR * 0.45) / SR), k = 1 / q, a = 1 / (1 + g * (g + k)), v1 = a * (bd + g * (v - lo)), v2 = lo + g * v1; bd = 2 * v1 - bd; lo = 2 * v2 - lo; return kind === 'lp' ? v2 : kind === 'hp' ? v - k * v1 - v2 : v1; }); }
function bed(k, v, pts, ss = 0, chain) { const e = env(pts), a = Math.max(0, pts[0][0]), b = Math.min(LENGTH + 1, pts.at(-1)[0]); put(decode(around(k), ss, b - a, chain), a, v, { e, fade: 0.05 }); }

/* ---------- the beat ---------- soft and low, two parts like a heart's */
const thud = (f, d, soft) => make(d * 4, (t) => Math.sin(2 * Math.PI * (f * t + (f * 0.55) * 0.03 * (1 - Math.exp(-t / 0.03)))) * Math.exp(-t / d) * Math.min(1, t / (soft ? 0.012 : 0.004)));
const beat = (t, v) => { put(thud(52, 0.085, true), t, v, { room: -14 }); put(band(make(0.09, (u) => noise() * Math.exp(-u / 0.018)), 190, 0.8, 'lp'), t, v - 5, { room: -16 }); put(thud(64, 0.05, true), t + 0.19, v - 8, { room: -16 }); };
for (let i = 0; T.stop - 0.15 - i * BEAT > 0.3; i++) beat(T.stop - 0.15 - i * BEAT, -7 - Math.max(0, i - 4) * 1.2);
const cloth = () => band(make(0.16, (u) => noise() * Math.sin(Math.PI * Math.min(1, u / 0.16)) ** 2), 1500, 0.7), push = (t, v) => { beat(t + 0.06, v); put(cloth(), t, v - 15, { pan: 0.05, room: -18 }); };
pushes(T.push, T.clear - 0.1).forEach((t, i) => push(t, i ? -7.5 : -2.5)); pushes(T.queenAgain - 0.4, T.takeOver).forEach((t) => push(t, -8)); pushes(T.takeOver + 0.3, T.gloves[1]).forEach((t) => beat(t + 0.06, -9 - Math.max(0, t - 45) * 2.1));

/* ---------- places ---------- */
bed('wind', -3, [[0, 0], [1.5, 0.8], [5.1, 1], [6.4, 1.3], [7.1, 0]], 3); bed('waves', -14, [[0, 0], [1.2, 0.9], [4, 0.3], [5.5, 0]], 2); bed('citynight', -14, [[2, 0], [5, 0.5], [6.9, 1], [7.15, 0]], 4);
// everything stops: a breath of air in, then almost nothing
put(band(make(1.9, (t) => noise() * (t / 1.9) ** 3), (t) => 250 + 2600 * (t / 1.9) ** 2, 1.1), 5.15, -9, { room: -12, fade: 0.03 }); const hush = (a, b, v = -30) => put(band(make(b - a, () => noise()), 240, 1.2), a, v, { fade: 0.4, room: -10 }); hush(7, T.push + 0.1); hush(T.food, T.out + 0.1);
bed('traffic', -5, [[T.push - 0.02, 0], [T.push + 0.35, 1.15], [15, 0.75], [T.clear, 0.55], [T.shock, 0.3], [T.shock + 0.25, 0]], 6); bed('plaza', -9, [[T.push, 0], [T.push + 0.5, 1], [17, 0.6], [T.clear, 0.35], [T.shock + 0.2, 0]], 4);
bed('works', -12, [[T.site - 0.1, 0], [T.site + 0.5, 1], [T.food - 0.6, 0.8], [T.food + 0.1, 0]], 7); bed('cafe', -7, [[T.out - 0.05, 0], [T.breath + 0.5, 1], [34.6, 1], [T.crash + 0.3, 0]], 3); bed('hall', -14, [[T.out, 0], [T.breath + 0.4, 1], [T.crash + 0.3, 0]], 9);
bed('rain', -3, [[T.crash - 0.5, 0], [T.crash + 0.3, 1], [38.5, 0.85], [T.back + 0.9, 1.2], [T.queenAgain, 0]], 5); bed('highway', -17, [[T.crash, 0], [T.crash + 1, 1], [T.back + 1, 0]], 12);
bed('traffic', -9, [[T.pass - 0.2, 0], [T.queenAgain, 1], [45, 0.7], [T.park + 0.5, 0]], 2); bed('plaza', -12, [[T.pass, 0], [T.queenAgain, 1], [T.park + 0.4, 0]], 14); bed('wind', -12, [[45, 0], [T.park + 0.3, 1], [48, 0.3], [51, 0]], 15); bed('birds', -8, [[T.park - 0.2, 0], [T.park + 1.6, 1], [51, 0.9], [LENGTH + 0.9, 0]], 2);

/* ---------- things that happen ---------- */
const rec = (n, ss, len, chain) => decode(join(REC, n + '.wav'), ss, len, chain), step = (t, v, pan) => { put(thud(95, 0.022), t, v, { pan, room: -16 }); put(band(make(0.07, (u) => noise() * Math.exp(-u / 0.014)), 900 + rnd() * 500, 0.8), t, v + 2, { pan, room: -14 }); };
[T.rise, T.rise + 0.52, T.rise + 1.02].forEach((t, i) => step(t, -15 + i * 2, -0.35 + i * 0.15)); put(cloth(), T.kneel - 0.1, -17, { room: -12 }); put(thud(80, 0.04), T.kneel + 0.12, -13, { room: -12 }); put(cloth(), T.hands, -20, { room: -12 });
put(rec('231270', 4.62, 3.6, 'highpass=f=250'), T.push + 0.03, 7, { e: env([[T.push, 1], [15, 0.6], [16.5, 0]]), pan: 0.3, room: -14 }); // the pigeons
put(band(make(0.3, (t) => noise() * Math.exp(-t / 0.05)), 1400, 0.6), T.push + 0.28, -9, { pan: -0.4, room: -14 }); for (let i = 0; i < 9; i++) { const f = 900 + rnd() * 1600; put(make(0.05, (t) => Math.sin(2 * Math.PI * (f * t + f * 4 * t * t)) * Math.exp(-t / 0.012)), T.push + 0.3 + rnd() * 0.3, -20, { pan: -0.4, room: -14 }); } // the coffee lands
for (let i = 0; T.run + i * 0.31 < T.arrive; i++) step(T.run + i * 0.31, -22 + (i / 8) * 9, 0.75 - i * 0.08);
const tone = (f, d, v, t, o) => put(make(d, (u) => (Math.sin(2 * Math.PI * f * u) + 0.25 * Math.sin(6 * Math.PI * f * u)) * Math.min(1, u / 0.004, (d - u) / 0.01)), t, v, o);
for (const t of T.pads) { put(band(make(0.22, (u) => noise() * (u / 0.22) * (rnd() > 0.5 ? 1 : 0.2)), 2600, 0.7), t - 0.34, -19, { pan: 0.15 }); put(thud(120, 0.03), t, -14); } tone(960, 0.12, -19, 19.1, { room: -14 }); tone(960, 0.12, -19, 19.3, { room: -14 });
put(make(1.75, (t) => { const u = t / 1.75, ph = 2 * Math.PI * (380 * t + 620 * t * t * 0.5 / 1.75 * 2); return (Math.sin(ph) * 0.6 + Math.sin(2 * ph) * 0.2) * u ** 0.7; }), T.clear + 0.3, -24, { room: -12, fade: 0.05 }); for (let i = 0; i < 6; i++) tone(1480, 0.07, -21, T.shock - 0.62 + i * 0.1, { room: -14 });
put(thud(44, 0.2), T.shock, 1, { room: -8 }); put(band(make(0.06, (t) => noise() * Math.exp(-t / 0.01)), 2400, 0.7), T.shock, -7, { room: -8 }); put(band(make(1, (t) => noise() * Math.exp(-t / 0.28)), (t) => 5200 * Math.exp(-t * 3) + 300, 0.9), T.shock, -14, { room: -8 });
put(cloth(), T.site + 0.25, -12); put(cloth(), T.site + 0.55, -15); put(rec('317478', 2.45, 1.1, 'lowpass=f=5000'), 27.9, -15, { room: -22 }); // they breathe through it
T.blows.forEach((t) => { put(thud(88, 0.05), t, -3, { room: -9 }); put(band(make(0.09, (u) => noise() * Math.exp(-u / 0.016)), 700, 0.6), t, -5, { room: -9 }); }); T.thrusts.forEach((t, i) => { put(cloth(), t - 0.1, -9, { room: -12 }); put(thud(62, 0.07), t, -6, { room: -12 }); if (i < 2) put(rec('252236', 0.03, 0.4, 'lowpass=f=3000'), t + 0.02, -24, { room: -12 }); });
put(rec('399624', 1.02, 0.35), T.out - 0.03, -6, { room: -12 }); put(band(make(0.05, (u) => noise() * Math.exp(-u / 0.008)), 1100, 2), T.out + 0.42, -17, { pan: 0.3, room: -12 }); put(rec('157835', 0.82, 1.5), T.breath, -1, { room: -12, fade: 0.03 });
for (let t = T.crash + 0.3, i = 0; t < T.back + 0.2; t += 0.36, i++) put(band(make(0.03, (u) => noise() * Math.exp(-u / 0.004)), i % 2 ? 1900 : 2500, 3), t, -25, { pan: 0.35 }); // the hazard lights
{ // the ambulance: it comes up from behind, and its pitch falls as it's passed
  const a = 39.2, b = 46.2, gone = (t) => Math.abs(t - T.pass), dop = (t) => 1 - 0.055 * Math.tanh((t - T.pass) * 2.6); let ph = 0; const x = make(b - a, (u) => { const t = u + a, sw = t < T.pass - 0.4 || t > 42.6 ? 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.27 * (t - a) - 1) : 0.5 + 0.5 * Math.sin(2 * Math.PI * 3 * (t - a)), f = (620 + 700 * sw) * dop(t); ph += (2 * Math.PI * f) / SR; return Math.tanh(1.6 * (Math.sin(ph) + 0.35 * Math.sin(2 * ph) + 0.2 * Math.sin(3 * ph))) * 0.6; });
  put(band(x, (u) => 700 + 2600 * Math.exp(-gone(u + a) * 1.3), 0.7, 'lp'), a, -8, { e: (t) => 0.9 / (1 + 2.6 * gone(t) ** 1.5) * (t > 44.3 ? Math.max(0, 1 - (t - 44.3) / 1.2) : 1) * Math.min(1, (t - a) / 1), pan: -0.1, room: -12, fade: 0.1 }); put(band(make(3, () => noise()), 300, 0.7, 'lp'), T.pass - 1.5, -5, { e: (t) => Math.exp(-((t - T.pass) ** 2) / 0.18), room: -14 });
}
for (let i = 0; i < 5; i++) step(42.5 + i * 0.3, -17 + i, 0.5 - i * 0.1); put(rec('317478', 2.45, 1.3, 'lowpass=f=6000'), T.sit + 0.1, -9, { room: -16 });
T.gloves.forEach((t, i) => { put(band(make(0.5, (u) => noise() * (0.3 + 0.7 * Math.abs(Math.sin(u * 47))) * Math.sin(Math.PI * u / 0.5)), (u) => 1700 + 900 * u, 1.6), t - 0.52, -17, { pan: i ? 0.25 : -0.25 }); put(band(make(0.06, (u) => noise() * Math.exp(-u / 0.007)), 1900, 1), t, -5, { pan: i ? 0.25 : -0.25, room: -20 }); put(thud(210, 0.014), t, -9, { pan: i ? 0.25 : -0.25 }); });

/* ---------- what makes it a film ---------- the held breath, the blow that starts the world, and air that moves with the camera */
put(rec('317478', 2.45, 0.9, 'lowpass=f=4200'), 10.35, -21, { room: -20 }); put(rec('317478', 2.45, 1.0, 'lowpass=f=4200'), 11.9, -17, { room: -20 }); // in the silence, only her breathing
put(band(make(0.75, (t) => noise() * (t / 0.75) ** 4), (t) => 180 + 1500 * (t / 0.75) ** 3, 0.8), T.push - 0.72, -11, { room: -12, fade: 0.004 }); put(make(1.5, (t) => Math.sin(2 * Math.PI * (34 * t + 3.2 * (1 - Math.exp(-t * 9)))) * Math.exp(-t / 0.42) * Math.min(1, t / 0.006)), T.push + 0.06, 1, { room: -10 }); // time starts again
for (const t of [T.push + 0.95, T.push + 1.22]) for (const [f, v] of [[1180, 0], [2390, -7], [3560, -13]]) put(make(0.9, (u) => Math.sin(2 * Math.PI * f * u) * Math.exp(-u / 0.2) * Math.min(1, u / 0.002)), t, -27 + v, { pan: 0.55, room: -10 }); // a streetcar's gong
const whoosh = (t, v, hi = 1800, d = 0.9) => put(band(make(d, (u) => noise() * Math.exp(-(((u - d * 0.55) / (d * 0.2)) ** 2))), (u) => 240 + hi * Math.exp(-(((u - d * 0.55) / (d * 0.25)) ** 2)), 0.9), t - d * 0.55, v, { room: -16 }); whoosh(T.food, -17); whoosh(T.crash, -19, 1100); whoosh(41.65, -11, 2600, 0.7); whoosh(T.park, -14, 1500, 1.3);
put(make(1.6, (t) => Math.sin(2 * Math.PI * 3150 * t) * Math.exp(-t / 0.5) * Math.min(1, t / 0.02)), T.shock + 0.1, -36, { room: -14 }); // ears ringing a little, out of the white

/* ---------- she counts ---------- out loud, on every push, and as loud as she is near. How far the camera is from her, in metres, over the film */
const FAR = env([[T.push, 1.55], [14.5, 2], [16.2, 2.5], [17.6, 1.75], [18.7, 1.35], [19.7, 1.25], [21.1, 1.3], [T.clear, 2], [41.6, 30], [42.3, 7.6], [43, 3], [43.9, 1.6], [45, 1.5]]), NUM = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' '), best = {};
for (const n of NUM) { let top = null; for (const t of ['0.3', '0.6', '0.9']) for (const sd of [11, 23, 37, 58]) { const f = join(TAKES, `n_${n}-zoey-t${t}-s${sd}.wav`), b = await readFile(f).catch(() => null); if (!b) continue; const secs = (b.length - 44) / 48000; if (secs > 0.16 && (!top || Math.abs(secs - 0.4) < Math.abs(top.secs - 0.4))) top = { f, secs }; } best[n] = top; }
const shout = (t, n, v = -21) => { const q = best[NUM[n - 1]]; if (!q) return; const d = FAR(t), dull = Math.max(1800, 9000 - 900 * d); put(decode(q.f, 0, 2, `${q.secs > 0.46 ? `atempo=${(q.secs / 0.46).toFixed(3)},` : ''}highpass=f=170,lowpass=f=${dull.toFixed(0)},loudnorm=I=-18:TP=-2,aresample=${SR}`), t + 0.02, v + 12 - 20 * Math.log10(d), { pan: -0.12, room: -14 - d, fade: 0.01 }); };
pushes(T.push, T.clear - 0.1).forEach((t, i) => i && shout(t, i + 1)); pushes(41.9, T.takeOver - 0.1).forEach((t, i) => shout(t, i + 9));

/* ---------- the words ---------- everything else makes way for them */
const loud = {}, duck = new Float32Array(N).fill(1), voice = [new Float32Array(N), new Float32Array(N)], SHAPE = { name: 'highpass=f=90,lowpass=f=9000', over: 'highpass=f=260,equalizer=f=2400:t=q:w=1:g=5', press: 'highpass=f=100' };
for (const s of SAID) {
  const p = PICK[s.id], x = decode(join(TAKES, p.file), 0, 12, `${p.speed || p.pitch ? `asetrate=24000*${p.pitch ?? 1},atempo=${(p.speed ?? 1) / (p.pitch ?? 1)},` : ''}aresample=${SR},${SHAPE[s.id] ?? 'highpass=f=75,equalizer=f=180:t=q:w=1:g=1.5'}`)[0]; let e = 0, n = 0; for (const v of x) if (Math.abs(v) > 0.01) { e += v * v; n++; } const g = db((p.db ?? -19) - 10 * Math.log10(e / n)), i0 = Math.round(s.t * SR), far = { over: 0.5, name: 0.06, press: 0.12 }[s.id] ?? 0.05;
  if (s.who) { const e = []; for (let i = 0; i < x.length; i += SR / 30) { let q = 0; for (let j = 0; j < SR / 30; j++) q += (x[Math.round(i) + j] ?? 0) ** 2; e.push(Math.sqrt(q / (SR / 30))); } const top = Math.max(...e); loud[s.id] = e.map((v) => +(v / top).toFixed(2)); }
  for (let i = 0; i < x.length; i++) { const j = i0 + i; if (j >= N) break; for (const c of [0, 1]) { voice[c][j] += x[i] * g; wet[c][j] += x[i] * g * far; } } const a = i0 - SR * 0.15, b = i0 + x.length + SR * 0.1; for (let j = Math.max(0, Math.round(a)); j < Math.min(N, b + SR * 0.5); j++) duck[j] = Math.min(duck[j], j < i0 ? 1 - 0.45 * (j - a) / (i0 - a) : j < b ? 0.55 : 0.55 + 0.45 * (j - b) / (SR * 0.5)); console.log(s.id.padEnd(9), s.t.toFixed(2), 'to', (s.t + x.length / SR).toFixed(2));
}
/* ---------- a small room, and out ---------- */
for (const c of [0, 1]) { const out = new Float32Array(N), D = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => d + c * 23), B = D.map((d) => new Float32Array(d)), lp = D.map(() => 0), P = [225, 556].map((d) => new Float32Array(d + c * 11)); for (let i = 0; i < N; i++) { let y = 0; for (let k = 0; k < D.length; k++) { const j = i % D[k], o = B[k][j]; lp[k] += 0.55 * (o - lp[k]); B[k][j] = wet[c][i] * 0.2 + lp[k] * 0.82; y += o; } for (const p of P) { const j = i % p.length, o = p[j]; p[j] = y + o * 0.5; y = o - y; } out[i] = y; } for (let i = 0; i < N; i++) mix[c][i] = (mix[c][i] * duck[i] + voice[c][i] + out[i] * 0.55); }
let top = 0; for (const c of mix) for (const v of c) top = Math.max(top, Math.abs(v)); console.log('loudest before the limiter', top.toFixed(2));
const both = new Float32Array(N * 2); for (let i = 0; i < N; i++) for (const c of [0, 1]) both[i * 2 + c] = mix[c][i] * Math.min(1, (LENGTH + 0.9 - i / SR) / 1.2 > 0 ? (LENGTH + 0.9 - i / SR) / 1.2 : 0);
const pcm = Buffer.from(both.buffer); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-18:TP=-1.5:LRA=14:linear=true,alimiter=limit=0.84:level=false', '-ar', String(SR), '-b:a', '96k', '-map_metadata', '-1', OUT], { input: pcm, maxBuffer: 1 << 28 });

await writeFile(join(ROOT, 'src/opening-loud.js'), `// How loud each spoken line is, thirty times a second, so mouths can follow it. Written by tools/opening/sound.mjs.\nexport const LOUD = ${JSON.stringify(loud)};\n`);
