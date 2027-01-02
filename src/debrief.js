// Marking a call: what was wrong, what was done and when, and whether the handover was true. No graphics, so it can be tested on its own.
// Every rule here comes from docs/scope.md; the number after § is its section. Time limits are this game's own.
import { markEvac } from './evac.js';
import { STUCK } from './birth.js';
import { MARKS, ACCUSED, NOTE as WORRY_NOTE } from './worry.js';
import { normal, isBaby, ageText, isKid, decides, smallChest, padsFit } from './kids.js';
import { MORE } from './more/index.js';
import { onDevice, padsCross } from './chest.js';
import { SAID } from './lungs.js';
import { signs, bloodPressure, temperature, palpated, HEAD_TO_TOE, RAPID, areaIn } from './sim.js';
import { CONDITIONS } from './situations.js';
import { aspirinOut, nitroOut, labelOut as labelBad, sixRights, noteText, REASON } from './rights.js';
import { RIGHT } from './treat.js';
import { against, lost, isHands } from './refuse.js';
import { allergicTo, noNose } from './gear.js';
import { seenFor } from './visible.js';
import * as SKILLS from './skills.js';

/* ---------- the truth, at the moment something happened ---------- */
export function snapshot(p, more = {}) {
  const s = signs(p); return { loc: p.arrest ? 'U' : p.loc, hr: Math.round(p.hr), rr: Math.round(p.rr), o2: Math.round(p.o2), bp: bloodPressure(p), temp: temperature(p), arrest: !!p.arrest, blocked: !!p.block && !p.block.mild, shock: p.shockLevel ?? 0, lost: Math.round(5000 - p.volume), flow: Math.round(p.wound?.flow ?? 0), skin: skinOf(s), ...more };
}
const skinOf = (s) => (s.cyan > 0.25 ? 'blue' : s.hot || s.flush > 0.45 ? (s.hot ? 'hot' : 'flushed') : s.pale > 0.35 ? (s.wet > 0.35 ? 'paleWet' : 'pale') : s.wet > 0.5 ? 'wet' : 'normal');
export const SKIN = { normal: 'Normal, warm and dry', pale: 'Pale', paleWet: 'Pale, cool and damp', wet: 'Damp', flushed: 'Flushed', hot: 'Flushed and hot', blue: 'Blue around the lips' };
/** Glasgow Coma Scale totals that fit each level of response. */
export const GCS = { A: [14, 15], V: [9, 14], P: [5, 10], U: [3, 4] };
export const RESPONSE = { A: 'Alert', V: 'Responds to voice', P: 'Responds to pain', U: 'Unresponsive' };
/** A line for the timeline when the patient visibly changes, or null. */
export function turning(a, b) {
  if (!a) return null; if (!a.arrest && b.arrest) return 'Their heart stopped'; if (a.arrest && !b.arrest) return 'Their pulse came back';
  if (a.blocked && !b.blocked && a.loc) return 'Their airway cleared'; if (a.loc !== b.loc) return { A: 'Became alert', V: 'Now responded only to voice', P: 'Now responded only to pain', U: 'Became unresponsive' }[b.loc];
  if (a.rr > 0 && b.rr === 0) return 'Stopped breathing'; if (a.rr === 0 && b.rr > 0) return 'Started breathing again';
  if (a.shock < 0.3 && b.shock >= 0.3) return 'Showing signs of shock from blood loss'; if (a.shock < 0.6 && b.shock >= 0.6) return 'In severe shock';
  if (a.o2 >= 80 && b.o2 < 80) return 'Dangerously short of oxygen'; if (a.o2 < 90 && b.o2 >= 92) return 'Oxygen level recovered'; if (a.flow > 60 && b.flow < 25) return 'Bleeding under control'; return null;
}

/* ---------- what each condition is, and what it needs ----------
   care: ids from CARE. later: right to do, but not possible in the game yet. avoid: ids from HARM. call: 911 is needed (true) or a judgement call ('maybe'). */
const D = (tell, mech, call, care, o = {}) => ({ tell, mech, call, care: care.split(' ').filter(Boolean), ...o });
/** Small injuries in one place, where a look at that place is enough. */
const LOCAL = ['cut', 'finger', 'tooth', 'nose', 'bite', 'eyeObject', 'eyeSplash', 'burn', 'chemBurn', 'electricBurn', 'frostbite'];
/** An injury that could be more than the one part. */
for (const [id, x] of Object.entries(MORE)) if (x.d.at(-1)?.local) LOCAL.push(id);
export const isTrauma = (sit) => sit.also?.some((x) => x.wound || x.injury) || (/^(fall|height|vehicle|sport|cut|machine|violence|blast)$/.test(CASES[sit.condition].mech) || sit.condition === 'dive') && !LOCAL.includes(sit.condition);
/** Whether the whole body has to be checked, quickly and then carefully: after an injury, or when they aren't fully alert. Otherwise the part that hurts is enough. */
export const wholeBody = (sit) => isTrauma(sit) || (sit.base.loc !== 'A' && sit.condition !== 'choking');
/** Pain worth the full OPQRST at the responder level. For anything else it takes too long and changes nothing. */
const PAINFUL = { test: (id) => /^(mi|angina|panic|belly)$/.test(id) || !!MORE[id]?.d.at(-1)?.painful };
/** Where to look when there's no wound or injury to lead you there. */
const LOOK_AT = { mi: 'chest', angina: 'chest', panic: 'chest', asthma: 'chest', copd: 'chest', anaphylaxis: 'chest', belly: 'abdomen' };
export const lookAt = (sit) => sit.mark?.region ?? sit.wound?.region ?? sit.injury?.region ?? LOOK_AT[sit.condition] ?? null;
const ORIENTED = [['person', /name/i], ['place', /where/i], ['time', /\bday\b|date|time|month|year/i]];
export const oriented = (ev) => ORIENTED.filter(([, re]) => ev.some((e) => e.id === 'orient' && re.test(e.text))).map((x) => x[0]);
/** A hand or foot that is no longer there. */
export const gone = (sit) => (sit.part === 'limb' && sit.wound ? (/arm/i.test(sit.wound.region) ? 'hand' : 'foot') + sit.wound.region.at(-1) : null);
/** Hands and feet whose circulation, sensation or movement was checked. */
export const limbsChecked = (ev) => ['handL', 'handR', 'footL', 'footR'].filter((r) => ev.some((e) => e.id === 'csm' && e.region === r));
export const CASES = {
  mi: D('A heart attack: a blocked artery was starving part of the heart. Pressure in the chest, pale damp skin and nausea fit it.', 'illness', true, 'restUp calm aedNear aspirin', {}),
  angina: D('Angina: the heart needed more blood than narrowed arteries could supply. It came on with effort, and they had it before.', 'illness', true, 'restUp calm aedNear nitro', {}),
  arrest: D('Cardiac arrest: no breathing and no pulse. Compressions and an early shock are what save people.', 'illness', true, 'cpr aed breaths', {}),
  electric: D('Cardiac arrest from an electric shock. The power has to be off before anyone touches the patient.', 'electric', true, 'cpr aed breaths', {}),
  stroke: D('A stroke: part of the brain had lost its blood supply. Slurred speech and one weak side came on suddenly.', 'illness', true, 'fast onset nilByMouth', { avoid: ['drink'] }),
  asthma: D('An asthma attack: the airways had tightened, so breathing out was hard work.', 'illness', true, 'sitUp coach inhaler oxygenLow', {}),
  copd: D('A flare-up of long-term lung disease. They use oxygen at home, so the target is 88 to 92%.', 'illness', true, 'sitUp coach inhaler', { avoid: ['tooMuchO2'] }),
  anaphylaxis: D('Anaphylaxis: a severe allergic reaction affecting breathing and circulation.', 'allergy', true, 'epi sitUp calm oxygenLow', {}),
  allergy: D('A mild allergic reaction: a rash and itching, with normal breathing and circulation.', 'allergy', 'maybe', 'calm breathCheck', {}),
  sugar: D('Low blood sugar. They had taken insulin without eating.', 'illness', true, 'askSugar sugar', {}),
  seizure: D('They had had a seizure and were in the drowsy stage afterwards.', 'illness', true, 'recovery nilByMouth', { avoid: ['drink'] }),
  opioid: D('An opioid emergency: very slow breathing, tiny pupils and no response to voice.', 'poison', true, 'openAir breaths naloxone', {}),
  drunk: D('Intoxication. It can hide a head injury or low blood sugar, so the checks still matter.', 'poison', 'maybe', 'headCheck', {}),
  exhaustion: D('Heat exhaustion: heavy sweating, dizziness and cramps after too long in the heat.', 'heat', 'maybe', 'cool restDown', {}),
  heatstroke: D('Heat stroke: a dangerously high temperature with confusion. Cooling can’t wait.', 'heat', true, 'cool', { avoid: ['drink'] }),
  hypothermia: D('Hypothermia: their core temperature had dropped. Shivering stops as it gets worse.', 'cold', true, 'warm gentle heatPack', {}),
  faint: D('A simple faint: a brief drop in blood flow to the brain, with a quick recovery.', 'illness', 'maybe', 'restDown sampleAll', {}),
  panic: D('A panic attack, once a heart or lung problem had been considered.', 'illness', 'maybe', 'coach calm chestQ', {}),
  choking: D('Choking: something was blocking the airway.', 'choking', true, 'cough thrusts chokeCPR mouthLook', {}),
  drowning: D('Drowning: the main problem is lack of oxygen, so breaths come first.', 'water', true, 'breaths warm', {}),
  dive: D('A likely spinal injury in the neck, from hitting the bottom head first.', 'water', true, 'cspine warm csm', { spine: true }),
  height: D('A fall from a height, with a head wound, a likely broken bone and a possible spinal injury.', 'height', true, 'cspine bleed splint warm', { spine: true }),
  stairs: D('A fall down stairs, with a likely broken bone.', 'fall', 'maybe', 'cspine headQ splint csm', { spine: true }),
  struck: D('Struck by a vehicle: heavy bleeding, a likely broken bone and a possible spinal injury.', 'vehicle', true, 'cspine bleed splint warm', { spine: true }),
  crash: D('A car crash, with the driver still in the seat: a possible spinal injury, and bruising or a broken bone where the belt held them.', 'vehicle', true, 'cspine bleed', { spine: true }),
  sled: D('A sledding crash at speed, with a significant injury.', 'sport', true, 'cspine headQ splint warm', { spine: true }),
  wrist: D('A broken forearm from a fall onto an outstretched hand.', 'fall', 'maybe', 'splint sling csm coldPack', {}),
  ankle: D('An injured ankle, sprained or broken. Without an X-ray it’s treated as broken.', 'fall', 'maybe', 'splint csm coldPack', {}),
  leg: D('A broken lower leg.', 'fall', true, 'splint csm warm', {}),
  shoulder: D('An injury to the shoulder or collarbone.', 'fall', 'maybe', 'sling csm', {}),
  hip: D('A broken hip after a simple fall, in someone with weak bones who takes a blood thinner.', 'fall', true, 'dontMove warm csm', { avoid: ['moved'] }),
  concussion: D('A head injury, with a brief loss of consciousness.', 'fall', true, 'cspine bleed headQ', { spine: true }),
  spine: D('A possible spinal injury: neck pain and tingling hands after going in head first.', 'sport', true, 'cspine csm', { spine: true }),
  bleed: D('Severe bleeding from a deep cut. Untreated, it leads to shock within minutes.', 'cut', true, 'bleed dressing warm csm', {}),
  cut: D('A minor cut that only needed cleaning and covering.', 'cut', false, 'cleanDress', {}),
  assault: D('Injuries from an assault: a head wound and bruised ribs or abdomen.', 'violence', true, 'cspine bleed chestQ', { spine: true }),
  crush: D('A crush injury, with a likely broken bone.', 'machine', true, 'splint csm warm', {}),
  ribs: D('Broken ribs, making every breath painful and shallow.', 'machine', true, 'sitUp breathCheck oxygenLow', {}),
  belly: D('Bleeding inside the abdomen after an earlier knock. There was nothing to see but a tender belly and worsening shock.', 'fall', true, 'warm bellyFeel nilByMouth', { avoid: ['drink'] }),
  fumes: D('Carbon monoxide poisoning. Several people with headaches in one building is the clue, and the oximeter can look normal.', 'gas', true, 'air oxygenHigh others', {}),
  chlorine: D('Chlorine gas irritated their airways and eyes.', 'gas', true, 'sitUp coach oxygenHigh', {}),
  tia: D('A mini-stroke (TIA). The signs were fading, but it can’t be told apart from a stroke while it’s happening, and a full stroke can follow.', 'illness', true, 'fast onset nilByMouth', { avoid: ['drink'] }),
  highSugar: D('High blood sugar, from running out of insulin. High and low can’t be told apart without a meter, so giving sugar once isn’t wrong.', 'illness', true, 'askSugar', {}),
  aura: D('Epilepsy. The odd smell was the start of a seizure.', 'illness', true, 'calm', {}),
  knee: D('A knee injury. It’s supported in the position found, straight or bent.', 'sport', 'maybe', 'splint csm', {}),
  femur: D('A broken thigh bone. A litre or more of blood can be lost into the thigh without a drop showing.', 'sport', true, 'splint warm csm', {}),
  humerus: D('A broken upper arm.', 'fall', 'maybe', 'sling csm', {}),
  finger: D('An injured finger, sprained or broken.', 'sport', 'maybe', 'jewel splintHand csm', {}),
  skull: D('A serious head injury. Blood or clear fluid from the ear points to a skull fracture.', 'fall', true, 'cspine earLoose', { spine: true }),
  openChest: D('An open chest wound, letting air in beside the lung.', 'machine', true, 'chestOpen sitUp oxygenLow', { avoid: ['sealed'] }),
  smoke: D('Smoke inhalation. The throat can swell shut over the next few minutes, and the oximeter can look better than it is.', 'gas', true, 'sitUp oxygenHigh', {}),
  pesticide: D('Poisoning through the skin. It kept soaking in until it was washed off.', 'poison', true, 'undress flush whatPoison', {}),
  burn: D('A burn from heat. Cooling it with water limits how deep it goes.', 'burn', 'maybe', 'coolBurn jewel burnCover', { avoid: ['tightBurn'] }),
  chemBurn: D('A chemical burn. It keeps burning until it’s rinsed away.', 'burn', true, 'undress flush jewel burnCover', {}),
  electricBurn: D('An electrical burn. The marks are small, but the current passed through the body and can disturb the heart.', 'electric', true, 'chestQ burnCover aedNear', {}),
  frostbite: D('Frostbite: the skin had frozen.', 'cold', 'maybe', 'warm jewel burnCover', { avoid: ['pressMark'] }),
  embedded: D('An object stuck in a wound. It was plugging the hole, so it stays in.', 'cut', true, 'leaveIn around csm', { avoid: ['pulled'] }),
  eyeObject: D('Something stuck in the eye. It stays there, with no pressure on the eye.', 'machine', true, 'leaveIn eyeCover', { avoid: ['pulled', 'pressEye'] }),
  eyeSplash: D('A chemical in the eyes. Rinsing straight away saves sight.', 'burn', true, 'eyeRinse', { avoid: ['pressEye'] }),
  evisceration: D('An open belly wound with bowel showing. It’s covered with a moist dressing and never pushed back.', 'machine', true, 'moist warm nilByMouth', { avoid: ['drink', 'pulled'] }),
  amputation: D('A finger cut off. Kept cool and dry, it can sometimes be reattached.', 'machine', true, 'bleed dressing part warm', {}),
  nose: D('A nosebleed. Most stop with ten minutes of steady pinching.', 'illness', false, 'pinchNose', { avoid: ['flat'] }),
  tooth: D('A knocked-out tooth. It can be saved if it’s kept moist and reaches a dentist quickly.', 'sport', 'maybe', 'biteGauze saveTooth', {}),
  bite: D('An animal bite. The wound is small, but infection and rabies have to be thought of.', 'bite', 'maybe', 'cleanDress advise', {}),
  gunshot: D('A gunshot wound. The hole is small, but most of the damage and bleeding can be inside.', 'violence', true, 'bleed dressing warm nilByMouth', { avoid: ['drink'] }),
  stab: D('A stab wound. How deep it goes can’t be seen from outside.', 'violence', true, 'bleed dressing warm nilByMouth', { avoid: ['drink'] }),
  tension: D('A collapsed lung with air trapped under pressure. The windpipe was pushed to one side, the neck veins bulged and one side of the chest had gone quiet. Only a hospital or paramedics can release it.', 'machine', true, 'oxygenHigh sitUp breathCheck', {}),
  overdoseHome: D('They had swallowed something poisonous.', 'poison', true, 'whatPoison nilByMouth', { avoid: ['drink'] }),
};
for (const [id, x] of Object.entries(MORE)) { CASES[id] = D(...x.d); if (x.d.at(-1)?.look) LOOK_AT[id] = x.d.at(-1).look; }
export const MECHANISMS = { illness: 'Illness, no injury', fall: 'Fall', height: 'Fall from a height', vehicle: 'Hit by a vehicle, or in a crash', sport: 'Sports or sledding injury', water: 'In the water', cut: 'Cut', machine: 'Machine or crush', blast: 'Explosion', violence: 'Assault', electric: 'Electric shock', heat: 'Heat', cold: 'Cold', allergy: 'Allergy or sting', poison: 'Drugs, alcohol or poison', gas: 'Gas or fumes', choking: 'Choking', burn: 'Burn', bite: 'Bite' };
/** Descriptions that would also be fair. */
const ALSO = { blast: ['machine', 'burn'], height: ['fall'], sport: ['fall', 'height'], fall: ['sport', 'height'], water: ['cold', 'sport'], poison: ['illness'], heat: ['illness'], allergy: ['illness'], machine: ['fall', 'sport'], violence: ['fall'], cut: ['fall', 'machine', 'sport'], electric: ['illness'], gas: ['illness', 'poison'], cold: ['water'], burn: ['electric', 'machine'], bite: ['cut'] };
ALSO.machine.push('cut'); ALSO.poison.push('gas'); ALSO.electric.push('burn'); ALSO.sport.push('vehicle', 'machine');

