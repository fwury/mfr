// Several casualties at once: who is hurt, how START sorts them, and how the sorting is marked. No graphics, so it can be tested on its own.
// START is the standard adult method, and JumpSTART is the one for children: can they walk, are they breathing, how fast, is the blood flowing, do they follow a simple instruction.
import { signs } from './sim.js';
import { PLACES, roll, maker, homes } from './situations.js';

export const TAG = { green: ['Minor', 'Walking wounded. They can wait.'], yellow: ['Delayed', 'Serious, but stable for now.'], red: ['Immediate', 'Will die without help soon, and can be saved.'], black: ['Deceased', 'Not breathing, even with the airway open.'] };
export const ORDER = ['red', 'yellow', 'green', 'black'];
/** START, for adults. p: the patient. walks: they got up when asked. A tongue blocking the airway (p.tongue) counts as breathing once it's opened. */
/** bolt: struck by lightning, where whoever isn't breathing goes first, because their heart is likely to start again. */
export function start(p, { walks = false, age, bolt = false } = {}) {
  if (bolt && (p.arrest || p.rr < 1)) return 'red';
  if (childTriage(age)) return jumpStart({ walks: walks && p.loc === 'A' && !p.arrest, breathing: p.rr >= 1 && !p.tongue, airwayHelped: !!p.tongue, pulse: !p.arrest && signs(p).radial, breathsHelped: !!p.breathless, rr: p.rr, avpu: p.loc });
  if (walks && p.loc === 'A' && !p.arrest) return 'green'; if (p.arrest) return 'black';
  if (p.rr < 1 && !p.airOpen) return p.tongue ? 'red' : 'black'; if (p.tongue) return 'red';
  const s = signs(p); if (p.rr > 30) return 'red'; if (!s.radial || s.capRefill > 2) return 'red'; return p.loc === 'A' ? 'yellow' : 'red';
}
/** Anyone who still looks like a child is sorted with JumpSTART. */
export const childTriage = (age) => age < 12;
/** JumpSTART, for children: other limits, and 5 rescue breaths for one who isn't breathing but has a pulse. */
export function jumpStart({ walks, breathing, airwayHelped, pulse, breathsHelped, rr, avpu }) {
  if (walks) return 'green'; if (!breathing) { if (airwayHelped) return 'red'; if (!pulse) return 'black'; return breathsHelped ? 'red' : 'black'; }
  if (rr < 15 || rr > 45) return 'red'; if (!pulse) return 'red'; return /[AV]/.test(avpu) ? 'yellow' : 'red';
}

