// "Connect Claude": on a page outside claude.ai, people can use the features that need AI with their own API key. Anthropic doesn't let other sites sign people in
// with a claude.ai plan, so a key is the only way. It's sent to Anthropic and nobody else, and is kept for this tab unless they ask for it to be remembered.
import { voice } from './voice.js';
const KEY = 'onscene.claude', KIND = 'onscene.claudekind', at = (s) => { try { return globalThis[s]; } catch { return null; } }, read = (s, k) => { try { return at(s)?.getItem(k); } catch { return null; } }, write = (s, k, v) => { try { v == null ? at(s)?.removeItem(k) : at(s)?.setItem(k, v); } catch {} };
/** state: none, checking, on or failed. why: the code of what went wrong. */
export const link = { state: 'none', why: '', kinds: [], kind: read('localStorage', KIND) ?? 'opus' };
let api = null, changed = () => {}, box = null;
/** Only where the page isn't given Claude already. */
export const offered = () => !globalThis.window?.claude?.use;
export const SAY = {
  bad_key: 'That key didn’t work. Check that you copied all of it.', no_credit: 'That account has no credit left. Add some in the Claude Console, then connect again.', no_access: 'That key isn’t allowed to use Claude’s models.',
  offline: 'Claude couldn’t be reached. Check your internet connection and try again.', rate_limited: 'That account is at its limit right now. Try again in a minute.', upstream_error: 'Claude didn’t answer properly. Try again in a minute.',
};
const wire = () => { const ask = api.ai(link.kind); voice.ai = Object.assign((prompt, o) => ask(prompt, o).catch((e) => { if (/bad_key|no_credit|no_access/.test(e.code)) fail(e.code); throw e; }), { own: true }); };
function fail(code) { voice.ai = null; api = null; link.state = 'failed'; link.why = code; changed(); }
export function choose(kind) { link.kind = kind; write('localStorage', KIND, kind); if (api) wire(); changed(); }
export async function connect(key, remember) {
  link.state = 'checking'; link.why = ''; changed();
  try { const { connect: go } = await import(new URL('assets/claude.js', document.baseURI).href); api = await go(key, { baseURL: globalThis.__claudeURL }); } catch (e) { fail(SAY[e?.code] ? e.code : 'offline'); return false; }
  write('sessionStorage', KEY, key); write('localStorage', KEY, remember ? key : null); link.kinds = api.kinds; if (!api.kinds.some((k) => k.kind === link.kind)) link.kind = api.kinds[0].kind; link.state = 'on'; wire(); changed(); return true;
}
/** Forget the key, everywhere on this device. */
export function disconnect() { api = null; voice.ai = null; write('sessionStorage', KEY, null); write('localStorage', KEY, null); link.state = 'none'; link.why = ''; changed(); }
/** At the start: connect again with a key kept from before. */
export function init(f) { changed = f; if (!offered()) return; const kept = read('localStorage', KEY), key = read('sessionStorage', KEY) ?? kept; if (key) connect(key, !!kept); }
export function openLink() {
  if (!box) {
    box = document.createElement('dialog'); box.id = 'link'; box.className = 'paper'; box.setAttribute('aria-labelledby', 'linkh');
    box.innerHTML = `<header><h2 id="linkh">Connect Claude</h2><button type="button" class="btn">Close</button></header><form class="body">
      <p>People on scene, 911 and the paramedics answer whatever you say in their own words. Claude can also write new calls and read your handover.</p>
      <p><b>A Claude plan can’t be used here.</b> Anthropic only allows that in its own apps. You connect with an API key instead, which you pay for separately, by how much you use.</p>
      <ol><li>Make a key in the <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">Claude Console</a>, and set a spending limit there.</li><li>Paste it here.</li></ol>
      <label for="linkk">API key</label><input id="linkk" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sk-ant-…" required>
      <label class="tick"><input type="checkbox" id="linkr"> Remember it on this device. Leave this off on a shared computer.</label>
      <p class="how" role="status"></p><button type="submit" class="btn main">Connect</button>
      <p class="fine">The key and what you say are sent to Anthropic only. Without the box ticked, the key is forgotten when you close this tab.</p></form>`;
    document.body.append(box); for (const k of ['keydown', 'keyup', 'paste', 'pointerdown', 'click']) box.addEventListener(k, (e) => e.stopPropagation());
    const [shut, form, key, how] = ['header .btn', 'form', '#linkk', '.how'].map((s) => box.querySelector(s)), go = form.querySelector('[type=submit]'); shut.onclick = () => box.close(); box.addEventListener('close', () => { key.value = ''; how.textContent = ''; });
    form.onsubmit = async (e) => { e.preventDefault(); const k = key.value.trim(); if (!k) return; go.disabled = true; how.textContent = 'Checking…'; const ok = await connect(k, form.querySelector('#linkr').checked); go.disabled = false; if (ok) return box.close(); how.textContent = SAY[link.why]; key.focus(); };
  }
  box.showModal(); box.querySelector('#linkk').focus();
}
