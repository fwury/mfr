// Makes up people: name, age, build, face, hair and clothes. No two should look alike.
import { loadLibrary, loadLook } from './assets.js';
import { isInfant, isMinor, fullyDressed, allowed, childHeight } from './minors.js';

const rnd = Math.random, pick = (a) => a[Math.floor(rnd() * a.length)], between = (a, b) => a + rnd() * (b - a);
const bell = (m, s) => m + s * (rnd() + rnd() + rnd() + rnd() - 2) * 1.75;
const weighted = (o) => { let t = rnd() * Object.values(o).reduce((a, b) => a + b, 0); for (const k in o) if ((t -= o[k]) <= 0) return k; return Object.keys(o)[0]; };

// First and last names are drawn from the same list most of the time, and mixed the rest, as in any Ontario town.
const NAMES = {
  european: { female: ['Claire', 'Hannah', 'Megan', 'Sofia', 'Katarzyna', 'Isla', 'Elena', 'Margaret', 'Joanne', 'Ingrid', 'Bronwyn', 'Chloé', 'Oksana', 'Ruth', 'Paige', 'Beatrice', 'Nora', 'Diane'], male: ['Tom', 'Lucas', 'Étienne', 'Pavel', 'Graham', 'Marco', 'Declan', 'Walter', 'Ryan', 'Anders', 'Nikolai', 'Hugh', 'Mathieu', 'Peter', 'Colin', 'Stefan', 'Gord', 'Owen'], last: ['Whitfield', 'Kowalski', 'Tremblay', 'MacLeod', 'Rossi', 'Van Dijk', 'Petrenko', 'O’Neill', 'Lindqvist', 'Dubois', 'Schmidt', 'Papadakis', 'Fraser', 'Novak', 'Costa', 'Bergeron', 'Hughes', 'Wiebe'] },
  african: { female: ['Amara', 'Zainab', 'Shanice', 'Abena', 'Fatou', 'Keisha', 'Ngozi', 'Simone', 'Hodan', 'Tamika'], male: ['Kwame', 'Marcus', 'Chidi', 'Andre', 'Abdi', 'Tendai', 'Jerome', 'Emeka', 'Malik', 'Desmond'], last: ['Okafor', 'Mensah', 'Campbell', 'Diallo', 'Bell', 'Warsame', 'Nkosi', 'Baptiste', 'Adeyemi', 'Clarke'] },
  asian: { female: ['Mei', 'Yuna', 'Linh', 'Grace', 'Sakura', 'Maricel', 'Xiu', 'Joy', 'Hana', 'Althea'], male: ['Kenji', 'Wei', 'Minh', 'Jun', 'Daniel', 'Rafael', 'Hiro', 'Seung', 'Vincent', 'Tuan'], last: ['Chen', 'Sato', 'Nguyen', 'Kim', 'Santos', 'Wong', 'Tran', 'Park', 'Reyes', 'Lam'] },
  southasian: { female: ['Harpreet', 'Priya', 'Anjali', 'Ayesha', 'Nimrat', 'Dilani', 'Kavita', 'Sana'], male: ['Dev', 'Arjun', 'Gurpreet', 'Imran', 'Ravi', 'Nuwan', 'Faisal', 'Vikram'], last: ['Gill', 'Patel', 'Sharma', 'Khan', 'Perera', 'Singh', 'Iyer', 'Chowdhury'] },
  mideast: { female: ['Layla', 'Shirin', 'Noor', 'Yasmin', 'Rana', 'Parisa'], male: ['Omar', 'Reza', 'Karim', 'Elias', 'Yusuf', 'Darius'], last: ['Haddad', 'Karimi', 'Nasser', 'Aziz', 'Khoury', 'Tehrani'] },
  latin: { female: ['Lucía', 'Camila', 'Valentina', 'Rosa', 'Gabriela', 'Inés'], male: ['Mateo', 'Diego', 'Andrés', 'Javier', 'Luis', 'Tomás'], last: ['Morales', 'Rivera', 'Castillo', 'Fuentes', 'Herrera', 'Vargas'] },
  firstnations: { female: ['Kayla', 'Dawn', 'Winona', 'Sage', 'Cheryl'], male: ['Trevor', 'Wayne', 'Dakota', 'Leonard', 'Jesse'], last: ['Whiteduck', 'Beardy', 'Commanda', 'Hill', 'Shawanda', 'Moonias'] },
};
const MIX = { european: { caucasian: 1 }, african: { african: 1 }, asian: { asian: 1 }, southasian: { caucasian: 0.7, african: 0.12, asian: 0.18 }, mideast: { caucasian: 0.9, african: 0.1 }, latin: { caucasian: 0.6, asian: 0.3, african: 0.1 }, firstnations: { asian: 0.62, caucasian: 0.38 } };
const COMMON = { european: 36, african: 15, asian: 16, southasian: 14, mideast: 7, latin: 7, firstnations: 5 };
const SKIN = { european: 'c', african: 'a', asian: 's', southasian: 'c', mideast: 'c', latin: 'c', firstnations: 's' };
const TINT = { european: ['#ffffff', '#fff4ec', '#f6e6d8', '#ffeee4'], african: ['#ffffff', '#e2d6cf', '#ffe9d8', '#c9bbb4'], asian: ['#ffffff', '#fff2e4', '#efd9c4', '#f7e6d6'], southasian: ['#d3c1b3', '#b9a799', '#dcccbf', '#a19082'], mideast: ['#e8dbd1', '#d6c7bb', '#efe4db'], latin: ['#dfd0c4', '#ccbbad', '#ebded4'], firstnations: ['#e6d2c0', '#d6bfab', '#efdecf'] };
const DARKHAIR = ['#0b0807', '#15100d', '#1d1512', '#241812'], LIGHTHAIR = ['#0f0b09', '#2b1a10', '#3f2716', '#5a3a1f', '#7a5228', '#a67c45', '#c39a5e', '#6b2c14', '#8a3f1c'];