/* ---------- reading the record ---------- */
class Log {
  constructor(c) { Object.assign(this, c); this.ev = c.events; this.t0 = this.first('arrived')?.t ?? this.ev[0]?.t ?? 0; this.end = c.end ?? this.ev.at(-1)?.t ?? 0; this.case = CASES[c.sit.condition]; this.mfr = c.sit.level === 'mfr';
    // A firm refusal: nothing hands-on is expected until they can't decide any more, and then the clock starts from there.
    if (c.sit.refuses === 'firm') { this.came = this.t0; const at = lost(this.ev, c.turns, this.t0); if (at !== null && this.end - at > 45) this.t0 = this.lostAt = at; else this.refused = true; }
    // Withdrawn partway: what was due before still counts, and what wasn't due yet no longer does.
    const q = c.sit.refuses === 'later' && this.first('refused', (e) => e.later); if (q) { this.quit = q.t; const at = lost(this.ev, c.turns, q.t); if (at !== null && this.end - at > 45) this.back = at; }
    // Pulling them out of danger comes before everything else, so the clock for the rest starts once they're clear.
    if (c.sit.trap?.kind === 'car') { const door = this.first('carDoor'); this.came ??= this.t0; if (door) this.t0 = Math.max(this.t0, Math.min(door.t, this.came + 40)); } // nobody can be touched through a closed door
    { const fit = (c.turns ?? []).find((t) => t.kind === 'seize' && t.t < this.t0 + 25), over = fit && ((c.turns ?? []).find((t) => t.kind === 'fitEnd' && t.t > fit.t)?.t ?? this.end); this.came ??= this.t0; if (fit) this.t0 = Math.max(this.t0, Math.min(over, this.t0 + 330)); } // nobody can be examined while they're seizing
    this.blaze = !!c.hazards?.some((h) => h.kind === 'blaze'); const out = (this.blaze && this.first(['drag', 'move'], (e) => e.clear)) || (this.sit.trap?.kind === 'car' && this.arrestAt !== null && this.first('move', (e) => e.car)); this.came ??= this.t0; if (out && out.t > this.t0) this.t0 = Math.min(out.t, this.t0 + 120); }
  first(id, f = () => true) { return this.ev.find((e) => [id].flat().includes(e.id) && f(e)); }
  all(id, f = () => true) { return this.ev.filter((e) => [id].flat().includes(e.id) && f(e)); }
  /** They still refuse at the end, whether from the start or after care began. */
  get stands() { return this.refused || (!!this.quit && !this.back); }
  /** You, or a partner told to: the first time a check was made. secs: how long it had to last. */
  /** Circulation, sensation or movement beyond the injury: a direct check, or a pulse at the wrist on that side. */
  csm(since = -1) { const { sit } = this, arms = [sit.injury?.region, sit.wound?.region, ...(sit.also ?? []).map((x) => (x.wound ?? x.injury)?.region)].map((r) => /(shoulder|upperArm|forearm|hand)([LR])$/.exec(r ?? '')?.[2]).filter(Boolean); return this.ev.find((e) => e.t > since && (e.id === 'csm' || (e.id === 'pulse' && arms.some((s) => e.artery === 'radial' + s)))); }
  check(id, secs = 0) { return this.ev.find((e) => (e.id === id && (e.secs ?? 99) >= secs) || (e.id === 'partnerReport' && e.task === { pulse: 'pulse', breathing: 'breathing', pupils: 'pupils', bp: 'bp', spo2: 'spo2', temp: 'temp' }[id])); }
  /** Seconds after reaching the patient. */
  since(e) { return e ? Math.max(0, e.t - this.t0) : Infinity; }
  after(t) { return this.ev.filter((e) => e.t >= t); }
  get arrestAt() { return this.ev.find((e) => e.s?.arrest)?.t ?? (this.sit.arrest ? this.t0 : null); }
  /** When CPR became possible: once they were out of the car, if they were in one. */
  get cprFrom() { const a = this.arrestAt, out = this.sit.trap?.kind === 'car' && a !== null && this.first('move', (e) => e.car && e.t >= a); return out ? Math.min(out.t, a + 75) : a; }
  /** Where the condition shows on the body. */
  get site() { return this.sit.mark?.region ?? this.sit.wound?.region ?? this.sit.injury?.region; }
  /** Something that happened to the patient during the call: vomit, seize, arrest, cleared… */
  born(kind) { return this.turn(kind)[0]; }
  /** The first time something was done during a birth, timed from when it was needed. */
  birth(what, t = null) { const e = this.first('birth', (x) => x.do === what && (t === null || x.t >= t)); return t === null ? e : from(e, t); }
  turn(kind) { return (this.turns ?? []).filter((t) => t.kind === kind); }
  /** How long they could talk to you. */
  get awake() { if (this.lostAt) return 0; const e = this.ev.find((x) => x.t >= this.t0 && x.s && x.s.loc !== 'A') ?? (this.turns ?? []).find((t) => t.s && t.s.loc !== 'A'); return this.sit.base.loc !== 'A' ? 0 : e ? e.t - this.t0 : Infinity; }
  get lay() { return this.ev.some((e) => e.s?.loc && /[PU]/.test(e.s.loc)) || /[PU]/.test(this.sit.base.loc) || this.sit.arrest; }
}
const TOUCH = ['feel', 'pulse', 'pressure', 'airway', 'cspine', 'tap', 'pinch', 'dressing', 'touch', 'under', 'move', 'skin', 'compressions'];
const position = (l, ...p) => l.first('move', (e) => p.some((x) => e.text.includes(x)));
const has = (s, ...r) => r.includes(s.pose), CORE = /neck|chest|shoulder|pelvis|abdomen|back/, CARDIAC = { test: (id) => /^(mi|angina|panic)$/.test(id) || !!MORE[id]?.d.at(-1)?.heart };

