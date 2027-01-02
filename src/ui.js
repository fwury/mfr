// The screen over the 3D view: prompts, popups, captions, hands and watch. It shows what it's told; what things do is in game.js.
import { icon } from './icons.js';
import { after } from './clock.js';
import { tap, words } from './touch.js';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', ...'QWEYIASDGJKLZV'];
const kbd = (k) => (k === 'Click' ? `<kbd class="ms" title="Click">${icon('mouse')}</kbd>` : `<kbd>${esc(k)}</kbd>`);
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const pad = (n) => String(n).padStart(2, '0');

export const ui = {
  $, esc, kbd, icon, cap, active: null,

  /* ---------- popups ---------- */
  /** Open something with buttons in it. make(b) returns the HTML; b({label, run, ...}) registers a button and gives it the next key: the number row, then letters that nothing else uses. */
  open(el, { title, sub, make, close, back, bare, cls = '' }) {
    const keyed = []; let k = 0;
    const b = (r) => { const key = r.nokey ? null : KEYS[k++]; keyed.push({ ...r, key }); return `<button class="${r.cls ?? 'row'} ${r.off ? 'off' : ''} ${r.on ? 'on' : ''}" data-i="${keyed.length - 1}" ${r.id ? `id="${r.id}"` : ''} ${r.dis ? 'disabled' : ''} ${/\b(ritem|opt|level|place|cond|sw)\b/.test(r.cls ?? '') && 'on' in r ? `aria-pressed="${!!r.on}"` : ''} ${'open' in r ? `aria-expanded="${!!r.open}"` : ''} ${r.tip ? `title="${esc(r.tip)}"` : ''}>${r.html ?? `${key ? kbd(key) : ''}${r.icon ? icon(r.icon) : ''}<span>${esc(r.label)}</span>${r.note ? `<em>${esc(r.note)}</em>` : ''}`}${r.html && key ? kbd(key) : ''}</button>`; };
    const body = make(b), was = ui.active;
    el.innerHTML = (bare ? '' : `<header><h2>${esc(title)}</h2>${sub ? `<small>${esc(sub)}</small>` : ''}<button class="x" data-a="${back ? 'back' : 'close'}">${back ? 'Back' : 'Close'} ${kbd('Esc')}</button></header>`) + body;
    el.className = `panel ${cls}`; el.hidden = false;
    const p = { el, title, close, back, keyed, sel: was?.el === el && was.title === title ? was.sel : -1 };
    el.onclick = (e) => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.a) return (t.dataset.a === 'back' ? back : close)(); const r = keyed[+t.dataset.i]; if (r && !t.disabled) { ui.onpress?.(); r.run(); } };
    ui.active = p; ui.mark(); return p;
  },
  /** A plain list: {label, note?, icon?, off?, on?, run} | {sec} | {text} | {html}. */
  rows: (b, rows) => rows.map((r) => (r.sec ? `<h3>${esc(r.sec)}</h3>` : r.text ? `<p class="txt">${esc(r.text)}</p>` : r.html && !r.run ? r.html : b(r))).join(''),
  hide(el) { el.hidden = true; if (ui.active?.el === el) ui.active = null; },
  mark() { const p = ui.active; p?.el.querySelectorAll('[data-i]').forEach((b) => { const on = +b.dataset.i === p.sel; b.classList.toggle('sel', on); if (on) b.scrollIntoView({ block: 'nearest' }); }); },
  /** Number keys press their button. Arrow keys move a highlight, and Enter presses it. */
  key(k) {
    const p = ui.active; if (!p) return false;
    if (k === 'Backspace' && p.back) { p.back(); return true; }
    if (k === 'Tab' && p.tab) { p.tab(); return true; }
    if (k === 'Enter' && (p.keyed[p.sel] || p.enter)) { (p.keyed[p.sel]?.run ?? p.enter)(); return true; }
    if (p.arrows?.(k)) return true;
    if (k.startsWith('Arrow') && p.keyed.length) {
      const all = [...p.el.querySelectorAll('[data-i]')], c = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, from = all.find((e) => +e.dataset.i === p.sel);
      if (!from) p.sel = 0; else { const [x, y] = c(from), v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]; let best = Infinity; for (const e of all) { const [u, w] = c(e), dx = u - x, dy = w - y, along = dx * v[0] + dy * v[1], off = Math.abs(dx * v[1]) + Math.abs(dy * v[0]); if (along > 4 && along + off * 2.2 < best) { best = along + off * 2.2; p.sel = +e.dataset.i; } } }
      ui.mark(); return true;
    }
    const r = p.keyed.find((r) => r.key === k); if (r) { r.run(); return true; } return false;
  },

  /* ---------- prompts in the scene ---------- */
  /** Give every row a key: its own, or the next number. */
  keyed(rows) { let n = 0; return rows.map((r) => (r[4] ? r : [r[0], r[1], r[2], r[3], KEYS[n++]])); },
  /** Everything you can do right now, beside the dot. rows: [label, run, on, icon]. keys: [key, what it does]. */
  options(o, at) {
    const t = $('opts'); if (!o) { if (t.dataset.k) { t.hidden = true; t.dataset.k = ''; } return; }
    if (tap.on) return ui.sheet(t, o); const key = o.key + (o.rows.map((r) => (r[2] ? 1 : 0)).join('')); if (t.dataset.k !== key) {
      const fresh = t.dataset.k.split('|')[0] !== o.key.split('|')[0]; t.dataset.k = key; t.hidden = false; const n = o.rows.length;
      t.innerHTML = `<div class="t"><b>${esc(o.title)}</b>${(o.keys ?? []).map(([k, l]) => `<span>${kbd(k)}${esc(l)}</span>`).join('')}</div>` + ui.keyed(o.rows).map(([l, , on, ic, k], i) => `<button data-n="${i}" class="${on ? 'on' : ''} ${/\d/.test(k) ? '' : 'tech'}" style="--in:${n > 4 ? Math.round(26 * (1 - Math.cos(((i - (n - 1) / 2) / ((n - 1) / 2)) * 1.05))) : 0}px;--d:${i * 14}ms">${kbd(k)}${ic ? icon(ic) : ''}<span>${esc(l)}</span></button>`).join('');
      t.classList.toggle('fresh', fresh);
    }
    const h = t.offsetHeight, w = t.offsetWidth, far = o.far ? innerWidth : 104, // out of the way when you look closely
       head = o.rows.length ? t.firstChild.offsetHeight : h; // the title stays level with the dot when it's alone
    t.style.left = Math.round(Math.min(at.x + far, innerWidth - w - 108)) + 'px'; t.style.top = Math.round(Math.max(20, Math.min(at.y - (o.rows.length ? (h - head) / 2 + head : h / 2), innerHeight - h - 24))) + 'px'; t.classList.toggle('dimmed', !!o.dim);
  },
  /** The same, for a finger: a sheet with what you'd click for as its first button. */
  sheet(t, o) {
    const key = 'tap' + o.key + o.rows.map((r) => (r[2] ? 1 : 0)).join(''); t.style.left = t.style.top = ''; t.classList.toggle('dimmed', !!o.dim); if (t.dataset.k === key) return; const same = t.dataset.id === String(o.id), down = t.querySelector('.list')?.scrollTop ?? 0; t.dataset.k = key; t.dataset.id = o.id; t.hidden = false;
    const first = (o.keys ?? []).map(([k, l]) => `<button class="first" data-k="${k}">${icon(k === 'T' ? 'talk' : 'tap')}<span>${esc(l)}</span></button>`).join('');
    const row = ([l, , on, ic, k], i) => `<button data-n="${i}" class="${o.lead && !i ? 'first' : on ? 'on' : ''} ${k && !/\d/.test(k) ? 'tech' : ''}">${ic ? icon(ic) : ''}<span>${esc(l)}</span></button>`, rows = o.rows.map(row), feel = o.lead ? first.replace('class="first"', '') : first; if (o.lead) rows.splice(1, 0, feel);
    t.innerHTML = `${first || o.pinned ? `<div class="t"><b>${esc(o.title)}</b>${o.pinned ? `<button class="shut" data-k="Unpin" aria-label="Close">${icon('close')}</button>` : ''}</div>` : ''}<div class="list">${o.lead ? '' : feel}${rows.join('')}</div>`; if (same) t.querySelector('.list').scrollTop = down;
  },
  /** What you're doing now: its main key large, the rest small. Only the latest one can be ended with Esc. */
  holds(list) {
    const under = list.slice(0, -1).map((h) => h.label).filter(Boolean), h = list.at(-1), el = $('holds'); el.hidden = !h; if (!h) return void (el.innerHTML = '');
    const [main, ...more] = h.cue ? [h.cue, ...(h.keys ?? [])] : h.keys ?? [], fresh = h.fresh; h.fresh = false;
    const b = ([k, t], c = '') => `<button class="${c}" data-k="${esc(k)}">${k.split(' ').map(kbd).join('')}${k === 'Space' ? `<i>or</i>${kbd('Click')}` : ''}<span>${esc(t)}</span></button>`;
    if (tap.on) return ui.grip(el, [...under, h.label], h, main, more, fresh); const small = [...more, ...(h.extra ?? []), ...(h.locked ? [] : [['Esc', h.endLabel ?? 'Let go']])];
    el.innerHTML = `<div class="hold ${fresh ? 'new' : ''} ${ui.known(h) ? 'known' : ''}" data-h="${h.seq ?? 0}">${h.label ? `<b>${[...under, h.label].map(esc).join('<u>+</u>')}</b>` : ''}${h.html ?? ''}${main ? b(main, 'main') : ''}<div class="more">${small.map((x) => b(x)).join('')}</div></div>`;
  },
  /** The same, for a finger: one big button to press, tap or hold, and arrows wherever you'd walk. */
  grip(el, labels, h, main, more, fresh) {
    const btn = (k, t, c = '', ic) => `<button class="${c}" data-k="${esc(k)}" ${ic ? `aria-label="${esc(t)}"` : ''}>${ic ? icon(ic) : `<span>${esc(words(t))}</span>`}</button>`;
    const all = [main, ...more, ...(h.extra ?? [])].filter(Boolean), steps = all.filter(([k]) => /^[WASD]( [WASD])*$/.test(k)), ahead = steps.find(([k]) => /[WS]/.test(k)), rest = all.filter((x) => !steps.includes(x) && x[0] !== 'Click'), big = !steps.length && rest.find((x) => x === main), small = [...rest.filter((x) => x !== big), ...(h.locked ? [] : [['Esc', h.endLabel ?? 'Let go']])], names = labels.filter((x) => x && !(/ in hand$/.test(x) && labels.includes(x.slice(0, -8)))), plain = !h.html && !ahead && !big && small.length === 1; if (!plain && tap.phone && !tap.tall && !all.some(([k]) => k === 'F')) small.splice(-1, 0, ['F', 'Speed up']); // on a phone on its side the row with this button makes way for these
    const pad = ahead && btn('A', 'Left', '', 'left') + btn(ahead[0][0], ahead[0][0] === 'S' ? 'Hold to pull' : 'Hold to walk', 'main') + btn('D', 'Right', '', 'right'), hint = h.hint ?? (main?.[0] === 'Click' && 'Tap a part of them to feel it');
    el.innerHTML = `<div class="hold ${fresh ? 'new' : ''} ${ui.known(h) ? 'known' : ''} ${plain ? 'plain' : ''}" data-h="${h.seq ?? 0}">${names.length ? `<b>${names.map(esc).join('<u>+</u>')}</b>` : ''}${hint ? `<p>${esc(hint)}</p>` : ''}${h.html ?? ''}${pad ? `<div class="pad">${pad}</div>` : ''}${big ? btn(big[0], big[1], 'main') : ''}${small.length ? `<div class="more">${small.map(([k, t]) => btn(k, t)).join('')}</div>` : ''}</div>`;
  },
  known: (h) => (h.used ?? 0) >= (h.id === 'cpr' ? 4 : 1),
  /** The key stops pulsing once it's been used. */
  learned(h) { $('holds').querySelector(`[data-h="${h.seq}"]`)?.classList.toggle('known', ui.known(h)); },
  /** What you carry. Always in the same place, faded when your hands are too busy. items: [key, label, icon, off, on] */
  belt(items) { $('belt').innerHTML = items.map(([k, t, ic, off, on]) => `<button data-k="${k}" class="${off ? 'off' : ''} ${on ? 'on' : ''}">${icon(ic)}<span>${esc(t)}</span>${kbd(k)}</button>`).join(''); },
  /** Both hands: whether they're gloved, and what they're doing. */
  hands(L, R, item, gloves, keys) {
    const palm = (s, v) => `<div class="palm ${v ? 'busy' : ''} ${gloves ? 'gl' : ''}"><svg viewBox="0 0 40 46" aria-hidden="true"><path ${s ? 'transform="matrix(-1 0 0 1 40 0)"' : ''} d="M12 44c-3-4-9-12-10-15-.6-2 1.800-3.400 3.600-2l4.400 4V9.500a2.300 2.300 0 0 1 4.600 0V21V5a2.300 2.300 0 0 1 4.600 0v15.500V6a2.300 2.300 0 0 1 4.600 0v15V10a2.300 2.300 0 0 1 4.600 0v20c0 5-1.500 9-4 14z"/></svg><span><b>${s ? 'Right' : 'Left'}</b>${esc(v || 'free')}</span></div>`;
    $('hands').innerHTML = `<div class="two">${palm(0, L)}${palm(1, R)}</div>${item ? `<div class="it"><img src="assets/ui/items/${item.id}.webp" alt=""><span><b>${esc(item.name)}</b>in your hand</span></div>` : ''}<div class="hk">${keys.map(([k, t, off, on]) => `<button data-k="${k}" class="${off ? 'off' : ''} ${on ? 'on' : ''}">${kbd(k)}${esc(t)}</button>`).join('')}</div>`;
  },
  call(c, t, keys) { const el = $('call'); el.hidden = !c; if (!c) return; el.innerHTML = `<b>${icon('phone')}911</b><span>${Math.floor(t / 60)}:${pad(Math.floor(t) % 60)} on speaker</span><div>${keys.map(([k, l]) => `<button data-k="${k}">${kbd(k)}${esc(l)}</button>`).join('')}</div>`; },

  say(text, who, cls = '', ms) {
    if (!who) text = words(text);
    const p = document.createElement('p'); p.className = cls;
    p.innerHTML = (who ? `<b>${esc(who)}</b> ` : '') + esc(text);
    const c = $('caps'); c.append(p); while (c.children.length > 3) c.firstChild.remove();
    after(() => p.remove(), ms ?? (who ? 4200 + text.length * 65 : 3200 + text.length * 55));
  },
  /** What you're saying, as it's heard, or a box to type it in. */
  mic(m, busy, typed, wait) {
    const el = $('mic'), key = m?.kind === '911' ? 'P' : 'T'; el.hidden = !m && !busy && !wait; el.className = m ? (m.ready ? 'live' : '') : wait ? '' : 'busy';
    if (!m && wait) { el.innerHTML = `<b>${esc(cap(wait.to))} is waiting</b><p>${esc(wait.question)}</p><button data-k="${wait.kind === '911' ? 'P' : 'T'}">${kbd(wait.armed ? 'Any key' : wait.kind === '911' ? 'P' : 'T')} Answer</button><button data-k="Esc">${kbd('Esc')} Not now</button>`; return; }
    if (!m) { el.innerHTML = busy ? '<i></i><i></i><i></i>' : ''; return; }
    if (typed) {
      if (el.querySelector('input')) return;
      el.innerHTML = `<form><b>To ${esc(m.to)}</b><input id="saybox" placeholder="Type what you say" aria-label="What you say" autocomplete="off" maxlength="400"><button>${kbd('Enter')} Say it</button><button type="button" data-k="Esc">${kbd('Esc')} Cancel</button></form>`;
      el.querySelector('form').onsubmit = (e) => { e.preventDefault(); typed($('saybox').value.trim()); }; $('saybox').focus(); return;
    }
    el.innerHTML = `<b><u></u>${m.ready ? `To ${esc(m.to)}` : 'Opening the microphone…'}</b><p>${esc(m.text) || (m.ready ? (m.question ? `<i>“${esc(m.question)}”</i> Your turn to speak` : 'Speak now') : '')}</p><button data-k="${key}">${kbd(key)} Done</button><button data-k="Esc">${kbd('Esc')} Cancel</button>`;
  },
  task(t) {
    $('task').hidden = !t; if (!t) return;
    $('task').children[0].textContent = t.label; $('task').querySelector('s').style.width = t.f * 100 + '%';
    $('task').children[2].textContent = t.game > t.play + 2 ? `Takes about ${t.game < 90 ? Math.round(t.game) + ' seconds' : Math.round(t.game / 60) + ' minutes'} on your watch` : '';
  },
  watch(t) {
    const s = Math.floor(t), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, x = s % 60;
    $('clock').textContent = `${pad(h)}:${pad(m)}:${pad(x)}`;
    const r = (id, a) => $(id).setAttribute('transform', `rotate(${a} 50 50)`);
    r('wh', (h % 12) * 30 + m / 2); r('wm', m * 6 + x / 10); r('ws', x * 6);
  },
  time: (t) => `${pad(Math.floor(t / 3600) % 24)}:${pad(Math.floor(t / 60) % 60)}`,
  timeS: (t) => `${ui.time(t)}:${pad(Math.floor(t) % 60)}`,
  init() {
    $('ticks').innerHTML = Array.from({ length: 60 }, (_, i) => `<line x1="50" x2="50" y1="7" y2="${i % 15 === 0 ? 15 : i % 5 === 0 ? 12.5 : 9}" class="${i % 5 === 0 ? 'q' : ''}" transform="rotate(${i * 6} 50 50)"/>`).join('');
  },
};
