// DOM overlay: panels with number-key rows, captions, hands, watch, notebook.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
const kbd = (k) => `<kbd>${esc(k)}</kbd>`;
const pad = (n) => String(n).padStart(2, '0');

export const ui = {
  $, esc, active: null,
  /** rows: {label, note?, off?, on?, run} | {sec} | {text} | {html}. Rows get keys in order. */
  list(el, { title, sub, rows, back, close, tabs, tab }) {
    let k = 0; const keyed = [];
    el.innerHTML = `<div class="hd">${back ? `<button class="x" data-a="back" aria-label="Back">${kbd('⌫')}</button>` : ''}<span>${esc(title)}${sub ? ` <small>${esc(sub)}</small>` : ''}</span><button class="x" data-a="close" aria-label="Close">${kbd('Q')}</button></div>`
      + (tabs ? `<div class="tabs">${tabs.map((t, i) => `<button data-t="${i}" class="${i === tab ? 'on' : ''}">${esc(t)}</button>`).join('')}${kbd('Tab')}</div>` : '')
      + rows.map((r) => {
        if (r.sec) return `<div class="sec">${esc(r.sec)}</div>`;
        if (r.text) return `<div class="txt">${esc(r.text)}</div>`;
        if (r.html) return r.html;
        const key = r.nokey ? null : KEYS[k++]; keyed.push({ ...r, key });
        return `<button class="row ${r.off ? 'off' : ''} ${r.on ? 'on' : ''}" data-i="${keyed.length - 1}">${key ? kbd(key) : ''}<span>${esc(r.label)}</span>${r.note ? `<em>${esc(r.note)}</em>` : ''}</button>`;
      }).join('');
    el.hidden = false;
    const was = ui.active, p = { el, close, back, keyed, tabs, tab, title, onTab: null, sel: was?.el === el && was.title === title ? was.sel : -1 };
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'close') close(); else if (b.dataset.a === 'back') back();
      else if (b.dataset.t) p.onTab?.(+b.dataset.t);
      else if (b.dataset.i) keyed[+b.dataset.i].run();
    };
    ui.active = p; ui.mark();
    return p;
  },
  /** Mouse wheel: move the highlight through the open list. */
  scroll(d) {
    const p = ui.active; if (!p?.keyed.length) return false;
    p.sel = p.sel < 0 ? (d > 0 ? 0 : p.keyed.length - 1) : Math.max(0, Math.min(p.keyed.length - 1, p.sel + d)); ui.mark(true); return true;
  },
  mark(show) { const p = ui.active; p?.el.querySelectorAll('.row').forEach((b) => { const on = +b.dataset.i === p.sel; b.classList.toggle('sel', on); if (on && show) b.scrollIntoView({ block: 'nearest' }); }); },
  /** Click while the cursor is hidden: choose the highlighted row. */
  choose() { const p = ui.active, r = p?.keyed[p.sel]; if (!r) return false; r.run(); return true; },
  /** Returns true if an open panel used the key. */
  key(k) {
    const p = ui.active; if (!p) return false;
    if (k === 'Escape' || (k === 'Q' && !p.typing)) { p.close(); return true; }
    if (k === 'Backspace' && p.back) { p.back(); return true; }
    if (k === 'Tab' && p.tabs) { p.onTab?.((p.tab + 1) % p.tabs.length); return true; }
    const r = p.keyed.find((r) => r.key === k);
    if (r) { r.run(); return true; }
    return false;
  },
  hide(el) { el.hidden = true; if (ui.active?.el === el) ui.active = null; },

  say(text, who, cls = '', ms) {
    const p = document.createElement('p'); p.className = cls;
    p.innerHTML = (who ? `<b>${esc(who)}</b> ` : '') + esc(text);
    const c = $('caps'); c.append(p); while (c.children.length > 3) c.firstChild.remove();
    setTimeout(() => p.remove(), ms ?? 3200 + text.length * 55);
  },
  tip(x, y, text, key) {
    const t = $('tip'); if (!text) { t.className = ''; return; }
    t.className = 'on'; t.innerHTML = (key ? kbd(key) : '') + esc(text);
    t.style.left = Math.min(x + 18, innerWidth - 230) + 'px'; t.style.top = Math.min(y + 14, innerHeight - 60) + 'px';
  },
  hands(L, Rt, item) {
    const h = (n, v) => `<div class="${v ? 'busy' : ''}"><i></i>${n}: ${esc(v || 'free')}</div>`;
    $('hands').innerHTML = h('Left hand', L) + h('Right hand', Rt) + (item ? `<div class="it"><span>${esc(item)}</span><button data-x="1">${kbd('X')} Put away</button></div>` : '');
  },
  holds(list) {
    $('holds').innerHTML = list.map((h, i) => `<div class="hold" data-h="${i}"><b>${esc(h.label)}</b>${h.html ?? ''}<div>${(h.keys ?? []).map(([k, t]) => `<button data-k="${esc(k)}">${kbd(k)} ${esc(t)}</button>`).join('')}${h.locked ? '' : `<button data-k="Q">${kbd('Q')} ${esc(h.endLabel ?? 'Let go')}</button>`}</div></div>`).join('');
  },
  dock(items, on) {
    $('dock').innerHTML = items.map(([k, t]) => `<button data-k="${k}" class="${on === k ? 'on' : ''}" title="${esc(t)}">${kbd(k)} <span>${esc(t)}</span></button>`).join('');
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
    $('ticks').innerHTML = Array.from({ length: 60 }, (_, i) => i % 5 && i % 1 ? '' : `<line x1="50" x2="50" y1="7" y2="${i % 15 === 0 ? 15 : i % 5 === 0 ? 12.5 : 9}" class="${i % 5 === 0 ? 'q' : ''}" transform="rotate(${i * 6} 50 50)"/>`).join('');
  },
};
