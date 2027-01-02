// The microphone and Claude, where the page is allowed to use them, and who has which voice. Each may be missing: then the game uses the browser's own microphone
// and voices, works out plain words by itself (plain.js), or falls back to typing.
import { parse } from './talk.js';
import { fit, KEPT, stop as hush } from './localvoice.js';
export const voice = { mic: null, ai: null, allowed: false, listening: false };
const KEY = 'onscene.voice';
/* Who is speaking. */
const people = { 911: { sex: 'female', n: 1, own: KEPT[911] }, aed: { sex: 'female', n: 1, rate: 0.95, own: KEPT.aed }, medic: { sex: 'male', n: 0, own: KEPT.medic.male } }; let taken = new Set();
/** Give someone on the scene a voice. n: 0 or 1, so two people of the same sex don't sound alike. */
export const cast = (who, { sex, age = 40, n = 0, name = who }) => { people[who] = { own: who === 'medic' ? KEPT.medic[sex] : fit({ sex, age, name }, taken), sex, age, n: n % 2, rate: age < 13 ? 1.14 : age > 70 ? 0.92 : 0.97 + ((who.length + age) % 4) * 0.03 }; };
/** The made-in-the-page voices of whoever is here, most likely to speak first. */
export const voicesHere = () => ['patient', 'n9', 'n0', 'n1', 'n2', '911', 'aed', 'medic', ...Object.keys(people)].filter((k) => k !== 'try' && people[k]?.own).slice(0, 14).map((k) => people[k].own.voice);
const theirs = new WeakMap();
/** who is now this person (from people.js). They keep the voice they had, whether you're beside them, they're calling out, or you've come back to them. n: which of the browser's voices, when several fit. */
export function be(who, p, n = 0) { if (!p) return; if (!theirs.has(p)) { cast('someone', { sex: p.sex, age: p.age, name: p.name, n }); theirs.set(p, people.someone); delete people.someone; } const c = theirs.get(p); taken.add(c.own.voice); people[who] = c; }
/** A new scene: every voice is free again. */
export const newScene = () => { taken = new Set(); };
export const castOf = (who) => people[who] ?? { sex: 'female', n: 0 };
/* The names that computers and phones give their voices. Most say nothing else about who it sounds like. */
const WOMEN = /female|woman|samantha|victoria|karen|moira|tessa|zira|susan|hazel|heera|jenny|aria|sonia|libby|maisie|fiona|serena|allison|ava|joanna|salli|kate|kathy|catherine|linda|heather|clara|emily|emma|ana|michelle|natasha|neerja|molly|leah|luna|rosa|ezinne|asilia|imani|nancy|jane|sara|amber|ashley|cora|elizabeth|olivia|veena|nicky|joelle|noelle|zoe|martha|flo|sandy|shelley|grandma|isha|matilda|stephanie|google us english|en-(?:us-x-(?:sfg|tpc|tpf|iob|iog)|gb-x-(?:gba|gbc|gbg)|au-x-(?:aua|auc)|in-x-(?:ena|enc))|monica|paulina|angelica|marisol|isabela|francisca|soledad|helena|laura|sabina|elvira|dalia|paloma|elena|salome|ximena|luciana|joana|catarina|fernanda|maria|heloisa|helia|raquel|thalita|ting-?ting|meijia|sin-?ji|yu-shu|huihui|yaoyao|tracy|xiao\w+|hiu(?:maan|gaai)|hanhan|yating|hsiao\w+|laila|mariam|salma|zariyah|fatima|hoda|amina|vaani|lekha|swara|blessica/i;
const MEN = /male|man|daniel|alex|fred|david|mark|guy|ryan|george|james|tom|oliver|aaron|arthur|rishi|gordon|liam|matthew|william|christopher|eric|brian|andrew|roger|steffan|connor|luke|mitchell|wayne|sam|thomas|prabhat|abeo|elimu|chilemba|richard|ravi|sean|davis|tony|jason|lee|nathan|evan|jamie|malcolm|albert|ralph|bruce|junior|reed|rocko|eddy|grandpa|en-(?:us-x-(?:iol|iom|tpd)|gb-x-(?:gbb|gbd|rjs)|au-x-(?:aub|aud)|in-x-(?:end|ene))|jorge|juan|diego|carlos|pablo|raul|alvaro|alonso|tomas|gonzalo|enrique|felipe|joaquim|antonio|duarte|li-?mu|kangkang|danny|yun\w+|wanlung|zhiwei|maged|majed|tarik|hamed|shakir|naayf|ojas|madhur|angelo/i;
const word = (re) => new RegExp(`(?:^|[^a-z])(?:${re.source})(?:$|[^a-z])`, 'i'), W = word(WOMEN), M = word(MEN);
/** Who a browser voice sounds like: 'female', 'male', or null if its name doesn't say. */
export const soundsLike = (v) => { const n = `${v.name} ${v.voiceURI ?? ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/([a-z])(?=Multilingual|Neural|Online)/g, '$1 '); return W.test(n) ? 'female' : M.test(n) ? 'male' : null; };
/** The browser's own voices, chosen by name, for English or another language (tag, such as 'es' or 'zh-CN'). One of the other sex is the last resort, and then the pitch makes up for it. voice is null if the browser has none for the language. */
export function browserVoice(who, list, tag = 'en') {
  const c = castOf(who), sex = c.sex === 'male' ? 'male' : 'female', two = tag.toLowerCase().split('-')[0], lang = (v) => v.lang.toLowerCase().replace('_', '-'), here = list.filter((v) => { const l = lang(v).split('-')[0]; return l === two || (two === 'fil' && l === 'tl'); });
  const near = here.filter((v) => lang(v).startsWith(tag.toLowerCase())), from = [near, here], fit = from.map((l) => l.filter((v) => soundsLike(v) === sex)).find((l) => l.length), open = from.map((l) => l.filter((v) => !soundsLike(v))).find((l) => l.length);
  const v = fit ? fit[(c.n ?? 0) % fit.length] : open?.[0] ?? near[0] ?? here[0] ?? null, low = sex === 'male';
  return { voice: v, pitch: (fit ? (low ? 0.92 : 1.06) : low ? 0.55 : !v || open ? 1.35 : 1.6) + (c.age < 13 ? 0.35 : 0), rate: c.rate ?? 1.04 };
}
try { voice.allowed = localStorage.getItem(KEY) === 'yes'; } catch {}
const allow = () => { voice.allowed = true; try { localStorage.setItem(KEY, 'yes'); } catch {} };

/** The browser's own speech recognition, made to look like Claude's. Chrome, Edge and Safari have it; Firefox doesn't. */
export function browserMic(Rec) {
  let r = null, asked = false, on = { partial() {}, final() {}, state() {} }; const WHY = { 'not-allowed': 'not_granted', 'service-not-allowed': 'unavailable', 'audio-capture': 'unavailable', 'language-not-supported': 'unavailable', network: 'upstream_error' };
  return {
    own: true, onPartial(f) { on.partial = f; }, onFinal(f) { on.final = f; }, onState(f) { on.state = f; },
    start() {
      r?.abort(); const me = (r = new Rec()); let why = null, begun = false; Object.assign(me, { lang: navigator.language?.startsWith('en') ? navigator.language : 'en-CA', continuous: true, interimResults: true }); asked = false;
      return new Promise((yes, no) => {
        me.onstart = () => { if (r !== me) return; begun = true; on.state({ state: 'starting' }); on.state({ state: 'listening' }); yes(); };
        me.onresult = (e) => { if (r !== me) return; let live = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) on.final({ text: `${t.trim()} ` }); else live += t; } if (live) on.partial({ text: live }); };
        me.onerror = (e) => { why = e.error; };
        me.onend = () => { if (r !== me) return; r = null; const code = WHY[why]; if (!begun || code === 'not_granted') no({ code: code ?? 'upstream_error' }); if (begun) on.state({ state: 'idle', reason: asked ? 'stopped' : code ?? 'time_limit' }); };
        try { me.start(); } catch { r = null; no({ code: 'upstream_error' }); }
      });
    },
    stop() { const me = r; asked = true; if (!me) return Promise.resolve(); return new Promise((ok) => { const end = me.onend, t = setTimeout(ok, 900); me.onend = () => { end(); clearTimeout(t); ok(); }; try { me.stop(); } catch { ok(); } }); },
  };
}

let heard = '', guess = '', timer = 0, cur = null;
export function init(changed) {
  const Rec = window.SpeechRecognition ?? window.webkitSpeechRecognition; if (!window.claude?.use && Rec) listenWith(browserMic(Rec));
  const use = (n, f) => window.claude?.use?.(n).then((x) => { if (x) { f(x); changed(); } }, () => {});
  use('sample', (x) => (voice.ai = x));
  use('dictation', listenWith);
}
function listenWith(d) {
  voice.mic = d;
  d.onPartial(({ text }) => { if (!cur?.began) return; guess = text; if (text) wait(cur.pause ?? 9000); cur.update(heard + guess); });
  d.onFinal(({ text }) => { if (!cur?.began) return; heard += text; guess = ''; cur.update(heard); wait(cur.pause ?? 1500); });
  d.onState(({ state, reason }) => {
    if (!cur) return; if (state === 'starting' || state === 'listening') cur.began = true; if (!cur.began) return; // still closing the last one
    if (state === 'listening') { allow(); cur.ready?.(); wait(cur.patience ?? 9000); }
    if (state === 'idle' && !cur.ending && reason !== 'stopped') reason === 'viewer_stopped' || reason === 'time_limit' ? finish() : drop(reason);
  });
}
const wait = (ms) => { clearTimeout(timer); timer = setTimeout(finish, ms); };
function drop(reason) { clearTimeout(timer); const c = cur; cur = null; voice.listening = false; c?.fail(reason); }
/** Start listening. Must be called straight from a key press or click. on: {ready, update(text), done(text), fail(reason), patience: ms to wait for the first word, pause: ms of silence that ends it} */
export function listen(on) {
  heard = guess = ''; cur = on; voice.listening = true; quiet(); if (voice.mic.own) try { speechSynthesis.cancel(); } catch {} // or it would hear the game talking
  voice.mic.start({ language: 'en' }).catch((e) => { if (cur === on) { if (/not_granted|unavailable/.test(e?.code)) voice.mic = null; drop(e?.code ?? 'upstream_error'); } });
}
/** Stop listening and hand over the words. Talking stops by itself after a pause. */
export async function finish() {
  const c = cur; if (!c || c.ending) return; c.ending = true; clearTimeout(timer);
  try { await voice.mic?.stop(); } catch {}
  if (cur !== c) return; cur = null; voice.listening = false; c.done((heard + guess).trim());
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
    throw e; // with their own key, claudelink.js turns it off if the key stops working
  }
}
/** Ask Claude to write something longer, such as a new call. Gives up after ms. */
export async function compose(prompt, ms) { // resolves with the text
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms);
  try { return await Promise.race([voice.ai(prompt, { cache: false, effort: 'low', signal: stop.signal }).then((r) => (allow(), r.text)), new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms + 200))]); }
  catch (e) { if (/not_granted|disabled|not_declared|removed/.test(e?.code)) voice.ai = null; throw e; } finally { clearTimeout(t); }
}
export const quiet = hush;
/** From the start screen: ask for the microphone and Claude before the cursor is hidden. */
export async function permit() {
  const mic = voice.mic?.start({ language: 'en' }).then(() => voice.mic.stop());
  await mic?.catch((e) => { if (/not_granted|unavailable/.test(e?.code)) voice.mic = null; });
  if (voice.ai && !voice.ai.own) await voice.ai('Reply with only the word: ready').then(allow, (e) => { if (/not_granted|disabled|not_declared|removed/.test(e?.code)) voice.ai = null; else throw e; });
}