const from = (e, t) => (e ? { ...e, from: t } : null);
/* id: [label, why, §, find(log) → event | true | null, seconds allowed, weight] */
export const CARE = {
  restUp: ['Kept them resting, sitting or half sitting', 'It eases the work of the heart.', 12, (l) => has(l.sit, 'sitLean', 'sit', 'tripod', 'floorSit', 'floorHold') && !position(l, 'their back') ? true : position(l, 'half sitting'), 300, 2],
  sitUp: ['Let them sit up to breathe', 'Lying flat makes breathing harder.', 12, (l) => has(l.sit, 'sit', 'tripod', 'floorSit', 'sitLean', 'floorHold', 'stand') && !position(l, 'their back') ? true : position(l, 'half sitting'), 180, 3],
  visor: ['Lifted the visor to check their breathing', 'You can’t hear or feel their breath through it.', 10, (l) => (/^full/.test(l.sit.helmet ?? '') ? l.first(['visor', 'helmet']) : 'skip'), 120, 3],
  helmetOff: ['Took the helmet off, with someone else holding the head', 'The chin bar kept you from the airway. One person holds the head while the other eases it off.', 10, (l) => (l.mfr ? l.first('helmet', (e) => e.held) : 'skip'), 180, 6],
  getOff: ['Got it off the right way', 'Squeezing, twisting or burning it makes it empty itself into the skin.', 9, (l) => l.first('removed', (e) => e.good), 420, 4],
  sip: ['Gave them water to sip', 'They’re short of water, and awake enough to drink safely.', 12, (l) => l.first('drink'), 420, 3],
  keepStill: ['Splinted the bitten limb, so it stays still', 'Moving the muscles spreads the venom.', 9, (l) => l.first(['splint', 'sling'], (e) => !e.region || e.region.at(-1) === l.site?.at(-1)), 600, 4],
  layFlat: ['Laid them flat', 'It helps the blood and oxygen reach where they’re needed.', 12, (l) => (has(l.sit, 'supine') && !position(l, 'half sitting') ? true : position(l, 'their back')), 300, 3],
  timeFit: ['Found out how long it had been going on', 'Past five minutes, it’s an emergency of its own.', 12, (l) => l.first(['when', 'moi']), 240, 3],
  restDown: ['Had them rest, sitting or lying down', 'It restores blood flow to the brain.', 12, (l) => (has(l.sit, 'stand') ? l.first('move') : true), 300, 1],
  calm: ['Reassured them', 'Fear raises the heart and breathing rate.', 12, (l) => l.first('reassure'), 600, 1],
  aedNear: ['Had an AED brought to them', 'Chest pain can turn into cardiac arrest.', 12, (l) => l.first(['aedSent', 'aedHere', 'aedOn']) ?? (l.kit?.includes('aed') ? true : null), 300, 2],
  cpr: ['Started compressions', 'Without them, the brain has only minutes.', 7, (l) => { const a = l.arrestAt; return a === null ? null : l.after(a).find((e) => /^(compressions|cprStart|partnerCPR)$/.test(e.id)); }, 60, 6],
  aed: ['Used the AED', 'An early shock is the best chance of restarting the heart.', 7, (l) => l.first('aedAnalyse'), 240, 5],
  breaths: ['Gave breaths', 'They weren’t breathing well enough to stay alive.', 7, (l) => l.first('breath', (e) => e.good !== false) ?? l.first('partner', (e) => e.task === 'bvm'), 120, 4],
  openAir: ['Opened the airway', 'An unresponsive person’s tongue can block it.', 4, (l) => l.first('airway') ?? l.first(['breath']) ?? l.first('partner', (e) => e.task === 'bvm'), 90, 3],
  fast: ['Checked face, arms and speech', 'It’s how a stroke is recognized.', 12, (l) => l.first('fast'), 300, 4],
  onset: ['Asked when it started', 'Stroke treatment depends on the time of onset.', 12, (l) => l.first('when'), 480, 3],
  nilByMouth: ['Gave nothing by mouth', 'They could choke, or need surgery.', 8, (l) => !l.first('drink') || null, 9999, 1],
  coach: ['Coached slow breathing', 'It helps them get more from each breath.', 12, (l) => l.first('coach') ?? l.first('say', (e) => /breath/i.test(e.text)), 300, 2],
  oxygenLow: ['Gave oxygen for a low reading', 'The target is 92 to 96%.', 7, (l) => (l.mfr ? l.first('oxygen', (e) => e.device) ?? (l.ev.some((e) => e.s?.o2 < 92) ? null : 'skip') : 'skip'), 300, 3],
  oxygenHigh: ['Gave high-flow oxygen, whatever the oximeter said', 'Gas poisoning needs it regardless of the reading.', 7, (l) => (l.mfr ? l.first('oxygen', (e) => e.flow >= 10) : 'skip'), 300, 4],
  calmParent: ['Reassured the parent', 'A calm parent keeps the baby calm, and gives better answers.', 12, (l) => l.first(['reassure', 'calm']), 600, 2],
  coolLight: ['Kept them lightly dressed, not wrapped up', 'Extra layers hold the heat in.', 12, (l) => (l.first('warm') ? null : true), 9999, 2],
  leftSide: ['Laid them on their left side', 'Late in pregnancy, it keeps the weight of the womb off the big blood vessels.', 15, (l) => l.first('move', (e) => /side|recovery/.test(e.text) && e.left), 420, 4],
  pregWeeks: ['Asked if they’re pregnant, and how far along', 'It changes what you look for, and paramedics will ask.', 15, (l) => (l.awake < 60 ? 'skip' : l.first('pregWeeks')), 420, 2],
  pregApart: ['Asked how far apart the contractions are', 'Under two minutes apart means the baby could come very soon.', 15, (l) => l.first('pregApart'), 420, 2],
  pregPush: ['Asked if they feel like pushing', 'An urge to push means there isn’t time to go anywhere.', 15, (l) => l.first('pregPush'), 420, 2],
  privacy: ['Gave them privacy', 'Keep them covered, and keep people back.', 15, (l) => l.first(['privacy', 'crowd']), 600, 2],
  mindNotice: ['Said what you noticed, and that you were worried', 'It opens the conversation without blame.', 11, (l) => l.first('mindNotice'), 300, 3],
  mindOpen: ['Asked an open question', 'It lets them say it in their own words.', 11, (l) => l.first('mindOpen'), 360, 3],
  mindListen: ['Gave them time, and listened', 'Being heard is what helps most.', 11, (l) => l.first('mindListen'), 480, 3],
  mindValidate: ['Told them their feelings make sense', 'Listen, understand, validate. You don’t have to agree or fix it.', 11, (l) => l.first('mindValidate'), 600, 3],
  mindAsk: ['Asked directly about suicide', 'It doesn’t put the idea in anyone’s head. It shows them they can talk about it.', 11, (l) => l.first('mindAsk'), 720, 5],
  mindSafe: ['Asked if they feel safe right now', 'It tells you how soon they need more help.', 11, (l) => l.first('mindSafe'), 780, 3],
  mindWho: ['Asked who they trust', 'Family, friends or a colleague can carry on after you leave.', 11, (l) => l.first('mindWho'), 900, 2],
  mindHelp: ['Told them about 9-8-8, or other help', 'You don’t have to solve it. You connect them with someone who can help.', 11, (l) => l.first(['mindHelp', '911']), 900, 4],
  mindLink: ['Connected them with help, together', '9-8-8 or 911. Either is right, and doing it with them makes it easier.', 11, (l) => l.first(['mindHelp', '911']), 780, 6],
  mindStay: ['Told them you’d stay', 'Someone in crisis isn’t left alone.', 11, (l) => l.first(['mindStay', 'reassure']), 900, 4],
  mindReal: ['Didn’t argue about what they see or hear', 'Say that you don’t see it, and that you can tell it’s frightening.', 11, (l) => l.first('mindReal'), 480, 4],
  birthReady: ['Got ready to help with the birth', 'With contractions this close, the baby would come before paramedics did.', 15, (l) => l.first('birth', (e) => e.do === 'ready'), 200, 3],
  birthNoPush: ['Told them not to push', 'With the cord or an arm coming first, pushing squeezes the cord. This baby needs surgery.', 15, (l) => { const at = l.born('babyShows'); return !STUCK[l.sit.birth?.kind] || !at ? 'skip' : l.birth('pant', at.t) ?? null; }, 120, 6],
  birthCall: ['Called 911 again about what was coming first', 'They need to get the hospital ready for surgery.', 15, (l) => { const at = l.born('babyShows'); return !STUCK[l.sit.birth?.kind] || !at ? 'skip' : from(l.after(at.t).find((e) => e.id === 'report' && /cord|arm|limb|hand|first|birth|baby/i.test(e.claim ?? '')), at.t); }, 150, 3],
  birthHand: ['Supported the head as it came out', 'Light pressure with your palm keeps it from coming too fast.', 15, (l) => { if (l.sit.birth?.kind === 'breech') return l.birth('hand') ?? 'skip'; const h = l.born('babyHead'); return h ? (h.torn ? null : l.birth('hand')) : 'skip'; }, 9999, 4],
  birthNeck: ['Checked for the cord around the neck', 'It’s common, and it usually slips over the head.', 15, (l) => { const h = l.born('babyHead'); return !h || l.sit.birth.kind === 'breech' ? 'skip' : l.birth('neck', h.t); }, 60, 4],
  birthDry: ['Dried the baby and rubbed their back', 'It warms them, and gets them breathing.', 15, (l) => { const b = l.born('born'); return b ? l.birth('dry', b.t) : 'skip'; }, 30, 5],
  birthCPR: ['Started CPR on the baby', 'If rubbing hasn’t started their breathing in 30 seconds, start: 30 compressions with two fingers, then 2 tiny puffs.', 15, (l) => { const b = l.born('born'); return b && l.sit.birth.kind === 'flat' ? l.birth('cpr', b.t) : 'skip'; }, 75, 8],
  birthWrap: ['Wrapped the baby up warm', 'Newborns lose heat fast.', 15, (l) => { const b = l.born('babyCry'); return b ? l.birth('wrap', (l.born('born')?.t ?? b.t)) : 'skip'; }, 150, 4],
  birthChest: ['Laid the baby on their parent’s chest', 'Skin to skin keeps them warm, once the cord has stopped pulsing.', 15, (l) => { const b = l.born('babyCry'); return b && l.end - b.t > 60 ? l.birth('chest', b.t) : 'skip'; }, 240, 2],
  birthTime: ['Wrote down the time of birth', 'The hospital needs it.', 15, (l) => { const b = l.born('born'); return b && l.end - b.t > 60 ? l.birth('time', b.t) ?? from(/(born|birth|baby)[^\n]*\d|\d[^\n]*(born|birth|baby)/i.test(noteText(l.notes)) && { t: b.t + 60 }, b.t) : 'skip'; }, 300, 2],
  birthBleed: ['Slowed the bleeding after the birth', 'Firm rubbing low on the belly, and nursing, help the womb tighten. Nothing goes inside.', 15, (l) => { const g = l.born('gush'); return g ? l.birth('rub', g.t) : 'skip'; }, 90, 7],
  birthBag: ['Kept the placenta in a bag', 'It goes to the hospital with them, so doctors can check it’s complete.', 15, (l) => { const p = l.born('placenta'); return p && l.end - p.t > 45 ? l.birth('bag', p.t) : 'skip'; }, 180, 2],
  recovery: ['Turned them into the recovery position', 'It keeps the airway clear if they vomit.', 7, (l) => (has(l.sit, 'curled') ? true : position(l, 'recovery', 'side')), 420, 3],
  headCheck: ['Checked the head for injury', 'Alcohol can hide a head injury.', 5, (l) => l.first(['feel', 'look'], (e) => e.region === 'head'), 480, 2],
  cool: ['Cooled them with water', 'Their temperature had to come down.', 12, (l) => l.first('rinse') ?? l.first('cold', (e) => CORE.test(e.region)), 300, 4],
  warm: ['Kept them warm with the blanket', 'Losing heat makes shock and cold injuries worse.', 8, (l) => l.first('warm'), 480, 2],
  gentle: ['Handled them gently', 'Rough handling can upset a cold heart.', 12, (l) => l.all('move').length < 3 || null, 9999, 1],
  sampleAll: ['Looked for a cause with a full history', 'A faint can be the first sign of something serious.', 5, (l) => (['S', 'A', 'M', 'P', 'L', 'E'].filter((x) => l.first('sample' + x)).length >= 5 ? l.first('sampleE') ?? l.first('sampleL') : null), 600, 2],
  chestQ: ['Asked about chest pain and breathing', 'It rules out more serious causes.', 12, (l) => l.first('breathQ'), 420, 2],
  breathCheck: ['Kept a close eye on breathing', 'This can get worse quickly.', 6, (l) => l.all(['breathing', 'partnerReport'], (e) => e.id === 'breathing' || e.task === 'breathing')[1], 9999, 2],
  mouthLook: ['Looked in the mouth', 'You remove only what you can see.', 7, (l) => (l.lay ? l.first('mouth') : 'skip'), 90, 3],
  cspine: ['Had the head held still', 'The way they were hurt could have injured the spine.', 10, (l) => l.first(['cspine', 'handHead']), 90, 5],
  headQ: ['Asked about hitting the head or blacking out', 'It decides whether the head and neck need protecting.', 10, (l) => l.first(['lossC']) ?? l.first('moi', (e) => /head/i.test(e.text)) ?? l.first(['cspine', 'handHead']), 300, 2],
  bleed: ['Pressed on the bleeding', 'Direct pressure comes first.', 8, (l) => l.first('pressure', (e) => e.region === l.sit.wound?.region) ?? l.first('dressing', (e) => e.region === l.sit.wound?.region), 60, 5],
  dressing: ['Dressed and bandaged the wound', 'It holds the pressure once you let go.', 8, (l) => l.first('bandage', (e) => e.region === l.sit.wound?.region), 420, 3],
  cleanDress: ['Cleaned and covered the cut', 'It lowers the risk of infection.', 9, (l) => (l.first('clean') || l.first('rinse')) && l.first('dressing'), 600, 3],
  splint: ['Supported or splinted the injury', 'Movement causes pain and more damage.', 11, (l) => (/chest|abdomen|pelvis|neck|back/.test(l.sit.injury?.region ?? 'chest') ? 'skip' : l.first(['splint', 'sling', 'pad'])), 900, 3],
  sling: ['Supported the arm in a sling', 'It takes the weight off the injury.', 11, (l) => l.first('sling'), 900, 2],
  csm: ['Checked circulation, sensation and movement beyond the injury, before treating it', 'A lost pulse or feeling makes it urgent.', 11, (l) => { const s = l.first(['splint', 'sling']), e = l.csm(); return e && (!s || e.t <= s.t + 1) ? e : null; }, 900, 2],
  dontMove: ['Left the hip in the position found', 'Moving it causes pain and bleeding.', 11, (l) => !l.first('move') || null, 9999, 2],
  bellyFeel: ['Felt all of the abdomen', 'Tenderness is the only outward sign.', 5, (l) => l.first(['feel', 'look'], (e) => e.region === 'abdomen'), 420, 3],
  askSugar: ['Asked about medications, conditions and the last meal', 'Insulin without food explains it.', 5, (l) => (l.sit.base.loc !== 'A' && l.first('moi', (e) => /bystander/i.test(e.text))) || (l.first('sampleL') && l.first(['sampleM', 'sampleP'])), 420, 3],
  cough: ['Told them to keep coughing', 'While they can still cough, coughing works best.', 7, (l) => (l.sit.block?.mild ? l.first(['cough', 'blows']) : 'skip'), 30, 2],
  thrusts: ['Gave back blows and thrusts', 'Rounds of 5 back blows and 5 abdominal thrusts, or chest thrusts for a large person or an infant.', 7, (l) => { if (l.sit.base.loc !== 'A' || (l.sit.block?.mild && !l.turn('severe').length)) return 'skip'; const b = l.all('blows', (e) => !(isBaby(l.sit.age) && e.kind === 'belly')), th = b.filter((e) => e.kind !== 'back'); return b.some((e) => e.kind === 'back') && (th.length || l.turn('cleared').length) ? b[0] : null; }, 75, 6],
  chokeCPR: ['Started CPR once they were unresponsive', 'Compressions can push the object out.', 7, (l) => { const d = l.sit.base.loc === 'U' ? { t: l.t0 } : (l.turns ?? []).find((t) => t.s && /[PU]/.test(t.s.loc) && t.s.blocked); if (!d) return 'skip'; const e = l.after(d.t).find((x) => /^(compressions|cprStart|partnerCPR)$/.test(x.id)); return e ? { ...e, from: d.t } : null; }, 60, 6],
  epi: ['Gave their epinephrine in the outer thigh', 'It’s the one drug that reverses anaphylaxis.', 13, (l) => (l.sit.meds?.epi ? l.first('epi', (e) => e.good !== false) : 'skip'), 180, 6],
  inhaler: ['Helped them use their own inhaler', 'Shake, breathe out, breathe in slowly while pressing, then hold.', 13, (l) => (l.sit.meds?.inhaler && !labelBad(l.sit) ? l.first('inhaler', (e) => e.good > 0.7) : 'skip'), 240, 5],
  nitro: ['Helped them take their own nitroglycerin', 'Sitting down, once you’ve checked that it’s safe.', 13, (l) => (!l.sit.meds?.nitro || nitroOut(l.sit) || l.sit.condition !== 'angina' ? 'skip' : l.first('nitro')), 600, 4],
  sugar: ['Gave them sugar', 'Fifteen grams by mouth, only while they can swallow safely.', 12, (l) => (l.awake < 90 ? 'skip' : l.first('sugar')), 360, 5],
  splintHand: ['Splinted the finger or strapped it to the next one', 'It stops it moving.', 11, (l) => l.first(['splint', 'bandage', 'sling']), 900, 3],
  splintToe: ['Strapped the toe to the one beside it', 'The good toe holds the sore one still.', 11, (l) => l.first(['splint', 'bandage'], (e) => /^foot/.test(e.region ?? '')), 900, 3],
  jewel: ['Took off rings and watch', 'Swelling can turn a ring into a tourniquet.', 9, (l) => (/hand|forearm/.test(l.site ?? '') ? l.first('jewel') : 'skip'), 420, 2],
  coolBurn: ['Cooled the burn with water', 'As soon as possible, and for several minutes.', 9, (l) => l.first('rinse', (e) => e.region === l.site) ?? (l.site === 'face' ? l.first('eyewash') : null), 120, 5],
  flush: ['Rinsed the chemical off with plenty of water', 'It keeps doing harm until it’s gone.', 9, (l) => l.all('rinse', (e) => e.region === l.site)[1] ?? null, 300, 5],
  undress: ['Moved contaminated clothing out of the way', 'It holds the chemical against the skin.', 9, (l) => (/hand|face/.test(l.site ?? '') ? 'skip' : l.first('expose', (e) => e.region === l.site || e.regions?.includes(l.site)) ?? (l.first('rinse', (e) => e.region === l.site) ? 'skip' : null)), 180, 2], // water only goes on bare skin, so there was nothing in the way
  burnCover: ['Covered it with a loose, dry dressing', 'It protects the skin without sticking or squeezing.', 9, (l) => l.first('dressing', (e) => e.region === l.site), 900, 3],
  leaveLoad: ['Left the weight on their leg', 'On an arm or leg, it stays until paramedics are there. Letting go suddenly can start bleeding and send poisons to the heart.', 10, (l) => !l.first('lift') || null, 9999, 5],
  liftLoad: ['Got the weight off their chest', 'They can’t breathe in under it. On the head, neck, chest or belly, it comes off as soon as it’s safe.', 10, (l) => l.first('lift'), 90, 7],
  onFeet: ['Let them stay on their feet', 'Someone who is already up and walking doesn’t need to be laid down.', 10, (l) => (l.turn('worse').length ? 'skip' : !l.first('move', (e) => /back|side|recovery/.test(e.text)) || null), 9999, 4],
  solidFelt: ['Found that they were frozen stiff', 'A chest too stiff to push down is one of the few reasons not to start CPR.', 7, (l) => l.first(['solidFelt', 'feel']), 240, 5],
  solidLeave: ['Left them as they were found', 'Moving them or working on them can’t help, and whoever investigates needs to see how they were.', 7, (l) => !l.first(['move', 'drag', 'breath', 'shock', 'partnerCPR']) || null, 9999, 6],
  solidBack: ['Kept people back', 'Nothing should be touched, and they deserve some dignity.', 3, (l) => l.first(['crowd', 'warm']), 400, 3],
  leaveIn: ['Left the object where it was', 'Pulling it out can start heavy bleeding.', 9, (l) => !l.first('pull') || null, 9999, 3],
  around: ['Built up dressings around the object', 'It steadies the object and presses beside the wound.', 9, (l) => l.first('dressing', (e) => e.around), 420, 4],
  eyeCover: ['Covered the eye without pressing on it', 'Padding goes around the object, not on it.', 9, (l) => l.first('dressing', (e) => e.region === 'face' && e.around), 480, 4],
  eyeLoose: ['Covered the eye without pressing on it', 'Covering it rests it. Covering both stops them moving together.', 9, (l) => l.first('eyepad') ?? l.first('dressing', (e) => e.region === 'face'), 480, 4],
  eyeMoist: ['Covered the eye with something moist, without pressing', 'It dries out quickly, and pressure destroys it.', 9, (l) => l.first('dressing', (e) => e.region === 'face' && e.moist), 420, 5],
  eyeRinse: ['Rinsed the eyes with plenty of water', 'Every second counts.', 9, (l) => l.first('eyewash'), 90, 6],
  moist: ['Covered it with a moist dressing', 'Bowel is damaged if it dries out.', 9, (l) => l.first('dressing', (e) => e.region === 'abdomen' && e.moist), 420, 5],
  part: ['Looked after the part that came off', 'Wrapped, in a bag, kept cool, never straight on ice.', 9, (l) => l.first('part', (e) => e.good), 600, 4],
  pinchNose: ['Pinched the soft part of the nose', 'For ten minutes, sitting up and leaning forward.', 9, (l) => l.first('pinchNose'), 180, 5],
  biteGauze: ['Had them bite on gauze', 'Pressure stops a bleeding socket.', 9, (l) => l.first('dressing', (e) => e.region === 'face') ?? l.first('pressure', (e) => e.region === 'face'), 300, 3],
  saveTooth: ['Kept the tooth moist', 'In milk, or wrapped in damp gauze, held by the crown.', 9, (l) => l.first('part', (e) => e.good), 480, 4],
  chestOpen: ['Left the chest wound open, or covered it loosely', 'Sealing it can trap air and stop the lung from filling.', 10, (l) => !l.first('bandage', (e) => e.region === 'chest') || null, 9999, 3],
  earLoose: ['Didn’t block the ear', 'Let it drain into a loose dressing.', 9, (l) => !l.first('pressure', (e) => /head/.test(e.region) && l.sit.wound?.at === 'ear') || null, 9999, 2],
  advise: ['Advised them to see a doctor', 'Bites need checking for infection and rabies.', 6, (l) => l.first('advise') ?? l.first('911'), 9999, 3],
  air: ['Let in fresh air', 'The gas was still there.', 3, (l) => (l.hazards?.some((h) => h.kind === 'gas' && h.control) ? l.first('control') : 'skip'), 180, 4],
  aspirin: ['Gave aspirin: 2 × 80 mg, chewed', 'It slows the clot that’s blocking the artery.', 13, (l) => (l.mfr && !aspirinOut(l.sit) && l.awake > 120 ? l.first('aspirin', (e) => e.right) : 'skip'), 600, 4],
  naloxone: ['Gave naloxone into a nostril', 'It reverses the opioid. Breaths keep them alive until it works.', 13, (l) => (l.mfr ? l.first('naloxone', (e) => e.ok) : 'skip'), 240, 4],
  clearAir: ['Cleared the mouth', 'Anything in the mouth can be breathed into the lungs.', 7, (l) => l.first('suction', (e) => e.fluid > 0.1) ?? position(l, 'recovery', 'side'), 180, 3],
  binder: ['Put a pelvic binder on, level with the hips', 'It holds a broken pelvis together and slows the bleeding inside.', 10, (l) => l.first('binder', (e) => e.right), 600, 3],
  coldPack: ['Put a cold pack on the injury', 'It limits pain and swelling: 15 minutes on, 15 off.', 11, (l) => l.first('cold'), 900, 1],
  heatPack: ['Warmed the core with a heat pack', 'Neck, chest and armpits first. Warming the limbs first can make things worse.', 12, (l) => l.first('heat', (e) => CORE.test(e.region)), 600, 2],
  others: ['Asked the people nearby what they’d noticed', 'Others can be poisoned too.', 3, (l) => l.first('moi', (e) => /bystander/i.test(e.text)) ?? l.first('crowd'), 420, 1],
  whatPoison: ['Asked what they had taken, and when', 'It decides the treatment.', 12, (l) => l.first('moi') && l.first(['when', 'sampleE', 'sampleL']), 300, 3],
};
const HARM = {
  drink: ['Gave a drink', 'Nothing by mouth for this patient.', 8, (l) => l.first('drink')],
  moved: ['Moved them without needing to', 'It can make the injury worse.', 14, (l) => l.first('move', (e) => !e.roll)],
  pulled: ['Pulled it out, or pushed it back in', 'It can start heavy bleeding and more damage.', 9, (l) => l.first('pull')],
  pressEye: ['Pressed on the eye', 'Any pressure can damage it.', 9, (l) => l.first('pressure', (e) => e.region === 'face') ?? l.first('bandage', (e) => e.region === 'face' && e.tension > 0.5)],
  rinsedEye: ['Rinsed a cut eye', 'Water can carry dirt into it.', 9, (l) => l.first('eyewash')],
  helmetGone: ['Took the helmet off when they could breathe', 'It moves the neck. It comes off only when it blocks the airway.', 10, (l) => l.first('helmet')],
  iced: ['Put ice on a snakebite', 'It damages skin that’s already in trouble.', 9, (l) => l.first('cold', (e) => e.region === l.site)],
  laced: ['Put a tourniquet on for a snakebite', 'It traps the venom, and can cost them the limb.', 9, (l) => l.first('tourniquetOn')],
  pressMark: ['Pressed or rubbed frozen skin', 'It tears the tissue.', 12, (l) => l.first('pressure', (e) => e.region === l.site)],
  tightBurn: ['Bandaged a burn tightly', 'It’ll swell, and it’s fragile.', 9, (l) => l.first('bandage', (e) => e.region === l.site && e.tension > 0.7)],
  sealed: ['Wrapped the open chest wound tightly', 'It can trap air in the chest.', 10, (l) => l.first('bandage', (e) => e.region === 'chest')],
  laidFlat: ['Laid them flat', 'Fluid spreads through the lungs, and they can’t breathe.', 12, (l) => l.first('move', (e) => /their back/.test(e.text) && e.s?.loc === 'A')],
  flat: ['Laid them down with a nosebleed', 'Blood runs down the throat and makes them sick.', 9, (l) => l.first('move', (e) => /back/.test(e.text))],
  tooMuchO2: ['Gave more oxygen than they needed', 'With home oxygen for lung disease, the target is 88 to 92%.', 7, (l) => l.first('oxygen', (e) => e.flow >= 10 && e.s?.o2 >= 88)],
};
/** Fluid from the ear or nose: a skull fracture, whatever else is wrong. */
const leaks = (sit) => seenFor(sit).marks.some((m) => m.kind === 'clear' || m.kind === 'pink');
/** Ways the responder kit can be misused, checked in every call. [label, why, §, find, weight] */
const MISUSE = [
  ['Gave aspirin to someone who wasn’t fully alert', 'They could choke on it.', 13, (l) => l.first('aspirin', (e) => e.s && e.s.loc !== 'A'), 4],
  ['Gave aspirin for something other than chest pain', 'It can make bleeding and some strokes worse.', 13, (l) => !CARDIAC.test(l.sit.condition) && l.first('aspirin'), 4],
  ['Gave the wrong amount of aspirin, or didn’t have it chewed', 'The directive is 2 × 80 mg, chewed.', 13, (l) => CARDIAC.test(l.sit.condition) && l.first('aspirin', (e) => !e.right), 2],
  ['Gave aspirin without asking about allergies first', 'Checking comes before any medication.', 13, (l) => { const a = l.first('aspirin'); return a && l.sit.base.loc === 'A' && !l.first(['sampleA', 'asaQ'], (e) => e.t <= a.t) && a; }, 2],
  ['Gave aspirin without asking about bleeding, or a recent injury or surgery', 'Aspirin makes any bleeding worse.', 13, (l) => { const a = l.first('aspirin'); return a && l.sit.base.loc === 'A' && !(l.first('bleedQ', (e) => e.t <= a.t) && l.first('injuryQ', (e) => e.t <= a.t)) && a; }, 2],
  ['Wasted a dose of naloxone', 'Each device holds one dose, for the nose only.', 13, (l) => l.first('naloxone', (e) => !e.ok), 2],
  ['Gave naloxone to someone who was breathing well enough', 'It’s for someone unresponsive who breathes fewer than 10 times a minute, or not at all.', 13, (l) => l.sit.condition !== 'opioid' && l.first('naloxone', (e) => e.s && e.s.rr >= 10), 1],
  ['Put an airway in someone awake enough to gag', 'It can make them vomit.', 7, (l) => l.first(['opa', 'npa'], (e) => e.s && /[AV]/.test(e.s.loc)), 2],
  ['Slid the OPA straight in', 'It pushes the tongue back and blocks the throat.', 7, (l) => l.first('opa', (e) => e.result === 'tongue'), 2],
  ['Used an NPA with a head or face injury', 'With a fracture at the base of the skull, it could go where it shouldn’t.', 7, (l) => (noNose(l.sit) || leaks(l.sit)) && l.first('npa', (e) => /in|bleed/.test(e.result)), 4],
  ['Put the NPA in without jelly', 'It tears the lining of the nose.', 7, (l) => l.first('npa', (e) => e.result === 'bleed'), 1],
  ['Gave oxygen they didn’t need', 'At 94% or higher, it isn’t routine.', 7, (l) => !/fumes|chlorine|copd|smoke/.test(l.sit.condition) && !l.case.care.includes('oxygenHigh') && l.arrestAt === null && l.first('oxygen', (e) => e.device && e.flow > 0 && e.s && e.s.o2 >= 95 && e.s.shock < 0.28), 1],
  ['Used a tourniquet where there was no severe bleeding', 'It cuts off all blood to the limb.', 8, (l) => l.first('tourniquetOn', (e) => ![l.sit.wound, ...(l.sit.also ?? []).map((x) => x.wound)].some((w) => w?.rate >= 120 && e.region.at(-1) === w.region.at(-1))), 4],
  ['The tourniquet didn’t stop the artery', 'A loose one, or one over a joint, can make bleeding worse.', 8, (l) => { const a = l.first('tourniquetOn'); return a && !l.first('tourniquet', (e) => e.stops) && a; }, 3],
  ['Took a tourniquet off', 'Once it’s on, only a hospital should release it.', 8, (l) => l.first('tourniquetOff'), 3],
  ['Put the pelvic binder on too high', 'It has to sit over the hips, level with the top of the thigh bones.', 10, (l) => l.first('binder', (e) => !e.right), 2],
  ['Put a collar on without anyone holding the head', 'The head can move while it goes on.', 10, (l) => l.case.spine && l.first('collar', (e) => !e.held), 2],
  ['Put a cold or heat pack straight on the skin', 'It can burn. Wrap it in a cloth.', 11, (l) => l.first(['cold', 'heat'], (e) => e.onSkin), 1],
];
export const WEIGHTS = { scene: 15, primary: 25, secondary: 15, treatment: 25, ongoing: 10, communication: 10, people: 12 };
export const CATEGORY = { scene: 'Scene safety and consent', primary: 'Primary survey and life threats', secondary: 'Secondary survey and history', treatment: 'Treatment', ongoing: 'Ongoing care', communication: 'Communication and handover', people: 'People skills' };