const SHIRT = ['#1f3f66', '#7d1f24', '#2f5b3c', '#d9d4c8', '#26282c', '#c98a2b', '#5b3b6e', '#6f7f8a', '#a8493a', '#3b7f86', '#e6e2da', '#8a6f52', '#b7597a', '#48583a', '#9db3c4', '#d8b14a', '#334a8a', '#57302c'];
const DENIM = ['#2e4766', '#1f2c40', '#4d6a8c', '#17191d', '#5f6468', '#73604a', '#8a9db0'], TROUSER = ['#2c2e31', '#5b5344', '#8b7a5c', '#22304a', '#3f4a3a', '#6d6a66', '#46302a'];
const SLIM = [...DENIM, ...DENIM.slice(0, 4), '#8b7a5c', '#3f4a3a', '#46302a', '#6d6a66', '#a89878', '#5a2f2c'];
const c = (id, top, bottom) => ({ id, top, bottom });
const OUTFIT = {
  male: [
    () => [c('tee_jeans', pick(SHIRT), pick(DENIM))], () => [c('white_tee_jeans', rnd() < 0.5 ? null : pick(SHIRT), pick(DENIM))], () => [c('longsleeve_jeans', pick(SHIRT), pick(DENIM))],
    () => [c('denim_shirt_jeans', pick(SHIRT), pick(DENIM))], () => [c('striped_shirt_jeans', null, pick(DENIM))], () => [c('field_jacket_jeans', null, pick(DENIM))],
    () => [c('business_suit', null, null)], () => [c('overalls', null, rnd() < 0.5 ? null : pick(['#3c4a5c', '#6a4b2f', '#2f4a3a']))],
    () => [c('polo', pick(SHIRT)), c(pick(['wool_pants', 'cargo_pants']), null, pick(TROUSER))], () => [c('sweater', pick(SHIRT)), c(pick(['wool_pants', 'cargo_pants']), null, pick(TROUSER))],
    () => [c('plain_tee', pick(SHIRT)), c('cargo_pants', null, pick(TROUSER))],
  ],
  female: [
    () => [c('w_tee_jeans', pick(SHIRT), pick(DENIM))], () => [c('w_tee_shorts', pick(SHIRT), pick(DENIM))], () => [c('sweater', pick(SHIRT)), c('cargo_pants', null, pick(TROUSER))],
    () => [c('sweater', pick(SHIRT)), c(pick(['wool_pants', 'loose_pants']), null, pick(TROUSER))], () => [c('plain_tee', pick(SHIRT)), c(pick(['wool_pants', 'loose_pants', 'cargo_pants']), null, pick(TROUSER))],
    () => [c('polo', pick(SHIRT)), c('wool_pants', null, pick(TROUSER))], () => [c('camisole', pick(SHIRT)), c(pick(['wool_pants', 'loose_pants']), null, pick(TROUSER))], 
  ],
};
const SKIRTS = [() => [c('blouse_skirt', null, null)], () => [c('sweater', pick(SHIRT)), c('long_skirt', null, pick(TROUSER))], () => [c('plain_tee', pick(SHIRT)), c('knee_skirt', null, pick(TROUSER))]]; // for people who stay on their feet
// Under 18: only clothes that cover the trunk, shoulders and thighs (see minors.js), in brighter colours for the youngest.
const BRIGHT = ['#c8372d', '#2f6fb7', '#e0a526', '#3f9a57', '#d9679a', '#7a55a8', '#e67b35', '#39a6a3', '#e6e2da', '#26345c'];
const SLEEPER = ['#dfe7ee', '#f0dfae', '#cfe0cf', '#e9cdd3', '#c9cfe6', '#e6e2da', '#e8c9a8', '#bcd9d8'], sleeper = () => { const h = pick(SLEEPER); return [c('longsleeve_jeans', h, h)]; }; // one soft piece, bare feet
const childClothes = (age, sex) => { if (isInfant(age)) return sleeper(); const hue = () => pick(age < 12 ? BRIGHT : SHIRT), legs = () => pick(age < 12 && rnd() < 0.4 ? TROUSER : DENIM); return pick([
  () => [c('tee_jeans', hue(), legs())], () => [c('longsleeve_jeans', hue(), legs())], () => [c('white_tee_jeans', hue(), legs())], () => [c('striped_shirt_jeans', null, legs())], () => [c('sweater', hue()), c('cargo_pants', null, pick(TROUSER))],
  ...(age < 7 ? [() => [c('overalls', null, pick(['#3c4a5c', '#8a4a3a', '#2f4a3a', '#6b5a8a']))]] : [() => [c('denim_shirt_jeans', hue(), legs())]]), ...(sex === 'female' ? [() => [c('w_tee_jeans', hue(), legs())], () => [c('w_tee_jeans', hue(), legs())], () => [c('sweater', hue()), c('loose_pants', null, pick(TROUSER))]] : []), ])(); };
