// The optional mental health pack: conversations, from the SJA guide's TEMA steps (take action, engage, connect, access help). Off by default.
// No call here shows or describes a way of getting hurt, nobody dies, and the places are ordinary, quiet ones. No graphics.
export const LINE = '9-8-8';
/** Shown where the pack is switched on, and in the debrief. */
export const NOTE = 'If you or someone you know is having a hard time, you can call or text 9-8-8 for free, any time, anywhere in Canada.';
/** Ordinary, calm places only. */
const CALM = new Set('home hall library museum gym foodcourt concerthall park orchard arena curling cathedral mosque gurdwara'.split(' ')), NOT = /kitchen|bathroom|stage|stacks|platform|bridge|atrium|elevator|washing/;
export const calmPlace = (place, spot) => CALM.has(place) && !NOT.test(spot);

const OPENS = ['mindNotice', 'mindOpen', 'mindListen', 'mindValidate', 'mindQuiet', 'identify', 'mindReal', 'mindStay'];
/** How much they trust you so far: a point for each kind of thing that shows you're listening, less for each that shuts them down. */
export const trust = (events) => OPENS.filter((id) => events.some((e) => e.id === id)).length - 1.5 * events.filter((e) => e.id === 'mindBad').length;
const WORDS = {
  distress: { guard: 'I’m fine. It’s nothing.', open: 'My mom’s been sick for months. I’m doing it all on my own, and today I just… stopped being able to.', ask: 'No. No, it’s not that. I’m just so tired. But thank you for asking.', safe: 'Yes, I’m safe. I’m only overwhelmed.', who: 'My brother. He keeps offering to help.' },
  overwork: { guard: 'It’s just been a long week.', open: 'I keep going over one call from last month. I don’t sleep, I snap at everyone, and I dread every shift.', ask: 'No. Nothing like that. I just can’t switch it off.', safe: 'Yes. I’m okay here.', who: 'There’s a peer support person at work. I never called.' },
  darkThoughts: { guard: 'It doesn’t matter. Nobody would notice anyway.', open: 'I lost my job in the fall, and I’ve been pretending everything’s fine. I don’t see it getting better.', ask: '…Yes. I have been. I haven’t told anyone that.', safe: 'With you here, yes. I don’t want to be on my own, though.', who: 'My sister. I didn’t want to worry her.' },
  confused: { guard: 'Who sent you? Are you with them?', open: 'They’re talking about me through the vents. I haven’t slept. I’m so hot.', ask: 'No! I want them to stop following me!', safe: 'No. They know where I am.', who: 'My roommate, maybe. If it’s really them.' },
};
/** What they say back to a line from the listening list, or undefined to use the usual reply. */
export function mindSays(sit, id, events) {
  const w = WORDS[sit?.condition]; if (!w) return undefined; const t = trust(events), ready = t >= 2;
  if (id === 'mindNotice') return ready ? 'Yeah. I guess it shows.' : w.guard; if (id === 'mindOpen') return ready ? w.open : w.guard;
  if (id === 'mindListen') return ready ? 'Okay. Thank you.' : '…'; if (id === 'mindValidate') return sit.condition === 'confused' ? 'You believe me?' : 'It is. It really is.';
  if (id === 'mindAsk') return t >= 1 ? w.ask : 'Why would you ask me that?'; if (id === 'mindSafe') return t >= 1 ? w.safe : 'I don’t know.';
  if (id === 'mindWho') return t >= 1 ? w.who : 'No. There’s nobody.'; if (id === 'mindHelp') return sit.condition === 'confused' ? 'Is that who’s listening?' : ready ? 'Okay. Would you stay while I do?' : 'I don’t know. Maybe later.';
  if (id === 'mindReal') return sit.condition === 'confused' ? 'It is frightening. You don’t hear them?' : 'I’m not seeing things.'; if (id === 'mindStay') return 'Okay. Please don’t go.';
  if (id === 'mindQuiet') return 'Here’s all right.'; if (id === 'mindBad') return sit.condition === 'confused' ? 'You’re one of them! Stay back!' : 'Right. Never mind, then.'; if (id === 'story' || id === 'moi') return ready ? w.open : w.guard;
  return undefined;
}
/** For spoken conversations: how they'd open up, told to Claude. */
export const mindStance = (sit, events) => { const w = WORDS[sit?.condition]; return w ? `The patient is ${sit.condition === 'confused' ? 'suddenly confused and frightened, and believes people are watching them' : 'in emotional distress'}. ${trust(events) >= 2 ? `They feel listened to, and answer honestly: “${w.open}”` : `They don’t trust the trainee yet, and give short, guarded answers such as “${w.guard}”`}. Only if asked directly about suicide: “${w.ask}” If asked whether they feel safe: “${w.safe}” Never mention, hint at or describe any way of hurting anyone.` : ''; };

