// A condo going up downtown: a concrete frame with its scaffold, a tower crane, stacked lumber, an excavator and a site trailer.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Condo construction site', event: null, daily: ['a work day on a condo site', 'a standby job at a condo site'], where: 'at the condo construction site on Lower Peter Street, through the north gate', aed: 'there is one on the wall of the site trailer', aedSay: 'There’s one on the trailer. I’ll grab it.',
  times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['machine', 'electric'], spots: {
    lumber: s('beside a stack of lumber that has come down', 'crush fall', 'I was pulling boards off the stack.'),
    scaffold: s('on the ground at the foot of the scaffold', 'height', 'I was up on the scaffold.'),
    excavator: s('on the ground beside a running excavator', 'machine crush', 'I was guiding the machine in.'),
    panel: s('beside the temporary power panel and its cables', 'electric', 'I was plugging in a saw.'),
    trailer: s('on the bench outside the site trailer', 'quiet food heat', 'I was on my break.', 'bench'),
    stairs: s('at the foot of the temporary stairs, by the concrete frame', 'stairs fall', 'I was coming down the stairs with a load.') } };
