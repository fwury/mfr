// What people standing around do: call someone, film, panic, fuss, or crowd in. No graphics, so it can be tested on its own.
/** What each bystander is like on this call, in order, and how many more will gather round. r: its own random numbers. low: draw fewer people. */
export function crowdFor(sit, r, n = 2, { low = false, want = {} } = {}) {
  const quiet = !!sit?.worry || /home/.test(sit?.place ?? '') || !!sit?.casualties, bag = ['phone', 'film', 'worry', 'panic', 'worry', 'phone', ...(quiet ? [] : ['film'])], moods = [];
  for (let i = 0; i < n; i++) { const l = bag.filter((m) => !moods.includes(m) && !(quiet && m === 'film')); moods.push(!i && (sit?.parent || sit?.kid) ? 'panic' : l[Math.floor(r() * l.length)]); } const a = r(), b = r();
  const busy = !quiet && !sit?.trap && !sit?.leak && !sit?.pack && !(sit?.hazards ?? []).some((h) => h !== 'stove'), press = want.gather ?? (busy && a < 0.16 + 0.3 * (sit?.crowd ?? 0)); return { moods: want.moods ?? moods, gather: press ? (low ? 2 : 3) : 0, at: 15 + b * 35, stubborn: want.stubborn ?? r() < 0.2 };
}
export const LINES = {
  phone: ['I’m just calling my sister. She won’t believe this.', 'Yeah, I’m still here. Somebody’s hurt. No, I don’t know who.', 'Hang on, hang on, somebody’s helping them now.'],
  film: ['Guys, you have to see this.', 'I’m getting all of this.', 'This is going online.'], panic: ['Oh my God. Oh my God.', 'Is somebody doing something? Please, somebody do something!', 'I can’t look. Are they okay? Tell me they’re okay.'],
  worry: ['Are they going to be all right?', 'I didn’t know what to do, so I just stayed.', 'Is there anything I can do?'], gather: ['What happened?', 'Is that person okay?', 'Move over, I can’t see.'],
  filmStop: ['Oh. Yeah. Sorry, putting it away.', 'Right. I’ll delete it. Sorry.', 'Okay, okay. It’s off.'], filmNo: 'It’s a free country. I’m not in your way.', filmThen: 'Fine. It’s off. Happy?', back: ['Okay, everybody, back up. Give them some space.', 'Sorry. Come on, let’s give them some room.', 'Oh, right. Stepping back.'], calmed: ['Okay. Okay. I’m breathing.', 'Sorry. You’re right. What can I do?'],
};
/** Someone filming has been asked to stop. Most do. A few need telling twice. */
export function stopFilming(n, stubborn) { if (n.mood !== 'film') return null; if (stubborn && !n.asked) { n.asked = true; return { no: true }; } n.mood = 'worry'; return { ok: true }; }
/** Where the i-th of n people who gather stands: close in, round the far side from you, then well back once they're asked to move. */
export function ringAt(i, n, away, you) { const a = away ?? 0, mid = Math.atan2(-you.x, -you.z), t = mid + (i - (n - 1) / 2) * 0.72, R = a ? 4.4 : 1.55; return [Math.sin(t) * R, Math.cos(t) * R]; }
/** Words that clear a crowd, or stop someone filming. */
export const asksRoom = (t) => /\b(step|stand|move|get|stay|keep|back)\b.{0,24}\b(back|away|up)\b|\b(give|need|make) (us|them|me|him|her|some)? ?(some |more )?(space|room|air)\b|\bclear the (area|way)\b|\bdisperse\b/i.test(t);
export const asksNoFilm = (t) => /\b(stop|quit|no|don.t|put|turn)\b.{0,24}\b(film\w*|record\w*|video\w*|phones?|camera|pictures?|photos?)\b/i.test(t) && !/911|call/i.test(t);
/** What someone's hands are doing for each job, as the graphics name them. */
export const ACT = { head: 'holdHead', cpr: 'cpr', bvm: 'bag', seal: 'seal', pulse: 'pulse', breathing: 'watchChest', bp: 'cuff', spo2: 'clip', pupils: 'pupils', oxygen: 'mask', opa: 'airway', npa: 'airway', suction: 'airway', naloxone: 'airway', aspirin: 'comfort', collar: 'collar', binder: 'binder', aedOn: 'pads', tilt: 'tilt', jaw: 'jaw', roll: 'roll', press: 'press', radio: 'radio' };
