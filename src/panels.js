// What each popup looks like. Each takes b, which makes a button, and returns HTML. Nothing here knows the rules of the game.
import { ui } from './ui.js';
const { esc, icon, kbd } = ui;

/** The open bag: every item in its pocket, as it really looks. */
export const bag = (b, items) => `<div class="tray">${items.map((i) => b({ cls: 'pocket', off: i.left === 0, on: i.held, run: i.run, html: `<i class="pic"><img src="assets/ui/items/${i.id}.webp" alt="" draggable="false"></i><span>${esc(i.name)}</span>${i.left === undefined ? '' : `<em>${i.left ? `× ${i.left}` : 'None left'}</em>`}` })).join('')}</div>`;

/** The bags laid out at the first aid post. Taking one lifts it off the table. */
export const post = (b, kit, go) => `<div class="kits">${kit.map((k) => b({ cls: 'kit', on: k.on, run: k.run, html: `<i class="pic"><img src="assets/ui/items/kit_${k.id}.webp" alt="" draggable="false"></i><span>${esc(k.name)}</span><small>${esc(ui.cap(k.has))}</small><em>${k.on ? 'Taking' : ''}</em>` })).join('')}</div><div class="foot">${b({ ...go, nokey: true, cls: 'btn main', html: `Set off ${kbd('Enter')}` })}</div>`;

/** Oxygen: what goes on the face, and the dial on the cylinder. */
export const oxygen = (b, { devices, flows, go, stop }) => `<div class="pick">${devices.map((d) => b({ cls: 'choice big', on: d.on, run: d.run, html: `<img src="assets/ui/items/${d.id}.webp" alt="" draggable="false"><span>${esc(d.name)}</span>` })).join('')}</div>
  <div class="dial"><h3>Litres a minute</h3><div>${flows.map((f) => b({ ...f, cls: 'flow' })).join('')}</div></div><div class="foot">${b({ ...go, nokey: true, cls: 'btn main', html: `${esc(go.label)} ${kbd('Enter')}` })}${stop ? b({ ...stop, nokey: true, cls: 'btn' }) : ''}</div>`;

/** Everything you could say, all at once. topics: [{ topic, lines: [{ label, run }] }] */
export const talk = (b, tabs, topics) => `<div class="tabs">${tabs.map((t) => b({ ...t, nokey: true, cls: 'tab' })).join('')}<span>${kbd('Tab')} Next person</span></div><div class="lines scroll"><div>${topics.map((t) => `<section>${t.topic ? `<h3>${esc(t.topic)}</h3>` : ''}${t.lines.map((l) => b({ ...l, nokey: !l.key, cls: 'line' })).join('')}</section>`).join('')}</div></div>`;

/** 911 from lists: the call on the left, everything you could report on the right. */
export const phone = (b, { live, time, lines, dial, hang, report, kinds, parts }) => `<div class="cell"><div class="hand"><div class="bar"><span>${time}</span><i></i></div><div class="who">${icon('user')}<b>911</b><small>${live ? 'On speaker' : 'Emergency'}</small></div>${live ? `${lines.map((l) => b({ ...l, cls: 'say' })).join('')}${b({ ...hang, cls: 'round red', html: icon('end') + '<span>Hang up</span>' })}` : b({ ...dial, cls: 'round green', html: icon('phone') + '<span>Call</span>' })}</div>
  ${live ? `<div class="board scroll"><p class="txt">Report only what you’ve found.</p>${report.map((g) => `<section><h3>${esc(g.topic)}</h3><div>${g.rows.map((r) => b({ ...r, nokey: true, cls: 'chip' })).join('')}</div></section>`).join('')}<section><h3>Injury</h3><div>${kinds.map((r) => b({ ...r, nokey: true, cls: 'chip' })).join('')}</div>${parts.length ? `<h4>Where?</h4><div>${parts.map((r) => b({ ...r, nokey: true, cls: 'chip' })).join('')}</div>` : ''}</section></div>` : ''}</div>`;

/** The front of the AED. It says what the real one says, and its buttons are where you'd press them. */
export const aed = (b, a) => `<div class="unit"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><div class="face"><div class="lcd ${a.on ? 'lit' : ''}"><svg viewBox="0 0 300 40" aria-hidden="true"><path d="${a.analysing ? 'M0 24h70l8-8 8 8h20l6-20 8 34 7-14h34l8-8 8 8h40l6-20 8 34 7-14h62' : 'M0 24h300'}"/></svg><p>${esc(a.on ? a.msg || 'Ready' : '')}</p></div>
  <div class="keys">${b({ label: 'On', run: a.power, off: a.on, cls: 'dev power', html: '<i></i><span>On</span>' })}${b({ run: a.pads, off: a.placed > 1, cls: 'dev plug', html: `<i></i><span>${a.placed > 1 ? 'Pads on' : 'Take out the pads'}</span>` })}${b({ run: a.again, off: !a.on || a.placed < 2, cls: 'dev again', html: `<i>${icon('pulse')}</i><span>Analyse</span>` })}${b({ run: a.shock, off: !a.armed, cls: `dev shock ${a.armed ? 'armed' : ''}`, html: `<i><svg viewBox="0 0 24 24"><path d="M13.500 2L5 13.500h6L9.500 22 19 9.500h-6.500z"/></svg></i><span>Shock</span>` })}</div></div><footer>${icon('aed')}AED</footer></div>${b({ label: 'Call out: “Everyone clear!”', icon: 'talk', run: a.clear, cls: 'row big' })}`;

