// Helping with a birth, from the SJA guide's chapter 15. Only in play when the pregnancy pack is on. No graphics: the patient is always covered, so everything here is felt, heard or asked.
/** How a birth can go, and how often. */
export const KINDS = { normal: 4, cord: 3, breech: 2, prolapse: 2, limb: 1, flat: 3, bleed: 3 };
export const pickKind = (r) => { const all = Object.entries(KINDS), sum = all.reduce((t, [, w]) => t + w, 0); let n = r() * sum; return all.find(([, w]) => (n -= w) <= 0)?.[0] ?? 'normal'; };
/** Nothing to deliver here: these need surgery, and only waiting without pushing helps. */
export const STUCK = { prolapse: 'a loop of cord', limb: 'a tiny arm' };
/** Shortened: contractions 40 seconds apart that last 20, a cord that pulses for 45, and a placenta after about 2 minutes. */
export const EVERY = 40, LASTS = 20, PULSES = 45, PLACENTA = 110;
const RATE = { push: 0.021, none: 0.011, pant: 0.003 };

export function createBirth({ kind = 'normal', at = 0.1 } = {}) {
  return { kind, p: at, t: 0, cycle: EVERY - 8, tight: false, voice: 'none', stage: 'labour', hand: false, held: 0, looked: false, loop: kind === 'cord', baby: null, blood: 0, rubbed: 0, nursed: false, pads: false, tied: false, placenta: null, cpr: { n: 0, breaths: 0 } };
}
/** Time passes. Returns what happens: tight, ease, show, head, born, cry, placenta, gush. */
export function tick(b, dt) {
  const out = [], was = b.stage; b.t += dt;
  if (b.stage === 'labour' || b.stage === 'crown' || b.stage === 'head') {
    b.cycle = (b.cycle + dt) % EVERY; const tight = b.cycle < LASTS; if (tight !== b.tight) { b.tight = tight; out.push(tight ? 'tight' : 'ease'); if (tight && !(STUCK[b.kind] && b.voice === 'pant')) b.voice = 'none'; } // once they're panting, they carry on
    if (tight && !STUCK[b.kind]) b.p += RATE[b.voice] * dt; else if (tight && b.voice !== 'pant') b.strain = (b.strain ?? 0) + dt;
    if (STUCK[b.kind]) { if (b.p < 0.35 && b.t > 12) { b.p = 0.35; b.stage = 'crown'; } }
    else {
      if (b.stage === 'labour' && b.p >= 0.35) b.stage = 'crown'; if (b.stage === 'crown' && b.hand) b.held += dt;
      if (b.stage === 'crown' && b.p >= 0.62) { b.stage = 'head'; b.torn = !b.hand; b.headAt = b.t; }
      if (b.stage === 'head') { if (b.loop && b.p > 0.8 && b.t - b.headAt < 45) b.p = 0.8; if (b.p >= 1) born(b); }
    }
    if (b.stage !== was) out.push({ crown: 'show', head: 'head', born: 'born' }[b.stage]);
  } else {
    const n = b.baby; n.age += dt;
    if (!n.cries && ((n.state === 'fine' && n.age > 14) || (n.state === 'quiet' && n.age > 75))) n.cries = true; if (n.cries && !n.told) { n.told = true; out.push('cry'); }
    if (!b.placenta && n.age > (b.nursed || b.rubbed ? PLACENTA * 0.7 : PLACENTA)) { b.placenta = 'out'; out.push('placenta'); }
    const heavy = bleeding(b), rate = heavy ? 9 : b.blood < 300 ? 3 : 0.2; if (heavy && !b.gushed) { b.gushed = true; out.push('gush'); } b.blood += rate * dt; b.lost = rate * dt;
  }
  return out;
}
function born(b) { b.stage = 'born'; b.tight = false; b.baby = { age: 0, state: b.kind === 'flat' ? 'flat' : b.loop || b.kind === 'cord' || b.kind === 'breech' ? 'quiet' : 'fine', cries: false, dried: 0, wrapped: false, chest: false }; }
/** Bleeding from inside keeps coming until the womb tightens: rubbing the lower belly and nursing both help. */
export const bleeding = (b) => b.kind === 'bleed' && b.baby?.age > 20 && !(b.rubbed >= 15 || (b.rubbed >= 8 && b.nursed));
export const pulsing = (b) => b.baby && b.baby.age < PULSES && !b.tied;

