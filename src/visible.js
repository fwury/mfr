// What can be seen and heard on a patient: marks on the skin, and changes to the body. No graphics, and never shown in words.
// A mark: { kind, at: [x, y, z] on the body chart, r: size in metres, k: strength 0 to 1, to?: where a streak runs to }
// The rest: { marks, jvd, distend, flail, wet, eyes: {L, R}, mouth: {broken, bitten, soot}, tag, limbs: { handL: { weak, numb } }, noise, suck }
import { maker } from './situations.js';
import { MORE } from './more/index.js';
import { SIZE } from './marks.js';
import { HAIR, PATCH, DEVICE } from './chest.js';

/** Kinds of mark, in the order the shader knows them (1 upward). */
export const MARKS = ['fresh', 'bruise', 'yellow', 'graze', 'puncture', 'burn', 'cut', 'hives', 'needle', 'patch', 'scar', 'clear', 'pink', 'blood', 'soot', 'hole', 'bone'];
export const MAX_MARKS = 12;
/** Spots on the chart, left side. Nothing here is ever under underwear. */
export const AT = {
  forehead: [0.03, 1.59, 0.137], cheek: [0.055, 1.515, 0.118], eye: [0.032, 1.545, 0.135], behindEar: [0.068, 1.505, 0.018], ear: [0.077, 1.527, 0.05], earRun: [0.06, 1.472, 0.034], nose: [0.01, 1.504, 0.157], noseRun: [0.036, 1.479, 0.133],
  neck: [0.045, 1.4, 0.05], chestWall: [0.112, 1.3, 0.085], upperChest: [0.112, 1.31, 0.08], belly: [0.05, 1.04, 0.14], shoulder: [0.2, 1.33, 0.045], arm: [0.255, 1.25, 0.055], forearm: [0.365, 1.13, 0.115], elbowPit: [0.335, 1.165, 0.06], hand: [0.455, 1.03, 0.23], thigh: [0.13, 0.62, 0.11], knee: [0.158, 0.447, 0.09], shin: [0.185, 0.29, 0.055],
};
const flip = (p) => [-p[0], p[1], p[2]], side = (name, s) => (s === 'R' ? flip(AT[name]) : AT[name]);
export const mark = (kind, spot, s = 'L', r = 0.03, k = 1, to) => ({ kind, at: Array.isArray(spot) ? spot : side(spot, s), r, k, ...(to && { to: side(to, s) }) });
/** The same leak, from the nose instead of the ear. */
export const noseRun = (m) => { const s = m.at[0] < 0 ? 'R' : 'L'; return { at: side('nose', s), to: side('noseRun', s), r: 0.0055 }; };
const NOWHERE = { pt: { rest: [0.1, 1.2, 0.12] } }; // for looking at a condition without a body
const empty = () => ({ marks: [] });
const other = (s) => (s === 'L' ? 'R' : 'L');
/** Raised, itchy welts over several places. */
const hives = () => [mark('hives', 'upperChest', 'L', 0.075), mark('hives', 'neck', 'R', 0.04), mark('hives', 'forearm', 'L', 0.06), mark('hives', 'forearm', 'R', 0.06), mark('hives', 'belly', 'R', 0.07), mark('hives', 'cheek', 'L', 0.022)];
const openBreak = (pt) => [{ kind: 'bone', at: pt, r: 0.026, k: 1 }];

