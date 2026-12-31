// Getting someone out when the ambulance can't come to them: a KED for someone in a seat, a collar and long board for a possible spinal injury, and a stair chair for someone who can't walk.
// Rules only, with no graphics, so they can be tested on their own. The moving itself is in evacplay.js.
// Order on the board: Canadian Red Cross skills checklist (collar and hands on the head first, roll as one, strap the body before the head). Order on the KED: the maker's manual (Ferno 125).

/** What the first aid post keeps for moving people. */
export const GEAR = {
  board: { name: 'Long board', ask: 'Go and get the long board and straps.', here: 'Here’s the long board, with the straps and head blocks.', secs: 0 },
  ked: { name: 'KED', ask: 'Go and get the KED.', here: 'Here’s the KED.' },
  chair: { name: 'Stair chair', ask: 'Go and get the stair chair.', here: 'Here’s the stair chair.' },
};
/** The straps on each, in the order they should be done up. */
export const STRAPS = {
  board: [['chest', 'Strap across the chest'], ['hips', 'Strap across the hips'], ['legs', 'Strap across the legs'], ['head', 'Head blocks and tape']],
  ked: [['middle', 'Middle strap, yellow'], ['bottom', 'Bottom strap, red'], ['legs', 'Leg straps'], ['head', 'Head flaps and straps'], ['top', 'Top strap, green']],
  chair: [['chest', 'Chest strap'], ['lap', 'Lap strap'], ['legs', 'Leg strap']],
};
/** How many people it takes to carry it safely, you included. */
export const CREW = { board: 4, chair: 2 };
/** Why the ambulance can't get to them, said over the radio. Only places where that makes sense. */
export const WHY = {
  trail: 'The path’s too narrow for the stretcher', waterfront: 'They can’t wheel the stretcher over the sand', fair: 'The lanes are packed, and they can’t get the stretcher through', concert: 'The crowd’s too thick for them to get through', winter: 'The stretcher won’t go through the snow',
  bluffs: 'They can’t get the stretcher down here', rouge: 'The trail’s too narrow for the stretcher', cottage: 'The track’s washed out', winterwoods: 'The stretcher won’t go through the snow', exhibition: 'The crowd’s too thick for them to get through', carnival: 'The street’s packed, and they can’t get the stretcher through',
  orchard: 'The rows are too muddy for the stretcher', park: 'The paths are blocked by the crowd', nathan: 'The square’s packed, and they can’t get through', stadium: 'The service gate’s jammed shut', ruralroad: 'There’s a tree down across the road', subway: 'The elevator’s out, and the stretcher won’t fit on the stairs', highpark: 'The path’s too steep for the stretcher', harbour: 'The boardwalk’s blocked by the crowd', skatepark: 'The gate’s locked, and they can’t find the key',
};
const FLAT = new Set(['dive', 'height', 'spine', 'sled', 'cordBack', 'cordNeck', 'concussion']), SITS = new Set(['leg', 'mi', 'angina', 'asthma', 'copd']);
/** What's best for this patient, or null if nobody needs to move them. */
export function wayFor(sit) {
  if (sit.condition === 'crash') return sit.trap?.kind === 'car' && !sit.trap.fire && !sit.arrest && /[AV]/.test(sit.base.loc) ? 'ked' : null;
  if (sit.trap || sit.load || sit.solid || sit.leak || sit.birth || sit.weeks || sit.arrest || sit.age < 18 || sit.large) return null;
  if (FLAT.has(sit.condition)) return sit.pose === 'supine' && /[AV]/.test(sit.base.loc) ? 'board' : null;
  return SITS.has(sit.condition) && sit.base.loc === 'A' ? 'chair' : null;
}
/** Some responder calls have no way in for the ambulance. */
export function evacFor(sit, r, want) {
  if (want === null || want === false) return null; const way = wayFor(sit); if (!way || sit.level !== 'mfr' || sit.refuses || !WHY[sit.place] || sit.casualties) return null;
  return want || r() < (way === 'chair' ? 0.3 : 0.5) ? { way, why: WHY[sit.place] } : null;
}
/** Straps that hold the body, not the head. */
export const BODY = { board: ['chest', 'hips', 'legs'], ked: ['middle', 'bottom', 'legs', 'top'], chair: ['chest', 'lap', 'legs'] };
/** Was the head left until the trunk was held? If not, a body that slides pulls on the neck. */
export const headLast = (way, done) => { const h = done.indexOf('head'), body = way === 'ked' ? ['middle', 'bottom'] : BODY[way]; return h < 0 || body.every((k) => done.includes(k) && done.indexOf(k) < h); };
export const inOrder = (way, done) => { const want = STRAPS[way].map((s) => s[0]); return want.length === done.length && want.every((k, i) => done[i] === k); };