const childHair = (age, sex, curly) => isInfant(age) ? (rnd() < 0.6 ? 'buzz' : 'crew') : curly ? (sex === 'female' ? weighted({ puffs: 30, round_afro: 15, cornrows: 20, braid_bun: 20, ponytail01: 15 }) : weighted({ buzz: 30, coils: 35, curly_fade: 15, round_afro: 10, cornrows: 10 })) : sex === 'female' ? (age < 3 ? pick(['pixie', 'curls', 'blunt_bob_with_bangs']) : pick(['long01', 'ponytail01', 'ponytail01', 'inverted_bob', 'blunt_bob_with_bangs', 'blunt_bob', 'braid_bun'])) : pick(['crop', 'crop', 'side_part', 'side_part', 'curls', 'crew', ...(age > 5 ? ['fade'] : [])]);
// No style here covers an eye (tested): pupils always have to be in view.
export const HAIR = { // crew, crop, fade, side_part, pixie, curls, curly_fade, coils and round_afro are grown in cuts.js
  curlyWoman: { round_afro: 24, coils: 14, braid_bun: 20, cornrows: 14, puffs: 6, ponytail01: 10, updo: 6, buzz: 6 }, curlyMan: { buzz: 24, coils: 26, curly_fade: 24, round_afro: 10, crew: 9, cornrows: 7 },
  woman: ['long01', 'ponytail01', 'ponytail01', 'blunt_bob_with_bangs', 'inverted_bob', 'blunt_bob', 'curled_bob', 'loose_long', 'loose_long', 'long01', 'updo', 'swept_back', 'pixie', 'curls', 'braid_bun'], olderWoman: ['swept_back', 'pixie', 'pixie', 'curls', 'curls', 'curled_bob', 'inverted_bob', 'updo', 'blunt_bob', 'ponytail01'],
  man: ['crew', 'crop', 'crop', 'fade', 'fade', 'side_part', 'side_part', 'curls', 'short04', 'buzz'], olderMan: ['crew', 'crew', 'crop', 'side_part', 'side_part', 'short04', 'buzz'],
};
const FEET = { male: ['brown_shoes', 'worn_shoes', 'loafers', 'runners', 'trainers', 'ankle_boots'], female: ['runners', 'trainers', 'flats', 'worn_shoes', 'ankle_boots'] };
export const FACE = ['nose/nose-hump', 'nose/nose-scale-vert', 'nose/nose-scale-horiz', 'nose/nose-width1', 'nose/nose-width2', 'nose/nose-width3', 'nose/nose-volume', 'nose/nose-scale-depth', 'nose/nose-nostrils-width', 'chin/chin-width', 'chin/chin-height', 'chin/chin-prominent', 'chin/chin-jaw-drop', 'mouth/mouth-scale-horiz', 'mouth/mouth-lowerlip-volume', 'mouth/mouth-upperlip-volume', 'mouth/mouth-lowerlip-height', 'forehead/forehead-scale-vert', 'forehead/forehead-nubian', 'head/head-scale-horiz', 'head/head-scale-vert', 'cheek/l-cheek-volume', 'cheek/l-cheek-bones', 'cheek/l-cheek-inner', 'eyes/l-eye-scale', 'eyes/l-eye-height2', 'eyes/l-eye-bag', 'ears/l-ear-scale', 'ears/l-ear-lobe', 'ears/l-ear-flap', 'neck/neck-scale-horiz', 'neck/neck-double'];
export const SHAPE = ['head/head-oval', 'head/head-round', 'head/head-rectangular', 'head/head-square', 'head/head-triangular', 'head/head-invertedtriangular', 'head/head-diamond'];
export const ENDS = [['decr', 'incr'], ['in', 'out'], ['down', 'up'], ['backward', 'forward']];

/* ---------- dressed for the day ----------
   setting: { place, season: 'winter' | 'spring' | 'summer' | 'autumn', cold, weather: 'clear' | 'cloudy' | 'rain' | 'snow' | 'indoor', swim }. Everything is optional. headwear: patients may wear hats, hijabs and turbans too, once the game can take them off (h.takeOff).
   Hats, scarves and gloves are for people nobody examines: on a patient they would hide the head, neck and nail beds, which the game treats as always in view. The same goes for tall boots, which stay over the shin when a trouser leg is rolled up. */
