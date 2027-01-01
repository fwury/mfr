// The regions you palpate one click at a time, and which one a spot on the body belongs to. No graphics.
// Positions are on the body chart: metres, y up, z forward, x toward the patient's left.
import { regionOf, REGIONS } from './chart.js';

/** pair: felt with both hands at once, one on each side. tissue: what the close-up shows. */
export const SPOTS = {
  topHead: { name: 'Top of the head', tissue: 'skull' }, backHead: { name: 'Back of the head', tissue: 'skull' }, temples: { name: 'Temples', pair: 1, tissue: 'temple' },
  forehead: { name: 'Forehead', tissue: 'skull' }, orbits: { name: 'Orbits', pair: 1, tissue: 'rim' }, nasal: { name: 'Nasal bones', tissue: 'nose' },
  cheekbones: { name: 'Cheekbones', pair: 1, tissue: 'ridge' }, upperJaw: { name: 'Upper jaw', pair: 1, tissue: 'jaw' }, lowerJaw: { name: 'Lower jaw', pair: 1, tissue: 'jaw' }, behindEars: { name: 'Behind the ears', pair: 1, tissue: 'ridge' },
  cspine: { name: 'C-spine', tissue: 'spine' }, trachea: { name: 'Trachea', tissue: 'trachea' },
  collarbones: { name: 'Collarbones', pair: 1, tissue: 'rod' }, shoulders: { name: 'Shoulders', pair: 1, tissue: 'ball' }, scapulas: { name: 'Scapulas', pair: 1, tissue: 'blade' }, sternum: { name: 'Breastbone', tissue: 'plate' }, ribs: { name: 'Ribs', pair: 1, tissue: 'ribs' },
  ruq: { name: 'Right upper abdomen', tissue: 'belly' }, luq: { name: 'Left upper abdomen', tissue: 'belly' }, rlq: { name: 'Right lower abdomen', tissue: 'belly' }, llq: { name: 'Left lower abdomen', tissue: 'belly' },
  pelvisDown: { name: 'Pelvis, from the front', tissue: 'crest', at: [0.095, 0.93, 0.1] }, pelvisIn: { name: 'Pelvis, from the sides', tissue: 'crest', at: [0.175, 0.92, 0.04] },
  spine: { name: 'Spine', tissue: 'spine' },
  upperArm: { name: 'upper arm', limb: 1, tissue: 'deep' }, lowerArm: { name: 'lower arm', limb: 1, tissue: 'shaft' }, hand: { name: 'wrist and hand', limb: 1, tissue: 'small' },
  upperLeg: { name: 'upper leg', limb: 1, tissue: 'thigh' }, lowerLeg: { name: 'lower leg', limb: 1, tissue: 'shin' }, foot: { name: 'ankle and foot', limb: 1, tissue: 'small' },
};
export const spotName = (id, side) => (SPOTS[id].limb ? `${side === 'L' ? 'Left' : 'Right'} ${SPOTS[id].name}` : SPOTS[id].name);
/** What gets recorded: each side on its own where there are two. */
export const spotKey = (id, side) => (SPOTS[id].pair || SPOTS[id].limb ? id + side : id);
/* ---------- the quick touch ----------
   The rapid body survey is done in large areas, one click each. Once every area is done, or whenever the player asks, touches become the small regions above. */
export const AREAS = {
  head: { name: 'Head', of: ['temples', 'topHead', 'backHead', 'behindEars', 'forehead'] }, face: { name: 'Face', of: ['orbits', 'cheekbones', 'nasal', 'upperJaw', 'lowerJaw'] },
  neck: { name: 'Neck', of: ['trachea'] }, cspine: { name: 'C-spine', of: ['cspine'] }, collarbones: { name: 'Collarbones', of: ['collarbones'] }, shoulders: { name: 'Shoulders', of: ['shoulders'] },
  ribs: { name: 'Ribs', of: ['ribs', 'sternum'] }, abdomen: { name: 'Abdomen', of: ['ruq', 'luq', 'llq', 'rlq'] }, pelvis: { name: 'Pelvis', of: ['pelvisDown', 'pelvisIn'] }, back: { name: 'Back', of: ['scapulas', 'spine'] },
  upperArm: { limb: 1, of: ['upperArm'] }, lowerArm: { limb: 1, of: ['lowerArm'] }, hand: { limb: 1, of: ['hand'] }, upperLeg: { limb: 1, of: ['upperLeg'] }, lowerLeg: { limb: 1, of: ['lowerLeg'] }, foot: { limb: 1, of: ['foot'] },
};
/* ---------- the careful touch on the head ----------
   One click covers one of these, with both hands moving over all of it. Findings still belong to the small spots inside. glow: a middle and a radius, on both sides. */
