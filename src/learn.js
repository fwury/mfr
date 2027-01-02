// Learn mode: a lesson for each topic in the case log, in short parts with a quiz each, then practice calls until every kind in it is mastered. Every lesson has a Standard First Aid and a Medical First Responder version.
import { ui } from './ui.js';
import { tap } from './touch.js';
import { CONDITIONS } from './situations.js';
import { possible } from './calls.js';
import { MASTER, count } from './caselog.js';
import { ITEM_NAME, SUPPLY } from './data.js';
import { TOPICS } from './lessons/topics.js';
import { LESSONS, packOf } from './lessons/index.js';
const { esc, kbd } = ui;

export const PASS = 4, LEVELS = [['sfa', 'Standard First Aid'], ['mfr', 'Medical First Responder']];
export const topic = (id) => TOPICS.find((t) => t.id === id);
const pick = (x, level) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) && ('sfa' in v || 'mfr' in v) ? v[level] : v]));
const at = (l, level) => l.filter((x) => !x.at || x.at === level).map((x) => pick(x, level));
/** The parts of a topic at a level: [{ id, name, short, cards, quiz }]. None when the guide has nothing on it. */
export const partsOf = (id, level) => at(LESSONS[id] ?? [], level).map((p) => ({ ...p, cards: at(p.cards, level), quiz: at(p.quiz, level) }));
/** The calls of a topic that can come up at a level. */
export const callsOf = (id, level) => topic(id).calls.filter((c) => possible(c, level));

/* ---- how far you are ---- */
/** best: { 'topic/level': { part: right answers } }. level: { topic: the one last chosen }. */
export const fresh = () => ({ best: {}, level: {} });
export const best = (st, id, level, part) => st.best?.[`${id}/${level}`]?.[part] ?? 0;
export const learned = (st, id, level) => partsOf(id, level).every((p) => best(st, id, level, p.id) >= PASS);
export const score = (st, id, level, part, n) => { const k = `${id}/${level}`; return { ...st, best: { ...st.best, [k]: { ...st.best?.[k], [part]: Math.max(n, best(st, id, level, part)) } } }; };
/** The practice call to play next: whichever kind you've passed least, in order. Null once they're all mastered. */
export const nextUp = (log, id, level) => callsOf(id, level).map((c) => [c, count(log, c, level)]).filter(([, n]) => n < MASTER).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null;
/** Whether an answer is right. sel: the choices picked, by their place in the lesson, in the order they were picked. */
export const right = (q, sel) => (q.order ? sel.length === q.o.length && sel.every((x, i) => x === i) : sel.length === q.a.length && q.a.every((x) => sel.includes(x)));
export function mix(q, r = Math.random) { const m = q.o.map((_, i) => i); do for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; } while (q.order && m.every((x, i) => x === i)); return m; }

/* ---- where it comes from ---- */
const DOCS = { asa: 'Ontario ASA protocol, 2019', naloxone: 'Ontario naloxone directive, 2017', oxygen: 'Ontario oxygen protocol, 2019', aed: 'Ontario AED procedure, 2026', game: 'Your own rules for this game' };
const range = (l) => { const s = [...l].sort((a, b) => a - b), out = []; for (const n of s) { const r = out.at(-1); if (r && n === r[1] + 1) r[1] = n; else out.push([n, n]); } return out.map(([a, b]) => (a === b ? a : `${a}–${b}`)).join(', '); };
export function source(src) {
  const g = src.filter((s) => typeof s === 'number'), m = src.filter((s) => /^scope/.test(s)).map((s) => +s.slice(6)), of = (l, t) => `${t}, ${l.length > 1 ? 'pages' : 'page'} ${range(l)}`;
  return [...(g.length ? [of(g, 'First Aid Reference Guide')] : []), ...(m.length ? [of(m, 'MFR administration manual')] : []), ...src.filter((s) => DOCS[s]).map((s) => DOCS[s])].join('. ');
}

