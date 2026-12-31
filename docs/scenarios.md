# Scenario queue

Every emergency in the *SJA First Aid Reference Guide* (2025) and the Ontario MFR supplement, checked against what the game has. Requested by the user: everything except childbirth, miscarriage and mental health crises goes in the normal game; those three come as optional packs, off by default.

**Rules for every new one**
- It needs an entry in `situations.js` (who, where, vitals, words), a course, a `CASES` entry with its marking, tutorial cover (`COVERED`), and a finding you can actually see, hear or feel. No finding is ever told in text.
- Right care comes from `scope.md`, then the guide. Where the two disagree, ask the user.
- At SFA, a problem beyond the scope is still marked on recognition, 911 and basic care (`scope.md`, section 15).
- Children are always fully clothed, and clothing can't be cut or removed.

## Already in the game (64)
Heart attack, angina, cardiac arrest, electrocution, stroke, TIA, asthma, COPD, anaphylaxis, mild allergy, low and high blood sugar, seizure (coming on, during, after), opioid emergency, intoxication, heat exhaustion, heat stroke, hypothermia, fainting, panic attack, choking, drowning, diving-board injury, falls (height, stairs), struck by a vehicle, sledding crash, forearm, ankle, lower leg, shoulder or collarbone, hip, knee, thigh, upper arm, finger, concussion, skull fracture, spine, severe bleeding, minor cut, assault, crush, broken ribs, internal bleeding, carbon monoxide, chlorine, smoke, swallowed poison, absorbed poison, thermal, chemical and electrical burns, frostbite, object in a wound, object in the eye, chemical in the eyes, evisceration, open chest wound, gunshot, stabbing, tension pneumothorax, finger amputation, nosebleed, knocked-out tooth, animal bite.

## To add

### Batch 1: trauma
**Built** in `src/more/trauma.js`: 39 conditions. Helmets: a cracked one stays on, and a full-face one comes off only when it blocks the airway, at responder level, with someone else holding the head.

| Scenario | What shows it | Level |
|---|---|---|
| Flail chest | A section of ribs moving the wrong way | Both; named at MFR |
| Collapsed lung, not under pressure; blood in the chest | One side barely rises | Both; named at MFR |
| Blast injury | Many small wounds, frothy blood, can't hear well | Both |
| Hand, foot or leg amputation; partial amputation | The limb, and an arterial spurt | Both; tourniquet at MFR |
| Avulsion, including the scalp | A flap of skin | Both |
| Laceration, incision, abrasion, puncture (nail in the foot) | The wound's edges and depth | Both |
| Deep bruising | Swelling and colour | Both |
| Splinter, embedded fish hook, pinched fingernail | The hand, up close | Both |
| Broken jaw, cheekbone or nose | Uneven face, step under the fingers | Both |
| Pressure building inside the skull | Slowly drowsier, unequal pupils | Both; pupils in mm at MFR |
| Broken or cracked helmet; full-face helmet with a blocked airway | The helmet | Removal at MFR only |
| Neck or back injury with lost feeling or movement | No movement or feeling below a level | Both |
| Broken pelvis | Shifts under one gentle press | Both; binder at MFR |
| Open fractures: lower leg, thigh, forearm | Bone or wound over the break | Both |
| Elbow, wrist, hand, foot, toe, kneecap, shoulder blade, breastbone | Shape, swelling, step | Both |
| Dislocations: shoulder, elbow, finger, kneecap | Shape and lost movement | Both |
| Sprains and strains, including the back | Swelling, or nothing at all | Both |

### Batch 2: eyes, burns, small emergencies
**Built** in `src/more/eyes.js`: 13 conditions. Something stuck in the ear can't be seen, only described.