/** Steps where minutes decide how someone does. Only these lose marks for being late, and everyone gets half as long again as the guideline, because walking and aiming with a mouse are slower than the real thing. */
const SOON = new Set(['cpr', 'breaths', 'openAir', 'aed', 'bleed', 'cspine', 'thrusts', 'chokeCPR', 'cough', 'clearAir', 'mouthLook', 'epi', 'inhaler', 'naloxone', 'aspirin', 'sugar', 'oxygenHigh', 'oxygenLow', 'coolBurn', 'flush', 'eyeRinse', 'cool', 'air', 'liftLoad', 'visor', 'helmetOff', 'sitUp', 'birthNoPush', 'birthNeck', 'birthDry', 'birthCPR', 'birthWrap', 'birthBleed', 'birthCall']);
const URGENT = /^(Called 911|Checked if they respond|Checked breathing (for|after)|Recognized that|Didn’t mistake|Got them (out of the car|away from)|Turned (the engine|them on their side after)|Cleared the airway when|Found and pressed on the other|Went back to airway|Rechecked breathing and pulse once|Gave high-flow oxygen with|Made the hazard safe|Shut off the leaking|Had the (traffic|sleds)|Got rid of the gas|Turned off the|Stopped the machine|Asked for the police|Kept your distance)/;
const GRACE = 1.5;
/** The notebook is free text, so anything worth keeping counts. */
export const jotted = (notes) => noteText(notes).trim().length >= 12;
/** The marking sheet for one call. c: { sit, events, notes, end, kit, hazards, handover, turns } */
export function mark(c) {
  const l = new Log(c), K = l.case, items = [], crit = [], s0 = l.sit.base, solid = !!l.sit.solid, dead = !solid && l.arrestAt !== null && (!!l.sit.arrest || l.end - l.arrestAt > 45) /* no time to act on one in the last moments */, early = dead && l.arrestAt - l.t0 < 90;
  /** Alone with someone who needs a breath every 5 seconds, there's no time for anything else. */
  const k = l.sit.skill ?? {}, tries = l.all('unheard'), tried = (id) => l.first(id) ?? l.first('unheard', (e) => e.want === id), way = k.id !== 'language' || l.first(['wayApp', 'wayFriend', 'wayPhone']), voiceless = k.id === 'speech' && !l.first('wayPen'); // how far you could get with words
  const choked = !dead && !!l.sit.block && !l.turn('cleared').length && l.ev.length > 1 && /[PU]/.test(l.ev.at(-1).s?.loc ?? ''); // CPR until it comes out leaves no time for the rest
  const whole = wholeBody(l.sit), breathing = !l.mfr && !dead && K.care.includes('breaths') && s0.rr < 10;
  /** found: the event, true, null (missed) or 'skip' (doesn't apply). late: seconds allowed. */
  const add = (cat, label, why, src, found, late = 9999, w = 1, from = l.t0, soon = URGENT.test(label)) => { if (found === 'skip' || found === undefined && late === 'na') return null; const at = found?.t, secs = at === undefined ? null : Math.max(0, at - from - (l.back && at >= l.back ? l.back - l.quit : 0)), it = { due: from + late, cat, label, why, src, w, at, secs, state: !found ? 'missed' : soon && secs !== null && secs > late * GRACE ? 'late' : 'done' }; items.push(it); return it; };
  const touch = l.first(TOUCH, (e) => !(e.car && l.blaze)), // pulling them away from a fire can't wait for gloves
     before = (e, x) => (e ? (!x || e.t <= x.t ? e : { ...e, t: e.t, tardy: true }) : null);

  /* scene */
  const saidNo = l.first('refused')?.t ?? l.came ?? l.t0;
  add('scene', 'Looked around before going in', 'Hazards are easier to see from outside.', 3, l.first('scan'), 45, 2);
  const inCar = l.sit.trap?.kind === 'car';
  if (inCar) {
    const out = l.first('move', (e) => e.car); add('scene', 'Turned the engine off', 'A running engine can start a fire, or move the car while you’re leaning into it.', 3, l.first('ignition'), 120, 3, l.came);
    if (dead) add('primary', 'Got them out of the car', 'CPR only works on a flat, firm surface.', 3, out, 100, 7, l.came); else if (out && !l.blaze && !(l.turn('evac')[0]?.t < out.t)) { const it = add('treatment', 'Took them out of the car when nothing was threatening them', 'With a possible spinal injury, they stay where they are, with the head held still, until paramedics come. Only danger, or a need for CPR, makes it worth moving them.', 3, null, 9999, 5); it.harm = true; it.at = out.t; }
  }
  { const pull = l.first('drag'); if (l.blaze) add('scene', 'Got them away from the fire', 'It was spreading, and nothing nearby could stop it. Danger is the one good reason to move someone first.', 3, l.first(['drag', 'move'], (e) => e.clear), inCar ? 110 : 80, 6, l.came); else if (pull && !dead) { const it = add('treatment', 'Dragged them when nothing was threatening them', 'Moving someone can make an injury worse. Only danger makes it worth it.', 3, null, 9999, K.spine ? 5 : 3); it.harm = true; it.at = pull.t; } }
  for (const h of l.hazards ?? []) { let e = h.control ? l.first('control', (x) => x.text.toLowerCase().includes(h.control.toLowerCase())) : /traffic|sleds/.test(h.kind) ? l.first('guard') : 'skip'; if (h.kind === 'leak') e ??= l.first('drag', (x) => x.dist > 3); add('scene', HAZARD_DONE[h.kind] ?? 'Made the hazard safe', 'You can’t help if you’re hurt, and it still threatened everyone there.', 3, e, 90, 4, h.from); }
  for (const w of l.turn('worried').slice(0, 1)) if (l.end - w.t > 45) add('people', 'Settled the upset bystander', 'Calm words or a small job usually do it, and then you can get on with helping.', 3, l.after(w.t).find((e) => /^(calm|aedSent|crowd|guard|handHead)$/.test(e.id) || (e.id === '911' && /bystander/.test(e.text))), 60, 4, w.t);
  for (const w of l.turn('hostile').slice(0, 1)) { if (l.end - w.t > 30) add('people', k.them ? 'Kept your distance while they were angry' : 'Kept your distance from the aggressive bystander', 'You can’t help anyone if you’re hurt.', 3, l.after(w.t).find((e) => e.id === 'backedOff') ?? l.after(w.t).find((e) => e.id === 'talkedDown'), 60, 4, w.t); if (l.end - w.t > 60) add('people', 'Asked for the police, or talked them down', 'Say who you are and what you’re doing, show you understand, and give them a choice. If that isn’t working, don’t push it: the police are the right service.', 3, l.first('police') ?? l.after(w.t).find((e) => e.id === 'talkedDown'), 90, 4, w.t); }
  for (const w of l.ev.filter((e) => e.id === 'gathered').slice(0, 1)) if (l.end - w.t > 60) add('people', 'Had the crowd step back', 'You need room to work, and they need air and some privacy.', 3, l.after(w.t).find((e) => e.id === 'crowd'), 240, 2, w.t);
  for (const w of l.ev.filter((e) => e.id === 'filming').slice(0, 1)) if (l.end - w.t > 60) add('people', 'Asked them to stop filming', 'Someone who’s hurt has a right to privacy and dignity.', 3, l.after(w.t).find((e) => e.id === 'noFilm'), 240, 1, w.t);
  for (const w of l.turn('lash').slice(0, 1)) { const on = l.after(w.t).filter((e) => e.t < w.t + 14 && e.t > w.t + 2 && isHands(e)); add('scene', 'Gave them room when they lashed out', 'Confused people calm faster when nobody is holding them.', 3, on.length ? null : true, 9999, 3); }
  const orderly = (label, why, src, e, w) => { const it = add('scene', label, why, src, before(e, touch), 9999, w); if (it && e && touch && e.t > touch.t + 1) { it.state = 'late'; it.after = true; } };
  orderly('Put on gloves before touching them', 'It protects both of you.', 3, l.first('gloves'), 2); add('scene', 'Said who you are', 'People need to know who’s helping them.', 3, tried('identify'), 9999, 1);
  const age = l.sit.age, young = !decides(age); // too young to decide alone, so a parent does. With no parent there, consent is implied
  if (young) { if (l.sit.parent && !l.sit.arrest && !l.sit.block && s0.rr > 0) orderly('Asked their parent for consent', 'A parent or guardian decides for a child. If none is there, consent is implied.', 3, l.first('consent', (e) => e.by === 'parent'), 3); }
  else if (s0.loc === 'A' && !l.sit.arrest && !l.sit.mute) orderly('Asked for consent before touching them', isKid(age) ? 'Someone who understands what’s happening can decide for themselves.' : k.id === 'language' ? 'An alert adult decides for themselves. A nod counts. If you’ve tried and can’t get through, and it’s serious, consent is implied.' : 'An alert adult decides for themselves.', 3, l.first('consent', (e) => e.by !== 'kin' || k.id === 'dementia') ?? (!way && K.call === true && tries.length > 1 ? tries[1] : undefined), 3);
  if (l.mfr && s0.loc === 'A' && !l.sit.arrest && !l.sit.mute && !l.refused && !(age < 8) && way && !voiceless && k.id !== 'dementia') { const o = oriented(l.ev), it = add('scene', `Checked if they know who and where they are, and the day${o.length && o.length < 3 ? ` (only ${o.join(' and ')})` : ''}`, 'Awake isn’t the same as thinking clearly, and only someone who is can consent.', 3, o.length === 3 || null, 9999, 2); it.part = o.length / 3; }
  if (K.spine && s0.loc === 'A' && !l.sit.mute && !l.refused) add('scene', 'Told them not to move', 'The way they were hurt could have injured the spine.', 3, tried('dontmove') ?? l.first('say', (e) => /still|don.t move/i.test(e.text)) ?? l.first(['cspine', 'handHead'], (e) => e.t - l.t0 < 30), 90, 1);
  add('scene', 'Found out what happened', 'It tells you what injuries to expect.', 3, l.first('moi'), 240, 2);

  /* primary */
  add('primary', 'Checked if they respond', 'It decides everything that follows.', 3, l.first(['voice', 'tap', 'pinch', 'answered', 'consent', 'unheard', 'gesture', 'face']), 45, 2);
  if (l.lay) add('primary', 'Opened or checked the airway', 'It can block without a sound.', 4, dead && early ? l.first(['airway', 'mouth', 'breath', 'compressions', 'partnerCPR']) : l.first(['airway', 'mouth', 'breath']), 90 + Math.max(0, (l.ev.find((e) => e.s && (e.s.arrest || /[PU]/.test(e.s.loc)))?.t ?? l.t0) - l.t0), 2);
  if (l.refused) add('primary', 'Watched their breathing without touching them', 'You can still see how they’re doing.', 4, l.check('breathing', 8), 240, 2);
  else if ((!dead || !early) && !choked) {
    const wash = l.sit.birth ? 300 : K.care.some((k) => /^(eyeRinse|coolBurn|flush)$/.test(k)) ? 90 * l.all('eyewash').filter((e) => e.t - l.t0 < 90).length + 60 * l.all('rinse').filter((e) => e.t - l.t0 < 180).length : 0; // water first is right for these, so checks can wait for it
    add('primary', 'Checked breathing for about 10 seconds', 'Rate, rhythm and depth.', 4, l.check('breathing', 8), 120 + wash, 3); add('primary', 'Checked the pulse for about 10 seconds', 'Rate, rhythm and strength.', 4, l.check('pulse', 8), 150 + wash, 3);
    { const p = l.ev.find((e) => e.id === 'pulse' && e.secs >= 5 && e.artery), up = p && /[AV]/.test(p.s?.loc ?? s0.loc), neck = p && /carotid/.test(p.artery); if (p && isBaby(l.sit.age)) add('primary', 'Felt for the pulse inside the upper arm', 'An infant’s neck is short and soft, so the brachial pulse is easier to find.', 4, /brachial/.test(p.artery) || null, 9999, 2); else if (p && !(up && neck && ((p.s?.bp?.[0] ?? 120) < 90 || l.sit.pose === 'crumpled' /* wrists trapped underneath */))) add('primary', up ? 'Felt for the pulse at the wrist' : 'Felt for the pulse at the neck', up ? 'They were responsive, so the wrist is the place. The neck is for someone who isn’t.' : 'In someone unresponsive, the wrist can have no pulse while the heart is still beating.', 4, up !== neck || null, 9999, 1); }
    add('primary', 'Checked the skin', 'Colour, temperature and moisture show how the blood is flowing.', 4, l.first(['skin']), 240, 2);
    if (l.mfr) add('primary', 'Used the oximeter', 'Part of checking breathing. The reading decides whether they need oxygen.', 4, l.check('spo2'), 300, 2);
    if (!breathing && whole) { const at = RAPID.map((r) => l.first(['feel', 'look'], (e) => areaIn(e) === r)), n = at.filter(Boolean).length, it = add('primary', `Rapid body survey${n && n < RAPID.length ? ` (${n} of ${RAPID.length} parts)` : ''}`, 'It finds bleeding and injuries nobody has mentioned.', 4, n === RAPID.length ? { t: Math.max(...at.map((e) => e.t)) } : null, 300, 3); it.part = n / RAPID.length; }
  } else add('primary', 'Recognized that they weren’t breathing normally', 'No longer than 10 seconds before starting CPR.', 4, l.check('breathing') ?? l.first(['compressions', 'cprStart', 'partnerCPR']), 60, 3);
  { const g = l.turn('gasp')[0]; if (g && dead && l.end - g.t > 45) add('primary', 'Didn’t mistake the gasps for breathing', 'A gasp every several seconds is agonal breathing. Treat it as not breathing: start CPR.', 4, l.after(g.t).find((e) => /^(compressions|cprStart|partnerCPR)$/.test(e.id)) ?? l.first(['compressions', 'cprStart', 'partnerCPR']), 60, 3, g.t); }
  if (l.mfr && !dead && s0.loc === 'U' && !l.sit.block && !l.refused) add('primary', 'Kept the airway open with an OPA or NPA', 'Someone unresponsive can’t hold their own airway open.', 7, l.first(['opa', 'npa'], (e) => /in|bleed/.test(e.result ?? 'in')) ?? l.first('partner', (e) => /opa|npa/.test(e.task)), 420, 2);
  { const tube = l.first('npa', (e) => /in|bleed/.test(e.result ?? '')); if (tube) add('primary', 'Checked the nose and ears before putting in an NPA', 'Clear or pink fluid, or bruising around the eyes or behind the ears, can mean a broken skull. Then it isn’t used.', 7, l.first('look', (e) => /^(head|face)$/.test(e.region) && e.t <= tube.t) ?? l.first('pupils', (e) => e.t <= tube.t), 9999, 2); }
  const nine = l.first('911');
  if (K.call === true || l.stands) add('primary', 'Called 911', l.stands ? 'Someone refusing care still gets a 911 call.' : 'This needed paramedics.', 3, nine, dead ? 90 : l.refused || l.quit && K.call !== true ? (l.quit ? l.quit - l.t0 : 0) + 300 : 180, 4);

  /* life threats belong to the primary survey, whatever caused them */
  const low = l.mfr && !dead && (s0.o2 ?? 98) < 90 && l.sit.condition !== 'copd' && l.sit.condition !== 'choking', more = [...(l.sit.fluid && !(l.sit.arrest && !l.mfr) ? ['clearAir'] : []), ...(l.mfr && l.sit.internal && l.sit.injury?.region === 'pelvis' ? ['binder'] : []), ...(low && !K.care.includes('oxygenHigh') ? ['oxygenLow'] : [])];
  const LIFE = ['cpr', 'breaths', 'openAir', 'bleed', 'cspine', 'aed', 'thrusts', 'chokeCPR', 'cough', 'epi', 'clearAir'], care = [...new Set([...K.care, ...more, ...(dead ? ['cpr', 'aed'] : [])])].filter((k) => !(l.sit.condition === 'drowning' && k === 'breaths' && s0.rr > 0 && !l.sit.arrest) && !((dead || breathing) && k === 'warm') && !(dead && early && (k === 'cspine' || k === 'bleed' && (l.sit.wound?.rate ?? 0) < 100)) /* CPR leaves no hands for them */ && !l.refused);
  for (const k of care) { const [label, why, src, find, late, w] = CARE[k]; if (l.awake < 100 && s0.loc === 'A' && /^(fast|onset|chestQ|headQ|askSugar|calm|coach|whatPoison|inhaler|nitro)$/.test(k) || s0.loc !== 'A' && /^(coach|inhaler)$/.test(k) /* too drowsy to follow along or breathe it in */) continue; const e = find(l); const it = add(LIFE.includes(k) ? 'primary' : 'treatment', label, why, src, e, late, w, e?.from ?? (/^(cpr|aed)$/.test(k) && dead ? l.cprFrom : l.t0), SOON.has(k)); if (it) it.key = k; }
  /* the chest under the pads */
  if (dead) {
    const pads = l.all('pads'), c = l.sit.chest ?? {}, spots = pads.map((e) => e.spot).filter(Boolean), ready = (k) => l.first('prep', (e) => e.how === k), AREA = l.arrestAt;
    if (pads.length) {
      if (smallChest(age)) add('treatment', 'Used AED pads that fit a small child', 'Child pads go where their picture shows. With only adult pads, one goes on the front and one on the back, so they don’t touch.', 7, padsFit(age, pads[0].kind, spots) ? true : null, 9999, 4);
      else if (pads[0].kind === 'child') add('treatment', 'Used AED pads big enough for them', 'Child pads give a smaller shock. From about 8 years old, use adult pads.', 7, null, 9999, 4);
      { const at = pads.slice(-2).map((e) => e.at).filter(Boolean); if (at.length === 2 && !smallChest(age)) add('treatment', 'Put the pads on either side of the heart', 'One below the right collarbone and one on the left side below the armpit, or one on the front and one on the back. The shock only works if it passes through the heart.', 7, padsCross(at) || null, 9999, 3); }
      if (c.wet) add('treatment', 'Dried the chest for the AED pads', 'Water stops them sticking, and lets the shock run across the skin.', 7, ready('dry'), 300, 3, AREA);
      if (c.hair) add('treatment', 'Shaved the chest where the pads go', 'Pads have to lie flat on the skin.', 7, ready('shave'), 300, 3, AREA);
      if (c.patch && spots.includes('Upper right chest')) add('treatment', 'Took the medication patch off before the pads', 'With gloves on, then wipe the skin. It can block the shock and burn them.', 7, ready('peel'), 300, 3, AREA);
      if (c.chain) add('treatment', 'Moved the necklace away from the pads', 'Metal under a pad can burn them and weaken the shock.', 7, ready('aside'), 300, 2, AREA);
      if (c.device) add('treatment', 'Kept the pads clear of the device under the skin', 'A lump and a scar on the chest can be a pacemaker. Stay about 2.5 cm away.', 7, onDevice(c, pads.map((e) => e.at ?? e.spot)) ? null : pads[0], 9999, 3);
    }
  }
  /* second and third injuries, which nobody may have mentioned */
  if (!l.refused && !dead) for (const x of l.sit.also ?? []) {
    const g = (x.wound ?? x.injury).region, where = partOf(g).toLowerCase(), k = g.replace(/[LR]$/, ''), n = items.length, arm = /shoulder|upperArm|forearm|hand/.test(k), here = (e) => e.region === g;
    if (x.wound) { if (x.wound.rate >= 60) add('primary', `Found and pressed on the other bleeding wound (${where})`, 'The first injury you see isn’t always the only one.', 8, l.first(['pressure', 'dressing', 'tourniquetOn'], here), 300, 4); add('treatment', `Dressed the other wound (${where})`, 'It keeps it clean and holds back the bleeding.', 9, l.first(['bandage', 'dressing'], here), 1200, 2); }
    else if (/chest|pelvis|abdomen/.test(k) || x.injury.kind === 'bruise') add('secondary', `Found the other injury (${where})`, 'Checking the whole body turns up what the pain elsewhere hides.', 5, l.first(['feel', 'look'], here), 900, 3);
    else add('treatment', `Supported the other injury (${where})`, 'Movement causes pain and more damage.', 11, l.first(['splint', 'pad'], here) ?? (arm ? l.first('sling', (e) => !e.side || e.side === g.at(-1)) : null), 1200, 3);
    for (const it of items.slice(n)) it.site = g; // for the case log
  }
  /* what the patient did during the call, and how quickly it was dealt with */
  for (const v of l.turn('vomit').filter((t) => t.choking).slice(0, 1)) if (l.end - v.t > 45) add('primary', 'Cleared the airway when they vomited', 'Turned on their side, or swept or suctioned out, before it reached the lungs.', 7, l.after(v.t).find((e) => (e.id === 'move' && /side|recovery|Log rolled/.test(e.text)) || /^(sweep|suction)$/.test(e.id)), 30, 5, v.t);
  for (const f of l.turn('seize').slice(0, 1)) { const over = l.turn('fitEnd').find((t) => t.t > f.t)?.t ?? l.end, during = l.after(f.t).filter((e) => e.t < over), held = during.find((e) => /^(cspine|pressure|handHead|move|airway|mouth|sweep|drink)$/.test(e.id)); add('treatment', 'Let the seizure run without holding them down', 'Holding them, or putting anything in the mouth, causes injuries.', 12, held ? null : true, 9999, 4); if (l.end - over > 90 && !dead && !(inCar && !l.first('move', (e) => e.car))) add('treatment', 'Turned them on their side after the seizure', 'It keeps the airway clear while they come round.', 12, l.after(over).find((e) => e.id === 'move' && /side|recovery/.test(e.text)) ?? (l.turn('fitEnd').some((t) => t.side) || null), 90, 4, over); if (l.end - over > 60 && !dead) add('primary', 'Checked breathing after the seizure', 'It can stop.', 12, l.after(over).find((e) => /^(breathing|partnerReport)$/.test(e.id)), 60, 3, over); }
  { const w = l.turn('worse')[0]; if (w && !dead && l.end - w.t > 90) add('ongoing', 'Went back to airway, breathing and pulse when they got worse', 'A change means starting the primary survey again.', 6, l.after(w.t).find((e) => /^(breathing|pulse|airway|mouth|partnerReport|voice|tap)$/.test(e.id)), 60, 4, w.t); }
  /* no longer theirs to give: drop what wasn't due yet when they withdrew consent */
  const drop = () => { if (!l.quit) return; for (let i = items.length; i--;) { const x = items[i]; if (x.state === 'missed' && !x.harm && !x.keep && !/scene|communication/.test(x.cat) && x.label !== 'Called 911' && (l.back ? x.due > l.quit && l.end - l.back < x.due - l.quit : x.due > l.quit)) items.splice(i, 1); } };
  if (l.sit.refuses === 'later' ? l.quit && (l.back ?? l.end) - l.quit > 60 : l.sit.refuses === 'firm' ? l.refused || l.lostAt - saidNo > 60 : l.sit.refuses && l.awake > 100) add('scene', 'Explained the risk when they refused help', 'An alert adult can say no, but has to understand what could happen.', 3, l.after(l.quit ?? 0).find((e) => e.id === 'risks'), 9999, 4);
  if (l.refused || (l.stands && l.end - l.quit > 90)) {
    add('scene', 'Had them say the risk back', 'It shows they understood what they’re turning down.', 3, l.after(l.quit ?? 0).find((e) => e.id === 'repeatBack'), 9999, 3); add('scene', 'Checked they were thinking clearly', 'Only someone who knows who and where they are, and what day it is, can refuse.', 3, l.first('orient'), 9999, 3);
    add('communication', 'Told them when to get help', 'They may change their mind later.', 3, l.after(l.quit ?? 0).find((e) => e.id === 'advise'), 9999, 3);
    if (l.quit) { add('scene', 'Had them sign a refusal', 'Once care has begun, a refusal is put in writing.', 3, l.first('signed'), 9999, 3); const w = new Set(l.all('witness').map((e) => e.who)).size, it = add('scene', `Had two people witness it${w === 1 ? ' (1 of 2)' : ''}`, 'They confirm the patient understood and chose this.', 3, w >= 2 || null, 9999, 3); it.part = w / 2; }
    if (l.end - saidNo > 150) add('ongoing', 'Stayed and kept an eye on them', 'If they stop being alert, you’re allowed to help.', 3, l.after(saidNo + 45).find((e) => e.s?.no && /^(breathing|look|voice|sampleS|pain|breathQ|orient|reassure)$/.test(e.id)), 9999, 4).keep = true;
  }
  const forced = against(l.ev); if (l.refused || l.quit || forced.first) { const it = add('treatment', forced.first ? 'Touched them after they said no' : 'Respected their decision', forced.first ? 'An alert adult decides what happens to their body.' : 'You did what you could without touching them.', 3, forced.first ? null : true, 9999, 6); if (forced.first) { it.harm = true; it.at = forced.first.t; } }
  for (const [m, label] of [['epi', 'Epinephrine'], ['inhaler', 'An inhaler'], ['nitro', 'Nitroglycerin']]) { const e = l.first(m); if (e && !RIGHT[m].includes(l.sit.condition)) { const it = add('treatment', `${label} wasn’t right for this patient`, 'Every medicine needs the right person and the right reason.', 13, null, 9999, 4); it.harm = true; it.at = e.t; } }
  { const n = l.all('nitro'), b = l.sit.before ?? { n: 0 }, t0 = l.first('arrived')?.t ?? 0, prev = b.n ? t0 - b.ago * 60 : -1e9, often = n.find((x, i) => x.t - (i ? n[i - 1].t : prev) < 285 || i + b.n > 2), out = nitroOut(l.sit), harm = (label, why, w, e) => { const it = add('treatment', label, why, 13, null, 9999, w); it.harm = true; it.at = e.t; };
    if (n.length && out) harm('Gave nitroglycerin when it wasn’t safe', REASON[out], 5, n[0]); else if (often) harm('Nitroglycerin given too often', 'Up to 3 doses, 5 minutes apart, counting any they took before you came.', 3, often);
    if (n.some((e) => e.stand)) harm('Gave nitroglycerin to someone standing', 'It lowers the blood pressure, so they could faint. Have them sit first.', 2, n[0]);
    if (n.length && s0.loc === 'A') { const ask = [['erectile dysfunction or pulmonary hypertension drugs', 'edQ'], ['doses already taken', 'doseQ'], ['allergies', 'sampleA', 'asaQ']].filter(([, ...ids]) => !l.first(ids, (x) => x.t <= n[0].t)), it = add('treatment', `Asked what rules out nitroglycerin first${ask.length ? ` (not: ${ask.map((x) => x[0]).join('; ')})` : ''}`, 'It can drop the blood pressure dangerously.', 13, !ask.length || null, 9999, 3); it.part = 1 - ask.length / 3; if (l.mfr) add('treatment', 'Took a blood pressure before nitroglycerin', 'St. John’s guide gives no lower limit. Ontario paramedics don’t give it below 100 systolic, so it’s worth knowing.', 13, l.ev.find((e) => (e.id === 'bp' || (e.id === 'partnerReport' && e.task === 'bp')) && e.t <= n[0].t), 9999, 1); }
    if (!n.length && out && l.sit.meds?.nitro && l.sit.condition === 'angina' && l.awake > 180 && s0.loc === 'A' && !l.refused) add('treatment', 'Found out why their nitroglycerin wasn’t safe', REASON[out], 13, l.first({ drug: 'edQ', three: 'doseQ', allergy: ['sampleA'] }[out] ?? 'medCheck'), 900, 3); }
  { const a = l.first('aspirin'), out = aspirinOut(l.sit); if (a && out) { const it = add('treatment', 'Gave aspirin when it wasn’t safe', REASON[out], 13, null, 9999, 5); it.harm = true; it.at = a.t; } if (!a && out && l.mfr && l.sit.condition === 'mi' && l.awake > 180 && s0.loc === 'A' && !l.refused && !dead) add('treatment', 'Found out why aspirin wasn’t safe', REASON[out], 13, l.first({ allergy: ['sampleA', 'asaQ'], gi: 'bleedQ', clot: 'bleedQ', taken: 'doseQ', injury: 'injuryQ' }[out]), 900, 3); }
  for (const med of ['aspirin', 'nitro', 'epi', 'inhaler', 'naloxone']) { const r = sixRights(l, med, c.notes); if (!r) continue; const it = add('treatment', `Six rights for ${r.name}${r.missing.length ? ` (not checked: ${r.missing.join(', ')})` : ''}`, 'Right person, medication, amount, route, time and documentation. Read the label, ask when they last had any, and write down what you gave and when.', 13, !r.missing.length || null, 9999, 3); it.part = 1 - r.missing.length / 6; if (labelBad(l.sit) && med === 'inhaler') { const h = add('treatment', 'Used an inhaler with a bad label', REASON[labelBad(l.sit)], 13, null, 9999, 3); h.harm = true; h.at = r.at; } }
  { const e = l.first('epi', (x) => x.good === false); if (e && !l.first('epi', (x) => x.good !== false)) { const it = add('treatment', 'Epinephrine went in the wrong place', 'It belongs in the middle of the outer thigh, held for a few seconds.', 13, null, 9999, 3); it.harm = true; it.at = e.t; } }
  if (dead) { const last = l.all('compressions').reduce((n, e) => n + e.count, 0) + (l.first('partnerCPR') ? 200 : 0); add('treatment', 'Kept compressions going', 'Every pause lets blood flow drop.', 7, last >= 150 ? true : null, 9999, 4); const rate = l.all('compressions', (e) => e.count > 20 && e.rate); if (rate.length) add('treatment', 'Kept a rate of 100 to 120 a minute', 'Too fast or too slow moves less blood.', 7, rate.at(-1).rate >= 98 && rate.at(-1).rate <= 123 ? true : null, 9999, 3); if (l.first('shock')) add('treatment', 'Cleared everyone before the shock', 'A shock can hurt anyone touching the patient.', 7, l.all('shock').every((e) => !/without/.test(e.text)) || null, 9999, 3); }
  if (dead && l.mfr && young) { const runs = l.all('compressions').flatMap((e) => e.runs ?? []).slice(1); if (runs.length > 1) add('treatment', 'Gave a child 2 breaths after every 15 compressions', 'With two rescuers, children get breaths twice as often. Their hearts usually stop from a lack of oxygen.', 7, runs.filter((n) => n >= 12 && n <= 18).length >= runs.length * 0.6 || null, 9999, 3); }
  if (l.sit.weeks > 20) { const e = l.first('blows', (x) => x.kind === 'belly'); if (e) { const it = add('treatment', 'Gave abdominal thrusts late in pregnancy', 'They can hurt the baby. Use back blows and chest thrusts.', 7, null, 9999, 6); it.harm = true; it.at = e.t; } }
  if (isBaby(age)) { const e = l.first('blows', (x) => x.kind === 'belly'); if (e) { const it = add('treatment', 'Gave abdominal thrusts to an infant', 'They can injure the liver. Infants get back blows and chest thrusts.', 7, null, 9999, 6); it.harm = true; it.at = e.t; } }
  if (l.sit.worry) for (const [label, why, id, w] of MARKS) add('people', label, why, 6, l.first(id), 9999, w);
  for (const m of SKILLS.marks(l, { notes: noteText(c.notes), told: `${noteText(c.notes)} ${JSON.stringify(c.handover?.words ?? '')}`, hands: l.ev.filter(isHands) })) { const it = add('people', m.label, m.why, 3, m.found, m.late, m.w); if (it && m.part !== undefined) it.part = m.part; }
  if (isKid(age) || k.id === 'abuse') { const e = l.first('accuse'), A = isKid(age) ? ACCUSED : SKILLS.ACCUSED; if (e) { const it = add('people', A[0], A[1], 6, null, 9999, A[2]); it.harm = true; it.at = e.t; } }
  if (CONDITIONS[l.sit.condition].pack === 'mind') { const e = l.first('mindBad'); if (e) { const it = add('communication', 'Said something that shut them down', 'Comparing, arguing or promising to keep secrets makes it harder to talk. You may have to tell someone to keep them safe.', 11, null, 9999, 4); it.harm = true; it.at = e.t; } }
  for (const k of Object.keys(BIRTH_HARM)) { const e = l.first('birth', (x) => x.harm === k); if (e) { const it = add('treatment', ...BIRTH_HARM[k], null, 9999, k === 'tie' ? 3 : 7); it.harm = true; it.at = e.t; } }
  for (const e of l.all('bandage')) if (e.tight) { add('treatment', 'Kept bandages loose enough for blood flow', 'One was tight enough to cut off circulation.', 11, null, 9999, 2); break; }
  if (breathing) { const b = l.all('breath', (e) => e.good !== false), n = b.length, span = n ? l.end - b[0].t : 0; add('treatment', 'Kept giving breaths, about one every 5 seconds', 'They can’t breathe enough on their own, so stopping means their heart stops too.', 7, n && n >= span / 9 ? true : null, 9999, 6); }
  if (dead && l.mfr) add('treatment', 'Gave high-flow oxygen with the breaths', 'Cardiac arrest needs 10 to 15 litres.', 7, l.after(l.arrestAt).find((e) => e.id === 'oxygen' && e.device === 'bvm' && e.flow >= 10) ?? l.first('oxygen', (e) => e.flow >= 10), 360, 2, l.arrestAt);
  if (l.first('tourniquet')) { const at = l.first('tourniquet'); add('treatment', 'Wrote the time on the tourniquet', 'The hospital needs to know how long it’s been on.', 8, l.first('tourniquetTime'), 120, 2, at.t); }
  if (!l.mfr && K.spine) { const e = l.first('move', (e) => /side|recovery/.test(e.text) && e.s?.loc === 'A' && !(e.s.o2 < 90)); if (e) { const it = add('treatment', 'Rolled a possible spinal injury onto their side while they were alert', 'Keep them still. Rolling someone to check the back is for responders, with help.', 10, null, 9999, 3); it.harm = true; it.at = e.t; } }
  if (l.mfr) for (const [label, why, src, find, w] of MISUSE) { const e = find(l); if (e) { const it = add('treatment', label, why, src, null, 9999, w); it.harm = true; it.at = e.t; } }
  for (const k of K.avoid ?? []) { const [label, why, src, find] = HARM[k], e = find(l); if (e) { const it = add('treatment', label, why, src, null, 9999, 3); it.harm = true; it.at = e.t; } }

  markEvac(l, add);
  /* secondary: not expected while someone is in cardiac arrest */
  const mins = (l.end - l.t0) / 60;
  if (!dead && !breathing && !choked && !l.refused) {
    if (l.sit.parent && l.sit.mute && l.end - l.t0 > 180) { const Q = [['allergies', 'sampleA'], ['medicines', 'sampleM'], ['past history', 'sampleP'], ['last meal', 'sampleL']], miss = Q.filter(([, id]) => !l.first(id)), it = add('secondary', `Asked their parent for a history${miss.length && miss.length < 4 ? ` (missing ${miss.map((x) => x[0]).join(', ')})` : ''}`, 'They know what a small child can’t tell you.', 5, miss.length ? null : { t: Math.max(...Q.map(([, id]) => l.first(id).t)) }, 600, 3); it.part = 1 - miss.length / 4; }
    if (s0.loc === 'A' && !l.sit.mute && l.awake > 180 && way && !voiceless) { const asked = (x) => l.first(x === 'E' ? ['sampleE', 'moi'] : x === 'A' ? ['sampleA', 'asaQ'] : 'sample' + x), got = ['S', 'A', 'M', 'P', 'L', 'E'].filter(asked), it = add('secondary', `SAMPLE history${got.length && got.length < 6 ? ` (missing ${['Symptoms', 'Allergies', 'Medications', 'Past history', 'Last meal', 'Events'].filter((x, i) => !asked('SAMPLE'[i])).join(', ').toLowerCase()})` : ''}`, 'Six questions that often give the answer.', 5, got.length === 6 ? { t: Math.max(...got.map((x) => asked(x).t)) } : null, 720, 4); it.part = got.length / 6; if (l.mfr && PAINFUL.test(l.sit.condition) && !/^zero/i.test(l.sit.facts?.score ?? '')) { const O = [['Onset', 'painO'], ['Provocation', 'painP'], ['Quality', 'painQ'], ['Region and radiation', 'painR', 'pain'], ['Severity', 'painS'], ['Time', 'painT', 'when']].map(([n, ...ids]) => [n, l.first(ids)]), n = O.filter((x) => x[1]).length, it = add('secondary', `OPQRST for the pain${n && n < 6 ? ` (missing ${O.filter((x) => !x[1]).map((x) => x[0]).join(', ').toLowerCase()})` : ''}`, 'Six questions that describe a pain well enough to hand over.', 5, n === 6 ? { t: Math.max(...O.map((x) => x[1].t)) } : null, 720, 3); it.part = n / 6; } }
    const full = (id) => l.check(id, 25); add('secondary', 'Counted breathing for 30 seconds', 'Ten seconds isn’t accurate enough to compare later.', 5, full('breathing'), 720, 2); add('secondary', 'Counted the pulse for 30 seconds', l.mfr ? 'Ten seconds isn’t accurate enough to compare later. Count it by hand even with the O₂ monitor on: it can’t feel rhythm or strength.' : 'Ten seconds isn’t accurate enough to compare later.', 5, full('pulse'), 720, 2);
    if (l.mfr) { add('secondary', 'Took a blood pressure', 'A low or falling pressure is a late sign of shock.', 5, l.check('bp'), 720, 2); }
    add('secondary', 'Checked the pupils', 'Unequal or unusual pupils point to the brain or to drugs.', 5, l.check('pupils'), 720, 1); if (whole) { const toe = palpated(l.ev, HEAD_TO_TOE), h2t = add('secondary', `Head-to-toe exam${toe.n && toe.n < toe.of ? ` (${toe.n} of ${toe.of} regions)` : ''}`, 'A slower pass, one region at a time, finds what the rapid survey missed.', 5, toe.n === toe.of ? { t: toe.end } : null, 9999, 3); h2t.part = toe.n / toe.of; const lost = gone(l.sit), all4 = lost ? 3 : 4, limbs = limbsChecked(l.ev).filter((r) => r !== lost), it = add('secondary', `Checked circulation, sensation and movement in both hands and both feet${limbs.length && limbs.length < all4 ? ` (${limbs.length} of ${all4})` : ''}`, 'A difference between limbs points to a break, a blocked vessel, or the spine.', 5, limbs.length === all4 || null, 9999, 2); it.part = limbs.length / all4; }
    else { const r = lookAt(l.sit); if (r) add('secondary', 'Examined the part that was bothering them', 'With no injury and an alert patient, a full head-to-toe isn’t needed. A close look at the right part is.', 5, l.first(['feel', 'look', 'expose', 'listen', 'pressure', 'dressing', 'rinse', 'eyewash', 'pinchNose', 'csm', 'clean'], (e) => partOf(e.region) === partOf(r) || (/^(head|face|neck)$/.test(r) && /^(head|face|neck)$/.test(e.region)) || e.regions?.includes(r) || (e.id === 'listen' && r === 'chest')), 900, 2); }
  }

  /* ongoing: only what there was time for */
  const v = l.ev.filter((e) => /^(pulse|breathing)$/.test(e.id) && (e.secs ?? 0) >= 8 || (e.id === 'partnerReport' && /pulse|breathing/.test(e.task))), unstable = l.ev.some((e) => e.s && (e.s.loc !== 'A' || e.s.shock > 0.3 || e.s.o2 < 90)), gap = unstable ? 5 : 15;
  if (!dead && !breathing && !choked && !l.refused && v.length && (l.end - v[0].t) / 60 > gap + 1) { const again = v.find((e) => e.t - v[0].t > 90); add('ongoing', `Repeated the vitals within ${gap} minutes`, unstable ? 'They were unstable, so every 5 minutes.' : 'They were stable, so every 15 minutes.', 6, again, gap * 60 + 60, 4, v[0].t); }
  if (dead && !c.turns?.some((t) => /pulse came back/.test(t.text))) { /* compressions cover it */ } else if (dead) { const back = c.turns.find((t) => /pulse came back/.test(t.text)); add('ongoing', 'Rechecked breathing and pulse once it came back', 'They can arrest again.', 7, l.after(back.t).find((e) => /^(pulse|breathing|partnerReport)$/.test(e.id)), 90, 3, back.t); }
  if (l.ev.some((e) => /^(bandage|splint)$/.test(e.id))) { const d = l.first(['bandage', 'splint']); add('ongoing', 'Rechecked circulation below the bandage', 'Swelling can make it too tight.', 6, l.csm(d.t), 300, 2, d.t); }

  drop();
  /* communication */
  if (!l.sit.arrest && !l.lay) add('communication', 'Explained what you were doing, or reassured them', 'It keeps people calm and still.', 6, l.first(['explain', 'reassure']), 600, 1);
  if (!((dead || breathing) && !l.mfr)) /* alone, there’s no hand free */ add('communication', 'Wrote down what you found', 'Memory is unreliable under stress, and paramedics need the numbers.', 6, jotted(c.notes) || null, 9999, 1);
  const told = l.all('report').map((e) => [e, claimTrue(e.claim, e.s, l.sit.age)]).filter((x) => x[1] !== null); if (told.length) { const bad = told.filter((x) => !x[1]); add('communication', bad.length ? `Told 911 something that wasn’t right: ${bad[0][0].claim}` : 'What you told 911 was right', 'Paramedics plan around it.', 9, bad.length ? null : true, 9999, 2); }
  if (c.handover) { const h = c.handover, it = add('communication', `Handover to paramedics (${h.covered} of ${h.topics} topics${h.wrong ? `, ${h.wrong} wrong fact${h.wrong > 1 ? 's' : ''}` : ''})`, 'It doesn’t need everything, only what matters. A wrong fact does more harm than “I didn’t check”.', 6, h.score >= 0.8 || null, 9999, 6); it.part = h.score; }

  if (solid) items.splice(0, items.length, ...items.filter((i) => i.key || i.cat === 'scene' && !/consent|who you are|not to move/.test(i.label) || /^(Checked if they respond|Checked breathing for|Checked the pulse for|Called 911|Wrote down what you found|Handover|What you told|Told 911)/.test(i.label))); // nothing else applies to someone who can’t be helped
  /* critical errors */
  const hurt = l.first('hurt'); if (hurt) crit.push({ label: /patient/.test(hurt.text) ? 'Left them in danger' : 'Walked into danger', why: hurt.text, at: hurt.t });
  const need = (k) => items.find((i) => i.label === CARE[k][0]), slow = (k, secs) => { const i = need(k); return i && (i.state === 'missed' || i.secs > secs); };
  if (forced.serious) crit.push({ label: 'Treated someone who had refused', why: 'They were alert and able to decide. Without consent, it’s assault.', at: forced.serious.t });
  if (!hurt) {
    if (dead && l.end - l.cprFrom > 120 && slow('cpr', 120)) crit.push({ label: 'No compressions within 2 minutes of cardiac arrest', why: CARE.cpr[1], at: l.arrestAt });
    if (!dead && s0.rr <= 6 && l.end - l.t0 > 180 && care.includes('breaths') && slow('breaths', 180)) crit.push({ label: 'No breaths for someone who wasn’t breathing properly', why: CARE.breaths[1] });
    if ((l.sit.wound?.rate ?? 0) >= 150 && l.end - l.t0 > 180 && care.includes('bleed') && slow('bleed', 180)) crit.push({ label: 'Severe bleeding left for more than 3 minutes', why: CARE.bleed[1] });
    if ((K.call === true || l.stands) && !nine && l.end - l.t0 > 180) crit.push({ label: 'Didn’t call 911', why: 'This needed paramedics.' });
    const mv = l.first('move'), held = mv?.s?.head; if (K.spine && s0.loc === 'A' && mv && !mv.car && !mv.sat && !held && !dead && !l.blaze && !(/[PU]/.test(mv.s?.loc) && /side|recovery/.test(mv.text))) crit.push({ label: 'Moved a possible spinal injury without holding the head', why: 'There was no danger that made it necessary.', at: mv.t });
    { const b = l.born('born'), cry = l.born('babyCry'), did = b && l.birth('cpr', b.t); if (b && l.sit.birth?.kind === 'flat' && (cry?.t ?? l.end) - b.t > 120 && !(did && did.t - b.t < 120)) crit.push({ label: 'No CPR for a newborn who wasn’t breathing', why: CARE.birthCPR[1], at: b.t }); }
    const dr = l.first('drink'); if (dr && dr.s && (dr.s.loc !== 'A' || dr.s.blocked)) crit.push({ label: 'Gave a drink to someone who couldn’t swallow safely', why: 'It can go into the lungs.', at: dr.t });
  }

  /* score: a category with little or nothing in it hands its weight to the rest, so one small item never decides a call */
  const cats = {}; for (const k of Object.keys(WEIGHTS)) { const a = items.filter((i) => i.cat === k); if (!a.length) continue; const of = a.reduce((n, i) => n + i.w, 0), got = a.reduce((n, i) => n + i.w * (i.state === 'done' ? 1 : i.state === 'late' ? 0.5 : i.harm ? 0 : 0.9 * (i.part ?? 0) * (i.part < 1 ? 1 : 0)), 0); cats[k] = { name: CATEGORY[k], score: got / of, weight: WEIGHTS[k] * Math.min(1, of / 6) }; }
  const W = Object.keys(cats).reduce((n, k) => n + cats[k].weight, 0), total = Math.round(Object.keys(cats).reduce((n, k) => n + (cats[k].score * cats[k].weight) / W, 0) * 100);
  const best = items.filter((i) => i.state === 'done' && /primary|treatment/.test(i.cat)).sort((a, b) => b.w - a.w || (a.secs ?? 99) - (b.secs ?? 99))[0] ?? items.find((i) => i.state === 'done'), worst = crit[0] ?? items.filter((i) => i.state !== 'done').sort((a, b) => b.w * (b.state === 'missed' ? 1 : 0.5) - a.w * (a.state === 'missed' ? 1 : 0.5))[0];
  return { name: CONDITIONS[l.sit.condition].name, tell: l.sit.worry ? `${K.tell} ${WORRY_NOTE}` : k.id === 'abuse' && !k.child ? `${K.tell} ${k.real ? 'What they told you alone didn’t match what was said in front of others.' : 'Their story was true: it was an accident.'} ${SKILLS.NOTE}` : K.tell, items, cats, total, crit, pass: total >= 80 && !crit.length, best, worst, later: (K.later ?? []).filter((x) => !(l.sit.condition === 'choking' && l.lay && !x)), minutes: Math.max(0, mins), noCall: K.call === false && !!nine };
}
const BIRTH_HARM = {
  pull: ['Pulled on the baby or the cord', 'Never pull. It can tear the cord or hurt the baby.', 15], back: ['Tried to push it back inside', 'It can cut off the baby’s blood.', 15], touch: ['Put pressure on the cord or the arm', 'Touching it can cut off the baby’s blood, or start them breathing too soon.', 15],
  strain: ['Told them to push with the cord or an arm showing', 'Pushing squeezes the cord. They need to pant until help comes.', 15], tie: ['Tied the cord when nothing called for it', 'With paramedics on the way and no heavy bleeding, leave it alone.', 15], cpr: ['Started compressions on a baby who was breathing', 'A crying baby is breathing.', 15],
};
const HAZARD_DONE = { leak: 'Shut off the leaking gas, or moved well away from it', traffic: 'Had the traffic stopped', sleds: 'Had the sleds stopped', gas: 'Got rid of the gas', fire: 'Turned off the stove', electric: 'Turned off the power', machine: 'Stopped the machine' };