const COAT = ['#d9d4c8', '#a8493a', '#9db3c4', '#1f3f66', '#7d1f24', '#2f5b3c', '#26282c', '#26282c', '#48583a', '#57302c', '#334a8a', '#6f7f8a', '#8a6f52', '#3b7f86', '#5b3b6e', '#c98a2b'], RAIN = ['#d8b14a', '#1f3f66', '#3b7f86', '#7d1f24', '#48583a', '#26282c', '#334a8a', '#b7597a'], WOOL = ['#7d1f24', '#1f3f66', '#26282c', '#6f7f8a', '#c98a2b', '#2f5b3c', '#d9d4c8', '#b7597a', '#5b3b6e', '#8a6f52'];
const WARM = [() => [c('sweater', pick(SHIRT)), legs()], () => [c('hoodie', pick(SHIRT)), legs()], () => [c('longsleeve_jeans', pick(SHIRT), pick(DENIM))], () => [c('denim_shirt_jeans', pick(SHIRT), pick(DENIM))], () => [c('button_shirt', pick(SHIRT)), legs()], () => [c('field_jacket_jeans', null, pick(DENIM))], () => [c('cardigan'), legs()], () => [c('sweater', pick(SHIRT)), legs()]];
const legs = () => pick([() => c('jeans', null, pick(DENIM)), () => c('jeans', null, pick(DENIM)), () => c('cargo_pants', null, pick(TROUSER)), () => c('work_trousers', null, pick(TROUSER))])();
/* People at work, by place: the share of them, what they wear, and what they do. Hard hats come off patients. */
const vest = () => c(pick(['vest_orange', 'vest_lime'])), jobs = {
  site: [1, 'construction worker', () => [pick([() => c('sweater', pick(SHIRT)), () => c('plain_tee', pick(SHIRT)), () => c('button_shirt', pick(SHIRT))])(), pick([() => c('jeans', null, pick(SLIM)), () => c('work_trousers', null, pick(TROUSER)), () => c('cargo_pants', null, pick(TROUSER))])(), c('work_boots'), vest()], () => c('hard_hat', pick(['#f2f2ee', '#f2f2ee', '#e9c21c', '#d8621f', '#2c5fa8']))],
  subway: [0.3, 'transit worker', () => [c('button_shirt', '#33415c'), c('cargo_pants', null, '#22262e'), c('work_boots'), vest()], () => (rnd() < 0.5 ? c('cap', '#22262e') : null)],
  pool: [0.4, 'lifeguard', () => [c('w_tee_shorts', '#c8372d', '#26282c'), c('trainers')], () => null],
};
const HELMET = { bike: 'bike_helmet', bikeCracked: 'bike_helmet_cracked', hockey: 'hockey_helmet', hockeyCracked: 'hockey_helmet_cracked', openFace: 'open_helmet', openFaceCracked: 'open_helmet_cracked', fullFace: 'full_helmet', fullFaceCracked: 'full_helmet_cracked' }, HELMETS_IN = ['#c8372d', '#1f3f66', '#26282c', '#e6e2da', '#2f6fb7', '#39a6a3', '#d8621f'];
/** Head coverings people wear for their faith: only on people nobody has to examine, since the game can't take them off yet. */
function covering(kin, sex, age, role, may) {
  if ((role === 'patient' && !may) || age < 12) return null; const p = rnd();
  if (sex === 'female') return p < ({ mideast: 0.45, african: 0.18, southasian: 0.18, asian: 0.04 }[kin] ?? 0) ? c('headscarf', pick(['#26282c', '#5b3b6e', '#8a6f52', '#d9d4c8', '#1f3f66', '#3b7f86', '#b7597a', '#6f7f8a', '#7d1f24'])) : null;
  if (kin === 'southasian' && age > 15 && p < 0.3) return c('turban', pick(['#26282c', '#1f3f66', '#c98a2b', '#7d1f24', '#d8621f', '#334a8a', '#e6e2da']));
  return p < ({ european: 0.03, mideast: 0.05 }[kin] ?? 0) ? c('kippah', pick(['#26282c', '#1f3f66', '#6f7f8a', '#57302c'])) : null;
}
const seasonOf = (s) => (s.cold || s.weather === 'snow' ? 'winter' : s.season ?? 'summer');
const COATS = /^(parka|puffer|rain_jacket|hivis_jacket)$/, SMOOTH = /^(sweater|plain_tee)$/;
const LEATHER = { worn_shoes: ['#4a4038', '#26282c', '#3a2c22', '#2b3440', '#5d5f62'], brown_shoes: ['#5a3a24', '#6b4429', '#3f2a1c'] };
const SHOES = /shoes|boots|runners|trainers|loafers|flats/;
/** Changes an outfit to suit the day. Children keep to what minors.js allows. */
function dressFor(clothes, s, { role, kid, age, headed }) {
  const when = seasonOf(s), inside = s.weather === 'indoor', wet = s.weather === 'rain', seen = role === 'patient', hatless = seen && !s.headwear, shoes = (id, col = null) => [...clothes.filter((x) => !SHOES.test(x.id)), c(id, col)], add = (...a) => { clothes = [...clothes, ...a]; };
  if (isInfant(age)) return !inside && (when === 'winter' || wet) ? [...clothes, c('puffer', pick(SLEEPER))] : clothes; // carried or lying down, so no shoes
  if (s.swim) return clothes;
  if (when !== 'summer' || wet) { if (/shorts|skirt|camisole|tee|polo|overalls/.test(clothes.map((x) => x.id).join()) && !(inside && rnd() < 0.4)) clothes = [...pick(WARM)(), ...clothes.filter((x) => SHOES.test(x.id))]; }
  if (kid && !(fullyDressed(clothes) && clothes.every((x) => allowed(x.id)))) clothes = childClothes(age, 'male').concat(clothes.filter((x) => /^(runners|trainers|worn_shoes)$/.test(x.id)));
  if (inside) return clothes; if (when !== 'summer' || wet) clothes = clothes.map((x) => (x.id === 'flats' ? c('ankle_boots') : x));
  if (when === 'winter') {
    if (/hoodie|cardigan|field_jacket|business_suit/.test(clothes[0].id)) clothes = [c('sweater', pick(SHIRT)), c('jeans', null, pick(SLIM)), ...clothes.filter((x) => SHOES.test(x.id))]; // nothing bulky under a coat
    const boot = pick(kid ? ['winter_boots', 'winter_boots', 'work_boots'] : ['winter_boots', 'work_boots', 'work_boots', 'ankle_boots']).replace(seen ? 'winter_boots' : '-', 'work_boots'); if (boot === 'winter_boots') clothes = [c('sweater', pick(kid && age < 12 ? BRIGHT : SHIRT)), c('jeans', null, pick(SLIM))]; // tall boots go over slim jeans
    clothes = shoes(boot); add(c(pick(['parka', 'parka', 'puffer']), pick(kid && age < 12 ? BRIGHT : COAT)));
    if (!hatless && !headed && rnd() < 0.8) add(c(pick(['knit_hat', 'knit_hat', 'slouchy_hat', 'earflap_hat']), null)); for (const x of clothes) if (/knit_hat|slouchy_hat/.test(x.id)) x.top = pick(WOOL);
    if (!seen) { if (rnd() < 0.7) add(c('gloves', pick(WOOL))); if (headed !== 'headscarf' && rnd() < 0.45) add(c('scarf', pick(WOOL))); }
  } else if (wet) {
    if (rnd() < 0.7) { if (/hoodie|cardigan|field_jacket|business_suit/.test(clothes[0].id)) clothes = [c('sweater', pick(SHIRT)), c('jeans', null, pick(SLIM)), ...clothes.filter((x) => SHOES.test(x.id))]; add(c('rain_jacket', pick(RAIN))); }
    if (rnd() < 0.4 && !kid) clothes = shoes(pick(['work_boots', 'ankle_boots'])); if (!hatless && !headed && rnd() < 0.25) add(c('cap', pick(SHIRT)));
  } else if (!hatless && !headed && rnd() < (when === 'summer' ? 0.16 : 0.2)) add(when === 'summer' || rnd() < 0.5 ? c('cap', pick(SHIRT)) : pick([() => c('knit_hat', pick(WOOL)), () => c('flat_cap')])());
  if (clothes.some((x) => COATS.test(x.id)) && !SMOOTH.test(clothes[0].id)) clothes = [c(kid || when === 'winter' || rnd() < 0.5 ? 'sweater' : 'plain_tee', clothes[0].top ?? pick(SHIRT)), c('jeans', null, clothes[0].bottom ?? pick(SLIM)), ...clothes.filter((x) => SHOES.test(x.id) || COATS.test(x.id) || /hat$|cap$|scarf|gloves/.test(x.id))]; // other collars poke through a coat's
  return clothes;
}