export const HEAD_PARTS = {
  skull: { name: 'Skull', of: ['forehead', 'topHead', 'temples', 'backHead'], glow: [0, 1.645, 0.02, 0.17] }, ears: { name: 'Ears', of: ['behindEars'], glow: [0.082, 1.53, 0.02, 0.055] },
  face: { name: 'Face', of: ['orbits', 'nasal', 'cheekbones'], glow: [0.03, 1.535, 0.135, 0.062] }, jaw: { name: 'Jaw', of: ['upperJaw', 'lowerJaw'], glow: [0.028, 1.465, 0.12, 0.062] },
};
const PART = Object.fromEntries(Object.entries(HEAD_PARTS).flatMap(([k, x]) => x.of.map((s) => [s, k])));
/** Which part of the head a small spot is in, or undefined for the rest of the body. */
export const partOfHead = (id) => PART[id];
const sides = (id) => (SPOTS[id].pair ? [id + 'L', id + 'R'] : [id]);
export const partKeys = (k) => HEAD_PARTS[k].of.flatMap(sides);
/** What one careful click is called. */
export const clickName = (id, side) => (PART[id] ? HEAD_PARTS[PART[id]].name : spotName(id, side));
const HOME = Object.fromEntries(Object.entries(AREAS).flatMap(([a, x]) => x.of.map((s) => [s, a])));
/** Which area a spot is in: a key like 'ribs' or 'upperArmL'. */
// The ribs go all the way round: on someone hunched over, the sides and back of them are all you can reach.
export const areaOf = ({ id, side, region }) => (region === 'back' && id !== 'ribs' ? 'back' : AREAS[HOME[id]].limb ? HOME[id] + side : HOME[id]);
const split = (k) => { const m = /^(.*)([LR])$/.exec(k); return m && AREAS[m[1]]?.limb ? [m[1], m[2]] : [k]; };
export const areaName = (k) => { const [a, s] = split(k); return AREAS[a].limb ? spotName(a, s) : AREAS[a].name; };
/** Every palpation key inside an area, both sides where there are two. */
export const areaKeys = (k) => { const [a, s] = split(k); return AREAS[a].of.flatMap((id) => (s ? [id + s] : SPOTS[id].pair ? [id + 'L', id + 'R'] : [id])); };
/** Roughly the middle of each spot on the body chart, on the patient's left where there are two. */
export const MIDDLE = {
  topHead: [0, 1.7, 0.02], backHead: [0, 1.55, -0.1], temples: [0.075, 1.56, 0.07], forehead: [0, 1.6, 0.14], orbits: [0.035, 1.55, 0.13], nasal: [0, 1.52, 0.16], cheekbones: [0.05, 1.515, 0.12], upperJaw: [0.028, 1.494, 0.14], lowerJaw: [0.045, 1.46, 0.09], behindEars: [0.08, 1.53, 0],
  cspine: [0.05, 1.42, 0], trachea: [0, 1.4, 0.06], collarbones: [0.08, 1.345, 0.09], shoulders: [0.19, 1.34, 0.03], scapulas: [0.09, 1.28, -0.12], sternum: [0, 1.22, 0.14], ribs: [0.1, 1.17, 0.12],
  ruq: [-0.055, 1.04, 0.13], luq: [0.055, 1.04, 0.13], rlq: [-0.055, 0.97, 0.13], llq: [0.055, 0.97, 0.13], pelvisDown: [0.095, 0.93, 0.1], pelvisIn: [0.175, 0.92, 0.04], spine: [0, 1.12, -0.1],
};
/** The same for the arms and legs, on the patient's left. */
export const LIMB_MIDDLE = { upperArm: [0.245, 1.25, 0.03], lowerArm: [0.37, 1.1, 0.1], hand: [0.475, 1, 0.24], upperLeg: [0.13, 0.66, 0.07], lowerLeg: [0.18, 0.25, 0.05], foot: [0.2, 0.04, 0.12] };
/** One entry per click of a full head-to-toe, each with everything that click has to reach. */
export const CLICKS = [...Object.keys(HEAD_PARTS).map(partKeys), ...Object.entries(SPOTS).filter(([id]) => !PART[id]).flatMap(([id, s]) => (s.limb ? [[id + 'L'], [id + 'R']] : [sides(id)]))];
/** Not always possible or right: the back needs a roll, and the pelvis is squeezed only if the first press was fine. */
export const OPTIONAL = ['scapulasL', 'spine', 'pelvisIn'];