/* ---- pictures: only in builds that have them ---- */
/* global __GUIDE__ */
export const PICTURES = typeof __GUIDE__ !== 'undefined' && __GUIDE__;
const packs = {};
function pictures(id, then) { const f = packOf(id); if (!PICTURES || !f || packs[f]) return packs[f]; packs[f] = {}; fetch(`assets/guide/${f}.json`).then((r) => r.json()).then((x) => { packs[f] = x; then(); }).catch(() => {}); return packs[f]; }
const figure = (x, pack, cls = '') => {
  const names = [x.pic ?? []].flat(), got = names.filter((n) => pack?.[n]); if (!PICTURES || !names.length) return '';
  return `<figure class="n${names.length} ${x.photo ? 'photo' : ''} ${cls}"><div>${got.map((n, i) => `<img src="${pack[n]}" alt="${i ? '' : esc(x.alt)}" draggable="false">`).join('')}</div>${x.cap ? `<figcaption>${esc(x.cap)}</figcaption>` : ''}</figure>`;
};

/* ---- the pages ---- */
/** L: where you are { topic, level, v: part | quiz | practice, i, c, quiz }. o: { st, log, go(L), save(st), play(call), leave(), redraw(), opts }. Gives { rail, page, enter, arrows }. */
export function view(L, o) {
  const T = topic(L.topic), parts = partsOf(T.id, L.level), all = learned(o.st, T.id, L.level), go = (x) => () => o.go({ ...L, quiz: null, ...x }), pack = pictures(T.id, o.redraw), P = parts[L.i], out = {}, next = nextUp(o.log, T.id, L.level), kinds = callsOf(T.id, L.level);
  const head = (b, h, small = '', lead = '') => `<header class="phead"><div>${small ? `<p>${esc(small)}</p>` : ''}<h2>${esc(h)}</h2>${lead ? `<p>${esc(lead)}</p>` : ''}</div>${parts.length && all && kinds.length && L.v !== 'practice' ? b({ label: 'Skip to practice calls', nokey: true, cls: 'btn small', run: go({ v: 'practice' }) }) : ''}</header>`;
  const foot = (b, back, main) => `<div class="turnp">${back ? b({ ...back, nokey: true, cls: 'btn' }) : '<span></span>'}${main ? b({ ...main, nokey: true, cls: 'btn main', html: `<span>${esc(main.label)}</span>${kbd('Enter')}` }) : ''}</div>`;
  const use = (main) => { if (main && !main.dis) out.enter = main.run; return main; };

  out.rail = (b) => `<nav class="rail lrail" aria-label="Lesson"><div class="brand"><h1>${esc(T.name)}</h1></div><div class="seg" role="group" aria-label="Scope">${LEVELS.map(([id, n]) => b({ label: id === 'sfa' ? 'First aid' : 'MFR', tip: n, nokey: true, cls: 'opt', on: L.level === id, run: () => o.go({ ...L, level: id, v: 'part', i: 0, c: 0, quiz: null, fresh: true }) })).join('')}</div>
    <div class="rail-list scroll">${parts.map((x, i) => { const n = best(o.st, T.id, L.level, x.id), ok = n >= PASS; return b({ nokey: true, cls: 'ritem step', on: L.v !== 'practice' && L.i === i, run: go({ v: 'part', i, c: 0 }), html: `<i class="${ok ? 'ok' : ''}">${ok ? '✓' : i + 1}</i><span>${esc(x.name)}<small>${n ? `Best quiz ${n} of 5` : esc(x.short)}</small></span>` }); }).join('')}
    ${kinds.length ? b({ nokey: true, cls: 'ritem step', on: L.v === 'practice', run: go({ v: 'practice' }), html: `<i class="${next ? '' : 'ok'}">${next ? '▸' : '✓'}</i><span>Practice calls<small>${!next ? 'Mastered' : all ? 'Open' : 'Open once every quiz is passed'}</small></span>` }) : ''}<hr>${b({ label: 'Back to the case log', nokey: true, cls: 'ritem', run: o.leave })}</div></nav>`;

  const kit = (c) => { const have = (c.kit ?? []).filter((k) => SUPPLY[L.level].some((i) => i.id === k)); return have.length || c.find ? `<div class="usekit">${have.length ? `<p><b>In your kit:</b> ${have.map((k) => esc(ITEM_NAME[k])).join(', ')}</p>` : ''}${c.find ? `<p><b>From the scene:</b> ${esc(c.find)}</p>` : ''}</div>` : ''; };
  const bar = (b, n) => `<div class="pbar">${[...P.cards, 0].map((_, i) => b({ nokey: true, cls: `dash ${i === n ? 'now' : i < n ? 'past' : ''}`, tip: i === P.cards.length ? 'Quiz' : `Page ${i + 1}`, html: `<span class="vh">${i === P.cards.length ? 'Quiz' : `Page ${i + 1}`}</span>`, run: i === P.cards.length ? go({ v: 'quiz' }) : go({ v: 'part', c: i }) })).join('')}</div>`;

  if (L.v === 'part' && P) {
    const c = P.cards[L.c], last = L.c === P.cards.length - 1, main = use({ label: last ? 'Take the quiz' : 'Next', run: last ? go({ v: 'quiz' }) : go({ c: L.c + 1 }) }), prev = L.c ? go({ c: L.c - 1 }) : null; out.arrows = (k) => (k === 'ArrowRight' ? (main.run(), true) : k === 'ArrowLeft' ? (prev?.(), true) : false);
    out.page = (b) => { const f = figure(c, pack); return `${head(b, c.t, `Part ${L.i + 1} of ${parts.length}: ${P.name}`)}${bar(b, L.c)}<div class="lcard ${f ? '' : 'wide'}">${f}<div class="ltext">${c.b}${kit(c)}<p class="from">${esc(source(c.src))}</p></div></div>${foot(b, prev && { label: 'Back', run: prev }, main)}`; };
  } else if (L.v === 'quiz' && P) {
    const Q = (L.quiz ??= { n: 0, right: 0, miss: [], sel: [], shown: false, mix: P.quiz.map((q) => mix(q)) }), q = P.quiz[Q.n];
    if (!q) {
      const ok = Q.right >= PASS, more = parts.findIndex((x, i) => i > L.i && best(o.st, T.id, L.level, x.id) < PASS), any = more >= 0 ? more : parts.findIndex((x) => best(o.st, T.id, L.level, x.id) < PASS), main = use(!ok ? { label: 'Back to the lesson', run: go({ v: 'part', c: 0 }) } : any >= 0 ? { label: `Next: ${parts[any].name}`, run: go({ v: 'part', i: any, c: 0 }) } : kinds.length ? { label: 'Practice calls', run: go({ v: 'practice' }) } : { label: 'Back to the case log', run: o.leave });
      out.page = (b) => `${head(b, ok ? 'Part passed' : 'Not yet', P.name)}<p class="bigscore">${Q.right} of ${P.quiz.length}</p><p class="ltext">${ok ? (any < 0 && kinds.length ? 'That’s every quiz in this lesson. The practice calls are open.' : 'Four right is a pass.') : 'You need four right to pass. Have another look, then try again.'}</p>${Q.miss.length ? `<h3>To look at again</h3><ul class="again">${Q.miss.map((x) => `<li>${esc(asked(x))}<small>${esc(x.w)} ${esc(source(x.src))}.</small></li>`).join('')}</ul>` : ''}${foot(b, { label: ok ? 'Redo the quiz' : 'Try again', run: go({ v: 'quiz' }) }, main)}`;
    } else {
      const many = q.order || q.a.length > 1, ready = q.order ? Q.sel.length === q.o.length : Q.sel.length > 0, good = Q.shown && right(q, Q.sel);
      const tick = (k) => () => { if (Q.shown) return; Q.sel = !q.order && !many ? [k] : Q.sel.includes(k) ? Q.sel.filter((x) => x !== k) : [...Q.sel, k]; o.redraw(); };
      const main = use(Q.shown ? { label: Q.n < P.quiz.length - 1 ? 'Next question' : 'See how you did', run: () => { Q.n++; Q.sel = []; Q.shown = false; if (Q.n === P.quiz.length) o.save(score(o.st, T.id, L.level, P.id, Q.right)); o.redraw(true); } } : { label: 'Check', dis: !ready, run: () => { Q.shown = true; if (right(q, Q.sel)) Q.right++; else Q.miss.push(q); o.redraw(); } });
      const look = (k) => (!Q.shown ? (Q.sel.includes(k) ? 'on' : '') : q.order ? (Q.sel[k] === k ? 'right' : 'wrong') : q.a.includes(k) ? 'right' : Q.sel.includes(k) ? 'wrong' : ''), sign = (k) => (q.order ? (Q.sel.includes(k) ? Q.sel.indexOf(k) + 1 : '') : !Q.shown ? (Q.sel.includes(k) ? '✓' : '') : q.a.includes(k) ? '✓' : Q.sel.includes(k) ? '✕' : ''), extra = (k) => (!Q.shown ? '' : q.order ? (Q.sel[k] === k ? '' : `<em>Should be number ${k + 1}</em>`) : q.a.includes(k) && !Q.sel.includes(k) ? `<em>${many ? 'This one too' : 'This is the one'}</em>` : '');
      out.page = (b) => `${head(b, asked(q), `${P.name}: question ${Q.n + 1} of ${P.quiz.length}`, q.order ? `${tap.on ? 'Tap' : 'Click'} them in order. Again takes one back.` : many ? 'Choose all that fit.' : 'Choose one.')}<div class="quiz">${figure(q, pack, 'small')}<div class="answers ${many ? 'many' : ''}">${Q.mix[Q.n].map((k, i) => b({ cls: `answer ${look(k)}`, dis: Q.shown, run: tick(k), html: `<i>${sign(k)}</i><span>${esc(q.o[k])}${extra(k)}</span>` })).join('')}</div>${Q.shown ? `<div class="why2 ${good ? 'y' : 'n'}" role="status"><b>${good ? 'Right' : 'Not quite'}</b><p>${esc(q.w)}</p><small>${esc(source(q.src))}</small></div>` : ''}</div>${foot(b, { label: 'Back to the lesson', run: go({ v: 'part', c: 0 }) }, main)}`;
    }
  } else {
    const open = all, main = use(open && next ? { label: `Take a call: ${CONDITIONS[next].name}`, dis: o.wait, run: () => o.play(next) } : null), name = LEVELS.find((x) => x[0] === L.level)[1];
    out.page = (b) => `${head(b, next ? 'Practice calls' : 'Topic mastered', name, !next ? `You’ve passed ${MASTER} different calls of each.` : parts.length ? `Pass ${MASTER} different calls of each kind. Ones you’ve mastered are skipped.` : partsOf(T.id, 'mfr').length ? 'The lesson on this is for Medical First Responders. At this scope there are only practice calls.' : 'The first aid guide has no lesson on this, so there are only practice calls.')}${open ? '' : '<p class="keep">Pass every quiz in this lesson to open these.</p>'}<ul class="pcalls">${kinds.map((c) => { const n = Math.min(MASTER, count(o.log, c, L.level)); return `<li class="${open && c === next ? 'next' : ''}"><span>${esc(CONDITIONS[c].name)}${n >= MASTER ? '' : open && c === next ? '<small>Up next</small>' : ''}</span>${dots(n)}</li>`; }).join('')}</ul>${foot(b, { label: 'Case log', run: o.leave }, main)}`;
  }
  return out;
}
const asked = (q) => (PICTURES ? q.q : q.plain ?? q.q);
export const dots = (n) => `<em class="dots">${n >= MASTER ? 'Mastered' : `<span class="vh">${n} of ${MASTER}</span>${[...Array(MASTER)].map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}`}</em>`;
/** Where a lesson opens: the first part without a pass, or the start if they all have one. */
export function start(st, id, level) { const parts = partsOf(id, level); if (!parts.length) return { topic: id, level, v: 'practice', i: 0, c: 0 }; const i = parts.findIndex((p) => best(st, id, level, p.id) < PASS); return { topic: id, level, v: 'part', i: Math.max(0, i), c: 0 }; }
