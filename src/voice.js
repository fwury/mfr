// The microphone, Claude and the voices, where the page is allowed to use them. Each may be missing: then the game falls back to typing, or to lists.
import { parse } from './talk.js';
export const voice = { mic: null, ai: null, tts: null, allowed: false, listening: false };
const KEY = 'onscene.voice', VOICES = { patient: 'airy', n1: 'buttery', n2: 'rounded', 911: 'glassy', aed: 'glassy', medic: 'rounded' };
try { voice.allowed = localStorage.getItem(KEY) === 'yes'; } catch {}
const allow = () => { voice.allowed = true; try { localStorage.setItem(KEY, 'yes'); } catch {} };

let heard = '', guess = '', timer = 0, cur = null;
export function init(changed) {
  const use = (n, f) => window.claude?.use?.(n).then((x) => { if (x) { f(x); changed(); } }, () => {});
  use('sample', (x) => (voice.ai = x)); use('tts', (x) => (voice.tts = x));
  use('dictation', (d) => {
    voice.mic = d;
    d.onPartial(({ text }) => { if (!cur?.began) return; guess = text; if (text) wait(cur.pause ?? 9000); cur.update(heard + guess); });
    d.onFinal(({ text }) => { if (!cur?.began) return; heard += text; guess = ''; cur.update(heard); wait(cur.pause ?? 1500); });
    d.onState(({ state, reason }) => {
      if (!cur) return; if (state === 'starting' || state === 'listening') cur.began = true; if (!cur.began) return; // still closing the last one
      if (state === 'listening') { allow(); cur.ready?.(); wait(cur.patience ?? 9000); }
      if (state === 'idle' && !cur.ending && reason !== 'stopped') reason === 'viewer_stopped' || reason === 'time_limit' ? finish() : drop(reason);
    });
  });
}
const wait = (ms) => { clearTimeout(timer); timer = setTimeout(finish, ms); };
function drop(reason) { clearTimeout(timer); const c = cur; cur = null; voice.listening = false; c?.fail(reason); }
/** Start listening. Must be called straight from a key press or click. on: {ready, update(text), done(text), fail(reason), patience: ms to wait for the first word, pause: ms of silence that ends it} */
export function listen(on) {
  heard = guess = ''; cur = on; voice.listening = true; quiet();
  voice.mic.start({ language: 'en' }).catch((e) => { if (cur === on) { if (/not_granted|unavailable/.test(e?.code)) voice.mic = null; drop(e?.code ?? 'upstream_error'); } });
}
/** Stop listening and hand over the words. Talking stops by itself after a pause. */
export async function finish() {
  const c = cur; if (!c || c.ending) return; c.ending = true; clearTimeout(timer);
  try { await voice.mic?.stop(); } catch {}
  if (cur !== c) return; cur = null; voice.listening = false; c.done((heard || guess).trim());
}
export function cancel() { const c = cur; cur = null; voice.listening = false; clearTimeout(timer); if (c) voice.mic?.stop().catch(() => {}); }

/** Ask Claude for a reply. onReply gets it as soon as the spoken line is complete; the promise resolves with everything. */
export async function ask(prompt, onReply) {
  let told = false; const tell = (r) => { if (!told && r) { told = true; onReply(r); } };
  try {
    const { text } = await voice.ai(prompt, { cache: false, effort: 'low', onText: ({ text }) => tell(parse(text, false)) });
    const r = parse(text); tell(r); allow(); return r;
  } catch (e) {
    if (/not_granted|disabled|not_declared|removed/.test(e?.code)) voice.ai = null;
    throw e;
  }
}
/** Ask Claude to write something longer, such as a new call. Gives up after ms. */
export async function compose(prompt, ms) { // resolves with the text
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms);
  try { return await Promise.race([voice.ai(prompt, { cache: false, effort: 'low', signal: stop.signal }).then((r) => (allow(), r.text)), new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms + 200))]); }
  catch (e) { if (/not_granted|disabled|not_declared|removed/.test(e?.code)) voice.ai = null; throw e; } finally { clearTimeout(t); }
}
/** Say a line in someone's own voice. Resolves when it has been heard. Returns null if there are no Claude voices here. */
export function speak(text, who) {
  if (!voice.tts) return voice.tts === false ? Promise.reject() : null; // turned off by the player: stay quiet
  return voice.tts.add([{ text, voice: VOICES[who] ?? 'buttery', language: 'en', ...(who === 'aed' && { rate: 0.95 }) }]).catch((e) => { if (e?.code === 'not_granted') voice.tts = false; if (e?.code !== 'stopped') throw e; });
}
export const quiet = () => { if (voice.tts) voice.tts.stop().catch(() => {}); };
/** From the start screen: ask for the microphone and Claude before the cursor is hidden. */
export async function permit() {
  const mic = voice.mic?.start({ language: 'en' }).then(() => voice.mic.stop());
  await mic?.catch((e) => { if (/not_granted|unavailable/.test(e?.code)) voice.mic = null; });
  await voice.ai('Reply with only the word: ready').then(allow, (e) => { if (/not_granted|disabled|not_declared|removed/.test(e?.code)) voice.ai = null; else throw e; });
}