const LIMB = { shoulder: 'shoulders', upperArm: 'upperArm', forearm: 'lowerArm', hand: 'hand', thigh: 'upperLeg', shin: 'lowerLeg', foot: 'foot' }, KNEE = 0.447, ELBOW = [0.322, 1.15, 0.0];
/** The region a chart point belongs to: { id, side, region }. */
export function spotAt([x, y, z]) {
  const region = REGIONS[regionOf(x, y, z)], k = region.replace(/[LR]$/, ''), a = Math.abs(x), side = x >= 0 ? 'L' : 'R', at = (id) => ({ id, side, region });
  if (k === 'knee') return at(y > KNEE ? 'upperLeg' : 'lowerLeg');
  if (k === 'shoulder' && z < -0.035) return at('scapulas');
  if (LIMB[k]) return at(LIMB[k]);
  if (k === 'neck' && y < 1.395 && z > 0.01 && a > 0.028) return at('collarbones');
  if (k === 'neck') return at(a < 0.028 && z > 0.03 ? 'trachea' : 'cspine');
  if (k === 'face') {
    if (y > 1.572) return at(a > 0.06 ? 'temples' : 'forehead');
    if (y > 1.53) return at(a < 0.014 ? 'nasal' : a < 0.058 ? 'orbits' : 'temples');
    if (y > 1.505) return at(a < 0.019 ? 'nasal' : 'cheekbones');
    if (y > 1.484) return at(a < 0.042 ? 'upperJaw' : 'cheekbones');
    return at('lowerJaw');
  }
  if (k === 'head') {
    if (y > 1.627) return at('topHead');
    if (y < 1.5 && z > 0.035) return at('lowerJaw');
    if (a > 0.055 && y < 1.575 && z > -0.055 && z < 0.055) return at('behindEars');
    if (z > 0.03) return at(a > 0.055 ? 'temples' : 'forehead');
    return at('backHead');
  }
  if (k === 'back') return at(a < 0.035 || y < 1.08 ? 'spine' : y > 1.19 ? 'scapulas' : 'ribs');
  if (k === 'chest') return at(y > 1.325 ? 'collarbones' : a < 0.028 ? 'sternum' : 'ribs');
  if (k === 'pelvis') return at(a > 0.12 || z < 0.03 ? 'pelvisIn' : 'pelvisDown');
  if (a > 0.1 && y > 1.07) return at('ribs');
  return at((x >= 0 ? 'l' : 'r') + (y > 1.004 ? 'u' : 'l') + 'q');
}
/** Everywhere an injury at a chart point can be felt. A joint belongs to the regions on both sides of it. */
export function feltAt(rest) {
  const { id, side, region } = spotAt(rest), d = Math.hypot(Math.abs(rest[0]) - ELBOW[0], rest[1] - ELBOW[1], rest[2] - ELBOW[2]);
  if (region.startsWith('knee')) return ['upperLeg' + side, 'lowerLeg' + side];
  if (/^(upper|lower)Arm$/.test(id) && d < 0.055) return ['upperArm' + side, 'lowerArm' + side];
  return [spotKey(id, side)];
}
/** What a hand slid underneath reaches: nothing it can feel properly under the trunk. */
export function spotUnder({ id, side, region }) {
  if (/^(head|face)$/.test(region)) return 'backHead'; if (region === 'neck') return 'cspine';
  return SPOTS[id].limb ? id : null;
}
/** How far along a limb a chart point is, from 0 at the top to 1 at the bottom, or null. */
export function along(id, [x, y, z]) {
  const a = Math.abs(x), arm = (A, B) => { const d = B.map((v, i) => v - A[i]), l = d.reduce((s, v) => s + v * v, 0); return [a, y, z].reduce((s, v, i) => s + (v - A[i]) * d[i], 0) / l; };
  const t = { upperArm: () => arm([0.19, 1.32, 0.015], [0.313, 1.166, 0.013]), lowerArm: () => arm([0.313, 1.166, 0.013], [0.431, 1.062, 0.176]), upperLeg: () => (0.8 - y) / (0.8 - KNEE), lowerLeg: () => (KNEE - y) / (KNEE - 0.09) }[id]?.();
  return t === undefined ? null : Math.max(0, Math.min(1, t));
}