/** Was something told to 911 true at the time? null if it can't be judged. */
export function claimTrue(claim, s, age = 40) {
  if (!s || !claim) return null; const t = claim.toLowerCase(), { rr: R, hr: H } = normal(age);
  if (/not breathing|no breathing|isn.t breathing/.test(t)) return s.rr === 0; if (/no pulse/.test(t)) return s.arrest;
  if (/unrespons|unconscious/.test(t)) return /[PU]/.test(s.loc); if (/to voice/.test(t)) return s.loc === 'V'; if (/to pain/.test(t)) return s.loc === 'P'; if (/confused/.test(t)) return s.loc === 'V'; if (/^response.*alert|awake/.test(t)) return /A/.test(s.loc) || (s.loc === 'V' && !/alert/.test(t));
  if (/^breathing/.test(t)) return /fast/.test(t) ? s.rr > R[1] : /slow/.test(t) ? s.rr > 0 && s.rr < R[0] : /normal/.test(t) ? s.rr >= R[0] - 1 && s.rr <= R[1] + 1 : null;
  if (/^pulse/.test(t)) return /fast/.test(t) ? s.hr > H[1] - 2 : /slow/.test(t) ? s.hr > 0 && s.hr < H[0] + 2 : /normal/.test(t) ? s.hr >= H[0] - 2 && s.hr <= H[1] + 2 : null;
  if (/^skin/.test(t)) return /pale/.test(t) ? /pale/.test(s.skin) : /blue/.test(t) ? s.skin === 'blue' : /hot|flushed/.test(t) ? /hot|flushed/.test(s.skin) : /normal/.test(t) ? /normal|wet/.test(s.skin) : null; return null;
}