/** The marking for all of it. l: the record, from debrief.js. add: adds a line to the sheet. */
export function markEvac(l, add) {
  const told = l.turn('evac')[0], E = l.sit.evac; if (!told || !E || l.refused) return; const way = E.way, spine = way !== 'chair', worse = l.turn('worse').find((t) => t.t > told.t) ?? (l.arrestAt > told.t ? { t: l.arrestAt } : null);
  const on = l.first('evacOn', (e) => e.way === way || (way === 'chair' && e.way === 'board')), any = l.first('evacOn'), lift = l.first('evacLift'), end = l.first('evacDone'); if (worse && !(on && on.t < worse.t)) return; // someone getting worse needs care first, and speed over straps
  const strapped = (w) => l.all('strap', (e) => e.way === w).map((e) => e.what), from = told.t, it = (...a) => add('treatment', ...a), bad = (label, why, w, e) => { const q = it(label, why, 10, null, 9999, w); q.harm = true; q.at = e.t; };
  const NAME = { ked: 'KED, because they were sitting and might have a spinal injury', board: 'long board, because of the possible spinal injury', chair: 'stair chair, because they could sit but shouldn’t walk' };
  it(`Used the right thing to move them: the ${NAME[way]}`, 'Each is made for one kind of patient.', 10, on ?? null, 900, 4, from);
  if (any && any.way === 'chair' && spine) bad('Sat someone with a possible spinal injury in a stair chair', 'Sitting loads the spine, and nothing holds the neck.', 5, any);
  if (spine) {
    it('Put a collar on before moving them, with the head held', 'The collar only helps. The hands stay on the head until it’s strapped.', 10, l.first('collar', (e) => e.held && (!on || e.t <= on.t)) ?? null, 9999, 4);
    if (on) it('Kept the head held while they were moved onto it', 'One person holds the head and gives the count.', 10, on.held ? on : null, 9999, 4);
    if (on) { const s = strapped(way), ok = headLast(way, s), all = STRAPS[way].every(([k]) => s.includes(k)), q = it(way === 'ked' ? 'Did up the KED in order: middle, bottom, legs, head, top' : 'Strapped the body before the head', way === 'ked' ? 'The trunk is held before the head, and the top strap waits until the end so they can breathe easily.' : 'If the body slides while the head is fixed, it pulls on the neck.', 10, all && (way === 'ked' ? inOrder(way, s) : ok) ? on : null, 9999, 5); q.part = (all && ok ? 0.7 : 0) + (all ? 0.15 : 0); }
    const csm = (a, b) => l.first(['csm'], (e) => e.t > a && e.t < b); it('Checked circulation, sensation and movement before moving them', 'It’s the only way to know if moving them changed anything.', 10, csm(-1, on?.t ?? 1e9) ?? null, 9999, 2); if (on) it('Checked it again once they were strapped', 'A strap can be too tight, and a change matters to the hospital.', 10, csm(l.all('strap').at(-1)?.t ?? on.t, 1e9) ?? null, 9999, 3);
  }
  if (lift) { const s = lift.straps ?? [], w = lift.way; if (!BODY[w].filter((k) => k !== 'top').every((k) => s.includes(k))) bad('Lifted them without all the straps done up', 'They can slide or fall.', 5, lift); if (way === 'ked' && w === 'board' && !l.first('evacOn', (e) => e.way === 'ked') && !worse) bad('Carried them out without the KED', 'It holds the spine while they come out of the seat.', 3, lift); }
  it('Got them out to the paramedics', 'They couldn’t reach you, so waiting wouldn’t have helped.', 10, end ?? null, 1500, 6, from);
}
