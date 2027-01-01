// Anyone under 18 stays fully clothed, always. The rule lives here and body.js applies it, whatever calls it. No graphics.
// 1. Only the clothes listed here can be worn, and they must cover the trunk, shoulders and thighs.
// 2. A child's body is built without any skin there. Hiding or cutting the clothes could not show it, because it doesn't exist.
// 3. Clothes can't be cut off. Only a sleeve, trouser leg, glove or shoe can be moved, to show the parts in SHOW.
export const ADULT = 18;
/** The youngest body there is: three months. Under a year someone counts as an infant. */
export const INFANT = 0.25;
export const isInfant = (age) => age < 1;
/** Unknown ages count as under 18. */
export const isMinor = (age) => !(age >= ADULT);
/** The only covered parts that may ever be shown on a child, with clothes on. */
export const SHOW = ['forearmL', 'forearmR', 'handL', 'handR', 'shinL', 'shinR', 'footL', 'footR'];
export const mayShow = (age, region) => !isMinor(age) || SHOW.includes(region);

/** Clothes that fully cover the trunk, shoulders (top) and thighs (bottom). Checked against the meshes in test/minors.test.js. */
export const TOPS = ['sweater', 'button_shirt'], BOTTOMS = ['cargo_pants', 'loose_pants', 'jeans', 'work_trousers'];
export const WHOLE = ['tee_jeans', 'white_tee_jeans', 'longsleeve_jeans', 'denim_shirt_jeans', 'striped_shirt_jeans', 'field_jacket_jeans', 'w_tee_jeans', 'overalls'];
export const EXTRAS = ['runners', 'worn_shoes', 'brown_shoes', 'loafers', 'ankle_boots', 'black_shoes', 'flats', 'trainers', 'winter_boots', 'work_boots', 'parka', 'puffer', 'rain_jacket', 'gloves', 'scarf', 'knit_hat', 'slouchy_hat', 'earflap_hat', 'flat_cap', 'cap', 'headscarf', 'kippah', 'turban', 'hard_hat', 'bike_helmet', 'bike_helmet_cracked', 'open_helmet', 'open_helmet_cracked', 'hockey_helmet', 'hockey_helmet_cracked', 'full_helmet', 'full_helmet_cracked', 'hivis_jacket'];
export const fullyDressed = (clothes) => { const ids = (clothes ?? []).map((c) => c.id), any = (l) => ids.some((i) => l.includes(i)); return any(WHOLE) || (any(TOPS) && any(BOTTOMS)); };
export const allowed = (id) => [TOPS, BOTTOMS, WHOLE, EXTRAS].some((l) => l.includes(id));

const DRAWN = /^(head|face|neck|upperArm|forearm|hand|knee|shin|foot)/;
/** May this point of a child's skin be drawn at all? y is its height on the chart: the trunk only above the collar, and only where clothes stop. */
export const drawnSkin = (region, y, cover) => DRAWN.test(region) || (/^(chest|back|shoulder)/.test(region) && y > 1.3 && cover < 2);

/** What a sleeve or trouser leg on a child is called, and what moving it shows. Anything else shows nothing. */
export function childGarment(region) {
  const k = region.replace(/[LR]$/, ''), s = region.at(-1);
  if (/forearm|hand/.test(k)) return { what: 'sleeve', regions: ['forearm' + s] };
  if (/knee|shin/.test(k)) return { what: 'trouser leg', regions: ['shin' + s] };
  if (k === 'foot') return { what: 'shoe', regions: [region] };
  return { what: /pelvis|thigh/.test(k) ? 'pants' : 'shirt', regions: [], refused: true };
}

/** Half of children this age are taller than this, in metres. Girls, boys. */
const TALL = [[0.25, 0.6, 0.615], [0.5, 0.66, 0.675], [0.75, 0.7, 0.72], [1, 0.74, 0.76], [2, 0.86, 0.87], [3, 0.95, 0.96], [4, 1.02, 1.03], [5, 1.09, 1.1], [6, 1.15, 1.16], [7, 1.21, 1.22], [8, 1.27, 1.28], [9, 1.33, 1.33], [10, 1.38, 1.38], [11, 1.45, 1.43], [12, 1.51, 1.49], [13, 1.57, 1.56], [14, 1.6, 1.64], [15, 1.62, 1.7], [16, 1.625, 1.735], [18, 1.63, 1.76]];
export function childHeight(age, sex) { const a = Math.max(INFANT, Math.min(18, age)), i = Math.max(1, TALL.findIndex((r) => r[0] >= a)), p = TALL[i - 1], q = TALL[i], k = sex === 'female' ? 1 : 2; return p[k] + ((q[k] - p[k]) * (a - p[0])) / (q[0] - p[0]); }
/** How much of each body shape goes into someone this age: a newborn's, a ten-year-old's, a young adult's. */
export function growth(age) {
  if (age >= ADULT) return { baby: 0, child: 0, grown: 1 };
  const a = Math.max(INFANT, Number.isFinite(age) ? age : 10);
  if (a <= 10) { const h = childHeight(a, 'male'), child = Math.max(0, Math.min(1, (h - 0.6) / (1.38 - 0.6))); return { baby: 1 - child, child, grown: 0 }; }
  const g = (a - 10) / 8; return { baby: 0, child: 1 - g, grown: g };
}
/** How much of the height is head (chin to crown): a fifth in a toddler, an eighth in an adult. */
const HEADS = [[0.25, 4.0], [0.5, 4.15], [1, 4.45], [2, 4.9], [3, 5.25], [5, 5.7], [8, 6.35], [11, 6.95], [14, 7.4], [18, 7.7]];
export function headShare(age) { const a = Math.max(INFANT, Math.min(18, Number.isFinite(age) ? age : 10)), i = Math.max(1, HEADS.findIndex((r) => r[0] >= a)), p = HEADS[i - 1], q = HEADS[i]; return 1 / (p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0])); }