/** What a call's patient shows. The same call always gives the same signs. s: the situation; injury and wound with their chart points. */
export function seenFor(s, { skin = null, injury = null, wound = null, volume = 5000, rest = [] } = {}) {
  const v = empty(); if (!s) return v; const r = maker((s.seed ^ 0x2c1b3c6d) >>> 0), yes = (p) => r() < p, id = s.condition, L = r() < 0.5 ? 'L' : 'R', add = (...m) => v.marks.push(...m), loc = s.base?.loc ?? 'A';
  const hurt = injury?.region.replace(/[LR]$/, ''), crash = /^(height|struck|crash|sled|stairs|crush)$/.test(id);
  // The head
  if (/^(height|struck|crash|concussion|assault)$/.test(id)) {
    if (yes(0.55)) add(mark('graze', yes(0.5) ? 'forehead' : 'cheek', L, 0.024, 0.8));
    if (id !== 'assault' && yes(loc === 'A' ? 0.12 : 0.35)) add(yes(0.6) ? mark(yes(0.5) ? 'clear' : 'pink', 'ear', L, 0.006, 1, 'earRun') : mark(yes(0.5) ? 'clear' : 'pink', 'nose', L, 0.0055, 1, 'noseRun'));
    if (loc !== 'A' && yes(0.4)) v.eyes = { [L]: 1.1 };
    if (yes(id === 'assault' ? 0.35 : 0.15)) v.mouth = { broken: 1 };
  }
  if (/^(gunshot|stab)$/.test(id) && wound) v.marks.unshift(id === 'gunshot' ? { kind: 'puncture', at: wound.pt.rest, r: 0.012, k: 1 } : { kind: 'cut', at: wound.pt.rest, r: 0.02, k: 1 });
  if (id === 'tension') { v.jvd = 0.9; v.still = (s.tissue?.ribsL ? 'L' : 'R'); }
  for (const x of rest) v.marks.push(x.wound ? { kind: 'blood', at: x.pt.rest, r: 0.03, k: 1 } : { kind: 'fresh', at: x.pt.rest, r: 0.034, k: 0.9 }, ...(x.wound ? [{ kind: 'cut', at: x.pt.rest, r: 0.018, k: 1 }] : [])); // second and third injuries
  // Limbs
  if (injury?.kind === 'fracture' && /^(thigh|shin|forearm|upperArm)$/.test(hurt) && /^(height|struck|crush|leg|sled)$/.test(id) && yes(0.25)) add(...openBreak(injury.pt.rest));
  if (crash || /^(wrist|ankle|leg|shoulder)$/.test(id)) { if (yes(0.5)) add(mark('graze', 'hand', L, 0.02, 0.8)); if (yes(0.4)) add(mark('graze', 'knee', L, 0.026, 0.8)); if (yes(0.3)) add(mark('graze', 'forearm', other(L), 0.03, 0.7)); }
  if (id === 'electric' && !s.mark) add(mark('burn', 'hand', L, 0.02));
  if (id === 'stroke') v.limbs = { ['hand' + L]: { weak: 0.9, numb: 0.7 }, ['foot' + L]: { weak: 0.75, numb: 0.6 } };
  if (/^(dive|spine)$/.test(id)) { const n = id === 'dive' ? 0.9 : 0.4; v.limbs = { footL: { weak: n, numb: n }, footR: { weak: n, numb: n }, ...(id === 'spine' && { handL: { weak: 0.2, numb: 0.6 }, handR: { weak: 0.2, numb: 0.6 } }) }; }
  if (wound?.open) { v.marks.unshift({ kind: 'hole', at: wound.pt.rest, r: 0.018, k: 1 }); v.suck = 1; }
  if (s.mark?.kind === 'soot') v.mouth = { ...v.mouth, soot: 1 };
  if (injury?.bone) add(...openBreak(injury.pt.rest));
  if (s.mark?.skin && s.mark.kind && skin) add({ kind: s.mark.kind, at: skin.rest, r: SIZE[s.mark.kind] ?? 0.03, k: 1 });
  MORE[id]?.see?.(v, { size: (k) => SIZE[k], skin: skin ?? NOWHERE.pt, AT, mark, L, other, yes, loc, wound: wound ?? NOWHERE, injury: injury ?? NOWHERE });
  // Illness
  if (id === 'anaphylaxis' ? yes(0.85) : id === 'allergy') add(...hives().slice(0, id === 'allergy' ? 4 : 6).filter((m) => id !== 'allergy' || m.at[0] > 0.3 || m.at[0] < -0.3));
  if (id === 'opioid') { if (yes(0.6)) add(mark('needle', 'elbowPit', L, 0.022)); if (yes(0.15)) add(mark('patch', 'shoulder', other(L), 0.02)); }
  if (/^(angina|mi)$/.test(id) && yes(0.25)) add(mark('patch', 'upperChest', L, 0.02));
  if (id === 'seizure') { if (yes(0.45)) v.mouth = { bitten: 1 }; if (yes(0.4)) v.wet = 1; }
  if (/^(stroke|arrest|drunk|opioid)$/.test(id) && loc !== 'A' && yes(0.18)) v.wet = 1;
  if (/^(copd|mi)$/.test(id) && yes(0.3)) v.jvd = 0.8;
  if (s.solid) v.frost = 1; // frozen: rime on hair, lashes, clothes and round the mouth
  if (id === 'belly' && (volume < 4100 || yes(0.4))) v.distend = 0.75;
  if (/^(asthma|copd)$/.test(id)) v.noise = 'wheeze'; if (id === 'anaphylaxis') v.noise = yes(0.5) ? 'stridor' : 'wheeze';
  // Who they are
  const said = `${s.facts?.history ?? ''} ${s.facts?.medications ?? ''} ${s.facts?.allergies ?? ''}`, tag = /diabet|insulin/i.test(said) ? 'DIABETES' : /epilep/i.test(said) ? 'EPILEPSY' : /blood thinner/i.test(said) ? 'BLOOD THINNER' : /angina|heart/i.test(said) ? 'HEART CONDITION' : /peanut|nuts/i.test(said) ? 'NUT ALLERGY' : /penicillin/i.test(said) ? 'PENICILLIN ALLERGY' : /aspirin\./i.test(said) ? 'ASPIRIN ALLERGY' : null;
  if (tag && yes(/ALLERGY/.test(tag) ? 0.25 : 0.55)) v.tag = tag;
  // What matters under an AED pad
  { const c = s.chest ?? {}; if (c.hair) v.marks.unshift({ kind: 'hair', at: HAIR, r: 0.13, k: 1 }); if (c.patch) add({ kind: 'patch', at: PATCH, r: 0.02, k: 1 }); if (c.device) add({ kind: 'device', at: DEVICE[c.device], r: 0.026, k: 1 }); }
  // Things that mean nothing
  if (yes(0.16)) add(mark('scar', yes(0.5) ? 'forearm' : 'shin', other(L), 0.03, 0.8)); if (yes(0.12)) add(mark('yellow', yes(0.5) ? 'shin' : 'arm', L, 0.022, 0.8));
  if (!v.jvd && yes(0.25)) v.jvd = 0.28; if (!v.eyes && yes(0.06)) v.eyes = { slight: L };
  v.marks = v.marks.slice(0, MAX_MARKS); return v;
}

