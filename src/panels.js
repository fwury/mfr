// What each popup looks like. Each takes b, which makes a button, and returns HTML. Nothing here knows the rules of the game.
import { ui } from './ui.js';
const { esc, icon, kbd } = ui;

/** The open bag: every item in its pocket, as it really looks. */
export const bag = (b, items) => `<div class="tray">${items.map((i) => b({ cls: 'pocket', off: i.left === 0, on: i.held, run: i.run, html: `<i class="pic"><img src="assets/ui/items/${i.id}.webp" alt="" draggable="false"></i><span>${esc(i.name)}</span>${i.left === undefined ? '' : `<em>${i.left ? `× ${i.left}` : 'None left'}</em>`}` })).join('')}</div>`;

/** Someone's own bag. Labels are there to be read; nothing says what's worth taking out. */
export const theirs = (b, items) => `<div class="tray labels">${items.map((i) => b({ cls: 'pocket', off: i.left === 0, on: i.held, run: i.run, html: `<i class="pic"><img src="assets/ui/items/${i.id}.webp" alt="" draggable="false"></i><span>${esc(i.name)}</span><small>${esc(i.label)}</small>${i.left ? '' : '<em>Empty</em>'}` })).join('')}</div>`;

/** Triage tags, always in the same order. */
export const tags = (b, list) => `<div class="tagrow">${list.map((t) => b({ cls: `ttag t-${t.id}`, on: t.on, run: t.run, html: `<b>${esc(t.name)}</b><span>${esc(t.why)}</span>` })).join('')}</div>`;
/** Everyone waiting for an ambulance, and the order you've chosen. */
export const sendoff = (b, list, go) => `<div class="queue scroll">${list.map((c) => b({ cls: 'qrow', nokey: true, on: c.n > 0, run: c.run, html: `<i class="t-${c.tag ?? 'none'}">${c.n || ''}</i><span>${esc(c.name)}</span><em>${c.tag ? esc(c.tag) : 'no tag'}</em>` })).join('')}</div><div class="foot">${b({ ...go, cls: 'btn main' })}</div>`;

/** The bags laid out at the first aid post. Taking one lifts it off the table. */
export const post = (b, kit, go) => `<div class="kits">${kit.map((k) => b({ cls: 'kit', on: k.on, run: k.run, html: `<i class="pic"><img src="assets/ui/items/kit_${k.id}.webp" alt="" draggable="false"></i><span>${esc(k.name)}</span><small>${esc(ui.cap(k.has))}</small><em>${k.on ? 'Taking' : ''}</em>` })).join('')}</div><div class="foot">${b({ ...go, nokey: true, cls: 'btn main', html: `Set off ${kbd('Enter')}` })}</div>`;

/** Which kit you're looking into. */
export const bagTabs = (b, kits) => `<nav class="bagtabs">${kits.map((k) => b({ ...k, nokey: true, cls: 'btab' })).join('')}<span>${kbd('Tab')} Next kit</span></nav>`;

/** The cylinder in front of you. Every part can be worked at any time; nothing says what comes first. */
export const tank = (b, { svg, parts, flows, go }) => `<div class="rig"><div class="cyl">${svg}</div><div class="ctl">${parts.map(([t, l]) => `<section><h3>${esc(t)}</h3><div>${l.map((x) => b(x.img ? { ...x, cls: 'plugin', html: `<img src="assets/ui/items/${x.img}.webp" alt="" draggable="false"><span>${esc(x.label)}</span>` } : { ...x, cls: 'turn' })).join('')}</div></section>`).join('')}<section><h3>The flow dial, litres a minute</h3><div class="fl">${flows.map((f) => b({ ...f, cls: 'flow' })).join('')}</div></section></div></div><div class="foot">${b({ ...go, nokey: true, cls: 'btn main', html: `${esc(go.label)} ${/^Put/.test(go.label) ? kbd('Enter') : ''}` })}</div>`;

