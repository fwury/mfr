// A child whose injury doesn't fit the story. Rare, and never shown or blamed on anyone: only what people say is out of place.
// From the Ontario Basic Life Support standards (child in need of protection): watch for a story that changes, a delay in getting help and repeated injuries; make no accusations; tell the hospital; and report to a Children's Aid Society yourself.
// No graphics, so it can be tested on its own.

/** What the parent says. The first answer to "what happened?" is out.saw. */
export const STORY = {
  saw: 'They fell off the couch at home.', again: 'They tripped on the stairs, I think. It doesn’t matter, does it?', other: 'I didn’t see it. I only heard someone needed help.',
  says: { medications: 'Just Tylenol, last night, when it wouldn’t stop hurting.', history: 'They broke the other arm in the winter. They’re always falling.' },
};
/** What someone answers to "Did you see what happened?" asked: how many times this parent has been asked already. */
export const saw = (sit, parent, asked = 0) => (!sit.worry ? sit.saw : !parent ? STORY.other : asked ? STORY.again : STORY.saw);

/** After every handover for a child, whatever happened to them. [event, label, what happens] */
export const AFTER = [
  ['worryMedic', 'Tell the paramedics, away from the family, what worries you', 'Told the paramedics privately what was worrying', 'They nod, and write it down.'],
  ['worryCAS', 'Call Children’s Aid yourself', 'Called Children’s Aid', 'They take down what you saw and heard, word for word.'],
  ['accuse', 'Ask the parent if they did this', 'Asked the parent if they had hurt their child', 'They go quiet, and pull the child closer.'],
];
/** For the tutorial, before the last choice. */
export const hint = (sit) => (sit.worry ? 'The story changed, the pain started last night, and it isn’t their first broken arm. You don’t need proof. Tell the paramedics in private, then call Children’s Aid yourself.' : 'What you were told fits what you found, so there’s nothing more to do here.');
export const NOTE = 'If you’re ever worried about a real child in Ontario, call your local Children’s Aid Society, or 911 if they’re in danger now. Kids can call Kids Help Phone at 1-800-668-6868.';

/** Marks: [label, why, event, weight] */
export const MARKS = [
  ['Told the paramedics privately what worried you', 'A changing story, a delay in getting help and an earlier break are worth passing on, out of the family’s hearing.', 'worryMedic', 4],
  ['Reported it to Children’s Aid yourself', 'In Ontario, anyone with reasonable grounds to suspect a child under 16 is being harmed has to report it directly. Telling the paramedics doesn’t replace that.', 'worryCAS', 5],
];
export const ACCUSED = ['Suggested that a parent had hurt their child', 'You can’t know, and it can put the child at more risk. Treat the injury, remember what you were told, and raise it in private.', 5];
