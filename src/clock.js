// The game's own clock. While it's held, nothing that was going to happen happens: it carries on from the same moment when you come back.
let lost = 0, since = null; const waiting = new Set(), real = () => performance.now();
export const held = () => since !== null;
/** Milliseconds, without the time spent in the menu. */
export const now = () => (since ?? real()) - lost;
export function hold(on) {
  if (on === held()) return; if (on) { since = real(); return; }
  lost += real() - since; since = null; const all = [...waiting]; waiting.clear(); all.forEach((go) => go());
}
/** setTimeout, on this clock. */
export function after(f, ms = 0) { const at = now() + ms, go = () => { if (held()) return void waiting.add(go); const left = at - now(); if (left > 3) setTimeout(go, left); else f(); }; setTimeout(go, ms); }
/** Waits until the game is running. */
export const running = () => new Promise((r) => after(r));