| Scenario | What shows it | Level |
|---|---|---|
| Grit in the eye | Watering, a speck | Both |
| Puncture or cut to the eyeball; cut eyelid | The eye, up close | Both |
| Blow to the eye | Bruising, blood in the eye | Both |
| Eyeball out of its socket | The eye | Both |
| Welder's flash, snow blindness | Red, streaming eyes, hours later | Both |
| Sunburn, mild and severe | Red or blistered skin | Both |
| Critical burns: face and airway, all around a limb, large areas | Soot, hoarse voice, blisters | Both; oxygen at MFR |
| Bleeding from the ear; something stuck in the ear or nose | The ear, up close | Both |

### Batch 3: medical
**Built** in `src/more/medical.js`: 11 conditions. Shock from an allergy is the anaphylaxis call, and shock from a spinal injury is the neck cord injury in batch 1.

| Scenario | What shows it | Level |
|---|---|---|
| Heart attack without chest pain | Jaw or back ache, nausea, breathless | Both |
| Heart failure | Can't lie flat, wet breathing, swollen ankles | Both |
| Shock from other causes: allergy, infection, spine, heart | Skin differs by cause | Both |
| Vomiting blood, black stool | What's on the ground, and what they say | Both; rules out aspirin |
| Focal seizure; a seizure that doesn't stop | Lip smacking, wandering; past 5 minutes | Both |
| Very high blood pressure | Headache, blurred vision, the reading | Both; reading at MFR |
| Abdominal pain | Where it's tender, guarding | Both |
| Hyperventilation | Tingling, cramped hands | Both |
| Scuba-diving illness | Joint pain, numbness after a dive | Both; high-flow oxygen at MFR |

### Batch 4: environment, bites and stings
**Built** in `src/more/outdoors.js`: 14 conditions. Lightning hitting several people is a mass-casualty incident, in `src/mci.js`: whoever isn't breathing is red and gets CPR first. **Not in:** jellyfish (no travel setting).

| Scenario | What shows it | Level |
|---|---|---|
| Heat cramps | Tight calf or belly | Both |
| Hypothermia in three stages | Shivering that stops | Both |
| Frostnip and deep frostbite | White, waxy or hard skin | Both |
| Trench foot | Pale, swollen, wet foot | Both |
| Lightning, one or several people | Fern-shaped marks, storm. Whoever isn't breathing goes first | Both |
| Bee sting with the stinger in; wasp stings, many | The stinger, up close | Both |
| Tick, leech | On the skin | Both |
| Massasauga rattlesnake bite | Two punctures, spreading swelling | Both |
| Jellyfish sting | Whip marks | Both; travel setting only |
| Human bite | The wound | Both |

### Batch 5: poisoning
**Built** in `src/more/poison.js`: 9 conditions. Every one is an accident; none is self-inflicted.

| Scenario | What shows it | Level |
|---|---|---|
| Swallowed corrosive, medicine, plant or berries, detergent pod | Containers, burns around the mouth | Both |
| Injected poison | Needle mark, scene | Both |
| Alcohol poisoning | Slow breathing, vomit, can't be woken | Both |
| Stimulants, cannabis edibles | Fast pulse or anxious and drowsy | Both |
| Poison ivy | A blistered streak | Both |

### Batch 6: cardiac arrest and choking, all the variations
- ~~Agonal breathing~~ in the game, at the start, in roughly 4 witnessed arrests in 10 (marking and tutorial in the current work)
- ~~Wet chest, hairy chest, medication patch, implanted device~~ in the game
- ~~A necklace where the pads go~~ in the game
- ~~Explosive gas near the AED~~ in the game: a hissing propane cylinder beside about a third of cardiac arrests at outdoor food and work places. Turn the valve off, or drag them well away. A shock beside it ends the call. A metal surface is fine for an AED, so it isn’t a hazard
- ~~Choking in a large person, in a wheelchair, or found unresponsive~~ in the game. The player choking alone is a drill on the practice ground (`src/alone.js`), and someone late in pregnancy can choke when that pack is on
- ~~Pulse back, then lost again~~ in the game
- ~~Found frozen solid~~ in the game: the chest won’t give, so no CPR. Call 911, leave them as found, keep people back and write down the times. Neither level pronounces death

