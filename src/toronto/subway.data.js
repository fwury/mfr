// A station in the style of Toronto's older subway stations. The name is made up (Taddle Creek is a real buried creek, but has no station).
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Subway station', event: ['a late night after the big game', 'an all-night art festival'], daily: ['a busy evening on the subway', 'a quiet weeknight at the station'], where: 'at Taddle Creek station, on the subway', aed: 'there is one on the wall upstairs, beside the collector’s booth', aedSay: 'I saw one by the booth upstairs. I’ll run up.', times: ['night'], weathers: ['indoor'], hazards: ['machine'], spots: {
    platform: s('on the subway platform, near the yellow strip', 'walk crowd fall', 'I was waiting for the train.'),
    stairs: s('at the foot of the stairs down to the platform', 'stairs fall crowd', 'I was running for the train.'),
    escalator: s('at the foot of the escalator', 'machine crush stairs', 'I was coming down the escalator.'),
    bench: s('on a bench in the middle of the platform', 'quiet walk food', 'I was waiting for the train.', 'bench'),
    end: s('at the far, quiet end of the platform, near a broken bottle', 'alley drugs glass quiet', 'I was just sitting down here.'),
    concourse: s('on the floor upstairs, by the fare gates', 'walk crowd quiet food fall', 'I was coming in through the gates.') },
};
