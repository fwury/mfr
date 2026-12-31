// What each place sounds like in the background: which recordings play, and how loud. No sound is made here, so it can be tested on its own. There is never any music.
/** Each recording is in assets/sounds/around. Loudness is 0 to 1, and stays low: it's there to be a place, not to be listened to. */
export const CLIPS = ['traffic', 'citynight', 'highway', 'plaza', 'fountain', 'ravine', 'forest', 'birds', 'insects', 'play', 'sports', 'waves', 'gulls', 'wind', 'rain', 'hall', 'station', 'subway', 'pool', 'cafe', 'home', 'works'];
/** What the places have in common. people: louder with a bigger crowd. wild: birds by day, insects after dark. */
const KIND = {
  city: { traffic: 0.6, people: 'plaza' }, shops: { traffic: 0.35, people: 'plaza' }, square: { traffic: 0.35, fountain: 0.12, people: 'plaza' },
  park: { traffic: 0.1, wild: 0.6, people: 'plaza' }, playground: { traffic: 0.1, wild: 0.5, people: 'play' }, woods: { ravine: 0.2, wild: 0.8 }, country: { wild: 0.7, people: 'plaza' },
  shore: { waves: 0.5, gulls: 0.35, people: 'plaza' }, dockside: { waves: 0.25, gulls: 0.4, traffic: 0.2, people: 'plaza' }, snow: { wind: 0.35, people: 'play' }, snowtown: { wind: 0.15, traffic: 0.15, people: 'plaza' }, snowwoods: { wind: 0.4 },
  road: { highway: 0.65, wind: 0.2 }, lane: { wild: 0.5, highway: 0.15 }, works: { works: 0.45, traffic: 0.3 }, stands: { people: 'sports', traffic: 0.1 }, bowl: { people: 'sports', highway: 0.3 }, party: { people: 'plaza', traffic: 0.1 },
  home: { home: 0.35 }, gym: { people: 'sports', hall: 0.2 }, rink: { hall: 0.3, people: 'sports' }, pool: { pool: 0.55 }, big: { hall: 0.4, people: 'hall' }, quiet: { hall: 0.14 }, eat: { hall: 0.25, people: 'cafe' }, train: { station: 0.5 }, subway: { subway: 0.5 }, tram: { traffic: 0.35, people: 'cafe' },
};
const PLACE = {
  city: 'street queenwest dowest danforth gerrard bigonbloor chinatown', shops: 'kensington village', square: 'nathan sankofa exhibition', park: 'park highpark beachesjazz cabbagetown', playground: 'zoo backyard', woods: 'trail rouge', country: 'orchard cottage fair',
  shore: 'waterfront bluffs', dockside: 'harbour ferry', snow: 'winter nathanrink', snowtown: 'distillery', snowwoods: 'winterwoods', road: 'highway', lane: 'ruralroad', works: 'site', stands: 'stadium ballpark', bowl: 'skatepark', party: 'concert carnival nuitblanche',
  home: 'home condo', gym: 'gym climbing', rink: 'arena curling', pool: 'pool', big: 'airport aquarium museum eatoncentre casaloma', quiet: 'library mosque cathedral concerthall royalalex', eat: 'hall foodcourt market gurdwara', train: 'greathall trainhall', subway: 'subway', tram: 'streetcar',
};
export const kindOf = (place) => Object.keys(PLACE).find((k) => PLACE[k].split(' ').includes(place));
/** The recordings for one call, as { name: loudness }. A place nobody has described yet gets something plain, from whether it's indoors. */
export function soundscape({ place, time, weather, crowd = 0.3, event } = {}) {
  const inside = weather === 'indoor', late = time === 'night' || time === 'evening', wet = weather === 'rain', cold = weather === 'snow', { people, wild, ...base } = KIND[kindOf(place) ?? (inside ? 'quiet' : 'park')], out = {}, add = (k, v) => v > 0.03 && (out[k] = Math.min(0.8, (out[k] ?? 0) + v));
  for (const [k, v] of Object.entries(base)) if (k === 'traffic' && late) add('citynight', v * (time === 'night' ? 0.8 : 1)); else if (k === 'gulls') add(k, late || wet ? 0 : v); else if (k === 'ravine') add(k, late ? v * 0.6 : v); else add(k, v);
  if (wild && !cold) { if (late) add('insects', wild * 0.4); else if (!wet) add(kindOf(place) === 'woods' ? 'forest' : 'birds', wild * 0.6); }
  if (people && !wet) add(people, (inside ? 0.12 : 0.04) + crowd * (event ? 0.4 : 0.22)); else if (people) add(people, crowd * 0.12);
  if (wet && !inside) add('rain', 0.5); if (cold) add('wind', 0.15);
  return out;
}
/** How loud a siren is with this many seconds to go before the paramedics arrive: nothing, then faint, then close. It cuts out as they pull up. */
export const SIREN = 34;
export const sirenAt = (left) => (left > SIREN || left <= 0 ? 0 : (1 - left / SIREN) ** 2.2 * 0.95 + 0.05);
/** How much of the place is left while you listen for something quiet, talk, or wait on the phone. */
export const duck = ({ steth, senses, speaking }) => (steth ? 0.05 : senses ? 0.1 : speaking ? 0.4 : 1);
