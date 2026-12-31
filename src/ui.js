// DOM overlay: panels with number-key rows, captions, hands, watch, notebook.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
const kbd = (k) => `<kbd>${esc(k)}</kbd>`;
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const pad = (n) => String(n).padStart(2, '0');

export const ui = {
  $, esc, active: null,
  /** rows: {label, note?, off?, on?, run} | {sec} | {text} | {html}. Rows get keys in order. */
  list(el, { title, sub, rows, back, close, tabs, tab }) {
    let k = 0; const keyed = [];
    el.innerHTML = `<div class="hd"><span>${esc(title)}${sub ? ` <small>${esc(sub)}</small>` : ''}</span><button class="x" data-a="${back ? 'back' : 'close'}">${kbd('Esc')} ${back ? 'Back' : 'Close'}</button></div>`
      + (tabs ? `<div class="tabs">${tabs.map((t, i) => `<button data-t="${i}" class="${i === tab ? 'on' : ''}">${esc(t)}</button>`).join('')}${kbd('Tab')}</div>` : '')
      + rows.map((r) => {
        if (r.sec) return `<div class="sec">${esc(r.sec)}</div>`;
        if (r.text) return `<div class="txt">${esc(r.text)}</div>`;
        if (r.html) return r.html;
        const key = r.nokey ? null : KEYS[k++]; keyed.push({ ...r, key });
        return `<button class="row ${r.off ? 'off' : ''} ${r.on ? 'on' : ''}" data-i="${keyed.length - 1}">${key ? kbd(key) : ''}<span>${esc(r.label)}</span>${r.note ? `<em>${esc(r.note)}</em>` : ''}</button>`;
      }).join('') + (keyed.length > 1 ? '<div class="ft">Press a number, or scroll and click</div>' : '');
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
  /** What you can do with the thing under the dot. */
  options(x, y, o) {
    const t = $('tip'); if (!o) { t.className = ''; t.dataset.k = ''; return; }
    if (t.dataset.k !== o.key) { t.dataset.k = o.key; t.innerHTML = `<b>${esc(o.title)}</b>${o.lead ? `<p>${kbd('Click')}${esc(o.lead)}</p>` : ''}${o.rows.map(([l], i) => `<p>${kbd(i + 1)}${esc(l)}</p>`).join('')}${(o.extra ?? []).map(([k, l]) => `<p>${kbd(k)}${esc(l)}</p>`).join('')}${o.click ? `<p class="${o.rows.length || o.extra ? 'more' : ''}">${kbd('Click')}${esc(o.click)}</p>` : ''}`; t.className = 'on'; }
    const top = Math.max(16, Math.min(y - 20, innerHeight - t.offsetHeight - 92)), p = $('holds').getBoundingClientRect(), clear = p.height && top + t.offsetHeight > p.top ? p.right + 8 : 0; // stay off the prompt for what you're holding
    t.style.left = Math.min(Math.max(x + 110, clear), innerWidth - t.offsetWidth - 16) + 'px'; t.style.top = top + 'px';
  },
  /** What you're saying, as it's heard, or a box to type it in. */
  mic(m, busy, typed, wait) {
    const el = $('mic'), key = m?.kind === '911' ? 'P' : 'T'; el.hidden = !m && !busy && !wait; el.className = 'glass' + (m ? (m.ready ? ' live' : '') : wait ? '' : ' busy');
    if (!m && wait) { el.innerHTML = `<b>${esc(cap(wait.to))} is waiting</b><p>${esc(wait.question)}</p><span>${kbd(wait.armed ? 'Any key' : wait.kind === '911' ? 'P' : 'T')} Answer</span><span>${kbd('Esc')} Not now</span>`; return; }
    if (!m) { el.innerHTML = busy ? '<i></i><i></i><i></i>' : ''; return; }
    if (typed) {
      if (el.querySelector('input')) return;
      el.innerHTML = `<form><b>To ${esc(m.to)}</b><input id="saybox" placeholder="Type what you say" aria-label="What you say" autocomplete="off" maxlength="400"><span>${kbd('Enter')} Say it</span><span>${kbd('Esc')} Cancel</span></form>`;
      el.querySelector('form').onsubmit = (e) => { e.preventDefault(); typed($('saybox').value.trim()); }; $('saybox').focus(); return;
    }
    el.innerHTML = `<b><u></u>${m.ready ? `To ${esc(m.to)}` : 'Opening the microphone…'}</b><p>${esc(m.text) || (m.ready ? (m.question ? `<i>“${esc(m.question)}”</i> Your turn to speak` : 'Speak now') : '')}</p><span>${kbd(key)} Done</span><span>${kbd('Esc')} Cancel</span>`;
  },
  hands(L, Rt, item) {
    const h = (n, v) => `<div class="${v ? 'busy' : ''}"><i></i>${n}: ${esc(v || 'free')}</div>`;
    $('hands').innerHTML = h('Left hand', L) + h('Right hand', Rt) + (item ? `<div class="it"><span>${esc(item)}</span></div>` : '');
  },
  /** The prompt for what you're doing: its main key large, the rest small. Only the latest one can be ended with Esc. */
  holds(list) {
    const under = list.slice(0, -1).map((h) => h.label).filter(Boolean);
    $('holds').innerHTML = (under.length ? `<div class="hold under"><b>${under.map(esc).join(' + ')}</b></div>` : '') + list.slice(-1).map((h) => {
      const [main, ...more] = h.cue ? [h.cue, ...(h.keys ?? [])] : h.keys ?? [], fresh = h.fresh; h.fresh = false;
      const b = ([k, t], c = '') => `<button class="${c}" data-k="${esc(k)}">${k.split(' ').map(kbd).join('')}${k === 'Space' ? '<i>or click</i>' : ''}<span>${esc(t)}</span></button>`;
      const small = [...more, ...(h.extra ?? []), ...(h.locked ? [] : [['Esc', h.endLabel ?? 'Let go']])];
      return `<div class="hold ${fresh ? 'new' : ''} ${ui.known(h) ? 'known' : ''} ${h.slim && h.next?.length > 6 ? 'slim' : ''}" data-h="${h.seq ?? 0}">${h.label ? `<b>${esc(h.label)}</b>` : ''}${h.html ?? ''}${main ? b(main, 'main') : ''}${h.next?.length ? `<div class="next">${h.next.map(([t, , on], n) => `<button data-n="${n}" class="${on ? 'on' : ''}">${kbd(n + 1)}<span>${esc(t)}</span></button>`).join('')}</div>` : ''}<div class="more">${small.map((x) => b(x)).join('')}</div></div>`;
    }).join('');
  },
  known: (h) => (h.used ?? 0) >= (h.id === 'cpr' ? 4 : 1),
  /** The key stops pulsing once it's been used. */
  learned(h) { $('holds').querySelector(`[data-h="${h.seq}"]`)?.classList.toggle('known', ui.known(h)); },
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