/* ---------- incidents ---------- */
/** what: how it's called in. at: places it suits. story and saw: what people say. */
export const INCIDENTS = {
  stand: { name: 'A stand collapsed', places: ['fair', 'arena', 'concert'], call: 'All units, the stand has come down. Several people hurt. We don’t know how many.', story: 'The whole stand just went.', saw: 'It folded up under them. There were people everywhere.' },
  crowd: { name: 'A crowd crush', places: ['concert', 'park', 'fair', 'hall', 'nathan', 'nathanrink', 'subway'], call: 'There’s been a surge in the crowd. Multiple people down. Get there now.', story: 'Everyone pushed, and I couldn’t breathe.', saw: 'They all went down on top of each other.' },
  tent: { name: 'A tent blew down', places: ['fair', 'park', 'waterfront', 'winter', 'nathan', 'harbour'], call: 'The big tent’s blown over. People were inside. Several injured.', story: 'The pole came straight down on us.', saw: 'A gust took it, and the poles came down on people.' },
  crash: { name: 'A car went into a crowd', places: ['street'], call: 'A vehicle’s hit a group of people on Main Street. Multiple casualties. The driver’s been stopped.', story: 'The car came right at us.', saw: 'It mounted the curb and went through them. The police have the driver.' },
  lightning: { name: 'Lightning struck a crowd', bolt: true, weather: 'rain', places: ['park', 'waterfront', 'fair', 'concert', 'nathan', 'harbour', 'highpark', 'exhibition'].filter((p) => PLACES[p]?.event && PLACES[p].weathers.includes('rain')), call: 'Lightning’s hit a group of people. Several are down, and some of them aren’t moving.', story: 'What? There was a flash, and I was on the ground.', saw: 'There was a huge bang, and they all went down at once.' },
};
const cas = (cat, condition, o = {}) => ({ cat, condition, ...o });
/** Kinds of casualty. set: what overrides an ordinary patient with that condition. */
const KIND = {
  cut: cas('green', 'cut', { walks: true, poses: ['floorSit', 'floorHold'] }), wrist: cas('green', 'wrist', { walks: true, poses: ['floorHold', 'floorSit'] }), shaken: cas('green', 'panic', { walks: true, poses: ['floorHold'], set: { rr: 26 } }), shoulder: cas('green', 'shoulder', { walks: true, poses: ['floorHold'] }),
  leg: cas('yellow', 'leg', { poses: ['supine', 'floorHold'], set: { rr: 20 } }), hip: cas('yellow', 'hip', { poses: ['supine', 'curled'], set: { rr: 20 } }), knee: cas('yellow', 'knee', { poses: ['floorHold', 'floorSit'] }), back: cas('yellow', 'spine', { poses: ['supine'], set: { rr: 18 } }),
  tongue: cas('red', 'concussion', { poses: ['supine'], set: { rr: 0, loc: 'U', o2: 91 }, tongue: true }), chest: cas('red', 'ribs', { poses: ['supine', 'floorHold'], set: { rr: 36, hr: 122, o2: 90 } }), bleed: cas('red', 'bleed', { poses: ['supine', 'curled'], set: { loc: 'V', rr: 26, hr: 116 }, volume: 3900, rate: 230 }), head: cas('red', 'concussion', { poses: ['curled', 'supine'], set: { loc: 'V', rr: 14 } }),
  bolt: cas('red', 'lightning', { poses: ['supine'], arrest: true, bolt: true }), zapped: cas('yellow', 'lightningHurt', { poses: ['supine', 'floorSit'], set: { rr: 20 } }), dazed: cas('red', 'lightningHurt', { poses: ['supine', 'curled'], set: { loc: 'V', rr: 18 } }),
  dead: cas('black', 'height', { poses: ['supine', 'prone'], arrest: true }),
  // Children, sorted with JumpSTART. The first two would be red if they were adults.
  kidFast: cas('yellow', 'ankle', { age: 9, poses: ['floorHold', 'floorSit'], set: { rr: 37, hr: 138 } }), kidDrowsy: cas('yellow', 'concussion', { age: 8, poses: ['curled', 'supine'], set: { loc: 'V', rr: 24, hr: 118 } }), kidBreath: cas('red', 'concussion', { age: 7, poses: ['supine'], set: { rr: 0, loc: 'U', o2: 95, hr: 96 }, breathless: true }),
};
const pick = (r, a) => a[Math.floor(r() * a.length)];
/** A whole incident. size: how many casualties (6 to 8 unless told otherwise). Every one is a complete situation, so they can be talked to and examined like any other patient. */
export function incident({ seed = Math.floor(Math.random() * 2 ** 31), want = {}, size } = {}) {
  const r = maker(seed), id = INCIDENTS[want.incident] ? want.incident : pick(r, Object.keys(INCIDENTS).filter((k) => !(want.child && INCIDENTS[k].bolt) && (!want.place || INCIDENTS[k].places.includes(want.place))).concat(want.place && !Object.values(INCIDENTS).some((x) => x.places.includes(want.place)) ? Object.keys(INCIDENTS) : [])), I = INCIDENTS[id];
  const place = PLACES[want.place]?.event && I.places.includes(want.place) ? want.place : pick(r, I.places.filter((p) => PLACES[p]?.event)), base = { place, r }, n = size ?? 6 + Math.floor(r() * 3);
  const need = ['tongue', 'bleed', pick(r, ['chest', 'head']), pick(r, ['leg', 'hip']), pick(r, ['cut', 'wrist']), pick(r, ['shaken', 'shoulder'])], more = [pick(r, ['knee', 'back']), pick(r, ['dead', 'chest', 'head'])]; const kinds = I.bolt ? ['bolt', 'zapped', 'shaken', 'dazed', 'cut', 'zapped', 'shoulder'].slice(0, Math.min(n, 7)) : [...need, ...more].slice(0, n), c = maker(seed ^ 0x51d3); if (!I.bolt && (want.child ?? c() < 0.6)) { const k = KIND[want.child] ? want.child : pick(c, ['kidFast', 'kidDrowsy', 'kidBreath']); kinds[k === 'kidBreath' ? 2 : 3] = k; } // in many crowds, someone is a child
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  // The open spot nearest the middle of things, never one with a seat
  const spots = Object.entries(PLACES[place].spots).filter(([, s]) => !s.seat), spot = (spots.find(([, s]) => s.tags.includes('crowd')) ?? spots[0])[0], frame = roll({ seed, level: 'mfr', want: { condition: homes('faint', { event: true }).some((h) => h.place === place && h.spot === spot) ? 'faint' : undefined, place, spot, event: true, refuses: null } });
  const shared = { place, spot, event: true, occasion: frame.place === place ? frame.occasion : PLACES[place].event[0], time: PLACES[place].times.includes(frame.time) ? frame.time : PLACES[place].times[0], weather: I.weather ?? (PLACES[place].weathers.includes(frame.weather) ? frame.weather : PLACES[place].weathers[0]), crowd: 0.5, hazards: [], name: PLACES[place].name, where: PLACES[place].where, aed: PLACES[place].aed, aedSay: PLACES[place].aedSay, far: !!PLACES[place].far };
  const list = kinds.map((k, i) => {
    const K = KIND[k], s = roll({ seed: seed + 101 * (i + 1), level: 'mfr', want: { condition: K.condition, ...(K.age ? { age: K.age, kid: true } : { adult: true }), refuses: null, trap: null, also: [], trouble: { angry: false, lash: false, late: false } } }), pose = pick(r, K.poses);
    return { ...s, ...shared, mci: k, cat: K.cat, walks: !!K.walks, tongue: !!K.tongue, breathless: !!K.breathless, parent: false, ...(K.bolt && { bolt: true }), pose, level: 'mfr', trouble: null, course: [], fluid: null, internal: 0, meds: {}, mute: false, block: null, base: { ...s.base, loc: 'A', ...K.set }, arrest: !!K.arrest, volume: K.volume ?? 5000, look: K.arrest ? { pale: 0.8 } : s.look, wound: s.wound && K.rate ? { ...s.wound, rate: K.rate } : K.cat === 'red' && s.wound ? { ...s.wound, rate: Math.min(s.wound.rate, 25) } : s.wound, injury: K.arrest ? null : s.injury, dispatch: I.call, facts: { ...s.facts, story: I.story, place: `${shared.occasion[0].toUpperCase()}${shared.occasion.slice(1)}. We’re ${shared.where}.` }, saw: I.saw };
  });
  return { ...list[0], seed, mciId: id, incident: I, casualties: list, dispatch: I.call };
}

