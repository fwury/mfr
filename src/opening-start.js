// Starts the opening: a black screen that asks for a key (browsers allow no sound before one), the video and the park getting ready behind it, and the soundtrack that the picture follows.
//   const o = createStart({ view, home, calm, volume, done }); o.begin(); in the frame loop: if (o.frame(ms)) return;
import { createOpening } from './opening.js'; import { film as assemble, park } from './opening-film.js'; import { loadReel } from './opening-reel.js'; import { LENGTH, REEL, CALM_REEL } from './opening-script.js'; import { createTips, tipCard } from './tips.js';

const CSS = `.gate{position:fixed;inset:0;z-index:91;background:#000;color:#fff;display:grid;place-items:center;text-align:center;cursor:pointer;font-family:inherit;transition:opacity .5s}.gate div{display:grid;gap:18px;justify-items:center;padding:24px}.gate b{font:600 clamp(20px,2vw + 12px,30px)/1.3 inherit;font-family:inherit}.gate small{font:400 15px/1.5 inherit;font-family:inherit;opacity:.72;max-width:30em}.gate i{display:block;width:min(240px,60vw);height:3px;border-radius:2px;background:#fff3;overflow:hidden}.gate i:before{content:'';display:block;height:100%;width:100%;background:#fff;transform-origin:left;transform:scaleX(var(--k,0));transition:transform .3s}.gate em{font:500 15px/1 inherit;font-family:inherit;font-style:normal;font-variant-numeric:tabular-nums;opacity:.85;margin-top:-6px}.gate.ready i,.gate.ready em{visibility:hidden}
.gate .skip{position:absolute;right:max(20px,env(safe-area-inset-right));top:max(18px,env(safe-area-inset-top));min-height:44px;padding:10px 20px;border:1px solid #fff6;border-radius:999px;background:none;color:#fff;font:600 16px/1.2 inherit;font-family:inherit;cursor:pointer}.gate .tip{text-align:left;cursor:auto;margin-top:10px}.gate .skip:focus-visible{outline:3px solid #fff;outline-offset:3px}.gate.going{opacity:0;pointer-events:none}`;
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
export function createStart({ view, home, mount = globalThis.document?.body, calm = false, volume = () => 0.7, done = () => {} }) {
  let film = null, making = null, gate = null, sound = null, open = false, gone = false, clock = null, part = {}, waits = false;
  const player = createOpening({ view, home, mount, calm, done: (how) => { sound?.stop(); sound = null; film = null; removeEventListener('visibilitychange', hidden, true); finish(how); } }), finish = (how) => { if (!open) return; open = false; gone = true; done(how); };
  const hidden = () => { sound?.pause(document.hidden); film?.reel.hold(document.hidden); }, shut = (how) => { const g = gate; if (!g) return; gate = null; g.card.stop(); removeEventListener('keydown', key, true); removeEventListener('keyup', eat, true); g.box.classList.add('going'); setTimeout(() => { g.box.remove(); g.style.remove(); }, how === 'play' ? 520 : 400); }, eat = (e) => e.stopImmediatePropagation();
  const key = (e) => { if (!gate || e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.repeat || MODS.test(e.key)) return; if (e.key === 'Escape') { e.preventDefault(); return leave(); } if (/^( |Enter)$/.test(e.key) && document.activeElement?.tagName === 'BUTTON' && gate.box.contains(document.activeElement)) return; e.preventDefault(); press(); };
  const leave = () => { if (!gate) return; gone = true; shut(); show(1); const f = film; film = null; if (f) throwAway(f); sound?.stop(); sound = null; finish('skip'); }, show = (o) => { const m = home.menu; if (!m) return; m.inert = o < 1; m.style.opacity = o < 1 ? '0' : ''; m.style.visibility = o < 1 ? 'hidden' : ''; }, throwAway = (f) => { for (const d of new Set(f.shots.map((s) => s.dispose))) try { d?.(); } catch (e) { console.error(e); } f.reel.dispose(); };
  /** How much is ready, out of 100: the video, the game itself if that's still loading, and the last look at the park. It never goes back. */
  const count = (o) => { Object.assign(part, o); if (!gate) return; const k = waits ? 0.5 * part.video + 0.4 * part.game + 0.1 * part.park : 0.85 * part.video + 0.15 * part.park, n = (gate.done = Math.max(gate.done, Math.floor(100 * k))); gate.bar.style.setProperty('--k', n / 100); gate.bar.setAttribute('aria-valuenow', n); gate.num.textContent = n + '%'; };
  let pressed = false; const press = () => { if (pressed || !gate) return; pressed = true; gate.say.textContent = film ? '' : 'Getting ready…'; const ready = sound.unlock(); Promise.all([ready, making]).then(() => { if (!gate || !film) return; roll(); }); };
  function roll() { sound.start(); const own = performance.now(); clock = () => sound?.now() ?? (performance.now() - own) / 1000; film.now = () => Math.min(LENGTH, clock()); film.fade = (k) => sound?.fade(k); document.addEventListener('visibilitychange', hidden); player.play(film); shut('play'); }
  return {
    get active() { return open; }, get playing() { return player.playing; }, player, press, skip: () => (gate ? leave() : player.skip()),
    /** Cover the page and get everything ready. */
    begin(when = Promise.resolve()) {
      if (open) return; open = true; gone = pressed = false; const d = mount.ownerDocument, make = (n, c, t) => { const e = d.createElement(n); if (c) e.className = c; if (t) e.textContent = t; return e; }, style = make('style'), box = make('div', 'gate'), inner = make('div'), say = make('b', '', matchMedia('(pointer: coarse)').matches ? 'Tap to begin' : 'Press any key'), bar = make('i'), num = make('em', '', '0%'), note = make('small', '', 'With sound, if you can.'), skip = make('button', 'skip', 'Skip'), tip = make('aside', 'tip'); style.textContent = CSS; skip.type = 'button'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Opening film');
      bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Getting ready'); tip.hidden = true; tip.innerHTML = '<p></p><button type="button" class="btn">Next <kbd>N</kbd></button>'; tip.onclick = (e) => e.stopPropagation(); inner.append(say, note, bar, num, tip); box.append(inner, skip); mount.append(style, box); gate = { box, style, say, skip, bar, num, done: 0, card: tipCard(tip, createTips(), { kbd: () => false }) }; gate.card.start({ level: 'sfa' }); /* any key starts the film here, so none of them can mean "next tip" */ Object.assign(part, { video: 0, game: 0, park: 0 }); waits = false; count(); show(0); skip.onclick = (e) => { e.stopPropagation(); leave(); }; box.onclick = press; addEventListener('keydown', key, true); addEventListener('keyup', eat, true); sound = soundtrack('assets/opening/sound.mp3', volume);
      const stop = () => gone, rest = () => new Promise((r) => setTimeout(() => r(!gone))), reel = loadReel(calm ? CALM_REEL : REEL, { stop, progress: (video) => count({ video }) }); reel.catch(() => {});
      making = when.then(async () => { count({ game: 1 }); await rest(); if (gone) return; const f = assemble([await park(view.renderer, home)], { calm, reel: { end: REEL.end, dispose() {} } }); if (gone) return throwAway(f); await player.warm(f, rest); count({ park: 1 }); const r = await reel.catch((e) => { throwAway(f); throw e; }); if (r) f.reel = r; if (gone || !r) return throwAway(f); film = f; gate?.box.classList.add('ready'); gate?.card.rest(); }).catch((e) => { console.error(e); if (gate) leave(); });
    },
    /** The game's own loading, 0 to 1. */
    loading(k) { waits = true; count({ game: k }); },
    frame: (ms) => (gate && !player.playing ? true : player.frame(ms)),
  };
}