const base = { pack: 'mind', age: [19, 68], hx: 'No.', meds: 'No.', pain: 'Nowhere.', score: 'Zero.', hit: 'No.', out: 'No.', calm: true }, seats = 'sit sitLean floorHold floorSit', TEMA = 'mindNotice mindOpen mindListen mindValidate mindAsk', end = ` ${NOTE}`;
export const MIND = {
  distress: {
    c: ['Emotional distress', 'quiet home', [[1, 'A', seats]], { ...base, w: 4, hr: [88, 104], rr: [17, 22], look: { flush: 0.3 }, symptom: 'I can’t stop shaking. It’s stupid.', story: 'It’s nothing. I’m fine.', saw: 'They’ve been sitting there crying for a while. I didn’t know what to say.' }],
    d: [`Someone overwhelmed by looking after a sick parent alone. What helped was being noticed, being heard, and a link to people who can help.${end}`, 'illness', 'maybe', `${TEMA} mindWho mindHelp`, {}], minor: true,
  },
  overwork: {
    c: ['Occupational stress injury', 'quiet home', [[1, 'A', seats]], { ...base, w: 3, hr: [82, 98], rr: [15, 20], symptom: 'Tired. I haven’t slept properly in weeks.', story: 'I just needed a minute.', saw: 'They work here. They snapped at someone, then went off by themselves. It isn’t like them.' }],
    d: [`An occupational stress injury: poor sleep, irritability and dread that had built up at work until it reached a crisis.${end}`, 'illness', 'maybe', `${TEMA} mindWho mindHelp`, {}], minor: true,
  },
  darkThoughts: {
    c: ['Thoughts of suicide', 'quiet home', [[1, 'A', seats]], { ...base, w: 3, hr: [74, 90], rr: [13, 18], look: { pale: 0.15 }, symptom: 'Empty, I guess.', story: 'It doesn’t matter.', saw: 'They said goodbye to me in a strange way, and it worried me.' }],
    d: [`Someone having thoughts of suicide. Asking directly doesn’t put the idea in anyone’s head: it shows that they can talk about it. After that, they aren’t left alone, and help is called with them.${end}`, 'illness', 'maybe', `${TEMA} mindSafe mindLink mindStay`, {}], serious: true,
  },
  confused: {
    c: ['Sudden confusion and fear', 'quiet home', [[1, 'A', seats]], { ...base, w: 2, hr: [108, 124], rr: [21, 26], temp: [38.8, 39.6], look: { flush: 0.7, wet: 0.5 }, symptom: 'They’re watching me. Can’t you hear them?', story: 'I had to get away from them.', saw: 'They were completely normal yesterday. Today they’re talking to people who aren’t there.' }],
    d: [`Sudden confusion, with a high fever. It can look like a mental illness, but an infection, low blood sugar, a head injury or a drug can all cause it, so they need paramedics.${end}`, 'illness', true, 'mindReal mindSafe calm mindStay', {}], serious: true,
  },
};
/** The listening list, helpful lines and unhelpful ones together. */
export const LISTENING = { topic: 'Listening', pack: 'mind', lines: [
  { id: 'mindNotice', t: 'I noticed you seem really upset, and I’m worried about you.' }, { id: 'mindOpen', t: 'Do you want to tell me what’s been going on?' }, { id: 'mindBad', t: 'Cheer up. Other people have it much worse.' }, { id: 'mindListen', t: 'Take your time. I’m listening.' }, { id: 'mindValidate', t: 'That sounds really hard. It makes sense that you feel this way.' },
  { id: 'mindAsk', t: 'Are you having thoughts of suicide?' }, { id: 'mindSafe', t: 'Do you feel safe right now?' }, { id: 'mindBad', t: 'I promise I won’t tell anyone, whatever you say.' }, { id: 'mindWho', t: 'Is there someone you trust who we could call?' }, { id: 'mindHelp', t: 'There’s a helpline, 9-8-8, by phone or text, any time. We could call together.' },
  { id: 'mindReal', t: 'I don’t hear or see that, but I can tell it’s frightening.' }, { id: 'mindBad', t: 'None of that is real. Snap out of it.' }, { id: 'mindQuiet', t: 'Would you like to go somewhere quieter?' }, { id: 'mindStay', t: 'I’m not going anywhere. I’ll stay with you until help comes.' },
].map((l) => ({ a: 'Okay.', ...l })) };