/** Neck veins fill when someone lies flat and empty as they sit up or lose blood. */
export const veins = (jvd, { flat = true, volume = 5000 } = {}) => Math.max(0, (jvd ?? 0) * (flat ? 1 : jvd > 0.5 ? 0.75 : 0.1) * Math.max(0, Math.min(1, (volume - 3600) / 900)));
/** What each breath sounds like from close by. A tongue blocking the airway snores until it's opened; fluid gurgles. */
export function breathNoise({ noise, loc, rr, fluid = 0, open, side }) {
  if (!(rr > 0)) return null; if (fluid > 0.15) return 'gurgle'; if (noise) return noise; return /[PU]/.test(loc) && !open && !side ? 'snore' : null;
}

const hurtBase = { hr: 104, rr: 20 };
/** Practice patients, one for each thing there is to see or hear. */
export const SIGHTS = [
  ['Bulging neck veins', { seen: { marks: [], jvd: 1 }, base: { rr: 26, hr: 112 }, o2: 91 }],
  ['Sucking chest wound', { seen: { marks: [mark('hole', 'chestWall', 'L', 0.02)], suck: 1 }, base: { rr: 30, hr: 118 }, o2: 88 }],
  ['Clear fluid from the ear', { short: true, seen: { marks: [mark('clear', 'ear', 'L', 0.006, 1, 'earRun')] }, base: { loc: 'V' } }],
  ['Pink fluid from the nose', { seen: { marks: [mark('pink', 'nose', 'L', 0.0055, 1, 'noseRun'), mark('graze', 'forehead', 'L', 0.024)] }, base: { loc: 'V' } }],
  ['Head injury from hours ago', { short: true, seen: { marks: [mark('bruise', 'behindEar', 'L', 0.02), mark('bruise', 'eye', 'L', 0.026), mark('bruise', 'eye', 'R', 0.026)] }, base: { loc: 'V' } }],
  ['Unequal pupils', { seen: { marks: [], eyes: { L: 1.15 } }, base: { loc: 'U', rr: 11 } }],
  ['Swollen belly', { seen: { marks: [mark('fresh', 'belly', 'L', 0.05)], distend: 1 }, tissue: { luq: { firm: 1, sore: 1 }, ruq: { firm: 1, sore: 1 }, llq: { firm: 1, sore: 1 }, rlq: { firm: 1, sore: 1 } }, volume: 4000, base: { rr: 24 } }],
  ['Open fracture', { injury: { region: 'shinL', kind: 'fracture', signs: { sore: 1, swell: 0.8, step: 1, rough: 1, loose: 0.6 } }, open: true, base: hurtBase }],
  ['Hives', { seen: { marks: hives(), noise: 'wheeze' }, base: { rr: 26, hr: 122 }, o2: 91 }],
  ['Burn, graze, puncture and cut', { seen: { marks: [mark('burn', 'forearm', 'L', 0.034), mark('graze', 'forearm', 'R', 0.034), mark('puncture', 'hand', 'L', 0.012), mark('cut', 'arm', 'R', 0.022)] } }],
  ['Fresh, old and healing bruises', { seen: { marks: [mark('fresh', 'forearm', 'L', 0.034), mark('bruise', 'arm', 'L', 0.034), mark('yellow', 'forearm', 'R', 0.034)] } }],
  ['Needle marks and a patch', { seen: { marks: [mark('needle', 'elbowPit', 'L', 0.022), mark('patch', 'shoulder', 'L', 0.02)] }, base: { loc: 'U', rr: 6 }, o2: 80, pin: true }],
  ['Bitten tongue, and wet clothing', { seen: { marks: [], mouth: { bitten: 1 }, wet: 1 }, base: { loc: 'V' } }],
  ['Broken teeth', { seen: { marks: [mark('graze', 'cheek', 'L', 0.022)], mouth: { broken: 1 } } }],
  ['Soot in the mouth and nose', { seen: { marks: [mark('soot', [0, 1.497, 0.155], 'L', 0.026)], mouth: { soot: 1 }, noise: 'stridor' }, base: { rr: 28 }, o2: 90 }],
  ['Vomit in the airway', { fluid: 'vomit', base: { loc: 'U', rr: 12 }, o2: 88 }],
  ['Weak and numb on one side', { seen: { marks: [], limbs: { handL: { weak: 0.9, numb: 0.8 }, footL: { weak: 0.8, numb: 0.7 } } } }],
  ['Medical ID bracelet', { seen: { marks: [], tag: 'DIABETES' }, base: { loc: 'V' } }],
];