/** Oxygen: what goes on the face, and the dial on the cylinder. */
export const oxygen = (b, { devices, flows, go }) => `<div class="pick">${devices.map((d) => b({ cls: 'choice big', on: d.on, run: d.run, html: `<img src="assets/ui/items/${d.id}.webp" alt="" draggable="false"><span>${esc(d.name)}</span>` })).join('')}</div>
  <div class="dial"><h3>Litres a minute</h3><div>${flows.map((f) => b({ ...f, cls: 'flow' })).join('')}</div></div><div class="foot">${b({ ...go, nokey: true, cls: 'btn main', html: `${esc(go.label)} ${kbd('Enter')}` })}</div>`;

/** Everything you could say, all at once. topics: [{ topic, lines: [{ label, run }] }] */
export const talk = (b, tabs, topics) => `<div class="tabs">${tabs.map((t) => b({ ...t, nokey: true, cls: 'tab' })).join('')}<span>${kbd('Tab')} Next person</span></div><div class="lines scroll"><div>${topics.map((t) => `<section>${t.topic ? `<h3>${esc(t.topic)}</h3>` : ''}${t.lines.map((l) => b({ ...l, nokey: !l.key, cls: 'line' })).join('')}</section>`).join('')}</div></div>`;

/** 911 from lists: the call on the left, everything you could report on the right. */
export const phone = (b, { live, time, lines, dial, hang, report, kinds, parts }) => `<div class="cell"><div class="hand"><div class="bar"><span>${time}</span><i></i></div><div class="who">${icon('user')}<b>911</b><small>${live ? 'On speaker' : 'Emergency'}</small></div>${live ? `${lines.map((l) => b({ ...l, cls: 'say' })).join('')}${b({ ...hang, cls: 'round red', html: icon('end') + '<span>Hang up</span>' })}` : b({ ...dial, cls: 'round green', html: icon('phone') + '<span>Call</span>' })}</div>
  ${live ? `<div class="board scroll"><p class="txt">Report only what you’ve found.</p>${report.map((g) => `<section><h3>${esc(g.topic)}</h3><div>${g.rows.map((r) => b({ ...r, nokey: true, cls: 'chip' })).join('')}</div></section>`).join('')}<section><h3>Injury</h3><div>${kinds.map((r) => b({ ...r, nokey: true, cls: 'chip' })).join('')}</div>${parts.length ? `<h4>Where?</h4><div>${parts.map((r) => b({ ...r, nokey: true, cls: 'chip' })).join('')}</div>` : ''}</section></div>` : ''}</div>`;

/** The front of the AED. It says what the real one says, and its buttons are where you'd press them. */
export const aed = (b, a) => `<div class="unit"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><div class="face"><div class="lcd ${a.on ? 'lit' : ''}"><svg viewBox="0 0 300 40" aria-hidden="true"><path d="${a.analysing ? 'M0 24h70l8-8 8 8h20l6-20 8 34 7-14h34l8-8 8 8h40l6-20 8 34 7-14h62' : 'M0 24h300'}"/></svg><p>${esc(a.on ? a.msg || 'Ready' : '')}</p></div>
  <div class="keys">${b({ label: 'On', run: a.power, off: a.on, cls: 'dev power', html: '<i></i><span>On</span>' })}${b({ run: a.pads, off: a.placed > 1, cls: 'dev plug', html: `<i></i><span>${a.placed > 1 ? 'Pads on' : 'Take out the pads'}</span>` })}${b({ run: a.again, off: !a.on || a.placed < 2, cls: 'dev again', html: `<i>${icon('pulse')}</i><span>Analyse</span>` })}${b({ run: a.shock, off: !a.armed, cls: `dev shock ${a.armed ? 'armed' : ''}`, html: `<i><svg viewBox="0 0 24 24"><path d="M13.500 2L5 13.500h6L9.500 22 19 9.500h-6.500z"/></svg></i><span>Shock</span>` })}</div></div><footer>${icon('aed')}AED</footer></div>${a.child ? b({ label: 'Take out the child pads', icon: 'aed', run: a.child, off: a.placed > 0, cls: 'row big' }) : ''}${b({ label: 'Call out: “Everyone clear!”', icon: 'talk', run: a.clear, cls: 'row big' })}`;

export const places = (b, list) => `<div class="cards">${list.map((p) => b({ cls: 'place', nokey: true, run: p.run, off: p.off, html: `<img src="assets/ui/places/${p.id}.jpg" alt="" draggable="false"><span>${esc(p.name)}</span>` })).join('')}</div>`;

