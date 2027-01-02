// People's voices made in the page itself, by Phonon (Gradium, Apache-2.0). Nothing leaves the device and there is no AI account behind it.
// They are about 80 MB and is kept by the browser after the first time. Until they're ready people's words are only written. The browser's own voices are for when these are switched off, don't load, or are far too slow here.
// tools/voices.mjs puts the files in assets/voices.

/* name: [sex, when it suits, accent]. Only Canadians' nearest neighbours are on offer, so British voices are the ones heard less. Measured: the men here speak at 109 to 146 Hz and the women at 171 to 235. Teddy (160) and Juniper (163) are left out, because you can't tell. */
const VOICES = {
  marlowe: ['female', 'young', 'us'], brooklyn: ['female', 'young', 'us'], lottie: ['female', 'young', 'gb'], freya: ['female', 'young', 'gb'], 'elodie-rose': ['female', 'young', 'gb'],
  zoey: ['female', 'adult', 'us'], everly: ['female', 'adult', 'us'], delia: ['female', 'older', 'us'], pippa: ['female', 'adult', 'gb'], imogen: ['female', 'adult', 'gb'], bryony: ['female', 'older', 'gb'], tilly: ['female', 'older', 'gb'], fairy_godmother: ['female', 'old', 'gb'],
  easton: ['male', 'young', 'us'], micah: ['male', 'young', 'us'], miles: ['male', 'young', 'us'], alfie: ['male', 'young', 'gb'],
  russell: ['male', 'adult', 'us'], trevor: ['male', 'adult', 'us'], sterling: ['male', 'older', 'us'], toby: ['male', 'adult', 'gb'], spencer: ['male', 'older', 'gb'], edwin: ['male', 'older', 'gb'], hugh: ['male', 'older', 'gb'], reuben: ['male', 'older', 'gb'], master_aldric: ['male', 'old', 'gb'],
};
/** Voices nobody at a scene is given, so these are always the same: 911, the AED and the paramedics. */
export const KEPT = { 911: { voice: 'hadley', line: 'phone' }, aed: { voice: 'harper', line: 'box' }, medic: { female: { voice: 'maeve' }, male: { voice: 'preston' } } };
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 2 ** 32; };

/** The voice for someone: { voice, pitch, speed }. The same name always gets the same one; used: voices already taken here. */
export function fit({ sex, age = 40, name = '' }, used = new Set()) {
  const r = hash(name + age), child = age < 13, teen = age < 18, band = (v) => VOICES[v][1], all = Object.keys(VOICES).filter((v) => VOICES[v][0] === (child ? 'female' : sex === 'male' ? 'male' : 'female'));
  const good = teen ? ['young'] : age < 30 ? ['young'] : age < 45 ? ['adult'] : age < 70 ? ['older', 'adult'] : ['older', 'old'], us = (v) => VOICES[v][2] === 'us';
  const pools = [(v) => good.includes(band(v)) && (r > 0.25) === us(v), (v) => good.includes(band(v)), (v) => band(v) !== 'old', () => true].map((f) => all.filter((v) => f(v) && !used.has(v))), pool = pools.find((p) => p.length) ?? all;
  const voice = pool[Math.floor(hash(name + 'voice') * pool.length)], vary = 0.98 + hash(name + 'pitch') * 0.045; used.add(voice);
  if (child) return { voice, pitch: +(1.38 - Math.max(0, age - 4) * 0.02).toFixed(3), speed: 0.95 };
  if (teen) return { voice, pitch: +((sex === 'male' ? 1.13 - (age - 13) * 0.022 : 1.1 - (age - 13) * 0.018) * vary).toFixed(3), speed: 1 };
  if (age >= 70 && band(voice) !== 'old') return { voice, pitch: +((sex === 'male' ? 0.99 : 0.94) * vary).toFixed(3), speed: age > 82 ? 0.84 : 0.88 };
  return { voice, pitch: +vary.toFixed(3), speed: age >= 60 ? 0.95 : 1 };
}

