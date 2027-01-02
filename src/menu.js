// The menu: the same one before a call and in the middle of it. These are its pages, as HTML. b makes a button; what the buttons do comes from game.js.
import { ui } from './ui.js';
import { GROUPS, EXTRAS, share, wanted, possible } from './calls.js';
import { CONDITIONS } from './situations.js';
import { SKILLS } from './skills.js';
import { KINDS, MASTER, mastered, count } from './caselog.js';
import { TOPICS, FIRST } from './lessons/topics.js';
import * as LEARN from './learn.js';
import { tap } from './touch.js';
const { esc, icon, kbd } = ui;

/** The whole menu. title, lead: at the top of the list. first: the big button. acts, tabs, last: the rest of the list. foot: small print under it. */
export const menu = (b, { title, lead, first, acts = [], tabs, last = [], foot = '', note, page }) => `<nav class="rail" aria-label="Menu"><div class="brand"><h1>${esc(title)}</h1>${lead ? `<p>${esc(lead)}</p>` : ''}</div>
  <div class="rail-list scroll">${b({ ...first, nokey: true, cls: 'btn main', html: `<span>${esc(first.label)}</span>${kbd(first.key)}` })}${acts.map((r) => b({ ...r, nokey: true, cls: 'ritem' })).join('')}<hr>${tabs.map((r) => b({ ...r, nokey: true, cls: 'ritem tabbed' })).join('')}${last.length ? '<hr>' : ''}${last.map((r) => b({ ...r, nokey: true, cls: 'ritem' })).join('')}</div>${foot}</nav>
  <section class="page scroll">${page(b)}${note ? `<p class="notice narrow">${esc(note)}</p>` : ''}</section>`;

const seg = (b, r) => `<div class="seg" role="group" aria-label="${esc(r.name)}">${r.opts.map((o) => b({ ...o, nokey: true, cls: 'opt' })).join('')}</div>`;
export const row = (b, r) => `<div class="set"><span>${esc(r.name)}${r.note ? `<small${r.noteId ? ` id="${r.noteId}"` : ''}>${esc(r.note)}</small>` : ''}</span>${seg(b, r)}</div>`;
export const slide = (id, name, note, v, max = 1) => `<label class="set" for="${id}"><span>${esc(name)}${note ? `<small>${esc(note)}</small>` : ''}</span><input type="range" id="${id}" min="0" max="${max}" step=".05" value="${v}"></label>`;
const head = (t, s = '', more = '') => `<header class="phead"><div><h2>${esc(t)}</h2>${s ? `<p>${esc(s)}</p>` : ''}</div>${more}</header>`;

/** A setting with a lot in it: one line that says what's chosen, and opens in place. reset: puts it back to everything. tools: shown beside the heading while it's open. */
const fold = (b, { id, name, value, img, pic, open, run, reset, tools = '', body, fixed }) => `<section class="fold ${open ? 'open' : ''}" data-fold="${id}"><div class="fhead">${b({ run: run ?? (() => {}), dis: !!fixed, open, nokey: true, cls: 'ftop', html: `${img ? `<img src="assets/ui/places/${img}.jpg" alt="">` : `<i>${icon(pic)}</i>`}<span><small>${esc(name)}</small>${esc(value)}</span>` })}${open ? tools : ''}${reset ? b({ ...reset, nokey: true, cls: 'btn small' }) : ''}${fixed ? '' : '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'}</div>${open ? `<div class="fbody">${body()}</div>` : ''}</section>`;

/** Your next call: the level as two big choices, then everything else that shapes it. kinds, where: the two long lists, folded up until they're opened. */
export const setup = (b, { levels, rows, where, kinds, people }) => `${head('Your next call')}<div class="levels">${levels.map((l) => b({ ...l, nokey: true, cls: 'level', html: `<b>${esc(l.label)}</b><span>${esc(l.note)}</span>` })).join('')}</div>${rows.map((r) => row(b, r)).join('')}
  <div class="folds">${fold(b, { id: 'kinds', name: 'Kinds of call', pic: 'pulse', ...kinds, body: () => calls(b, kinds.list) })}${fold(b, { id: 'people', name: 'People skills', pic: 'over', ...people, body: () => skills(b, people.list) })}${fold(b, { id: 'where', name: 'Place', pic: 'pin', ...where, tools: '<input id="find" type="search" placeholder="Find a place" aria-label="Find a place" autocomplete="off">', body: () => places(b, where.list) })}</div>`;