/* ---------- marking ---------- */
const SPAN = 60;
/** c: { cas: [{ name, kind, tag, at, truth (when tagged), now, reached, needs: { airway, bleed } }], events, end, first (which went first, in order), arrived } */
export function markMCI(c) {
  const items = [], crit = [], t0 = c.arrived ?? 0, ev = (id, f = () => true) => c.events.find((e) => e.id === id && f(e)), add = (label, why, found, w, late = Infinity) => { const at = found?.t, secs = at === undefined ? null : Math.max(0, at - t0); items.push({ cat: 'mci', label, why, src: 3, w, at, secs, state: !found ? 'missed' : secs !== null && secs > late ? 'late' : 'done' }); return items.at(-1); };
  const n = c.cas.length, tagged = c.cas.filter((x) => x.tag), right = (x) => x.tag && (x.tag === x.truth || x.tag === x.now), good = tagged.filter(right), last = Math.max(0, ...tagged.map((x) => x.at));
  add('Called for anyone who can walk to come to you', 'It sorts the minor injuries out in one go.', ev('walkers'), 4, 90);
  { const it = add(`Tagged everyone (${tagged.length} of ${n})`, 'One untagged person is one nobody will look for.', tagged.length === n ? { t: last } : null, 8, 120 + SPAN * n); it.part = tagged.length / n; }
  { const it = add(`Right tag for each (${good.length} of ${n})`, c.cas.some((x) => x.child) ? 'START for adults, JumpSTART for children. They give the same answer whoever uses them.' : 'START gives the same answer whoever uses it.', good.length === n ? true : null, 12); it.part = good.length / n; }
  { const first = c.cas.filter((x) => x.cat === 'red'), done = first.filter((x) => x.at !== undefined); const it = add('Reached everyone in danger within 5 minutes', 'They’re the ones minutes matter for.', done.length === first.length && done.every((x) => x.at - t0 <= 300) ? true : null, 6); it.part = first.length ? done.filter((x) => x.at - t0 <= 300).length / first.length : 0; }
  for (const x of c.cas) { if (x.needs?.breaths !== undefined) add(`Gave 5 breaths to the child who had a pulse but wasn’t breathing (${x.name})`, 'JumpSTART adds this step, because children usually stop breathing before their heart stops.', x.needs.breaths ? { t: x.needs.breaths } : null, 6, 360); if (x.needs?.airway !== undefined) add(`Opened the airway of ${x.name}`, 'It’s one of the few things START stops for.', x.needs.airway ? { t: x.needs.airway } : null, 5, 300); if (x.needs?.bleed !== undefined) add(`Had the heavy bleeding of ${x.name} controlled`, 'It’s the other thing START stops for.', x.needs.bleed ? { t: x.needs.bleed } : null, 5, 360); }
  const bolt = c.cas.find((x) => x.bolt), pushed = ev('partnerCPR') ?? ev('cprStart') ?? ev('compressions');
  if (bolt) add('Started CPR first on the one who wasn’t breathing', 'After lightning the order turns around. The heart often starts again, and the others are likely to live.', pushed, 8, 120);
  const cpr = bolt ? null : ev('cprStart') ?? ev('compressions'); if (cpr && (!tagged.length || cpr.t < last)) { const it = add('Started CPR while others were still waiting', 'With many people hurt, someone without a pulse can’t be saved without losing others.', null, 5); it.harm = true; it.at = cpr.t; }
  add('Called 911', 'One ambulance won’t be enough.', ev('911'), 5, 120); add('Told 911 how many people were hurt, and how badly', 'It decides how many ambulances come.', ev('numbers'), 5, 150 + SPAN * n);
  if (c.first?.length) { const reds = c.cas.filter((x) => x.now === 'red').length, sent = c.first.slice(0, Math.max(1, Math.min(2, reds))).map((i) => c.cas[i]); add('Sent the most urgent first', 'Red tags go before yellow, and yellow before green.', !reds || sent.every((x) => x.now === 'red') ? true : null, 6); }
  const hurt = ev('hurt'); if (hurt) crit.push({ label: 'Walked into danger', why: hurt.text, at: hurt.t });
  for (const x of c.cas) if (x.tag === 'black' && x.truth !== 'black') crit.push({ label: `Tagged ${x.name} as deceased, and they could have been saved`, why: x.child ? 'A child with a pulse gets 5 breaths before you decide.' : 'Check for breathing again after opening the airway.', at: x.at }); else if (x.tag === 'green' && x.truth === 'red') crit.push({ label: `Tagged ${x.name} as minor, and their life was in danger`, why: 'Someone who can’t walk is never green.', at: x.at });
  const of = items.reduce((s, i) => s + i.w, 0), got = items.reduce((s, i) => s + i.w * (i.state === 'done' ? 1 : i.state === 'late' ? 0.5 : i.harm ? 0 : 0.9 * (i.part ?? 0)), 0), total = Math.round((got / of) * 100);
  const bad = items.filter((i) => i.state !== 'done').sort((a, b) => b.w - a.w)[0];
  return { items, crit, total, pass: total >= 80 && !crit.length, worst: crit[0] ?? bad, best: items.filter((i) => i.state === 'done').sort((a, b) => b.w - a.w)[0], name: c.name, minutes: (c.end - t0) / 60 };
}