### Batch 7: children and infants
**Built** in `src/kids.js` and `src/more/kids.js`. About 1 call in 10 is for someone under 18, and 15 of the usual emergencies can also happen to them. Children stay fully clothed, whatever you do. Infants get back blows face down, chest thrusts, two-finger compressions and the pulse inside the upper arm. JumpSTART is in the mass-casualty mode. A small child who has swallowed an adult's medicine is in too. Possible abuse and the duty to report is left out until the user decides on it.

- CPR and AED for a child and an infant, with the right ratio for one or two rescuers
- Choking child; choking infant
- Fever, febrile seizure, absence seizure, croup
- Swallowed button battery or medicine
- Broken bones and burns in a child
- ~~Possible abuse, and the duty to report~~ in the game as one rare case, by your ruling (`src/worry.js`): a broken forearm and a parent whose story keeps changing. Nobody is shown or named as having hurt them. You treat the arm, accuse no one, tell the paramedics privately and call Children’s Aid yourself. It follows the child in need of protection standard in Ontario’s Basic Life Support standards
- Consent from a parent, from a child who understands, or implied

### Batch 8: extrication, within MFR scope
Built: the driver still in a crashed car (alert, drowsy or in cardiac arrest), at both levels, with a door that may jam, a buckle that may stick and sometimes a fire under the hood.

- Car crash, alert patient: leave them in position and hold the head
- Car crash, blocked airway or arrest: cut the belt and get them out fast
- ~~Breaking a window to reach someone~~ in the game for responders, when the driver can’t unlock the car. The window farthest from them is the right one
- ~~KED; collar and long board with enough hands~~ in the game (`src/evac.js`), for responders. A scoop works the same way as the board here, so there's only the board
- ~~Trapped under something heavy~~ in the game: a beam across the chest comes off fast, with help. A beam on a leg stays until paramedics come. This follows the Canadian Red Cross first aid guide, by your ruling
- ~~Carrying someone out~~ in the game: by board or stair chair, to where the paramedics can bring the stretcher
- ~~Self-extricated and walking around~~ in the game: hold the head where they stand, and don’t lay them down
- An SFA player at the same crash: make it safe, hold the head, rapid drag only for danger or CPR

## Optional packs, off by default
**Built.** Both are switched on in Settings. With one on, about a quarter of calls come from it. Claude never writes these calls.

- Pregnancy (`src/birth.js`, `src/more/pregnancy.js`): miscarriage, bleeding late in pregnancy, a seizure late in pregnancy, early labour, and a birth that can go seven ways: normal, cord around the neck, breech, cord first, an arm first, a newborn who isn't breathing, and heavy bleeding afterwards. Stuck shoulders and twins aren't in: the guide has no steps for the first, and the second can come later.
- Mental health (`src/mind.js`): emotional distress, an occupational stress injury, thoughts of suicide, and sudden confusion with a fever. Self-harm was left out on purpose, because a fresh injury can't be shown without showing how it happened.

The plan they were built from:

**Pregnancy and childbirth**: labour and a normal birth, cord around the neck, cord coming first, feet first, shoulders stuck, newborn not breathing, heavy bleeding afterwards, bleeding in pregnancy, miscarriage, seizure late in pregnancy. Shown without nudity: draping always covers the patient, and birth is played through hands, sound and words.

**Mental health**: distress and crisis conversations using the guide's TEMA steps (take action, engage in conversation, make meaningful connections, access help), occupational stress injury, acute confusion or paranoia, self-harm, and someone having thoughts of suicide. Calls are about listening, asking directly, safety, staying with them and connecting them to help, including 9-8-8. No method is ever shown or described, no one dies, and a short note with 9-8-8 is on the screen where the pack is switched on. Panic attacks stay in the normal game.

These widen `scope.md` sections 12 and 16, only while the pack is on.
