// What Learn mode teaches, in the order of the case log. Each: id, name, and the kinds of call it covers. Every kind belongs to exactly one topic.
const T = {
  first: ['Before anything else', { esm: ['Managing an emergency', ''] }],
  heart: [null, { mi: ['Angina and heart attack', 'mi quietMi angina'], shock: ['Shock', 'shockHeart shockInfection'], faint: ['Fainting', 'faint'], pressure: ['High blood pressure and heart failure', 'highPressure heartFailure'] }],
  arrest: [null, { arrest: ['Cardiac arrest, CPR and the AED', 'arrest electric lightning infantArrest'] }],
  breath: [null, { asthma: ['Asthma and lung disease', 'asthma copd'], allergy: ['Severe allergic reactions', 'anaphylaxis allergy'], croup: ['Croup', 'croup'] }],
  choke: [null, { choking: ['Choking', 'choking infantChoke'] }],
  brain: [null, { stroke: ['Stroke and TIA', 'stroke tia'], seizure: ['Seizures', 'seizure longSeizure focalSeizure aura absence febrile'], sugar: ['Diabetic emergencies', 'sugar highSugar'] }],
  belly: [null, { fever: ['Fever in children', 'kidFever infantFever'], internal: ['Internal bleeding and belly pain', 'bellyPain giBleed belly'] }],
  bleed: [null, { bleed: ['Severe bleeding', 'bleed gash'], amputation: ['Amputations', 'amputation limbLost limbPartly'], minor: ['Minor wounds', 'cut scrape scalp skinFlap nailPinch bruising'], objects: ['Objects in a wound', 'embedded nailFoot splinter fishHook'], nose: ['Nose, ears and teeth', 'nose earBleed stuckIn tooth'] }],
  bones: [null, { arm: ['Arm, hand and shoulder injuries', 'wrist colles elbow humerus shoulder scapula dislocShoulder dislocElbow dislocFinger handBreak finger sprain'], leg: ['Hip, pelvis and leg injuries', 'hip pelvis femur leg openBreak knee kneecap dislocKneecap ankle footBreak toe'] }],
  head: [null, { head: ['Head injuries and concussion', 'concussion skull icp helmetAirway'], face: ['Broken bones in the face', 'jaw cheek noseBreak'], spine: ['Spinal injuries and back strain', 'spine cordNeck cordBack backStrain'] }],
  chest: [null, { chest: ['Chest injuries', 'ribs flail sternum pneumo tension hemo openChest'], openBelly: ['Open belly wounds', 'evisceration'] }],
  crash: [null, { crush: ['Crush and blast injuries', 'crush blast'] }],
  violence: [null, { stab: ['Stabbings and shootings', 'stab gunshot'], bites: ['Animal and human bites', 'bite humanBite'] }],
  eyes: [null, { eyes: ['Eye injuries', 'eyeObject eyeSplash grit eyeCut eyelid eyeBlow eyeOut flashEyes'] }],
  burns: [null, { burns: ['Burns', 'burn bigBurn ringBurn airwayBurn sunburn sunBlister'], chemBurn: ['Chemical and electrical burns', 'chemBurn electricBurn lightningHurt'] }],
  weather: [null, { heat: ['Heat illness', 'cramps exhaustion heatstroke'], cold: ['Hypothermia', 'coldMild hypothermia coldSevere frozen'], frost: ['Frostbite and trench foot', 'frostnip frostbite deepFrost trenchFoot'], drowning: ['Drowning', 'drowning'], bends: ['Diving sickness', 'bends'] }],
  poison: [null, { opioid: ['Opioid poisoning', 'opioid'], drugs: ['Alcohol and other drugs', 'drunk alcohol stimulants edible'], swallowed: ['Swallowed poisons', 'overdoseHome wrongPills childPills corrosive detergent battery berries'], inhaled: ['Inhaled poisons', 'fumes chlorine smoke'], skin: ['Poisons on or under the skin', 'pesticide injected'] }],
  nature: [null, { stings: ['Insect stings, ticks and leeches', 'beeSting wasps tick leech'], snake: ['Snake bites', 'snake'], ivy: ['Poison ivy', 'ivy'] }],
  worry: [null, { panic: ['Panic attacks and fast breathing', 'panic hyper'] }],
  birth: [null, { birth: ['Pregnancy, childbirth and miscarriage', 'miscarriage lateBleed eclampsia labour birth'] }],
  mind: [null, { mind: ['Mental health emergencies', 'distress overwork darkThoughts confused'] }],
};
/** { id, group, name, calls } */
export const TOPICS = Object.entries(T).flatMap(([group, [, l]]) => Object.entries(l).map(([id, [name, calls]]) => ({ id, group, name, calls: calls.split(' ').filter(Boolean) })));
export const FIRST = T.first[0];
/** The SJA guide has nothing on these, so they have calls but no lesson. */
export const NO_LESSON = ['croup', 'ivy'];
