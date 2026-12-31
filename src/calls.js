// Which kinds of calls you get. Everything is on unless you turn it off, except the two optional packs. No graphics, so it can be tested on its own.
import { CONDITIONS } from './situations.js';
/** Every condition, sorted the way a first aider would look for it. pack: only there when that pack is on. */
export const GROUPS = [
  ['heart', 'Heart and circulation', 'mi quietMi angina heartFailure shockHeart shockInfection highPressure faint'],
  ['arrest', 'Cardiac arrest', 'arrest electric lightning infantArrest'],
  ['breath', 'Breathing', 'asthma copd anaphylaxis allergy hyper croup'],
  ['choke', 'Choking', 'choking infantChoke'],
  ['brain', 'Stroke, seizures and diabetes', 'stroke tia seizure longSeizure focalSeizure aura absence febrile sugar highSugar'],
  ['belly', 'Belly and fever', 'bellyPain giBleed kidFever infantFever'],
  ['bleed', 'Bleeding and wounds', 'bleed cut gash scrape embedded amputation limbLost limbPartly scalp skinFlap nailFoot splinter fishHook nailPinch bruising nose earBleed stuckIn tooth'],
  ['bones', 'Bones and joints', 'wrist colles elbow humerus shoulder scapula dislocShoulder dislocElbow dislocFinger handBreak finger hip pelvis femur leg openBreak knee kneecap dislocKneecap ankle footBreak toe sprain doubtful'],
  ['head', 'Head, face and spine', 'concussion skull icp helmetCrack helmetAirway jaw cheek noseBreak spine cordNeck cordBack backStrain'],
  ['chest', 'Chest and belly injuries', 'ribs flail sternum pneumo tension hemo openChest belly evisceration'],
  ['crash', 'Crashes, falls and trapped people', 'crash struck walkedAway height stairs sled dive crush pinLeg pinChest blast'],
  ['violence', 'Violence and bites', 'assault stab gunshot bite humanBite'],
  ['eyes', 'Eyes', 'eyeObject eyeSplash grit eyeCut eyelid eyeBlow eyeOut flashEyes'],
  ['burns', 'Burns', 'burn chemBurn electricBurn sunburn sunBlister airwayBurn ringBurn bigBurn'],
  ['weather', 'Heat, cold and water', 'exhaustion heatstroke cramps hypothermia coldMild coldSevere frozen frostbite frostnip deepFrost trenchFoot drowning bends lightningHurt'],
  ['poison', 'Poisons, drugs and alcohol', 'opioid stimulants edible drunk alcohol overdoseHome wrongPills childPills corrosive detergent battery berries pesticide injected fumes chlorine smoke'],
  ['nature', 'Stings, ticks and plants', 'beeSting wasps tick leech snake ivy'],
  ['worry', 'Panic', 'panic'],
  ['birth', 'Pregnancy and childbirth', 'miscarriage lateBleed eclampsia labour birth', 'birth'],
  ['mind', 'Mental health', 'distress overwork darkThoughts confused', 'mind'],
].map(([id, name, list, pack]) => ({ id, name, list: list.split(' '), ...(pack && { pack }) }));
/** Things that can be part of any call. */
export const EXTRAS = [
  ['kids', 'Children and infants', 'Turning this off also removes the calls that only happen to children.'],
  ['trap', 'Fires that spread, and gas leaks', 'You may have to drag someone clear, or shut something off. Car crashes stay under “Crashes”.'],
  ['evac', 'Carrying people out', 'Medical First Responder only: the backboard, extrication vest and stair chair.'],
  ['refuse', 'People who refuse help', 'Some say no at first, some mean it, and some change their mind.'],
];
const young = (c) => CONDITIONS[c].age?.[1] < 18 || CONDITIONS[c].infant;
/** Whether a call can come up at this level at all, whatever is switched on. */
export const possible = (id, level) => !(level === 'sfa' && CONDITIONS[id].mfr);
/** Whether you'd get this call. set: { off: [conditions], without: [extras], birth, mind }. */
export const wanted = (id, set, level) => possible(id, level) && !set.off?.includes(id) && (!CONDITIONS[id].pack || !!set[CONDITIONS[id].pack]) && !(set.without?.includes('kids') && young(id));
export const pool = (set, level) => Object.keys(CONDITIONS).filter((c) => wanted(c, set, level));
/** What roll() needs to follow the settings. Nothing left at this level means everything counts, so there's always a call. */
export function choice(set, level) {
  const l = pool(set, level), w = set.without ?? []; return { ...(l.length ? { only: l } : {}), packs: ['birth', 'mind'].filter((k) => set[k]), without: w };
}
/** How much of a group is on: 'all', 'some' or 'none'. */
export function share(g, set, level) { const can = g.list.filter((c) => possible(c, level)), n = can.filter((c) => wanted(c, set, level)).length; return n === 0 ? 'none' : n === can.length ? 'all' : 'some'; }
/** Turn conditions on or off. Gives the new settings, or null if that would leave no calls at all. */
export function turn(set, ids, on, level) {
  const off = new Set(set.off ?? []), next = { off: null, birth: !!set.birth, mind: !!set.mind, without: [...(set.without ?? [])] };
  for (const pack of ['birth', 'mind']) { const all = Object.keys(CONDITIONS).filter((c) => CONDITIONS[c].pack === pack); if (on && !next[pack] && ids.some((c) => all.includes(c))) { next[pack] = true; all.forEach((c) => !ids.includes(c) && off.add(c)); } }
  for (const c of ids) on ? off.delete(c) : off.add(c);
  if (on && ids.some(young) && ids.every(young)) next.without = next.without.filter((x) => x !== 'kids');
  for (const pack of ['birth', 'mind']) if (Object.keys(CONDITIONS).every((c) => CONDITIONS[c].pack !== pack || off.has(c))) next[pack] = false;
  next.off = [...off]; return pool(next, level).length ? next : null;
}
/** Switch one of the extras. Null if it would leave no calls. */
export function extra(set, id, on, level) { const without = (set.without ?? []).filter((x) => x !== id); if (!on) without.push(id); return pool({ ...set, without }, level).length ? { without } : null; }
/** One line for the menu. */
export function summary(set, level) {
  const n = pool(set, level).length, all = Object.keys(CONDITIONS).filter((c) => possible(c, level) && !CONDITIONS[c].pack).length, on = GROUPS.filter((g) => share(g, set, level) !== 'none');
  return n >= all && !(set.without?.length) ? (set.birth || set.mind ? 'Everything, and the optional ones' : 'Everything') : on.length === 1 ? on[0].name : `${n} kinds of call`;
}
