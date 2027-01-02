// People's voices made in the page itself, by Phonon (Gradium, Apache-2.0). Nothing leaves the device and there is no AI account behind it.
// They are about 80 MB and is kept by the browser after the first time. Until it's ready, or if this device is too slow for it, audio.js uses other voices.
// tools/voices.mjs puts the files in assets/voices.

/* name: [sex, when it suits, accent]. Only Canadians' nearest neighbours are on offer, so British voices are the ones heard less. */
const VOICES = {
  juniper: ['female', 'young', 'us'], marlowe: ['female', 'young', 'us'], brooklyn: ['female', 'young', 'us'], lottie: ['female', 'young', 'gb'], freya: ['female', 'young', 'gb'], 'elodie-rose': ['female', 'young', 'gb'],
  zoey: ['female', 'adult', 'us'], everly: ['female', 'adult', 'us'], delia: ['female', 'older', 'us'], pippa: ['female', 'adult', 'gb'], imogen: ['female', 'adult', 'gb'], bryony: ['female', 'older', 'gb'], tilly: ['female', 'older', 'gb'], fairy_godmother: ['female', 'old', 'gb'],
  easton: ['male', 'young', 'us'], micah: ['male', 'young', 'us'], miles: ['male', 'young', 'us'], alfie: ['male', 'young', 'gb'], teddy: ['male', 'young', 'gb'],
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

/* ---------- the voice itself ---------- */
/** state: none, loading, ready, slow (this device can't keep up) or failed. got: how much is here, 0 to 1. lag: seconds of work for a second of speech. */
export const local = { state: 'none', got: 0, lag: 0 };
let tts = null, line = Promise.resolve(), turn = 0, live = new Set(), warmed = new Set(['hadley']), slowLines = 0, sounds = new Map();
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
    for (const t of ['Hello.', 'I can hear you. What happened here?']) { const s = lines(t, 'hadley'); for await (const _ of s); note(await s.done); } // the first line is always slow, and the second says how fast this device is
    local.state = local.lag > 1.7 ? 'slow' : 'ready'; if (local.state === 'slow') drop();
  } catch (e) { local.state = 'failed'; local.why = String(e?.message ?? e); drop(); }
  if (local.unwanted) { local.unwanted = false; unload(); } changed();
}
/** Not by default on a phone or tablet, where it would cost mobile data and memory. */
export const naturalAtFirst = () => !globalThis.matchMedia?.('(pointer: coarse)').matches && !globalThis.navigator?.connection?.saveData && (globalThis.navigator?.deviceMemory ?? 8) >= 4;
/** Let it go, to free the memory. */
export function unload() { if (local.state === 'loading') return void (local.unwanted = true); stop(); drop(); local.state = 'none'; }
const drop = () => { warmed = new Set(['hadley']); try { tts?.dispose(); } catch {} tts = null; };
function note(d) { if (d?.cancelled || !d?.samples || !d.totalMs) return; const r = d.totalMs / 1000 / (d.samples / tts.sampleRate); local.lag = local.n ? local.lag * 0.6 + r * 0.4 : r; local.n = (local.n ?? -1) + 1; slowLines = r > 1.9 ? slowLines + 1 : 0; if (slowLines > 2) { local.state = 'slow'; } }
export const ready = () => local.state === 'ready' && !!tts;

/** Get people's voices ready, so their first line isn't late. Stops as soon as anyone has something to say. */
export async function warm(names) {
  const mine = turn; for (const voice of new Set(names)) { if (!ready() || mine !== turn || live.size || warmed.has(voice)) continue; warmed.add(voice); try { const s = lines('Hi.', voice); for await (const _ of s) break; } catch {} }
}
/** Say a line: who is { voice, pitch, speed }. into: where the sound goes. The line starts when the one before it has finished, but is made while that one plays. Resolves when it has been heard. */
export function say(text, who, ctx, into) {
  const words = spoken(text); if (!/[a-z0-9]/i.test(words)) return Promise.resolve(); const mine = turn, rate = tts.sampleRate, sh = shifter(who.pitch ?? 1, who.speed ?? 1, rate), job = { q: [], over: false, on: false, next: 0, last: 0, nodes: new Set() }, some = new Promise((r) => { job.enough = r; }); live.add(job);
  const s = lines(words, who.voice); job.stop = () => { s.cancel(); job.enough(); job.over = job.dead = true; job.nodes.forEach((n) => { try { n.stop(); } catch {} }); };
  const put = (pcm) => { if (job.dead || !pcm.length) return; if (!job.on) { job.q.push(pcm); if (job.q.length > 2) job.enough(); return; } const b = ctx.createBuffer(1, pcm.length, rate), n = ctx.createBufferSource(), now = ctx.currentTime; b.copyToChannel(pcm, 0); n.buffer = b; n.connect(into); if (job.next < now + 0.01) job.next = now + 0.05; n.start(job.next); job.nodes.add(n); n.onended = () => { job.nodes.delete(n); n.disconnect(); }; let top = pcm.length - 1; while (top > 0 && Math.abs(pcm[top]) < 0.012) top -= 8; if (top > 0) job.last = job.next + top / rate; job.next += pcm.length / rate; };
  const made = (async () => { try { for await (const c of s) put(sh.push(c)); put(sh.end()); note(await s.done.catch(() => null)); } finally { job.over = true; job.enough(); } })();
  const before = line, run = (async () => {
    await before; if (mine !== turn || job.dead) return;
    const wait = Math.max(0, local.lag * 1.1 - 1) * (words.length / 15); if (wait > 0.05 && !job.over) await Promise.race([made.catch(() => {}), new Promise((r) => setTimeout(r, Math.min(4, wait) * 1000))]); // a slow device gets a head start
    await some; if (job.dead) return; job.on = true; job.q.splice(0).forEach(put); await made; const left = (job.last || job.next) - ctx.currentTime + 0.08; if (left > 0 && !job.dead) await new Promise((r) => { job.freed = r; setTimeout(r, left * 1000); });
  })().finally(() => live.delete(job));
  const stop0 = job.stop; job.stop = () => { stop0(); job.freed?.(); }; line = run.catch(() => {}); return run;
}
/** Stop everyone at once. */
export function stop() { turn++; live.forEach((j) => j.stop()); live.clear(); line = Promise.resolve(); }
