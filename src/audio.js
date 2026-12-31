// Placeholder sound: everything is synthesised, nothing is recorded.
let ctx, out, vol = 0.7;
export const setVolume = (v) => { vol = v; if (out) out.gain.value = v; };
export function start() {
  if (ctx) return ctx.resume();
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = vol; out.connect(ctx.destination);
    const n = noise(4), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    n.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.03; l.frequency.value = 0.09; lg.gain.value = 0.014;
    l.connect(lg).connect(g.gain); n.connect(f).connect(g).connect(out); n.start(); l.start();
    const bird = () => { if (Math.random() < 0.8) chirp(); setTimeout(bird, 3500 + Math.random() * 9000); };
    setTimeout(bird, 2500);
  } catch { ctx = null; }
}
function noise(sec) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b; return s;
}
function tone(f0, f1, dur, gain, type = 'sine', at = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.012, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(dur, gain, freq, q = 0.8, at = 0, type = 'bandpass') {
  if (!ctx) return;
  const t = ctx.currentTime + at, s = noise(dur + 0.05), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + dur);
}
const chirp = () => { const f = 2600 + Math.random() * 1600; for (let i = 0; i < 2 + Math.random() * 3; i++) tone(f, f * 1.25, 0.07, 0.012, 'sine', i * 0.12); };
export const sfx = {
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
  gasp: () => hiss(0.35, 0.09, 1500),
};
import { speak as claudeVoice, quiet } from './voice.js';
let voiceOn = false;
export const setVoice = (v) => { voiceOn = v; if (!v) { quiet(); try { speechSynthesis.cancel(); } catch {} } };
/** Claude's voices where the page has them, the browser's own otherwise. Resolves when the line has been heard, or could have been read. */
export function speak(text, pitch = 1, who = '') {
  const read = () => new Promise((r) => setTimeout(r, Math.min(4500, 600 + text.length * 45))); // silent: allow time to read it
  if (!voiceOn) return read();
  const c = claudeVoice(text, who); if (c) return c.catch(read);
  try { const u = new SpeechSynthesisUtterance(text.replace(/\(.*?\)/g, '')); u.pitch = pitch; u.rate = 1.04; u.volume = vol; speechSynthesis.speak(u); return Promise.race([new Promise((r) => { u.onend = u.onerror = r; }), new Promise((r) => setTimeout(r, 1500 + text.length * 90))]); } catch { return read(); }
}