/** What can be done right now, the same for every kind of birth: [id, label, key]. Nothing here says which is right. Those without a key are numbered on screen. */
export function choices(b) {
  if (b.stage === 'born') { const n = b.baby; return [['dry', 'Dry them and rub their back', 'Q'], ['flick', 'Flick the soles of their feet', 'E'], ['listen', 'Look and listen for breathing', 'R'], ['cpr', 'Start compressions, with two fingers', 'Z'], [n.wrapped ? 'chest' : 'wrap', n.wrapped ? 'Lay them on their parent’s chest' : 'Wrap them in a dry towel', 'V'],
    ['cord', 'Feel the cord'], ['tie', 'Tie the cord, 6 inches from the baby'], ['rub', 'Rub the lower belly firmly'], ['pads', 'Put pads against the outside'], ['nurse', 'Suggest nursing'], ['time', 'Write down the time of birth'], ['bag', 'Put the placenta in a bag']]; }
  return [['push', '“Push, with this one!”', 'Q'], ['pant', '“Don’t push. Pant for me.”', 'E'], ['look', 'Lift the sheet and check', 'R'], ['hand', b.hand ? 'Take your hand away' : 'Rest your palm there, with light pressure', 'Z'], ['neck', 'Feel around the baby’s neck', 'V'], ['slip', 'Slip the cord over the head'], ['pull', 'Pull gently'], ['back', 'Ease it back inside']];
}
const LOOK = { labour: 'No sign of the baby yet.', crown: 'The top of the baby’s head is showing.', head: 'The head is out, and turning to one side.' };
/** Do something. Returns { text, harm }: text is only what you'd see, feel or hear. */
export function act(b, id) {
  const n = b.baby, out = b.stage === 'crown' || b.stage === 'head';
  if (id === 'push' || id === 'pant') { b.voice = id; return { harm: id === 'push' && !!STUCK[b.kind] && b.looked && 'strain', text: '' }; }
  if (id === 'look') { b.looked = b.looked || out; return { text: b.stage === 'crown' && STUCK[b.kind] ? `Just ${STUCK[b.kind]} is showing. No head.` : b.kind === 'breech' && out ? (b.stage === 'crown' ? 'The baby’s bottom is showing, not the head.' : 'The legs and body are out. The head isn’t.') : LOOK[b.stage] }; }
  if (id === 'hand') { if (!out) return { text: 'There’s nothing to support yet.' }; b.hand = !b.hand; return { harm: b.hand && STUCK[b.kind] && 'touch', text: b.hand ? (STUCK[b.kind] ? `Your palm is against ${STUCK[b.kind]}.` : 'You feel it press into your palm with each contraction.') : '' }; }
  if (id === 'neck') { if (b.stage !== 'head' || b.kind === 'breech') return { text: 'You can’t reach the neck.' }; b.felt = true; return { text: b.loop ? 'Something soft, slippery and pulsing goes around the neck.' : 'Only smooth skin.' }; }
  if (id === 'slip') { if (b.stage !== 'head' || !b.loop) return { text: 'There’s nothing there to slip.' }; b.loop = false; b.freed = true; return { text: 'It slides over the head.' }; }
  if (id === 'pull') return out ? { harm: 'pull', text: 'It doesn’t give.' } : { text: 'There’s nothing to hold.' };
  if (id === 'back') return out ? { harm: 'back', text: 'It won’t go, and they cry out.' } : { text: 'There’s nothing there.' };
  if (!n) return { text: '' };
  if (id === 'dry' || id === 'flick') { n.dried += id === 'dry' ? 6 : 3; if (id === 'dry') n.dry = true; if (n.state === 'fine' || (n.state === 'quiet' && n.dried >= 12)) n.cries = true; return { text: n.cries ? '' : 'They’re limp, and don’t make a sound.' }; }
  if (id === 'listen') { n.checked = true; return { text: n.cries ? 'A strong cry, with pink lips and moving arms.' : 'No breath, no cry, and the lips are blue.' }; }
  if (id === 'cpr') return { harm: n.cries && 'cpr', text: '' };
  if (id === 'wrap') { n.wrapped = true; return { text: '' }; } if (id === 'chest') { n.chest = true; if (pulsing(b)) n.high = true; return { text: '' }; }
  if (id === 'cord') b.cordAt = b.t; if (id === 'cord') return { text: pulsing(b) ? 'It’s pulsing under your fingers.' : 'It’s limp. No pulse in it.' };
  if (id === 'tie') { const early = !bleeding(b); b.tied = true; return { harm: early && 'tie', text: '' }; }
  if (id === 'rub') { b.rubbed += 8; return { text: b.rubbed >= 15 ? 'It’s firm now, like a grapefruit.' : 'It’s soft, and starting to tighten.' }; }
  if (id === 'pads') { b.pads = true; return { text: '' }; } if (id === 'nurse') { b.nursed = !!n.cries; return { text: n.cries ? '' : 'The baby isn’t ready for that.' }; }
  if (id === 'time') return { text: '' }; if (id === 'bag') { if (b.placenta !== 'out') return { text: b.placenta ? 'It’s in the bag already.' : 'It hasn’t come out yet.' }; b.placenta = 'kept'; return { text: '' }; }
  return { text: '' };
}
/** One push on a newborn's chest, or one puff. They come round after about two rounds of 30 and 2. */
export function revive(b, what) { const c = b.cpr, n = b.baby; if (what === 'breath') c.breaths++; else c.n++; if (n && !n.cries && c.n >= 55 && c.breaths >= 4) n.cries = true; return !!n?.cries; }
/** Whether there's anything left to do here before paramedics take over. */
export const settled = (b) => (STUCK[b.kind] ? b.looked && b.voice === 'pant' : !!b.baby?.cries && b.baby.wrapped && b.baby.chest && b.placenta === 'kept' && !bleeding(b));