/** A switch. state: all, some or none. */
const switch_ = (b, state, run, label) => b({ run, nokey: true, cls: `sw ${state}`, html: `<i></i><span class="vh">${esc(label)}</span>` });
/** The calls where the people are the hard part: one switch for all of them, then one each, with a call to practise it. */
const skills = (b, { set, flip, practise }) => `<p class="hint">Now and then, one of these is part of an ordinary call. Nothing tells you which. Practise starts a call with it straight away.</p>
  <div class="set"><span>People skills<small>${set.all === false ? 'None of these come up.' : 'The ones that are on come up at random, at most one in a call.'}</small></span>${switch_(b, set.all === false ? 'none' : 'all', () => flip('all', set.all === false), `People skills: ${set.all === false ? 'off' : 'on'}`)}</div>
  <div class="${set.all === false ? 'asleep' : ''}">${SKILLS.map((s) => `<div class="set skill"><span>${esc(s.name)}<small>${esc(s.note)} About 1 call in ${s.rate}.</small></span>${b({ label: 'Practise', nokey: true, cls: 'btn small', tip: `Start a call: ${s.name}`, run: () => practise(s.id) })}${switch_(b, set[s.id] ? 'all' : 'none', () => flip(s.id, !set[s.id]), `${s.name}: ${set[s.id] ? 'on' : 'off'}`)}</div>`).join('')}</div>`;
/** Which calls come up. open: the group being looked at. */
function calls(b, { set, level, open, on, flip, only, more, extra, note }) {
  const sw = (...x) => switch_(b, ...x);
  const card = (g) => {
    const s = share(g, set, level), can = g.list.filter((c) => possible(c, level)), k = can.filter((c) => wanted(c, set, level)).length, shown = open === g.id;
    return `<div class="group ${s} ${shown ? 'open' : ''}">${sw(s, () => flip(g, s !== 'all'), `${g.name}: ${s === 'none' ? 'off' : 'on'}`)}${b({ run: () => more(shown ? null : g.id), open: shown, nokey: true, cls: 'gname', html: `<b>${esc(g.name)}</b><small>${s === 'none' ? 'Off' : s === 'all' ? `All ${k}` : `${k} of ${can.length}`}</small>` })}${b({ run: () => only(g), nokey: true, cls: 'only', label: 'Only this' })}
      ${shown ? `<div class="conds">${g.pack ? `<p>${esc(note[g.pack])}</p>` : ''}${g.list.map((c) => b({ label: CONDITIONS[c].name, nokey: true, off: !possible(c, level), on: wanted(c, set, level), cls: 'cond', tip: possible(c, level) ? '' : 'Medical First Responder only', run: () => possible(c, level) && on(c, !wanted(c, set, level)) })).join('')}</div>` : ''}</div>`;
  };
  return `<p class="hint">Switch a group on or off, or open it to choose one by one.</p><div class="groups">${GROUPS.filter((g) => !g.pack).map(card).join('')}</div><h3>Optional</h3><div class="groups">${GROUPS.filter((g) => g.pack).map(card).join('')}</div>
    <h3>In any call</h3>${EXTRAS.map(([id, name, t]) => { const y = !set.without?.includes(id); return `<div class="set"><span>${esc(name)}<small>${esc(t)}</small></span>${sw(y ? 'all' : 'none', () => extra(id, !y), `${name}: ${y ? 'on' : 'off'}`)}</div>`; }).join('')}`;
}

const places = (b, list) => `<p id="none" hidden>No place has that name.</p><div id="where" class="cards">${list.map((p) => b({ cls: 'place', nokey: true, on: p.on, run: p.run, html: `${p.id ? `<img src="assets/ui/places/${p.id}.jpg" alt="" loading="lazy" draggable="false">` : `<i class="any">${icon('pin')}</i>`}<span>${esc(p.name)}</span>` })).join('')}</div>`;