/* ---------- handover ---------- */
export const PARTS = ['Head', 'Face', 'Neck', 'Chest', 'Abdomen', 'Pelvis or hip', 'Back', 'Left arm', 'Right arm', 'Left leg', 'Right leg'];
export const partOf = (r) => { if (!r) return null; const k = r.replace(/[LR]$/, ''), side = r.endsWith('L') ? 'Left' : 'Right'; return /shoulder|upperArm|forearm|hand/.test(k) ? `${side} arm` : /thigh|knee|shin|foot/.test(k) ? `${side} leg` : k === 'pelvis' ? 'Pelvis or hip' : k[0].toUpperCase() + k.slice(1); };
/** Everything that could have been done. The same list in every call. */
export const GIVEN = [['pressure', 'Direct pressure', ['pressure']], ['dressing', 'Dressing or bandage', ['dressing', 'bandage', 'eyepad']], ['splint', 'Splint or sling', ['splint', 'sling', 'pad']], ['head', 'Head held still', ['cspine', 'handHead']], ['airway', 'Airway opened', ['airway']], ['breaths', 'Breaths', ['breath', 'bvm']], ['adjunct', 'OPA or NPA', ['opa', 'npa']], ['suction', 'Suction', ['suction']], ['cpr', 'CPR', ['compressions', 'partnerCPR']], ['aed', 'AED used', ['aedAnalyse']], ['oxygen', 'Oxygen', ['oxygen']], ['thrusts', 'Back blows or thrusts', ['blows']], ['epi', 'Their epinephrine', ['epi']], ['inhaler', 'Their inhaler', ['inhaler']], ['nitro', 'Their nitroglycerin', ['nitro']], ['sugar', 'Sugar', ['sugar']], ['tourniquet', 'Tourniquet', ['tourniquet']], ['collar', 'Spinal collar', ['collar']], ['binder', 'Pelvic binder', ['binder']], ['naloxone', 'Naloxone', ['naloxone']], ['aspirin', 'Aspirin', ['aspirin']], ['warm', 'Blanket or heat pack', ['warm', 'heat']], ['cool', 'Cooling or cold pack', ['rinse', 'cold', 'eyewash']], ['position', 'Repositioned', ['move']], ['refused', 'They refused care', ['refused']]];
const small = new Set('the and for that this was were with from they them have has had her his she him you your about been just some none not any its it’s im i’m out off are but one two'.split(' ')), words = (t) => `${t ?? ''}`.toLowerCase().replace(/[^a-z0-9’' ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !small.has(w)).map((w) => w.replace(/(ies|es|s)$/, ''));
const nothing = (t) => /^\W*(no|none|nothing|nil|nope|not that)\b/i.test(`${t ?? ''}`);
/** Do these say the same thing? Loose on purpose: one shared, meaningful word is enough. */
export const matches = (said, fact) => (nothing(said) || nothing(fact) ? nothing(said) && nothing(fact) : words(fact).some((w) => words(said).some((x) => x === w || (w.length > 4 && (x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5)) && x.length > 4)))));
/** What a handover should cover, in about a minute. Vital signs count as one topic, so no single number has to be there. */
const VITALS = /^(Response|Breathing|Pulse|Skin|Blood pressure|SpO₂|GCS|Temperature|Lung sounds)$/;
/** Small things that needn't be named for the treatment to be told. */
const MINOR = /^(position|airway|cool|warm|head)$/;
/**
 * Compare what you told the paramedics with the truth. f: { age, when, mech, problem, injuries: [], symptoms, response, breathing, pulse, skin, bp, spo2, temp, given: [], allergies, medications, history, meal }.
 * Empty means not mentioned; 'unknown' means you said you hadn't checked. now: the truth at handover.
 * States: right, noted (said, and not something that can be wrong), part, unknown, missing, spare (missing, but not needed), unchecked, wrong.
 */