// How you'd point someone out before you know their name: "Red sweater, could you call 911?"
const HUES = { '#d9e021': 'Yellow', '#e8641c': 'Orange', '#1f3f66': 'Navy', '#7d1f24': 'Dark red', '#2f5b3c': 'Green', '#d9d4c8': 'Cream', '#26282c': 'Black', '#c98a2b': 'Mustard', '#5b3b6e': 'Purple', '#6f7f8a': 'Grey', '#a8493a': 'Rust', '#3b7f86': 'Teal', '#e6e2da': 'White', '#8a6f52': 'Brown', '#b7597a': 'Pink', '#48583a': 'Olive', '#9db3c4': 'Pale blue', '#d8b14a': 'Yellow', '#334a8a': 'Blue', '#57302c': 'Maroon', '#c8372d': 'Red', '#2f6fb7': 'Blue', '#e0a526': 'Yellow', '#3f9a57': 'Green', '#d9679a': 'Pink', '#7a55a8': 'Purple', '#e67b35': 'Orange', '#39a6a3': 'Turquoise', '#26345c': 'Navy' };
const WORN = { tee_jeans: 'T-shirt', white_tee_jeans: 'T-shirt', longsleeve_jeans: 'top', denim_shirt_jeans: 'shirt', w_tee_jeans: 'T-shirt', w_tee_shorts: 'T-shirt', polo: 'polo shirt', sweater: 'sweater', plain_tee: 'T-shirt', camisole: 'tank top', hoodie: 'hoodie', button_shirt: 'shirt', parka: 'winter coat', puffer: 'puffy jacket', rain_jacket: 'raincoat', hivis_jacket: 'safety jacket' };
const OVER = { vest_orange: 'Orange vest', vest_lime: 'Yellow vest' };
const PLAIN = { striped_shirt_jeans: 'Striped shirt', field_jacket_jeans: 'Green jacket', business_suit: 'Dark suit', overalls: 'Overalls', cardigan: 'Blue cardigan', blouse_skirt: 'Striped blouse', white_tee_jeans: 'White T-shirt' };
const outer = (clothes) => clothes.find((x) => /^vest|parka|puffer|jacket$/.test(x.id)) ?? clothes[0];
const describe = (x) => OVER[x.id] ?? (x.top ? `${HUES[x.top] ?? 'Dark'} ${WORN[x.id] ?? 'top'}` : PLAIN[x.id] ?? 'Bystander');

/* ---------- nobody dressed alike ----------
   People near each other never wear the same garment in the same colour. The last dozen made are remembered, and a newcomer is thought up again until they differ. */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), close = (a, b) => { if (!a || !b) return a === b; const p = rgb(a), q = rgb(b), d = p.map((v, i) => v - q[i]); return Math.hypot(d[0] * 0.9, d[1] * 1.2, d[2] * 0.8) < 42; };