/** How your calls have gone. list: oldest first, each { c: condition, name, l: level, s: score, p: passed, k: { area: score } }. */
export function results(b, list, { again, clear }) {
  if (!list.length) return `${head('Your results')}<p class="none">Nothing yet. Every call you finish is kept here, on this ${tap.on ? 'device' : 'computer'} only.</p>`;
  const n = list.length, areas = {}; for (const x of list.slice(-20)) for (const [k, v] of Object.entries(x.k)) (areas[k] ??= []).push(v);
  const avg = Object.entries(areas).map(([k, v]) => [k, Math.round((v.reduce((a, c) => a + c, 0) / v.length) * 100)]), recent = list.slice(-10);
  return `${head('Your results', `Kept on this ${tap.on ? 'device' : 'computer'} only.`, b({ label: 'Clear', nokey: true, cls: 'btn small', run: clear }))}
    <div class="figs"><div><b>${n}</b>${n === 1 ? 'call finished' : 'calls finished'}</div><div><b>${Math.round((list.filter((x) => x.p).length / n) * 100)}%</b>passed</div><div><b>${Math.round(recent.reduce((a, x) => a + x.s, 0) / recent.length)}%</b>average, last ${recent.length}</div></div>
    <h3>By area, last ${Math.min(20, n)} ${n === 1 ? 'call' : 'calls'}</h3><div class="areas">${avg.map(([k, v]) => `<div class="grade"><span>${esc(k)}</span><b>${v}%</b><i><s style="width:${v}%"></s></i></div>`).join('')}</div>
    <h3>Latest calls</h3>${list.slice(-12).reverse().map((x) => `<div class="set past"><i class="${x.p ? 'yes' : 'no'}">${x.s}%</i><span>${esc(x.name)}<small>${x.l === 'mfr' ? 'Medical First Responder' : 'Standard First Aid'}, ${x.p ? 'passed' : 'not yet'}</small></span>${CONDITIONS[x.c] ? b({ label: 'Another like it', nokey: true, cls: 'btn small', run: () => again(x) }) : ''}</div>`).join('')}`;
}

/** What you've passed, by topic, each with its lesson. set: the optional packs stay out of it until they're on, or you've passed one. o: { st, learn(id) } */
export function learn(b, log, set, o) {
  const pack = Object.fromEntries(KINDS.filter((g) => g.pack).map((g) => [g.id, g.pack])), name = Object.fromEntries(KINDS.map((g) => [g.id, g.name])), list = TOPICS.filter((t) => !pack[t.group] || set[pack[t.group]] || t.calls.some((c) => log[c]?.length)), all = list.flatMap((t) => t.calls), done = (l) => l.filter((c) => mastered(log, c)).length, groups = [...new Set(list.map((t) => t.group))];
  const kind = (c) => { const n = Math.min(MASTER, count(log, c)); return `<li class="${n === MASTER ? 'mastered' : n ? 'some' : ''}"><span>${esc(CONDITIONS[c].name)}</span>${LEARN.dots(n)}</li>`; };
  const how = (t) => { const l = LEARN.LEVELS.filter(([v]) => LEARN.partsOf(t.id, v).length && LEARN.learned(o.st, t.id, v)).map(([v]) => (v === 'sfa' ? 'first aid' : 'MFR')); return l.length ? `Lesson passed: ${l.join(' and ')}` : ''; };
  const one = (t) => `<section class="topic"><div><b>${esc(t.name)}</b>${how(t) ? `<small>${how(t)}</small>` : ''}</div>${b({ label: 'Learn', nokey: true, cls: 'btn small learn', run: () => o.learn(t.id) })}${t.calls.length ? `<ul class="cases">${t.calls.map(kind).join('')}</ul>` : ''}</section>`;
  return `${head('Learn', `Take a lesson, then pass ${MASTER} different calls of each kind to master it. ${done(all)} of ${all.length} mastered.`)}${groups.map((g) => { const l = list.filter((t) => t.group === g), c = l.flatMap((t) => t.calls); return `<h3>${esc(name[g] ?? FIRST)}${c.length ? ` <small>${done(c)} of ${c.length}</small>` : ''}</h3>${l.map(one).join('')}`; }).join('')}<p class="notice">${esc(o.notice)}${LEARN.PICTURES ? '<br>Lesson pictures © St. John Ambulance (<a href="https://sja.ca" target="_blank" rel="noopener">sja.ca</a>).' : ''}</p>`;
}

/** parts: [heading, rows], where a row is { name, note?, opts } or ready-made HTML. */
export const settings = (b, parts) => `${head('Settings')}${parts.map(([t, rows]) => `<h3>${esc(t)}</h3>${rows.map((r) => (typeof r === 'string' ? r : row(b, r))).join('')}`).join('')}`;
export const keys = (html) => `${(tap.on ? head('By touch', 'Everything is a tap, and every button says what it does.') : head('Keys', 'They’re always shown beside what they do. Clicking works too.'))}${html}`;
