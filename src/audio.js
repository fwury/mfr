// Sound. What you do is synthesised; lungs and the places around you are recordings. There is no music.
let ctx, out, vol = 0.7, amount = 0.6, around, bed, far;
export const setVolume = (v) => { vol = v; if (out) out.gain.setTargetAtTime(v, ctx.currentTime, 0.05); };
/** How loud the places around you are, apart from everything else. */
export const setAround = (v) => { amount = v; if (bed) bed.gain.setTargetAtTime(v * 1.6, ctx.currentTime, 0.1); };
const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
export function start() {
  if (ctx) return ctx.resume();
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' }); // a little slack, so a busy moment on screen doesn't break up the sound
    const lid = ctx.createDynamicsCompressor(); lid.threshold.value = -10; lid.ratio.value = 6; lid.connect(ctx.destination); // so a shout over a siren never crackles
    out = gain(vol, lid); around = gain(1, out); bed = gain(amount * 1.6, around); far = gain(1, out); ambience(amb, scape);
  } catch { ctx = null; }
}
/* What a place sounds like: quiet recordings underneath, and the sounds that mean something: a car coming, a machine running, an alarm. */
let amb = {}, scape = {}, layers = [], beds = new Map(), beeps;
const LAYER = { traffic: [150, 0.5, 0.29, 0], engine: [95, 5, 0.34, 1], fire: [420, 0.7, 0.16, 1], hiss: [6200, 0.8, 0.12, 1] }; // [Hz, sharpness, volume, how loud it starts]
export function ambience(spec = {}, sounds = {}) {
  amb = spec; scape = sounds; if (!ctx) return; layers.forEach((l) => { l.n.stop(); l.g.disconnect(); }); layers = []; clearInterval(beeps); siren(0);
  for (const [k, [freq, q, loud, from]] of Object.entries(LAYER)) {
    const v = spec[k]; if (!v) continue; const n = noise(3), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = loud * v * from; n.connect(f).connect(g).connect(around); n.start(); layers.push({ k, g, n, v: loud * v });
  }
  if (spec.alarm) { const a = () => [0, 0.16, 0.32, 0.48].forEach((t) => tone(3100, 3100, 0.1, 0.035, 'square', t, around)); a(); beeps = setInterval(a, 5200); }
  for (const [k, b] of beds) if (!sounds[k]) { beds.delete(k); fade(b); }
  for (const [k, v] of Object.entries(sounds)) { const b = beds.get(k); if (b) { b.v = v; b.g?.gain.setTargetAtTime(v, ctx.currentTime, 1); } else lay(k, v); }
}
const fade = (b) => { b.gone = true; clearTimeout(b.drift); if (!b.g) return; b.g.gain.setTargetAtTime(0, ctx.currentTime, 0.5); b.s.stop(ctx.currentTime + 3); };
/** One background recording, round and round. It starts somewhere different each time, and its loudness wanders a little, so it doesn't sound like a loop. */
async function lay(k, v) {
  const b = { v }; beds.set(k, b); const buf = await recording(k); if (!buf || b.gone || !ctx) return;
  b.g = gain(0, bed); b.s = ctx.createBufferSource(); b.s.buffer = buf; b.s.loop = true; b.s.connect(b.g); b.s.start(0, Math.random() * buf.duration); b.g.gain.setTargetAtTime(v, ctx.currentTime, 1.2);
  const drift = () => { b.g.gain.setTargetAtTime(b.v * (0.7 + Math.random() * 0.45), ctx.currentTime, 3); b.drift = setTimeout(drift, 7000 + Math.random() * 9000); }; b.drift = setTimeout(drift, 6000);
}
const kept = {};
/** A recording with its end blended into its beginning, so it never clicks when it comes round. */
function recording(k) {
  return (kept[k] ??= fetch(`assets/sounds/around/${k}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((a) => ctx.decodeAudioData(a)).then((raw) => {
    const sr = raw.sampleRate, skip = Math.floor(sr * 0.12), lap = Math.floor(sr * 2.5), n = raw.length - 2 * skip - lap, b = ctx.createBuffer(raw.numberOfChannels, n, sr);
    for (let c = 0; c < raw.numberOfChannels; c++) { const x = raw.getChannelData(c).subarray(skip), y = b.getChannelData(c); y.set(x.subarray(0, n)); for (let i = 0; i < lap; i++) { const f = (i / lap) * Math.PI / 2; y[i] = x[i] * Math.sin(f) + x[n + i] * Math.cos(f); } }
    return b;
  }).catch(() => { delete kept[k]; return null; }));
}
const level = (k, v) => { const l = layers.find((x) => x.k === k); if (l && ctx) l.g.gain.setTargetAtTime(l.v * v, ctx.currentTime, 0.12); };
/** Silent on an empty road, louder as a car comes closer. */
export const passing = (v) => level('traffic', v);
/** The machine has been switched off. */
export const machineOff = () => level('engine', 0);
/** The gas has been shut off. */
export const gasOff = () => level('hiss', 0);
let hushed = 1, talking = 0, still = false;
/** In the menu the whole place is silent. */
export function pause(on) { still = on; if (!ctx) return; if (on) lungOff(); for (const [g, v] of [[around, hushed], [far, hushed < 0.2 ? 0.22 : Math.max(hushed, 0.5)]]) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(on ? 0 : v, ctx.currentTime, on ? 0.06 : 0.3); } }
/** Everything around you fades back while you listen, talk or pause: 1 is all of it. A siren fades too, but not as far. It goes quiet quickly, and comes back slowly. */
export function listening(v) { if (!ctx || still || v === hushed) return; const slow = v > hushed ? 0.9 : 0.18; hushed = v; around.gain.setTargetAtTime(v, ctx.currentTime, slow); far.gain.setTargetAtTime(v < 0.2 ? 0.22 : Math.max(v, 0.5), ctx.currentTime, slow); }
/** Whether anyone is speaking out loud. */
export const speaking = () => talking > 0;
/* An ambulance on its way. Real sirens are electronic too: one tone, swept slowly up and down, then quickly as it gets close. */
let horn = null;
/** v: 0 is none, 1 is outside the door. inside: heard through walls. */
export function siren(v, inside) {
  if (!ctx) return; const t = ctx.currentTime;
  if (!v) { if (horn) { const h = horn; horn = null; h.o.frequency.cancelScheduledValues(t); h.sweep.gain.setTargetAtTime(0, t, 0.05); h.o.frequency.setTargetAtTime(300, t, 0.35); h.g.gain.setTargetAtTime(0, t, 0.25); [h.o, h.lfo].forEach((x) => x.stop(t + 2)); } return; }
  if (!horn) {
    const g = gain(0, far), f = ctx.createBiquadFilter(), o = ctx.createOscillator(), lfo = ctx.createOscillator(), sweep = ctx.createGain(), late = ctx.createDelay(1), wet = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 1010; lfo.type = 'triangle'; lfo.frequency.value = 0.21; sweep.gain.value = 420; f.type = 'lowpass'; f.Q.value = 0.8; f.frequency.value = 500; late.delayTime.value = 0.27; wet.gain.value = 0.35;
    lfo.connect(sweep).connect(o.frequency); o.connect(f); f.connect(g); f.connect(late); late.connect(wet); wet.connect(late); wet.connect(g); o.start(); lfo.start(); horn = { o, lfo, sweep, f, g };
  }
  horn.g.gain.setTargetAtTime(v * (inside ? 0.05 : 0.105), t, 0.6); horn.f.frequency.setTargetAtTime((inside ? 420 : 600) + v * v * (inside ? 700 : 2600), t, 0.6); horn.lfo.frequency.setTargetAtTime(v > 0.62 && v < 0.85 ? 2.9 : 0.21, t, 0.05);
}
/** It pulls up: brakes, then two doors. */
export function pullUp(inside) { if (!ctx) return; siren(0); if (inside) return; hiss(0.7, 0.07, 1500, 0.8, 0.5, 'bandpass', far); for (const s of [1.5, 1.95]) { hiss(0.1, 0.35, 210, 0.7, s, 'lowpass', far); tone(100, 55, 0.1, 0.2, 'triangle', s, far); } }
/* Lung sounds: real recordings, one breath each. Who made them is in assets/sounds/CREDITS.md. */
const clips = {}; let under = null;
export function loadLungs(list) { if (!ctx) return; for (const [k, n] of Object.entries(list)) for (let i = 1; i <= n; i++) { const id = k + i; clips[id] ??= fetch(`assets/sounds/${id}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).then((b) => (clips[id] = b)).catch(() => { delete clips[id]; }); } }
/** Lift the stethoscope off. */
export function lungOff() { if (!under) return; const { s, g } = under; under = null; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); s.stop(ctx.currentTime + 0.2); }
/** One breath under the stethoscope. v: loudness, period: seconds until the next breath, cloth: heard through clothing. */
export function lung(id, v, period, cloth) {
  lungOff(); if (!ctx) return; if (cloth) for (let i = 0; i < 3; i++) hiss(0.08 + Math.random() * 0.12, 0.05 + Math.random() * 0.05, 1500 + Math.random() * 1800, 0.8, Math.random() * Math.min(2, period * 0.7));
  const b = clips[id]; if (!(b instanceof AudioBuffer) || v <= 0) return; const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), t = ctx.currentTime;
  s.buffer = b; s.playbackRate.value = Math.max(0.94, Math.min(1.3, b.duration / period)) * (0.98 + Math.random() * 0.04); f.type = 'lowpass'; f.frequency.value = cloth ? 420 : 2000; g.gain.value = v * (cloth ? 0.4 : 1); s.connect(f).connect(g).connect(out); s.start(t);
  under = { s, g }; s.onended = () => { if (under?.s === s) under = null; };
}
function noise(sec) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b; return s;
}
function tone(f0, f1, dur, gain, type = 'sine', at = 0, to = out) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.012, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(dur, gain, freq, q = 0.8, at = 0, type = 'bandpass', to = out) {
  if (!ctx) return;
  const t = ctx.currentTime + at, s = noise(dur + 0.05), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(to); s.start(t); s.stop(t + dur);
}
export const sfx = {
  /** A button, felt more than heard. */
  tap: () => tone(620, 430, 0.035, 0.035, 'triangle'),
  pulse: (s = 1) => { tone(72, 44, 0.13, 0.5 * s); tone(58, 38, 0.11, 0.24 * s, 'sine', 0.16); },
  compress: () => { tone(95, 50, 0.09, 0.35); hiss(0.07, 0.05, 700); },
  breathIn: () => hiss(0.9, 0.09, 900, 0.7), breathe: (d) => hiss(0.8, 0.012 * d, 1200, 0.6),
  cloth: () => hiss(0.28, 0.09, 2400), snip: () => { hiss(0.05, 0.18, 5200, 2); hiss(0.05, 0.14, 4300, 2, 0.12); },
  tape: () => hiss(0.5, 0.08, 3300, 1.4), glove: () => { hiss(0.2, 0.08, 1700); tone(300, 90, 0.05, 0.16, 'triangle', 0.2); },
  zip: () => hiss(0.42, 0.12, 3800, 3), step: () => hiss(0.09, 0.035, 320, 0.7, 0, 'lowpass'),
  key: () => tone(1240, 1240, 0.05, 0.06), dial: () => [9, 1, 1].forEach((_, i) => tone([852, 697, 697][i], [852, 697, 697][i], 0.14, 0.08, 'sine', i * 0.2)),
  beep: () => tone(980, 980, 0.12, 0.12, 'square'), charge: () => tone(300, 1500, 1.6, 0.05, 'sawtooth'),
  shock: () => { tone(160, 38, 0.22, 0.8, 'sawtooth'); hiss(0.12, 0.3, 1800); }, write: () => hiss(0.16, 0.05, 3000, 2),
  grind: () => { for (let i = 0; i < 5; i++) hiss(0.045, 0.16, 900 + Math.random() * 900, 4, i * 0.045 + Math.random() * 0.02); tone(130, 70, 0.1, 0.12, 'triangle'); },
  pop: () => { tone(260, 700, 0.06, 0.3, 'triangle'); hiss(0.5, 0.16, 900, 1.2, 0.08); hiss(0.3, 0.2, 700, 1.4, 0.75); hiss(0.26, 0.18, 800, 1.4, 1.2); },
  cough: () => { for (const t of [0, 0.3]) { hiss(0.13, 0.32, 720, 1.3, t); tone(190, 110, 0.1, 0.12, 'sawtooth', t); } },
  choke: () => hiss(0.22, 0.05, 2600, 9),
  retch: () => { tone(120, 82, 0.5, 0.16, 'sawtooth'); hiss(0.5, 0.18, 420, 2); hiss(0.55, 0.34, 850, 0.9, 0.55); hiss(0.4, 0.2, 480, 1.2, 1.0); },
  fit: () => { hiss(0.12, 0.1, 340, 2, 0, 'lowpass'); hiss(0.1, 0.05, 1200, 2, 0.06); },
  cry: () => { tone(230, 170, 0.9, 0.16, 'sawtooth'); hiss(0.8, 0.1, 900, 1.5); },
  fall: () => { hiss(0.2, 0.55, 190, 0.7, 0, 'lowpass'); tone(82, 40, 0.18, 0.5, 'triangle'); hiss(0.1, 0.2, 240, 0.8, 0.18, 'lowpass'); },
  thump: () => { hiss(0.09, 0.4, 260, 0.8, 0, 'lowpass'); tone(110, 60, 0.09, 0.32, 'triangle'); },
  puff: () => hiss(0.42, 0.22, 4800, 0.8), shake: () => { for (let i = 0; i < 4; i++) hiss(0.05, 0.12, 2100, 3, i * 0.1); }, pour: () => hiss(1.6, 0.12, 2300, 0.6),
  /** Air under the skin: fine and dry, like crisped rice. */
  crackle: () => { for (let i = 0; i < 26; i++) hiss(0.007 + Math.random() * 0.006, 0.1 + Math.random() * 0.12, 3600 + Math.random() * 3800, 5, i * 0.026 + Math.random() * 0.024); },
  /** Bone that gives way under your hand. */
  clunk: () => { tone(150, 62, 0.09, 0.3, 'triangle'); hiss(0.05, 0.06, 500, 1.2, 0.01); },
  /** Heard from close by, louder the nearer you are (v: 0 to 1). */
  suckwound: (v) => { hiss(0.42, 0.2 * v, 1900, 3); hiss(0.3, 0.12 * v, 700, 2, 0.08); for (let i = 0; i < 6; i++) tone(240 + Math.random() * 260, 420 + Math.random() * 300, 0.045, 0.07 * v, 'sine', 0.5 + i * 0.07 + Math.random() * 0.04); },
  wheeze: (v) => { tone(610, 520, 1.0, 0.028 * v, 'sawtooth', 0.55); tone(880, 760, 0.9, 0.018 * v, 'triangle', 0.6); hiss(0.9, 0.05 * v, 1500, 2, 0.55); },
  stridor: (v) => { tone(430, 640, 0.75, 0.05 * v, 'sawtooth'); tone(870, 1180, 0.7, 0.025 * v, 'sawtooth', 0.03); hiss(0.75, 0.1 * v, 2300, 2.5); },
  /** A fussy, tired cry: two short wails. */
  wail: (v) => { for (const [d, f] of [[0, 430], [0.62, 400]]) { tone(f, f * 1.28, 0.16, 0.05 * v, 'sawtooth', d); tone(f * 1.28, f * 0.92, 0.32, 0.05 * v, 'sawtooth', d + 0.15); tone(f * 2.5, f * 1.9, 0.3, 0.014 * v, 'triangle', d + 0.12); } hiss(0.25, 0.04 * v, 1700, 1.5, 1.1); },
  gurgle: (v = 0.8) => { hiss(0.8, 0.05 * v, 500, 1.2); for (let i = 0; i < 12; i++) tone(130 + Math.random() * 170, 250 + Math.random() * 200, 0.05, 0.1 * v, 'sine', i * 0.07 + Math.random() * 0.04); },
  snore: (v) => { for (let i = 0; i < 20; i++) { tone(74 + 10 * Math.sin(i / 3), 58, 0.045, 0.16 * v * Math.sin((Math.PI * (i + 1)) / 21), 'sawtooth', i * 0.046); } hiss(0.95, 0.07 * v, 420, 1.4); },
  gasp: () => hiss(0.35, 0.09, 1500),
  /** Agonal breathing: a hard, snoring gulp of air, then nothing. */
  agonal: () => { hiss(0.5, 0.13, 900, 1.4); for (let i = 0; i < 9; i++) tone(96 - i * 4, 70 - i * 3, 0.05, 0.13 * Math.sin((Math.PI * (i + 1)) / 10), 'sawtooth', 0.06 + i * 0.048); hiss(0.3, 0.05, 420, 1, 0.55); },
  smash: () => { hiss(0.22, 0.4, 5200, 0.9); [0, 0.03, 0.07, 0.12, 0.19, 0.27].forEach((t, i) => tone(2600 + i * 530, 2100 + i * 400, 0.07, 0.07, 'triangle', t)); }, thud: () => { tone(88, 60, 0.07, 0.34); hiss(0.04, 0.05, 240, 0.8, 0, 'lowpass'); }, click: () => { hiss(0.025, 0.2, 3400, 2); tone(420, 260, 0.03, 0.08, 'triangle', 0.01); }, ratchet: () => { for (let i = 0; i < 4; i++) hiss(0.022, 0.13, 2600, 4, i * 0.075); },
  gag: () => { hiss(0.22, 0.16, 640, 2.2); tone(150, 85, 0.18, 0.09, 'sawtooth', 0.05); }, slurp: () => { for (let i = 0; i < 5; i++) hiss(0.05, 0.13, 500 + Math.random() * 700, 3, i * 0.05); }, suck: () => hiss(0.2, 0.05, 1500, 1.2), spray: () => hiss(0.14, 0.2, 5200, 1),
  horn: () => { for (const f of [392, 494]) tone(f, f, 0.7, 0.13, 'sawtooth'); }, crash: () => { hiss(0.5, 0.3, 2600, 1.5); hiss(0.25, 0.7, 260, 0.6, 0.45, 'lowpass'); tone(80, 30, 0.3, 0.7, 'triangle', 0.45); }, radio: () => { hiss(0.14, 0.12, 2300, 1.2); tone(1150, 1150, 0.06, 0.05, 'square', 0.15); }, drop: () => { hiss(0.16, 0.16, 300, 0.7, 0, 'lowpass'); hiss(0.1, 0.05, 2200, 1, 0.03); },
};
import { quiet, browserVoice, castOf } from './voice.js';
import * as own from './localvoice.js';
let voiceOn = false;
export const setVoice = (v) => { voiceOn = v; if (!v) { quiet(); try { speechSynthesis.cancel(); } catch {} } };
let ears = () => null;
/** Where a voice comes from: f(who) gives { pan: -1 to 1, near: 0 to 1 }, or null for a voice with no place. */
export const setEars = (f) => { ears = f; };
/** What a voice comes through: the air, a phone or a small loudspeaker. */
function through(line, who) {
  const g = gain(1, out), last = g, all = [g]; let first = g; const put = (n) => { n.connect(first); first = n; all.push(n); };
  const band = (lo, hi) => { for (const [type, f] of [['highpass', lo], ['lowpass', hi]]) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = 0.8; put(b); } };
  if (line === 'phone') { band(380, 3300); last.gain.value = 1.25; } else if (line === 'box') { band(260, 6500); last.gain.value = 1.1; }
  const at = ears(who); if (at) { if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = at.pan; put(p); } last.gain.value *= at.near; }
  return { into: first, off: () => all.forEach((n) => n.disconnect()) };
}
/** The voices made in the page, where they're ready. */
function ownVoice(text, who) {
  const c = who && castOf(who); if (!c?.own || !ctx || ctx.state !== 'running' || !own.ready()) return null;
  const t = through(c.own.line, who), done = own.say(text, c.own, ctx, t.into); return Promise.race([done, new Promise((r) => setTimeout(r, 20000 + text.length * 260))]).finally(t.off); // a stuck voice never holds up a call
}
/** Make someone's line ahead of time. */
export const prepare = (text, who) => { const c = castOf(who); if (voiceOn && c?.own && ctx?.state === 'running' && own.ready()) return own.prepare(text, c.own, ctx.sampleRate); };
/** The voices made in the page, for everyone. While they load, lines are only written. The browser's own are for when they're off, don't load or can't keep up. Resolves when the line has been heard, or could have been read. */
export function speak(text, pitch = 1, who = '') { talking++; const p = aloud(text, pitch, who), done = () => { talking--; }; p.then(done, done); return p; }
/** A line in another language, with the browser's own voice for it. If it has none, there's only time to read it. */
export function speakIn(tag, text, who) {
  const read = () => new Promise((r) => setTimeout(r, Math.min(3500, 600 + text.length * 60))); if (!voiceOn) return read();
  try { const list = speechSynthesis.getVoices(), two = tag.slice(0, tag.indexOf('-') < 0 ? undefined : tag.indexOf('-')), v = list.find((x) => x.lang.toLowerCase().startsWith(tag.toLowerCase())) ?? list.find((x) => x.lang.toLowerCase().split(/[-_]/)[0] === two || (two === 'fil' && /^tl/i.test(x.lang))); if (!v) return read(); const b = browserVoice(who, list), u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.pitch = b.pitch; u.rate = 1; u.volume = vol; talking++; const end = () => { talking--; }; speechSynthesis.speak(u); const p = Promise.race([new Promise((r) => { u.onend = u.onerror = r; }), new Promise((r) => setTimeout(r, 1800 + text.length * 130))]); p.then(end, end); return p; } catch { return read(); }
}
function aloud(text, pitch, who) {
  const read = () => new Promise((r) => setTimeout(r, Math.min(4500, 600 + text.length * 45))); // silent: allow time to read it
  if (!voiceOn) return read();
  const mine = ownVoice(text, who); if (mine) return mine.catch(read); if (own.local.state === 'loading' || own.local.state === 'ready') return read();
  try { const u = new SpeechSynthesisUtterance(text.replace(/\(.*?\)/g, '')); const b = who ? browserVoice(who, speechSynthesis.getVoices()) : { pitch, rate: 1.04 }; if (b.voice) u.voice = b.voice; u.pitch = b.pitch; u.rate = b.rate; u.volume = vol; speechSynthesis.speak(u); return Promise.race([new Promise((r) => { u.onend = u.onerror = r; }), new Promise((r) => setTimeout(r, 1500 + text.length * 90))]); } catch { return read(); }
}
