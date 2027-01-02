// Playing it down. Many people with something serious say it's nothing when they're first asked, so it isn't a setting: it's part of these conditions. No graphics, so it can be tested on its own.
// Only their first answer about how they feel is coloured. Asked again, or asked something more exact, they tell it as it is.
const SAYS = {
  mi: 'It’s just heartburn. It’ll pass.', quietMi: 'I’m only tired. That’s what getting older does.', angina: 'It’s nothing. I get this all the time.', heartFailure: 'I’m a bit out of shape, that’s all.', tia: 'I’m fine now. It was a funny turn, and it’s gone.', highPressure: 'It’s a headache. I’ve had worse.',
  faint: 'I’m fine. I stood up too fast, that’s all.', concussion: 'I’m good. I just got my bell rung.', sugar: 'I’m fine. I only need to sit for a minute.', exhaustion: 'I’m okay. I’m just a bit warm.', fumes: 'It’s only a headache.', coldMild: 'I’m fine. It’s not that cold.',
  asthma: 'I just need to catch my breath.', allergy: 'It’s only a rash. It’ll go down.', belly: 'I’m only winded. Give me a minute.', ribs: 'I’ve just bruised something. I’ll walk it off.', bellyPain: 'Something I ate, probably.', giBleed: 'My stomach’s a bit off, that’s all.', shockInfection: 'It’s just the flu.',
};
const RATE = 0.45;
const roll = (a) => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** What they say first when asked how they feel, or null if they don't play it down. */
export const modest = (sit) => (sit && sit.base?.loc === 'A' && !(sit.age < 12) && !sit.mute && SAYS[sit.condition] && !/^(dementia|disability|abuse)$/.test(sit.skill?.id) && (sit.modest ?? roll(sit.seed ^ 0x2c61f) < RATE) ? SAYS[sit.condition] : null);
/** For Claude, when the player speaks. */
export const modestStance = (sit) => { const t = modest(sit); return t ? `The patient plays it down at first: the first time they’re asked how they feel or what’s wrong, they say something like “${t}” Asked again, or asked anything more exact, they tell the truth.` : ''; };
export const PLAYED = Object.keys(SAYS);
