// Starts the opening: a black screen that asks for a key (browsers allow no sound before one), the places getting ready behind it, and the soundtrack that the picture follows.
//   const o = createStart({ view, home, calm, volume, done }); o.begin(); in the frame loop: if (o.frame(ms)) return;
import { createOpening } from './opening.js'; import { makeFilm, setLoud } from './opening-film.js'; import { LENGTH } from './opening-script.js'; import { LOUD } from './opening-loud.js';

const CSS = `.gate{position:fixed;inset:0;z-index:91;background:#000;color:#fff;display:grid;place-items:center;text-align:center;cursor:pointer;font-family:inherit;transition:opacity .5s}.gate div{display:grid;gap:18px;justify-items:center;padding:24px}.gate b{font:600 clamp(20px,2vw + 12px,30px)/1.3 inherit;font-family:inherit}.gate small{font:400 15px/1.5 inherit;font-family:inherit;opacity:.72;max-width:30em}.gate i{display:block;width:min(240px,60vw);height:3px;border-radius:2px;background:#fff3;overflow:hidden}.gate i:before{content:'';display:block;height:100%;width:100%;background:#fff;transform-origin:left;transform:scaleX(var(--k,0));transition:transform .3s}.gate.ready i{visibility:hidden}
.gate button{position:absolute;right:max(20px,env(safe-area-inset-right));top:max(18px,env(safe-area-inset-top));min-height:44px;padding:10px 20px;border:1px solid #fff6;border-radius:999px;background:none;color:#fff;font:600 16px/1.2 inherit;font-family:inherit;cursor:pointer}.gate button:focus-visible{outline:3px solid #fff;outline-offset:3px}.gate.going{opacity:0;pointer-events:none}`;
const MODS = /^(Shift|Control|Alt|Meta|CapsLock|Tab|F\d+)$/;

/** Plays the one recording, and says where it has got to. Without sound, or if it can't be played, the film keeps its own time. */
function soundtrack(url, volume) {
  let ctx = null, src = null, gain = null, t0 = 0, wanted = null; const data = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).catch(() => null);
  return {
    /** Has to be called from a click or a key. */
    async unlock() { try { ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)(); const go = ctx.resume(), b = await data; if (b) wanted = await ctx.decodeAudioData(b.slice(0)); await Promise.race([go, new Promise((r) => setTimeout(r, 400))]); } catch { wanted = null; } },
    start() { if (!wanted || ctx?.state !== 'running') return false; src = ctx.createBufferSource(); gain = ctx.createGain(); gain.gain.value = volume(); src.buffer = wanted; src.connect(gain).connect(ctx.destination); t0 = ctx.currentTime + 0.06; src.start(t0); return true; },
    now: () => (src ? Math.max(0, ctx.currentTime - t0 - (ctx.outputLatency || 0)) : null), fade(k) { if (gain) gain.gain.value = volume() * Math.max(0, k); }, pause(on) { on ? ctx?.suspend() : ctx?.resume(); },
    stop() { const c = ctx; ctx = null; try { src?.stop(); } catch {} src = null; c?.close?.().catch(() => {}); },
  };
}

/** home: { scene, camera, menu, world(), tick(seconds) } of the game. begin(when): when is a promise that the game itself is ready. volume(): 0 to 1. done(how): once, when the menu is back. */
export function createStart({ view, home, mount = globalThis.document?.body, calm = false, volume = () => 0.7, done = () => {}, only = null }) {
  let film = null, making = null, gate = null, sound = null, open = false, gone = false, clock = null, late = false;
  const player = createOpening({ view, home, mount, calm, done: (how) => { sound?.stop(); sound = null; film = null; removeEventListener('visibilitychange', hidden, true); finish(how); } }), finish = (how) => { if (!open) return; open = false; gone = true; done(how); };
  const hidden = () => sound?.pause(document.hidden), shut = (how) => { const g = gate; if (!g) return; gate = null; removeEventListener('keydown', key, true); removeEventListener('keyup', eat, true); g.box.classList.add('going'); setTimeout(() => { g.box.remove(); g.style.remove(); }, how === 'play' ? 520 : 400); }, eat = (e) => e.stopImmediatePropagation();
  const key = (e) => { if (!gate || e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.repeat || MODS.test(e.key)) return; if (e.key === 'Escape') { e.preventDefault(); return leave(); } if (/^( |Enter)$/.test(e.key) && document.activeElement === gate.skip) return; e.preventDefault(); press(); };
  const leave = () => { if (!gate) return; gone = true; shut(); show(1); const f = film; film = null; if (f) throwAway(f); sound?.stop(); sound = null; finish('skip'); }, show = (o) => { const m = home.menu; if (!m) return; m.inert = o < 1; m.style.opacity = o < 1 ? '0' : ''; m.style.visibility = o < 1 ? 'hidden' : ''; }, throwAway = (f) => { for (const d of new Set(f.shots.map((s) => s.dispose))) try { d?.(); } catch (e) { console.error(e); } f.dispose?.(); };
  let pressed = false; const press = () => { if (pressed || !gate) return; pressed = true; gate.say.textContent = film ? '' : 'Getting ready…'; const ready = sound.unlock(); Promise.all([ready, making]).then(() => { if (!gate || !film) return; roll(); }); };
  function roll() { sound.start(); const own = performance.now(); clock = () => sound?.now() ?? (performance.now() - own) / 1000; film.now = () => Math.min(LENGTH, clock()); film.fade = (k) => sound?.fade(k); document.addEventListener('visibilitychange', hidden); player.play(film); shut('play'); }
  return {
    get active() { return open; }, get playing() { return player.playing; }, player, press, skip: () => (gate ? leave() : player.skip()),
    /** Cover the page and get everything ready. */
    begin(when = Promise.resolve()) {
      if (open) return; open = true; gone = pressed = false; const d = mount.ownerDocument, make = (n, c, t) => { const e = d.createElement(n); if (c) e.className = c; if (t) e.textContent = t; return e; }, style = make('style'), box = make('div', 'gate'), inner = make('div'), say = make('b', '', matchMedia('(pointer: coarse)').matches ? 'Tap to begin' : 'Press any key'), bar = make('i'), note = make('small', '', 'With sound, if you can.'), skip = make('button', '', 'Skip'); style.textContent = CSS; skip.type = 'button'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Opening film');
      inner.append(say, note, bar); box.append(inner, skip); mount.append(style, box); gate = { box, style, say, skip, bar }; show(0); skip.onclick = (e) => { e.stopPropagation(); leave(); }; box.onclick = press; addEventListener('keydown', key, true); addEventListener('keyup', eat, true); sound = soundtrack('assets/opening/sound.mp3', volume); setLoud(LOUD);
      making = when.then(() => makeFilm(view.renderer, { quality: view.name, only, home, calm, stop: () => gone, progress: (k) => gate?.bar.style.setProperty('--k', k.toFixed(2)) })).then(async (f) => { if (gone || !f) { if (f) throwAway(f); return; } const rest = () => new Promise((r) => setTimeout(() => r(!gone))); await rest(); await player.warm(f, rest); if (gone) return throwAway(f); film = f; gate?.box.classList.add('ready'); }).catch((e) => { console.error(e); if (gate) leave(); });
    },
    frame: (ms) => (gate && !player.playing ? true : player.frame(ms)),
  };
}