/** rows: { name, note?, opts: [{ label, on, run }] } | { sec } | { html } */
export const settings = (b, rows) => rows.map((r) => (r.sec ? `<h3>${esc(r.sec)}</h3>` : r.html ?? `<div class="set"><span>${esc(r.name)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</span><div class="seg">${r.opts.map((o) => b({ ...o, nokey: true, cls: 'opt' })).join('')}</div></div>`)).join('');

export const keys = (list) => `<ul class="keylist">${list.map(([k, t]) => `<li><span>${k.split(' ').map(kbd).join('')}</span>${esc(t)}</li>`).join('')}</ul>`;

export const report = (b, { why, events, rows }) => `${why ? `<p class="why">${esc(why)}</p>` : ''}<p class="txt">On a real call you’d hand over now, then get a debrief. This is what the game recorded.</p><ol class="log scroll">${events.map(([t, x]) => `<li><time>${t}</time>${esc(x)}</li>`).join('') || '<li>Nothing yet.</li>'}</ol><div class="foot">${rows.map((r, i) => b({ ...r, cls: i ? 'btn' : 'btn main' })).join('')}</div>`;

const FIG = 'M150 14c19 0 31 15 31 37 0 14-5 26-13 33v15c4 7 14 11 30 15 18 5 27 14 29 33l9 72c3 22 6 42 9 66 2 12-2 21-8 21-7 0-9-8-10-18l-13-66-16-60-4 60c-1 22 6 40 7 70H99c1-30 8-48 7-70l-4-60-16 60-13 66c-1 10-3 18-10 18-6 0-10-9-8-21 3-24 6-44 9-66l9-72c2-19 11-28 29-33 16-4 26-8 30-15V84c-8-7-13-19-13-33 0-22 12-37 31-37z';
const fig = (box, over = '') => `<svg viewBox="${box}" aria-hidden="true"><path class="fig" d="${FIG}"/>${over}</svg>`;
const PIC = {
  tie: '<svg viewBox="0 0 120 120" aria-hidden="true"><path class="fig" d="M38-6h44l-4 132H42z"/><path class="cl" d="M36 44h48v32H36zM36 55h48M36 66h48M84 56l20-9 1 14-21 5zM84 64l18 13-10 8-10-13z"/></svg>',
  across: fig('45 70 210 210', '<path class="cl" d="M70 176l160-6 4 30-168 6zM71 186l161-6M69 196l164-6"/>'),
  arm: fig('45 70 210 210', '<path class="fig" d="M224 176l8 46-104-8 2-22 72 2z"/><path class="cl" d="M136 92l14 8 88 126-112-8-10-34zM136 92l-20 92"/>'),
  tubular: fig('45 70 210 210', '<path class="fig" d="M224 176l8 46-120-68 12-20 74 46z"/><path class="cl" d="M100 124l14-14 126 104-16 20z"/>'),
  ...Object.fromEntries([['high', 158], ['crest', 188], ['hip', 218]].map(([k, y]) => [`bind:${k}`, fig('62 128 176 160', `<path class="band" d="M108 ${y}h84v20h-84z"/>`)])),
  drag: '<svg viewBox="0 0 160 120" aria-hidden="true"><path class="fig" d="M20 92h66c6 0 10 4 10 8v4H20zM112 84a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM128 34a10 10 0 1 1 20 0 10 10 0 0 1-20 0zM132 48h14l6 34v26h-9V84l-6-14-5 38h-9l5-42-18 20-7-6z"/><path class="fig" d="M66 62H30l10-10-5-5-19 19 19 19 5-5-10-10h36z" opacity=".55"/></svg>',
  pad: '<svg viewBox="0 0 120 120" aria-hidden="true"><path class="cl" d="M22 42l70-10 8 52-70 10zM30 94l70-10v8l-69 11zM30 103l70-11v8l-69 11z"/></svg>',
};
/** Ways to use one item, as pictures. */
export const pick = (b, opts) => `<div class="pick">${opts.map((o) => b({ cls: 'choice', run: o.run, html: `${o.img ? `<img src="assets/ui/poses/${o.img}.webp" alt="" draggable="false">` : o.pic.startsWith('item:') ? `<i class="pic"><img src="assets/ui/items/${o.pic.slice(5)}.webp" alt="" draggable="false"></i>` : PIC[o.pic]}<span>${esc(o.label)}</span>` })).join('')}</div>`;
/** Where an AED pad goes. You're facing the patient, so their right is on your left. */
export const chest = (b, spots) => `<div class="lr"><span>Their right</span><span>Their left</span></div><div class="torso">${fig('50 92 200 168')}${spots.map((s) => b({ cls: 'spot', on: s.on, run: s.run, html: `<span>${esc(s.label)}</span>` }).replace('data-i', `style="left:${s.x}%;top:${s.y}%" data-i`)).join('')}</div>`;

