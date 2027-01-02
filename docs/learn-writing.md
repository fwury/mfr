# Writing a lesson

One file per set of groups in `src/lessons/`. Each exports an object: topic id → parts. `src/lessons/heart.js` is the worked example: read it first and match it.

```js
import { p, list, steps, cols, key, figures } from './write.js';
export default {
  topicId: [            // the parts, in order
    { id: 'signs', name: 'Recognizing it', short: 'Signs and symptoms',
      cards: [ { t, b, src, pic, alt, cap, photo, kit, find, at } ],   // 2 to 4 pages
      quiz: [ { q, o, a, w, src, pic, alt, plain, order, at } ] },       // 5 questions, at each level
  ],
};
```

## Two levels

Every lesson is shown at one of two levels: `sfa` (one first aider, a first aid kit, bystanders) and `mfr` (two responders, oxygen, AED, full kit).

- `at: 'sfa'` or `at: 'mfr'` on a part, page or question shows it at that level only.
- Any field can be `{ sfa: …, mfr: … }` when only the wording differs.
- Each part must end up with 2 to 4 pages and **exactly 5 questions at each level**.
- Something outside the SFA scope (see `docs/scope.md`, tag **(MFR)**) is never taught as a step at `sfa`. There, teach what a first aider can do: recognize it, call 911, and the basic care in `docs/scope.md` section 15.
- At `mfr` say what the two do at once, when it matters ("One of you starts compressions while the other…").

## Pages

- `t`: the heading, a short plain sentence or phrase.
- `b`: the body, made with the helpers. A page is a small bite: at most about 90 words, or one set of steps.
- `src`: where it comes from, as a list. A number is a page of the SJA First Aid Reference Guide (the printed footer). `'asa'`, `'naloxone'`, `'oxygen'`, `'aed'` are the Ontario documents; `'scope 10'` is page 10 of the MFR Services Administration Manual; `'game'` is a rule of the user's own, from `docs/scope.md`.
- `pic`: a picture from the guide, by name (`'p98-1'` is the first picture on page 98), or several. `'p98-1@.6,0,1,.5'` cuts out a part (left, top, right, bottom, from 0 to 1). `'r99@.1,.2,.9,.6'` cuts a part out of the whole page, for drawings that aren't single pictures. Always with `alt`, which describes it. `cap`: a short caption, only if it adds something. `photo: true` for photographs.
- `kit`: ids from `src/data.js` of what's used. Only the ones carried at that level are shown, so list them all. `find`: what has to come from the scene, in a few words, for example `{ sfa: 'Ice, wrapped in a cloth' }`.

## Questions

- `q`, `o` (the choices, 3 to 5), `a` (the right ones, by position), `w` (why, in one or two short sentences), `src`.
- `order: true`: put in order. `o` is in the right order and there's no `a`.
- More than one in `a` means "choose all that fit".
- At least one per part starts from a situation ("A cyclist is holding…"). Wrong choices must be plausible mistakes, clearly wrong by the source. Vary where the right answer sits and don't make it always the longest.
- Everything asked has been taught on a page of the same part, at that level.
- `pic` with `plain`: the same question worded for a version without pictures.

## Words

- Plain, short, second person, Canadian spelling. Your own wording: don't copy sentences from the guide.
- "They/them" for everyone. "911". No exclamation marks, no "remember that", no filler.
- Only what the sources say. Where sources differ: the user's rules (`docs/scope.md`) first, then the Ontario documents, then the guide. Never add medical facts from memory.
- If the guide doesn't cover something a call needs, say so in one line on the page and teach only what it does say.