/* ---------- what's written, as it's said ---------- */
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export const inWords = (n) => (n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '') : n < 1000 ? `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ' and ' + inWords(n % 100) : ''}` : String(n));
/** Ready for the voice: no stage directions or symbols, and a number that ends a sentence in words, because the model reads "96." as "96 point". */
export const spoken = (t) => t.replace(/\([^)]*\)/g, ' ').replace(/[“”"*_]/g, '').replace(/[’‘]/g, "'").replace(/O₂/g, 'oxygen').replace(/\bKED\b/g, 'ked').replace(/\b9-1-1\b/g, '911').replace(/\b9-8-8\b/g, 'nine eight eight').replace(/(\d)\s*°\s*C?/g, '$1 degrees').replace(/(\d)\s*%/g, '$1 percent').replace(/(\d)\s*×\s*(\d)/g, '$1 by $2')
  .replace(/\b(\d{1,3})(?=[.?!,]*\s*$|[.?!]+\s)/g, (m) => (m === '911' ? m : inWords(+m))).replace(/\s*…\s*/g, '... ').replace(/\s+/g, ' ').trim();

/* ---------- a smaller or bigger person ---------- */
/** Pitch and throat size move together, and the time is given back. Takes sound a piece at a time: push() returns what's ready, end() the rest. */
export function shifter(pitch, speed = 1, rate = 24000) {
  const s = pitch / speed, same = Math.abs(s - 1) < 0.03, W = Math.round(rate * 0.03) & ~1, H = W / 2, S = Math.round(rate * 0.0125), win = Float32Array.from({ length: W }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / W));
  let raw = new Float32Array(0), at = 1, x = new Float32Array(0), y = new Float32Array(W), o = 0, prev = 0;
  const join = (a, b) => { const c = new Float32Array(a.length + b.length); c.set(a); c.set(b, a.length); return c; };
  const resample = (more) => { raw = join(raw, more); const n = Math.max(0, Math.floor((raw.length - 3 - at) / pitch) + 1), out = new Float32Array(n); for (let i = 0; i < n; i++) { const k = at | 0, f = at - k, a = raw[k - 1], b = raw[k], c = raw[k + 1], d = raw[k + 2]; out[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); at += pitch; } const cut = Math.max(0, (at | 0) - 2); raw = raw.slice(cut); at -= cut; return out; };
  function stretch(last) { // overlap-add, each piece lined up with the one before
    const out = []; for (;;) {
      const c = Math.round(o / s); if (last ? c >= x.length : c + S + W + H >= x.length) break; let best = o ? c : 0;
      if (o) { let m = -Infinity; for (let d = -S; d <= S; d += 2) { const q = c + d; if (q < 0 || q + W > x.length) continue; let t = 0, e = 1e-6; for (let i = 0; i < W; i += 4) { const a = x[q + i]; t += a * (x[prev + H + i] ?? 0); e += a * a; } t /= Math.sqrt(e); if (t > m) { m = t; best = q; } } }
      for (let i = 0; i < W; i++) y[i] += (x[best + i] ?? 0) * (!o && i < H ? 1 : win[i]); prev = best; o += H; out.push(y.slice(0, H)); y.copyWithin(0, H); y.fill(0, H);
    }
    return out.reduce(join, new Float32Array(0));
  }
  return { push(p) { const r = Math.abs(pitch - 1) < 0.003 ? p : resample(p); if (same) return r; x = join(x, r); return stretch(false); }, end: () => (same ? new Float32Array(0) : stretch(true)) };
}

/* ---------- one unbroken sound ---------- */
/** From the model's rate to the sound card's, a piece at a time, as if it were one long recording. Left to the browser, each piece is converted by itself, and every join clicks. */
export function resampler(from, to) {
  if (from === to) return { push: (p) => p, end: () => new Float32Array(0) };
  const T = 16, P = 256, step = from / to, cut = Math.min(1, to / from), table = new Float32Array((P + 1) * T);
  for (let p = 0; p <= P; p++) { let sum = 0; for (let k = 0; k < T; k++) { const x = k - T / 2 + 1 - p / P, a = Math.PI * x * cut, v = (Math.abs(x) < 1e-9 ? 1 : Math.sin(a) / a) * (0.5 + 0.5 * Math.cos((Math.PI * x) / (T / 2))); table[p * T + k] = v; sum += v; } for (let k = 0; k < T; k++) table[p * T + k] /= sum; }
  let x = new Float32Array(T / 2 - 1), base = 0, n = 0; // base: where x starts in the whole sound (after the lead-in), n: pieces of time made so far
  const run = () => { const last = base + x.length - T, out = []; for (;;) { const at = n * step, k = Math.floor(at); if (k > last) break; const fr = (at - k) * P, p = Math.floor(fr), w = fr - p, o = k - base; let v = 0; for (let j = 0; j < T; j++) v += x[o + j] * (table[p * T + j] * (1 - w) + table[(p + 1) * T + j] * w); out.push(v); n++; } const keep = Math.max(0, Math.min(x.length, Math.floor(n * step) - base)); x = x.slice(keep); base += keep; return Float32Array.from(out); };
  const add = (p) => { const c = new Float32Array(x.length + p.length); c.set(x); c.set(p, x.length); x = c; };
  return { push(p) { add(p); return run(); }, end() { add(new Float32Array(T / 2)); return run(); } };
}
/** How much of a line (in seconds) has to be ready before it starts, so it never stops in the middle. made: seconds ready, whole: how long it should turn out, lag: seconds of work for a second of speech. */
export const headStart = (made, whole, lag) => 0.3 + Math.max(0, Math.max(whole - made, made * 0.1) * (lag * 1.15 - 1));

/* ---------- the voice itself ---------- */
/** state: none, loading, ready, slow (this device can't keep up) or failed. got: how much is here, 0 to 1. lag: seconds of work for a second of speech. */
export const local = { state: 'none', got: 0, lag: 0 };
let tts = null, line = Promise.resolve(), turn = 0, live = new Set(), warmed = new Set(['hadley']), sounds = new Map();
const lines = (text, voice) => { const b = sounds.get(voice); if (b) { sounds.delete(voice); tts.addVoice(voice, b).catch(() => {}); } return tts.stream(text, { voice }); };
/** Every voice, from the one file they come in, kept by the browser as the model is. Change the number when the voices change. */
async function packed(url) {
  const key = url + '?1'; let store = null, r = null, b; try { store = await caches.open('onscene-voices'); r = await store.match(key); } catch {}
  if (r) b = await r.arrayBuffer(); else { r = await fetch(url); if (!r.ok) throw new Error(`voices: ${r.status}`); b = await r.arrayBuffer(); try { await store?.put(key, new Response(b.slice(0))); } catch {} }
  const n = new DataView(b).getUint32(0, true); let at = 4 + n; return JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))).map(([name, size]) => [name, b.slice(at, (at += size))]);
}
export async function load(changed = () => {}) {
  local.unwanted = false; if (local.state !== 'none' && local.state !== 'failed') return; local.state = 'loading'; local.got = 0; changed();
  try {
    const at = (f) => new URL(`assets/voices/${f}`, document.baseURI).href, { PhononTTS } = await import(at('phonon.js')); let shown = 0; const pack = packed(at('voices.bin')); pack.catch(() => {});
    tts = await PhononTTS.load({ lang: 'en', threads: 1, device: 'cpu', cache: true, workerUrl: at('worker.js'), wasmUrl: at('phonon_tts_bg.wasm'), simdWasmUrl: at('phonon_tts_simd_bg.wasm'),
      model: { weights: { q8: at('model') + '#parts=3' }, tokenizer: at('tokenizer.json'), config: at('config.json') },
      onProgress: (p) => { if (p.file !== 'weights') return; local.got = Math.min(1, p.loaded / 64512352); // the real size: a site may send it compressed, and say less
        if (local.got - shown > 0.02) { shown = local.got; changed(); } } });
    sounds = new Map(await pack); // each takes about half a second to prepare, so only when someone needs it
    for (const t of ['Hello.', 'I can hear you. What happened here?']) { const s = lines(t, 'hadley'); for await (const _ of s); note(pace(await s.done)); } // the first line is always slow, and the second says how fast this device is
    local.state = local.lag > 3 ? 'slow' : 'ready'; // a slower device starts each line later, but never changes voices halfway
    if (local.state === 'slow') drop();
  } catch (e) { local.state = 'failed'; local.why = String(e?.message ?? e); drop(); }
  if (local.unwanted) { local.unwanted = false; unload(); } changed();
}
/** Not by default on a phone or tablet, where it would cost mobile data and memory. */
export const naturalAtFirst = () => !globalThis.matchMedia?.('(pointer: coarse)').matches && !globalThis.navigator?.connection?.saveData && (globalThis.navigator?.deviceMemory ?? 8) >= 4;
/** Let it go, to free the memory. */
export function unload() { if (local.state === 'loading') return void (local.unwanted = true); stop(); drop(); local.state = 'none'; }
const drop = () => { warmed = new Set(['hadley']); try { tts?.dispose(); } catch {} tts = null; };
const note = (r) => { if (!(r > 0)) return; local.lag = local.n ? local.lag * 0.6 + r * 0.4 : r; local.n = (local.n ?? -1) + 1; };
const pace = (d) => (d && !d.cancelled && d.samples && d.totalMs ? d.totalMs / 1000 / (d.samples / tts.sampleRate) : 0);
export const ready = () => local.state === 'ready' && !!tts;