/** Handing over in your own words. Nothing says what to include. */
export const handoverTalk = (b, o) => `<p class="ask">“${esc(o.ask)}”</p>${o.lines.length ? `<div class="said">${o.lines.map(([w, t]) => `<p><b>${esc(w)}</b> ${esc(t)}</p>`).join('')}</div>` : ''}<textarea id="htext" rows="5" aria-label="Your handover" placeholder="${o.listening ? 'Listening…' : 'Say it or type it'}">${esc(o.text)}</textarea><div class="foot">${b({ ...o.send, label: o.busy ? 'One moment…' : o.send.label, nokey: true, cls: 'btn main' })}${o.mic ? b({ ...o.mic, icon: 'mic', nokey: true, cls: 'btn' }) : ''}${b({ ...o.form, nokey: true, cls: 'btn quiet' })}</div>${o.notes.length ? `<h3>Your notebook</h3><ol class="log scroll">${o.notes.map((n) => `<li><time>${esc(n.time)}</time>${esc(n.text)}</li>`).join('')}</ol>` : ''}`;
const field = (k, label, f, ph = '', cls = '') => `<label class="fld ${cls}"><span>${label}</span><input data-f="${k}" value="${esc(f[k] ?? '')}" placeholder="${ph}" autocomplete="off"></label>`;
/** Handing over from lists: the same form in every call. */
export const handoverForm = (b, o) => { const chips = (t, l) => `<section><h3>${t}</h3><div class="chips">${l.map((r) => b({ ...r, nokey: true, cls: 'chip' })).join('')}</div></section>`; return `<p class="txt">Leave blank what you don’t want to mention. Write ? for anything you didn’t check.</p><div class="cols scroll"><div><div class="flds">${field('age', 'Age', o.f)}${field('when', 'Started at', o.f)}</div>${chips('What happened', o.mech)}${chips('Injuries', o.injuries)}${chips('Treatment given', o.given)}</div><div>${chips('Response', o.response)}<div class="flds">${field('breathing', 'Breaths a minute', o.f)}${field('pulse', 'Pulse a minute', o.f)}${o.mfr ? field('bp', 'Blood pressure', o.f) + field('spo2', 'SpO₂', o.f) + field('gcs', 'GCS', o.f) + field('temp', 'Temperature', o.f) : ''}</div>${chips('Skin', o.skin)}${o.lungs ? chips('Lung sounds', o.lungs) : ''}<div class="flds wide">${field('allergies', 'Allergies', o.f)}${field('medications', 'Medications', o.f)}${field('history', 'Medical history', o.f)}</div></div></div><div class="foot">${b({ ...o.done, nokey: true, cls: 'btn main' })}</div>`; };