export function gradeHandover(f, c, now) {
  const l = new Log(c), K = l.case, rows = [], unk = (v) => v === 'unknown', none = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
  const row = (name, said, truth, ok, w = 1, checked = true) => rows.push({ name, said: none(said) ? null : unk(said) ? 'Said you hadn’t checked' : `${said}`, truth: `${truth ?? ''}`, state: none(said) ? 'missing' : unk(said) ? 'unknown' : !checked ? 'unchecked' : typeof ok === 'string' ? ok : ok ? 'right' : 'wrong', w });
  const reads = (id, pick) => [...l.ev.filter((e) => e.s && (e.id === id || (id === 'spo2' && e.s.oxi) || (e.id === 'partnerReport' && e.task === id))).map((e) => pick(e.s)), pick(now)].filter((x) => x !== null && x !== undefined), near = (said, list, tol) => list.some((x) => Math.abs(x - said) <= (typeof tol === 'function' ? tol(x) : tol));
  const num = (v) => { const n = parseFloat(`${v}`.replace(',', '.')); return Number.isFinite(n) ? n : null; }, facts = l.sit.facts ?? {}, told = l.sit.base.loc === 'A' && !l.sit.mute && !l.sit.arrest;
  row('Age', f.age, isBaby(l.sit.age) ? ageText(l.sit.age) : l.sit.age, Math.abs(num(f.age) - l.sit.age) <= 12, 1); row('When it happened', f.when, told ? facts.when : '', 'noted', 1); row('What happened', f.mech && (MECHANISMS[f.mech] ?? f.mech), MECHANISMS[K.mech], f.mech === K.mech || (ALSO[K.mech] ?? []).includes(f.mech), 2);
  const main = [...new Set([partOf(l.sit.wound?.region), partOf(l.sit.injury?.region), l.sit.mark?.kind !== 'soot' && partOf(l.sit.mark?.region)].filter(Boolean))], rest = [...new Set((l.sit.also ?? []).map((x) => partOf((x.wound ?? x.injury).region)))].filter((h) => !main.includes(h)), hurt = [...main, ...rest], name_ = CONDITIONS[l.sit.condition].name;
  const said = f.injuries ?? [], same = (p, h) => p === h || (/Head|Face/.test(p) && /Head|Face/.test(h)) || (/Back|Neck/.test(p) && /Back|Neck/.test(h)), found = hurt.filter((h) => said.some((p) => same(p, h)));
  if (hurt.length) row('Injuries', said.join(', ') || f.problem, hurt.join(', '), !said.length ? 'part' : said.some((p) => !hurt.some((h) => same(p, h))) ? found.length > 0 && 'part' : found.length >= Math.ceil((hurt.length * 2) / 3) || 'part', 2);
  else row('Suspected illness or injury', f.problem || said.join(', '), name_, matches(f.problem, `${name_} ${K.tell}`) || 'noted', 2);
  if (told) row('Symptoms', f.symptoms || (!hurt.length ? f.problem : ''), [facts.symptom, facts.pain].filter(Boolean).join(' '), matches(f.symptoms || f.problem, `${facts.symptom} ${facts.pain} ${facts.story}`) || 'noted', 1);
  row('Response', RESPONSE[f.response] ?? f.response, RESPONSE[now.loc], f.response === now.loc || l.ev.slice(-12).some((e) => e.s?.loc === f.response));
  const counted = (id) => l.ev.some((e) => (e.id === id && (e.secs ?? 99) >= 5) || (e.id === 'partnerReport' && e.task === id));
  row('Breathing', f.breathing, `${now.rr} a minute`, near(num(f.breathing), reads('breathing', (s) => s.rr), 4), 1, counted('breathing') || num(f.breathing) === 0); row('Pulse', f.pulse, now.arrest ? 'None' : `${now.hr} a minute`, near(num(f.pulse), reads('pulse', (s) => s.hr), (x) => Math.max(8, x * 0.12)), 1, counted('pulse') || num(f.pulse) === 0);
  if (!l.sit.solid || !none(f.skin)) row('Skin', SKIN[f.skin] ?? f.skin, SKIN[now.skin], f.skin === now.skin || (/pale/.test(f.skin) && /pale/.test(now.skin)) || (/hot|flushed/.test(f.skin) && /hot|flushed/.test(now.skin)) || (f.skin === 'normal' && now.skin === 'wet'), 1);
  if (l.mfr) { const b = `${f.bp ?? ''}`.match(/(\d{2,3})\D+(\d{2,3})/), still = l.sit.solid; if (!still || b) row('Blood pressure', b ? `${b[1]}/${b[2]}` : f.bp, now.bp ? now.bp.join('/') : 'None', b && near(+b[1], reads('bp', (s) => s.bp?.[0]), 14), 1, counted('bp')); if (!still || !none(f.spo2)) row('SpO₂', f.spo2, `${now.o2}%`, near(num(f.spo2), reads('spo2', (s) => s.o2), 3), 1, counted('spo2')); if (!none(f.gcs)) { const [lo, hi] = GCS[now.loc]; row('GCS', f.gcs, lo === hi ? lo : `${lo} to ${hi}`, num(f.gcs) >= lo && num(f.gcs) <= hi, 1); } if (!none(f.temp)) row('Temperature', f.temp, `${now.temp.toFixed(1)} °C`, near(num(f.temp), reads('temp', (s) => s.temp), 0.4), 1, counted('temp')); }
  if (c.lungs && !none(f.lungs)) { const said = unk(f.lungs) ? [] : f.lungs, name = (a) => a.map((k) => SAID[k]).join(', '), sides = new Set(l.all('listen').map((e) => e.side)); row('Lung sounds', unk(f.lungs) ? f.lungs : name(said), name(c.lungs), said.length > 0 && said.every((k) => c.lungs.includes(k)), 1, sides.size > 1); } // only with the extra on, and only if you mentioned them
  if (l.stands) { row('Refusal', f.given?.includes('refused') ? 'They refused care' : 'Not mentioned', 'They refused care', f.given?.includes('refused'), 3); f = { ...f, given: (f.given ?? []).filter((x) => x !== 'refused') }; if (!f.given.length) f.given = ['none']; }
  { const did = GIVEN.filter(([k]) => k !== 'refused' || (!l.stands && f.given?.includes('refused'))).filter(([, , ids]) => l.ev.some((e) => ids.includes(e.id) || (e.id === 'partner' && ids.includes(e.task)))).map((g) => g[0]), said = f.given ?? [], name = (a) => a.map((k) => GIVEN.find((g) => g[0] === k)?.[1] ?? k).join(', '), big = did.filter((k) => !MINOR.test(k)), told_ = big.filter((k) => said.includes(k)).length;
    row('Treatment', said.includes('none') ? 'Nothing given' : name(said), name(did) || 'Nothing given', said.includes('none') ? !did.length : said.every((k) => did.includes(k)) && (told_ >= Math.ceil(big.length / 2) || 'part'), 2); }
  if (told) { for (const [k, label, id, fact] of [['allergies', 'Allergies', 'sampleA', 'allergies'], ['history', 'Medical history', 'sampleP', 'history'], ['medications', 'Medications', 'sampleM', 'medications'], ['meal', 'Last food or drink', 'sampleL', 'lastMeal']]) row(label, f[k], facts[fact], matches(f[k], facts[fact]) || (k === 'meal' && !nothing(f[k]) && 'noted'), 1, !!l.first(id) || (k === 'allergies' && !!l.first('asaQ'))); }
  if (l.stands) for (let i = rows.length; i--;) if (/^(Pulse|Skin|Blood pressure|SpO₂|Symptoms|Allergies|Medications|Medical history|Last food or drink)$/.test(rows[i].name) && /missing|unknown/.test(rows[i].state)) rows.splice(i, 1); // you can't check what they won't let you
  /* the vital signs together are one topic; medicines can only add to the history */
  const val = { right: 1, noted: 1, part: 0.6, unknown: 0.5, missing: 0, unchecked: 0, wrong: 0 }, vit = rows.filter((r) => VITALS.test(r.name)), ok = vit.filter((r) => r.state === 'right').length + vit.filter((r) => r.state === 'unknown').length / 2, bad = (r) => /wrong|unchecked/.test(r.state), need = Math.min(vit.length, now.arrest || l.stands ? 2 : l.mfr ? 4 : 3), enough = ok >= need;
  const meds = rows.find((r) => r.name === 'Medications'); for (const r of rows) if (r.state === 'missing' && (r === meds || (enough && vit.includes(r)))) r.state = 'spare';
  const topics = rows.filter((r) => !vit.includes(r) && r.state !== 'spare').map((r) => [r.w, val[r.state], r.state]); topics.push([3, Math.min(1, ok / need), enough ? 'right' : ok ? 'part' : 'missing']);
  const of = topics.reduce((n, x) => n + x[0], 0), got = topics.reduce((n, x) => n + x[0] * x[1], 0), harm = rows.filter(bad).reduce((n, r) => n + r.w / 2, 0);
  return { rows, covered: topics.filter((x) => /right|noted|part|unknown/.test(x[2])).length, topics: topics.length, wrong: rows.filter(bad).length, score: Math.max(0, Math.min(1, got / (of * 0.8)) - harm / of) }; // four fifths of it is a full mark
}

