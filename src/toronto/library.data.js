// A big reference library built round a tall atrium, after the one on Yonge Street. The shape is the real one's; the signs, books and notices are made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Reference library', event: ['an author’s talk in the library atrium', 'a used book sale in the library atrium'], daily: ['a quiet study day at the library', 'exam week at the library'], where: 'at the reference library, on the ground floor of the atrium', aed: 'there is one on the wall beside the front doors', aedSay: 'There’s one by the front doors. I’ll get it.',
  times: ['morning', 'day', 'evening'], weathers: ['indoor'], hazards: [], spots: {
    table: s('at a long reading table', 'quiet food', 'I was studying.', 'chair'),
    stacks: s('on the carpet between two bookshelves, beside a step stool', 'height fall quiet', 'I was on the step stool, reaching for a book.'),
    stairs: s('at the foot of the curved staircase', 'stairs fall crowd', 'I was coming down the stairs.'),
    atrium: s('on the carpet in the middle of the atrium', 'walk crowd quiet fall', 'I was looking up at the balconies.'),
    elevator: s('on the floor in front of the glass elevator', 'walk quiet fall', 'I was waiting for the elevator.'),
    computers: s('on the floor beside the row of computers', 'quiet food fall', 'I was using a computer.'),
  } };