const MARK = { done: ['✓', 'Done'], late: ['Late', 'Late'], missed: ['✗', 'Missed'] }, clock = (s) => (s === null || s === undefined ? '' : s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);
/** What happened, and how it went. */
export const debrief = (b, o) => {
  const { m } = o, body = {
    result: () => `<div class="res"><div class="main"><div class="score ${m.pass ? 'pass' : 'fail'}"><b>${m.total}%</b><span>${m.pass ? 'Pass' : m.crit.length ? 'Fail: critical error' : 'Not yet: 80% to pass'}</span></div><h3>${esc(m.name)}</h3><p>${esc(m.tell)}</p>${m.crit.length ? `<div class="crit"><h3>Critical ${m.crit.length > 1 ? 'errors' : 'error'}</h3>${m.crit.map((x) => `<p><b>${esc(x.label)}</b> ${esc(x.why)}</p>`).join('')}</div>` : ''}${m.later.length ? `<p class="txt">Also right here, but not in the game yet: ${m.later.map(esc).join('; ')}.</p>` : ''}${m.noCall ? '<p class="txt">911 wasn’t needed for this one. Calling when unsure is never marked down.</p>' : ''}</div>
      <div class="side">${Object.values(m.cats).map((c) => `<div class="grade"><span>${esc(c.name)}</span><b>${Math.round(c.score * 100)}%</b><i><s style="width:${Math.round(c.score * 100)}%"></s></i></div>`).join('')}${m.best ? `<h3>Done well</h3><p>${esc(m.best.label)}${m.best.secs !== null && m.best.secs !== undefined && m.best.secs > 0 && m.best.secs < 600 ? `, ${clock(m.best.secs)} after you arrived` : ''}.</p>` : ''}${m.worst ? `<h3>Practise next</h3><p>${esc(m.worst.label)}. ${esc(m.worst.why)}</p>` : ''}</div></div>`,
    sheet: () => Object.entries(m.cats).map(([k, c]) => `<section class="cat"><h3>${esc(c.name)} <em>${Math.round(c.score * 100)}%</em></h3><ul>${m.items.filter((i) => i.cat === k).map((i) => `<li class="st-${i.state}"><i title="${MARK[i.state][1]}">${MARK[i.state][0]}</i><div><b>${esc(i.label)}</b><span>${esc(i.why)} <small>Scope §${i.src}</small></span></div><time>${i.state === 'missed' ? '' : clock(i.secs)}</time></li>`).join('')}</ul></section>`).join(''),
    time: () => `<table class="tl"><thead><tr><th>Time</th><th>What you did</th><th>How they really were</th></tr></thead><tbody>${o.rows.map((e) => `<tr class="${e.turn ? 'turn' : ''}"><td>${o.time(e.t)}</td><td>${esc(e.text)}</td><td>${e.s ? `${{ A: 'Alert', V: 'Voice', P: 'Pain', U: 'Unresponsive' }[e.s.loc]}, ${e.s.arrest ? 'no pulse' : `pulse ${e.s.hr}, breathing ${e.s.rr}, SpO₂ ${e.s.o2}%`}${e.s.lost > 150 ? `, ${(e.s.lost / 1000).toFixed(1)} L lost` : ''}` : ''}</td></tr>`).join('')}</tbody></table>`,
    hand: () => `<table class="tl"><thead><tr><th></th><th>What you said</th><th>The truth</th><th></th></tr></thead><tbody>${o.handover.rows.map((r) => `<tr class="${r.state}"><td>${esc(r.name)}</td><td>${esc(r.said ?? 'Not mentioned')}</td><td>${esc(r.truth)}</td><td>${{ right: 'Right', wrong: 'Wrong', missing: '', unknown: 'Honest', unchecked: 'Never checked' }[r.state]}</td></tr>`).join('')}</tbody></table>`,
  };
  if (o.cas) body.cas = () => `<table class="tl"><thead><tr><th>Casualty at the end</th><th>Your tag</th><th>Right then</th><th>Right now</th><th>Tagged after</th></tr></thead><tbody>${o.cas.map((c) => `<tr class="${c.tag ? (c.tag === c.right || c.tag === c.now ? 'right' : 'wrong') : 'missing'}"><td>${esc(c.name)}</td><td>${c.tag ?? 'None'}</td><td>${c.right}</td><td>${c.now}</td><td>${c.at ? clock(c.at - o.start) : ''}</td></tr>`).join('')}</tbody></table>`;
  return `<nav class="tabs">${o.tabs.map((t) => b({ ...t, nokey: true, cls: 'tab' })).join('')}<span>${kbd('Tab')} Next</span></nav><div class="body scroll">${body[o.tab]()}</div><div class="foot">${o.foot.map((r, i) => b({ ...r, cls: i ? 'btn' : 'btn main' })).join('')}</div>`;
};