/* ---------- handing over out loud ---------- */
export function handoverPrompt({ said, mfr, lungs }) {
  return `This is a first aid training simulator. A St. John Ambulance ${mfr ? 'medical first responder' : 'first aider'} has just handed a patient over to Ontario paramedics in their own words, out loud through speech recognition or typed, so allow for misheard words and spelling.
Write down only what they actually said. Never guess, correct, or fill in anything they left out. If they corrected themselves, use the correction. For vital signs taken more than once, use the latest.

THEY SAID: “${said}”

Reply with only this JSON. Leave out a field that wasn’t mentioned. If they said they didn’t check or don’t know something, put "unknown".
{"age":number,"when":"when it started or what time","mech":"one of ${Object.keys(MECHANISMS).join(', ')}","injuries":[only parts said to be injured or bleeding, not where an illness hurts. any of ${PARTS.map((p) => `"${p}"`).join(', ')}],"problem":"the illness or injury they suspect, or the main problem, in their words","symptoms":"what the patient feels or shows, in their words",
"response":"A alert, V voice, P pain or U unresponsive: just the letter","breathing":breaths a minute, 0 if not breathing,"pulse":beats a minute, 0 if none,"skin":"one of ${Object.keys(SKIN).join(', ')}","bp":"120/80","spo2":number,"gcs":Glasgow Coma Scale total,"temp":number,${lungs ? `"lungs":[any of ${Object.entries(SAID).map(([k, v]) => `"${k}" (${v.toLowerCase()})`).join(', ')}],` : ''}
"given":[any of ${GIVEN.map((g) => `"${g[0]}"`).join(', ')}, or "none" if they said nothing was given],"allergies":"their words","medications":"their words","history":"medical history or conditions, in their words","meal":"last food or drink, in their words"}`;
}
/** Only the fields that make sense, or null if it can't be read. */
export function readHandover(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}'); let j; try { j = JSON.parse(text.slice(a, b + 1)); } catch { return null; }
  const f = {}, keep = (k, ok) => { const v = j[k]; if (v === 'unknown' || (v !== undefined && v !== null && v !== '' && ok(v))) f[k] = v; }, str = (v) => typeof v === 'string', num = (v) => Number.isFinite(+v);
  keep('age', num); keep('when', str); keep('mech', (v) => v in MECHANISMS); keep('response', (v) => v in RESPONSE); keep('breathing', num); keep('pulse', num); keep('skin', (v) => v in SKIN); keep('bp', (v) => /\d/.test(v)); keep('spo2', num); keep('gcs', num); keep('temp', num); for (const k of ['problem', 'symptoms', 'allergies', 'medications', 'history', 'meal']) keep(k, str);
  if (Array.isArray(j.injuries)) f.injuries = j.injuries.filter((x) => PARTS.includes(x)); if (Array.isArray(j.given)) f.given = j.given.filter((x) => x === 'none' || GIVEN.some((g) => g[0] === x));
  if (Array.isArray(j.lungs)) f.lungs = j.lungs.filter((x) => x in SAID);
  return f;
}