export const places = (b, list) => `<div class="cards">${list.map((p) => b({ cls: 'place', nokey: true, run: p.run, off: p.off, html: `<img src="assets/ui/places/${p.id}.jpg" alt="" draggable="false"><span>${esc(p.name)}</span>` })).join('')}</div>`;

/** rows: { name, note?, opts: [{ label, on, run }] } | { sec } | { html } */
export const settings = (b, rows) => rows.map((r) => (r.sec ? `<h3>${esc(r.sec)}</h3>` : r.html ?? `<div class="set"><span>${esc(r.name)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</span><div class="seg">${r.opts.map((o) => b({ ...o, nokey: true, cls: 'opt' })).join('')}</div></div>`)).join('');

export const keys = (list) => `<ul class="keylist">${list.map(([k, t]) => `<li><span>${k.split(' ').map(kbd).join('')}</span>${esc(t)}</li>`).join('')}</ul>`;

export const report = (b, { why, events, rows }) => `${why ? `<p class="why">${esc(why)}</p>` : ''}<p class="txt">Handover and debrief aren’t built yet. This is everything the game recorded.</p><ol class="log scroll">${events.map(([t, x]) => `<li><time>${t}</time>${esc(x)}</li>`).join('') || '<li>Nothing yet.</li>'}</ol><div class="foot">${rows.map((r, i) => b({ ...r, cls: i ? 'btn' : 'btn main' })).join('')}</div>`;

const FIG = 'M150 14c19 0 31 15 31 37 0 14-5 26-13 33v15c4 7 14 11 30 15 18 5 27 14 29 33l9 72c3 22 6 42 9 66 2 12-2 21-8 21-7 0-9-8-10-18l-13-66-16-60-4 60c-1 22 6 40 7 70H99c1-30 8-48 7-70l-4-60-16 60-13 66c-1 10-3 18-10 18-6 0-10-9-8-21 3-24 6-44 9-66l9-72c2-19 11-28 29-33 16-4 26-8 30-15V84c-8-7-13-19-13-33 0-22 12-37 31-37z';
const fig = (box, over = '') => `<svg viewBox="${box}" aria-hidden="true"><path class="fig" d="${FIG}"/>${over}</svg>`;
const PIC = {
  tie: '<svg viewBox="0 0 120 120" aria-hidden="true"><path class="fig" d="M38-6h44l-4 132H42z"/><path class="cl" d="M36 44h48v32H36zM36 55h48M36 66h48M84 56l20-9 1 14-21 5zM84 64l18 13-10 8-10-13z"/></svg>',
  across: fig('45 70 210 210', '<path class="cl" d="M70 176l160-6 4 30-168 6zM71 186l161-6M69 196l164-6"/>'),
  arm: fig('45 70 210 210', '<path class="fig" d="M224 176l8 46-104-8 2-22 72 2z"/><path class="cl" d="M136 92l14 8 88 126-112-8-10-34zM136 92l-20 92"/>'),
  tubular: fig('45 70 210 210', '<path class="fig" d="M224 176l8 46-120-68 12-20 74 46z"/><path class="cl" d="M100 124l14-14 126 104-16 20z"/>'),
  pad: '<svg viewBox="0 0 120 120" aria-hidden="true"><path class="cl" d="M22 42l70-10 8 52-70 10zM30 94l70-10v8l-69 11zM30 103l70-11v8l-69 11z"/></svg>',
};
/** Ways to use one item, as pictures. */
export const pick = (b, opts) => `<div class="pick">${opts.map((o) => b({ cls: 'choice', run: o.run, html: `${o.img ? `<img src="assets/ui/poses/${o.img}.webp" alt="" draggable="false">` : PIC[o.pic]}<span>${esc(o.label)}</span>` })).join('')}</div>`;
/** Where an AED pad goes. You're facing the patient, so their right is on your left. */
export const chest = (b, spots) => `<div class="lr"><span>Their right</span><span>Their left</span></div><div class="torso">${fig('50 92 200 168')}${spots.map((s) => b({ cls: 'spot', on: s.on, run: s.run, html: `<span>${esc(s.label)}</span>` }).replace('data-i', `style="left:${s.x}%;top:${s.y}%" data-i`)).join('')}</div>`;