const KIND = { tee_jeans: 'tee', white_tee_jeans: 'tee', w_tee_jeans: 'tee', w_tee_shorts: 'tee', plain_tee: 'tee', polo: 'tee', camisole: 'tee', longsleeve_jeans: 'long', sweater: 'long', hoodie: 'hoodie', denim_shirt_jeans: 'shirt', button_shirt: 'shirt', parka: 'coat', puffer: 'coat', rain_jacket: 'coat', hivis_jacket: 'coat' };
const LEGS = /^(jeans|cargo_pants|work_trousers|wool_pants|loose_pants|long_skirt|knee_skirt)$/, UNIFORM = /^(vest_|hivis|hard_hat|work_boots)/;
/** What shows of an outfit from a few steps off: [kind, colour, how much it matters]. A coat hides the top. */
export function seenOf(look) {
  const out = [], coat = look.clothes.some((x) => COATS.test(x.id)); for (const { id, top, bottom } of look.clothes) {
    if (UNIFORM.test(id)) continue; if (LEGS.test(id)) { out.push([/skirt/.test(id) ? 'skirt' : 'legs', bottom ?? id, 2]); continue; } if (SHOES.test(id)) continue;
    if (/hat$|cap$|scarf$|turban/.test(id)) { out.push([id, top ?? id, 1]); continue; } if (!(coat && !COATS.test(id))) out.push([top ? KIND[id] ?? id : id, top ?? id, 3]); if (/_(jeans|shorts)$/.test(id)) out.push(['legs', bottom ?? id, 2]);
  } return out;
}
const same = (a, b) => (/^#/.test(a) && /^#/.test(b) ? close(a, b) : a === b);
/** How alike two people are dressed: 0 is not at all. */
export function alike(a, b) { let n = 0; const B = seenOf(b); for (const [k, h, w] of seenOf(a)) { if (B.some(([K, H]) => K === k && same(h, H))) n += w; else if (w === 3 && B.some(([, H, W]) => W === 3 && same(h, H))) n += 0.5; } if ((a.hair ?? 0) === (b.hair ?? 0) && (!a.hair || close(a.hairColor, b.hairColor))) n += 0.3; if (a.clothes[0].id === b.clothes[0].id && !a.clothes.some((x) => COATS.test(x.id))) n += 0.4; return n; }
const HATS = /hat$|cap$|scarf$/, PAINT = [[/parka|puffer/, COAT], [/rain_jacket/, RAIN], [HATS, WOOL], [/./, SHIRT]], gap = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
/** Dyes whatever clashes with the people nearby. Uniforms, shoes and patterned clothes stay as they are. */
function dye(p, others, young) {
  const taken = others.flatMap(seenOf), fresh = (list, old, w) => { const T = taken.filter(([, h, W]) => W === w && /^#/.test(h)).map((x) => x[1]); if (!old || !T.some((h) => close(h, old))) return old; const k = Math.floor(rnd() * list.length), L = [...list.slice(k), ...list.slice(0, k)], least = (x) => Math.min(...T.map((h) => gap(h, x))); return L.find((x) => !T.some((h) => close(h, x))) ?? L.reduce((a, x) => (least(x) > least(a) ? x : a)); };
  p.look.clothes = p.look.clothes.map((x) => (UNIFORM.test(x.id) || SHOES.test(x.id) || /gloves|turban|headscarf|kippah/.test(x.id) ? x : LEGS.test(x.id) ? { ...x, bottom: fresh(x.id === 'jeans' ? SLIM : [...TROUSER, '#8d979c', '#a89878', '#5a2f2c', '#35506b'], x.bottom, 2) } : { ...x, top: fresh(young && !HATS.test(x.id) ? BRIGHT : PAINT.find(([re]) => re.test(x.id))[1], x.top, HATS.test(x.id) ? 1 : 3), bottom: /_(jeans|shorts)$/.test(x.id) ? fresh(DENIM, x.bottom, 2) : x.bottom }));
  p.short = describe(outer(p.look.clothes)); return p;
}
/** Makes people up until one differs from everyone in a list (nearest first), then dyes what still clashes. */
function unlike(others, make) {
  const was = last, score = (p) => others.reduce((m, q, j) => Math.max(m, alike(p.look, q) * (j < 6 ? 1 : 0.8)), 0); let best, least = Infinity;
  for (let i = 0; i < 24 && least > 0.5; i++) { last = was; const p = make(), n = score(p); if (n < least) { least = n; best = p; } } if (least < 1) return best;
  const q = dye({ ...best, look: { ...best.look } }, others.slice(0, 7), best.age < 12); return score(q) < least ? q : best;
}
const near = []; let last = {};
export function makePerson(o = {}) {
  if (o.look?.clothes || o.role === 'medic' || isInfant(o.age ?? 30)) return invent(o); const p = unlike(near, () => invent(o)); near.unshift(p.look); near.length = Math.min(near.length, 12); return p;
}
function invent(o) {
  const role = o.role ?? 'patient', setting = o.setting ?? scene, kid = o.age != null && isMinor(o.age), sex = o.sex ?? pick(['female', 'male']); let kin = o.kin ?? weighted(COMMON); if (!o.kin && kin === last.kin && rnd() < 0.5) kin = weighted(COMMON);
  let age = o.age ?? Math.round(role === 'medic' ? between(24, 52) : weighted({ young: 40, mid: 30, old: 30 }) === 'old' ? between(62, 88) : setting.place === 'site' ? between(20, 62) : between(18, 62)); if (setting.place === 'site' && o.age == null) age = Math.min(age, 64);
  const from = NAMES[kin], other = NAMES[rnd() < 0.14 ? pick(Object.keys(NAMES)) : kin], name = o.name ?? `${pick(from[sex])} ${pick(other.last)}`;
  const S = SKIN[kin] + (sex === 'female' ? 'f' : 'm') + '_', band = age < 38 ? 'y' : age < 60 ? 'm' : 'o'; let skin = S + band;
  if (kin === 'european' && sex === 'female' && age < 40 && rnd() < 0.35) skin = 'cf_f'; if (kin === 'european' && sex === 'male' && age > 34 && age < 62 && rnd() < 0.4) skin = 'cm_s';
  if (kin === 'southasian' && sex === 'female' && age < 45 && rnd() < 0.6) skin = 'if_y'; if (/latin|mideast/.test(kin) && sex === 'male' && age < 45 && rnd() < 0.5) skin = 'im_b';
  if (kid) { const soft = age < 14 || sex === 'female'; skin = kin === 'southasian' ? (soft ? pick(['if_y', 'cf_m']) : 'cm_y') : soft ? (SKIN[kin] === 'c' ? pick(kin === 'european' ? ['cf_f', 'cf_y', 'cf_m'] : ['cf_y', 'cf_m']) : SKIN[kin] + 'f_y') : SKIN[kin] + 'm_y'; } // no stubble or lines
  const tint = /if_y|im_b/.test(skin) ? pick(['#ffffff', '#eee1d6', '#dccdc0']) : pick(TINT[kin]);
  const race = Object.fromEntries(['caucasian', 'african', 'asian'].map((k) => [k, Math.max(0, (MIX[kin][k] ?? 0) + between(-0.12, 0.12))])), sum = race.caucasian + race.african + race.asian; for (const k in race) race[k] /= sum;
  const face = []; for (const k of FACE) { if (rnd() < 0.35) continue; const w = between(-0.75, 0.75); for (const n of k.includes('/l-') ? [k, k.replace('/l-', '/r-')] : [k]) for (const e of ENDS) face.push([`${n}-${e[w > 0 ? 1 : 0]}`, Math.abs(w)]); }
  if (rnd() < 0.75) face.push([pick(SHAPE), between(0.25, 0.8)]);
  const greying = Math.max(0, Math.min(1, (age - between(38, 62)) / 28)), eyes = kin === 'european' ? weighted({ brown: 30, brownlight: 18, blue: 22, grey: 12, green: 10, lightblue: 8 }) : weighted({ brown: 80, brownlight: 20 });
  const bald = !kid && sex === 'male' && rnd() < (age > 50 ? 0.32 : 0.04), curly = kin === 'african';
  const hair = bald ? null : kid ? childHair(age, sex, curly) : sex === 'female' ? (curly ? weighted(HAIR.curlyWoman) : pick(age > 62 ? HAIR.olderWoman : HAIR.woman)) : curly ? weighted(HAIR.curlyMan) : pick(age > 55 ? HAIR.olderMan : HAIR.man);
  const head = o.look?.clothes ? null : o.helmet ? c(HELMET[o.helmet] ?? o.helmet, pick(/Cracked|_cracked/.test(o.helmet) ? HELMETS_IN.filter((x) => x !== '#26282c') : HELMETS_IN)) /* a crack has to show */ : covering(kin, sex, age, role, setting.headwear), shown = !head || !/headscarf|turban/.test(head.id);
  const beard = head?.id === 'turban' ? 'full_beard' : role !== 'medic' && sex === 'male' && age > 21 && rnd() < 0.26 ? pick(['short_beard', 'short_beard', 'short_beard', 'full_beard', 'goatee', 'moustache']) : null;
  const hairColor = pick(kin === 'european' ? LIGHTHAIR : DARKHAIR), feet = pick(FEET[sex]);
  let clothes = role === 'medic' ? [c('polo', '#141d33'), c('cargo_pants', null, '#12161f'), c('black_shoes')] : pick(role === 'bystander' && sex === 'female' && !o.seated && rnd() < 0.4 ? SKIRTS : OUTFIT[sex])();
  if (kid) clothes = childClothes(age, sex);
  if (isInfant(age) && kid) void 0; else if (kid) clothes.push(c(pick(['runners', 'trainers', 'worn_shoes']))); else if (role !== 'medic') clothes.push(clothes[0].id === 'business_suit' ? c('black_shoes') : c(feet, feet === 'flats' && rnd() < 0.5 ? pick(TROUSER) : null));
  if (role === 'medic') { if (seasonOf(setting) === 'winter' && setting.weather !== 'indoor') clothes = [c('sweater', '#141d33'), ...clothes.slice(1, 2), c('work_boots'), c('hivis_jacket', '#1b2744', '#d3d6d8'), ...(rnd() < 0.6 ? [c('knit_hat', '#26282c')] : [])]; } else clothes = dressFor(clothes, setting, { role, kid, age, headed: head?.id });
  const J = role === 'patient' && setting.place !== 'site' ? null : jobs[setting.place], worker = J && role !== 'medic' && age >= 18 && age < 68 && rnd() < J[0] ? J : null;
  if (worker) { clothes = worker[2](); const cold = seasonOf(setting) === 'winter' && setting.weather !== 'indoor', on = (role !== 'patient' || setting.headwear) && !head && worker[3](); if (cold || (setting.weather === 'rain' && setting.place === 'site')) clothes = [c('sweater', pick(SHIRT)), ...clothes.slice(1, -1), c('hivis_jacket', pick(['#d9e021', '#e8641c']), '#d3d6d8')]; if (on) clothes.push(on); }
  if (head) { clothes = [...clothes.filter((x) => !/hat$|cap$/.test(x.id)), head]; }
  const look = {
    skin, tint, race, face, muscle: Math.max(0.12, Math.min(0.95, bell(age > 65 ? 0.4 : sex === 'male' ? 0.58 : 0.45, 0.17))), weight: Math.max(0.18, Math.min(1, bell(0.52, 0.27))),
    tall: between(-0.55, 0.55), height: bell(sex === 'male' ? 1.76 : 1.625, 0.055) - Math.max(0, age - 60) * 0.0012,
    hair: !shown ? (role === 'patient' ? (head.id === 'turban' ? 'updo' : kin === 'african' ? pick(['braid_bun', 'cornrows']) : pick(['updo', 'ponytail01'])) : null) : hair === 'buzz' ? null : head && /puffs|bun|updo|long|pony/.test(hair ?? '') ? (o.helmet && sex === 'female' && /long|pony/.test(hair) ? 'ponytail01' : curly ? 'coils' : 'crop') : hair, bald: head?.id === 'headscarf' && role !== 'patient' ? true : bald && shown, hairColor, grey: greying, beard, brow: pick(['eyebrow001', 'eyebrow003', 'eyebrow005', 'eyebrow008', 'eyebrow009', 'eyebrow012']), eyes, glasses: rnd() < (age > 45 ? 0.35 : 0.14) ? pick(['frame_glasses', 'slim_glasses', 'square_glasses', 'round_glasses']) : null, glassesColor: pick(['#161514', '#8d8f93', '#a08040', '#6d2f55', '#4b2f1e', '#5a5e63', '#5b1f24', '#1d2b45']), clothes,
  };
  if (kid) { look.height = childHeight(age, sex) * between(0.955, 1.045); look.muscle = between(0.35, 0.5); look.brow = pick(['eyebrow001', 'eyebrow005', 'eyebrow008']); look.weight = Math.max(0.3, Math.min(0.75, bell(0.42, 0.12))); if (isInfant(age)) { look.weight = between(0.5, 0.75); look.brow = 'eyebrow005'; } if (age < 4) look.glasses = null; else if (rnd() > 0.5) look.glasses = null; }
  const out = { ...look, ...o.look }; if (kid && !(fullyDressed(out.clothes) && out.clothes.every((x) => allowed(x.id)))) out.clothes = clothes; // whatever was asked for
  if (!o.look?.hair && out.clothes.some((x) => /hat$|cap$|helmet/.test(x.id)) && /long|bob|puffs|cornrows|bun/.test(out.hair ?? '')) out.hair = curly ? 'coils' : 'ponytail01'; // pressed under a hat, long loose hair looks torn
  out.clothes = out.clothes.map((x) => (LEATHER[x.id] && !x.top ? { ...x, top: pick(LEATHER[x.id]) } : x)); last = { kin }; return { name, sex, age, kin, job: worker?.[1] ?? null, short: isInfant(age) ? 'Baby' : describe(outer(out.clothes)), ...o, look: out };
}

/* People are prepared ahead of time, so a new one can step in at once. */
/** n people for the crowd in the distance, dressed for a place and its weather, no two alike. Loaded and ready to photograph. */
export async function crowdOf(setting = {}, n = 12) {
  const out = []; for (let i = 0; i < n; i++) out.push(unlike(out.map((p) => p.look).reverse(), () => invent({ role: 'bystander', sex: i % 2 ? 'female' : 'male', setting })));
  await Promise.all(out.map((p) => loadLook(p.look))); return out;
}
let scene = {}, turn = 0; // what everyone made up from now on dresses for
/** Say where and when the next call is, before anyone is taken from nextPerson. Wait for it, and people dressed for it are ready. */
export async function setScene(setting = {}) {
  const same = JSON.stringify(setting) === JSON.stringify(scene); scene = setting; if (same && ready.patient.length) return; turn++; for (const k in ready) ready[k].length = coming[k] = 0; near.length = 0;
  await Promise.all(Object.entries(want).flatMap(([k, n]) => Array.from({ length: n }, () => prepare(k)))); for (const k in used) delete used[k];
}
const ready = { patient: [], bystander: [], medic: [] }, want = { patient: 2, bystander: 5, medic: 2 }, keep = { ...want, bystander: 2 }; // two bystanders and three who gather round; afterwards a couple in hand
const coming = { patient: 0, bystander: 0, medic: 0 }; // on their way, so nobody is made twice over
async function prepare(role) { const t = turn; coming[role]++; try { const p = makePerson({ role }); await loadLook(p.look); if (t === turn) ready[role].push(p); } finally { if (t === turn) coming[role]--; } }
function refill() { for (const k in keep) for (let i = ready[k].length + coming[k]; i < keep[k]; i++) prepare(k).catch(() => {}); }
export async function loadPeople(url, onProgress = () => {}) {
  await loadLibrary(url, (p) => onProgress(p * 0.7)); let n = 0; const all = Object.entries(want).flatMap(([k, c]) => Array.from({ length: c }, () => k));
  await Promise.all(all.map((k) => prepare(k).then(() => onProgress(0.7 + (0.3 * ++n) / all.length)))); if (!ready.patient.length) throw new Error('nobody loaded');
}
const used = {};
/** Someone who is already loaded. If more are wanted than were made ready, a new person is put together from what is loaded: never the same one twice. */
export function nextPerson(role = 'patient') { const p = ready[role].shift() ?? another(role); (used[role] ??= []).unshift(p); used[role].length = Math.min(used[role].length, 8); setTimeout(refill, 50); return p; }
function another(role) {
  const all = used[role]; if (!all?.length) return null; if (role === 'medic') return invent({ role, look: all[all.length - 1].look });
  return unlike(all.map((p) => p.look), () => { const b = pick(all), { skin, hair, bald, beard, brow, eyes, glasses } = b.look, { clothes } = pick(all.filter((q) => q.sex === b.sex)).look; return dye(invent({ role, kin: b.kin, sex: b.sex, age: b.age, look: { skin, hair, bald, beard, brow, eyes, glasses, clothes, hairColor: pick(b.kin === 'european' ? LIGHTHAIR : DARKHAIR) } }), all.map((p) => p.look)); });
}