/** Get people's voices ready, so their first line isn't late. Stops as soon as anyone has something to say. */
export async function warm(names) {
  const mine = turn; for (const voice of new Set(names)) { if (!ready() || mine !== turn || live.size || warmed.has(voice)) continue; warmed.add(voice); try { const s = lines('Hi.', voice); for await (const _ of s) break; } catch {} }
}
/* Lines that come round again, such as the AED's, are kept once they've been made. */
const kept = new Map(), name = (words, who, rate) => `${who.voice} ${who.pitch ?? 1} ${who.speed ?? 1} ${rate} ${words}`, keep = (k, parts) => { kept.delete(k); kept.set(k, parts); if (kept.size > 24) kept.delete(kept.keys().next().value); };
/** Make a line before it's needed, such as what the paramedics say when they walk in. */
export async function prepare(text, who, rate) {
  const words = spoken(text), k = name(words, who, rate), mine = turn; if (!ready() || live.size || kept.has(k) || !/[a-z0-9]/i.test(words)) return; const s = lines(words, who.voice), sh = shifter(who.pitch ?? 1, who.speed ?? 1, tts.sampleRate), to = resampler(tts.sampleRate, rate), parts = [];
  try { for await (const c of s) { if (mine !== turn || live.size) return void s.cancel(); parts.push(to.push(sh.push(c))); } parts.push(to.push(sh.end()), to.end()); keep(k, parts); } catch {}
}
/** Say a line: who is { voice, pitch, speed }. into: where the sound goes. The line starts when the one before it has finished, but is made while that one plays. Resolves when it has been heard. */
export function say(text, who, ctx, into) {
  const words = spoken(text); if (!/[a-z0-9]/i.test(words)) return Promise.resolve(); const mine = turn, rate = ctx.sampleRate, k = name(words, who, rate), had = kept.get(k), whole = words.length / 14 / (who.speed ?? 1), g = ctx.createGain(); g.connect(into);
  const job = { q: [], wait: 0, made: 0, over: false, on: false, playing: false, next: 0, last: 0, lag: local.lag, nodes: new Set() }; let wake = () => {}; live.add(job); const drop = () => { try { g.disconnect(); } catch {} };
  /* Pieces are joined into longer ones and start on an exact sample, so they meet without a click. If the next piece is late all the same, the sound fades out and in again instead of snapping. */
  const pump = () => {
    if (!job.on || job.dead) return; const now = ctx.currentTime, late = job.playing && job.next / rate < now + 0.012; if (late) job.playing = false; if (!job.q.length) return;
    if (!job.playing && !job.over && job.wait / rate < headStart(job.made, whole, job.lag)) return; if (job.playing && !job.over && job.wait / rate < 0.2 && job.next / rate > now + 0.35) return;
    const x = new Float32Array(job.wait); let o = 0; for (const p of job.q) { x.set(p, o); o += p.length; } job.q = []; job.wait = 0;
    const b = ctx.createBuffer(1, x.length, rate), n = ctx.createBufferSource(), a = g.gain; b.copyToChannel(x, 0); n.buffer = b; n.connect(g);
    if (!job.playing) { job.next = Math.ceil((now + 0.06) * rate); const t = job.next / rate; a.cancelScheduledValues(0); a.setValueAtTime(0, now); a.setValueAtTime(0, t); a.linearRampToValueAtTime(1, t + 0.006); job.playing = true; } else a.cancelScheduledValues(job.next / rate - 0.0085);
    n.start(job.next / rate); job.nodes.add(n); n.onended = () => { job.nodes.delete(n); n.disconnect(); }; let top = x.length - 1; while (top > 0 && Math.abs(x[top]) < 0.012) top -= 8; if (top > 0) job.last = (job.next + top) / rate; job.next += x.length; const end = job.next / rate; a.setValueAtTime(1, end - 0.008); a.linearRampToValueAtTime(0, end);
  };
  const put = (x) => { if (job.dead || !x.length) return; job.q.push(x); job.wait += x.length; job.made += x.length / rate; pump(); }, stopped = () => { job.over = job.dead = true; job.nodes.forEach((n) => { try { n.stop(); } catch {} }); wake(); job.freed?.(); drop(); };
  let made;
  if (had) { keep(k, had); had.forEach(put); job.over = true; made = Promise.resolve(); job.stop = stopped; }
  else {
    const s = lines(words, who.voice), sh = shifter(who.pitch ?? 1, who.speed ?? 1, tts.sampleRate), to = resampler(tts.sampleRate, rate), all = [], take = (x) => { all.push(x); put(x); }; job.stop = () => { s.cancel(); stopped(); };
    made = (async () => { let t0 = 0, m0 = 0; try { for await (const c of s) { take(to.push(sh.push(c))); if (!t0) { t0 = performance.now(); m0 = job.made; } else if (job.made - m0 > 0.3) job.lag = (performance.now() - t0) / 1000 / (job.made - m0); } take(to.push(sh.end())); take(to.end()); if (!job.dead) keep(k, all); } finally { job.over = true; if (job.made - m0 > 0.5 && !job.dead) note(job.lag); pump(); wake(); } })();
  }
  const before = line, run = (async () => {
    await before; if (mine !== turn || job.dead) return; job.on = true; pump(); await made.catch((e) => { if (!job.made) throw e; }); pump();
    for (;;) { const left = (job.last || job.next / rate) - ctx.currentTime + 0.08; if (left <= 0 || job.dead) break; await new Promise((r) => { job.freed = r; setTimeout(r, left * 1000); }); }
  })().finally(() => { live.delete(job); drop(); });
  line = run.catch(() => {}); return run;
}
/** Stop everyone at once. */
export function stop() { turn++; live.forEach((j) => j.stop()); live.clear(); line = Promise.resolve(); }
