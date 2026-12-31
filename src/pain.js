// What someone says about their pain, for the questions a responder asks (OPQRST). Answers follow the condition, and never name it.
import { MORE } from './more/index.js';
const OWN = {
  mi: ['Pretty quickly. I was just sitting there.', 'Nothing helps. Resting doesn’t change it.', 'Like something heavy is sitting on my chest.', 'Into my left arm and my jaw.', 'About twenty minutes. It isn’t letting up.'],
  angina: ['It came on while I was hurrying.', 'It eases a bit when I sit still.', 'Tight. Like a belt.', 'A little, into my shoulder.', 'Ten minutes or so. It’s maybe easing a little.'],
  asthma: ['It crept up on me.', 'Lying down… makes it worse.', 'Tight.', 'No.', 'It’s been… getting tighter.'],
  anaphylaxis: ['Yes, all at once.', 'Nothing helps.', 'Cramping. It comes in waves.', 'All over my stomach.', 'A few minutes. It’s getting worse.'],
  allergy: ['Right after it happened.', 'Scratching makes it worse.', 'Itchy, and it stings.', 'The rash is spreading a bit.', 'A few minutes. About the same.'],
  sugar: ['No, it built up.', 'I don’t know.', 'Dull. Sort of foggy.', 'No.', 'A while. I’m not sure.'],
  highSugar: ['No, since yesterday.', 'Nothing helps.', 'A dull ache.', 'No.', 'Since yesterday. It’s getting worse.'],
  exhaustion: ['It built up over the day.', 'The sun makes it worse.', 'My head’s pounding, and my legs cramp.', 'No.', 'About an hour. It’s getting worse.'],
  hypothermia: ['No, slowly.', 'I can’t really tell.', 'They ached. Now they’re just numb.', 'No.', 'Hours, I think.'],
  frostbite: ['No, slowly.', 'Warming them up hurts.', 'It burned. Now I can’t feel it.', 'No.', 'A couple of hours.'],
  panic: ['Yes, out of nowhere.', 'It’s worse when I breathe fast.', 'Tight, and sort of prickly.', 'My fingers are tingling.', 'A few minutes. It comes and goes.'],
  fumes: ['No, it crept up on me.', 'It was better when I stepped outside.', 'It’s pounding.', 'All around my head.', 'An hour, maybe. It’s getting worse.'],
  belly: ['It started after I got knocked.', 'It’s worse when I move or cough.', 'A deep ache.', 'Up to my left shoulder. It’s strange.', 'An hour or so. It’s getting a lot worse.'],
  ribs: ['Yes, when I got hit.', 'Breathing in makes it worse.', 'Sharp. Like a knife.', 'Around my side.', 'Since it happened. It’s getting worse.'],
  dive: ['Yes, when I hit the bottom.', 'I don’t want to move it.', 'Sharp, and there’s a tingling.', 'Down into my arms, like pins and needles.', 'Since I hit. It’s the same.'],
  spine: ['Yes, when I landed.', 'It’s worse if I move.', 'Sharp, and it aches.', 'A bit, into my shoulders.', 'Since it happened. It’s the same.'],
};
const KIND = {
  fracture: ['Yes, right when it happened.', 'It’s much worse if I move it. Keeping it still helps.', 'Sharp, and it throbs.', 'No, it’s just there.', 'Since it happened. It’s throbbing more now.'],
  burn: ['Yes, right away.', 'Anything touching it makes it worse. Water helps.', 'It burns.', 'No, just there.', 'Since it happened. It’s still burning.'],
  cut: ['Yes, right when it happened.', 'It’s worse when it’s touched.', 'It stings, and it throbs.', 'No, just there.', 'Since it happened. About the same.'],
  bruise: ['Yes, when it happened.', 'Moving it makes it worse.', 'It aches.', 'No, just around there.', 'Since it happened. It’s getting stiff.'],
  dislocation: ['Yes, the moment it popped out.', 'Any movement is agony. Holding it still helps.', 'Sharp, and it’s stuck.', 'There’s some tingling further down.', 'Since it happened. It’s the same.'],
  sprain: ['Yes, when it twisted.', 'Using it makes it worse. Resting it helps.', 'It aches, and it throbs.', 'No, just there.', 'Since it happened. It’s swelling more.'],
  other: ['Fairly quickly.', 'Not really.', 'It’s hard to describe. Sore.', 'No.', 'A little while. About the same.'],
};
const KEYS = ['onset', 'worse', 'quality', 'spread', 'lasted'];
/** kind: what hurt them, for conditions with no answers of their own. */
export function painStory(id, kind, score = '') {
  if (/^zero/i.test(score)) return Object.fromEntries(KEYS.map((k) => [k, 'It doesn’t hurt.'])); const a = OWN[id] ?? MORE[id]?.pain ?? KIND[kind] ?? KIND.other;
  return Object.fromEntries(KEYS.map((k, i) => [k, a[i]]));
}
