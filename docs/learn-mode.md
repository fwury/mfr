# Learn mode: plan

Status: plan and one sample lesson (angina and heart attack) waiting for approval. Nothing is in the game yet.

## How it works

- The case log splits each group into topics. Each topic has a **Learn** button and lists the calls it covers.
- A topic has one to four parts. A part is about three short pages, then five questions. Four right passes it.
- Every answer is explained, with its page in the guide. Parts and quizzes can be opened and redone in any order, at any time.
- When every part is passed, the practice calls open. They follow one another until each kind is mastered (three different calls passed, as in the case log now). Mastered kinds are skipped.
- Once the parts are passed, Learn still opens the lesson, with a skip button to the calls that are left.
- Calls passed before, or outside Learn mode, count.

## Sources

- Text and pictures come from the St. John Ambulance *First Aid Reference Guide* (2025) only. No photos from the web, no pictures from the game.
- Lessons are in our own short wording and name the page on every screen.
- The pictures belong to St. John Ambulance. They are not to be added to this public repository unless the owner of the project decides so.

## In the code

- `src/learn.js`: pages, quizzes (one answer, several answers, put in order, picture questions), progress.
- `src/lessons/*.js`: one file per group, text only.
- Progress is kept in the browser beside the case log.
- A test checks that every kind of call belongs to exactly one topic, and that every page and question names its page in the guide.

## Topics

| Topic | Calls | Parts | Guide pages |
|---|---|---|---|
| Start here: managing an emergency | used in every call | 3 | 32–47 |
| Angina and heart attack | Heart attack, Heart attack without chest pain, Angina | 4 | 95–104 |
| Shock | Shock from a failing heart, Shock from an infection | 2 | 125–128 |
| Fainting | Fainting | 1 | 130–131 |
| High blood pressure and heart failure | Dangerously high blood pressure, Heart failure | 1 | 96–97 (partly covered) |
| Cardiac arrest, CPR and the AED | Cardiac arrest, Electrical injury with cardiac arrest, Struck by lightning, heart stopped, Cardiac arrest in an infant | 4 | 108–124 |
| Asthma and lung disease | Asthma attack, Flare-up of lung disease | 2 | 72–81 |
| Severe allergic reactions | Anaphylaxis, Mild allergic reaction | 1 | 76–78 |
| Croup | Croup | 1 | not in the guide |
| Choking | Choking, Choking infant | 3 | 82–93 |
| Stroke and TIA | Stroke, Mini-stroke (TIA) | 2 | 104–106 |
| Seizures | After a seizure, Seizure that won’t stop, Seizure without shaking, Epilepsy, with a seizure coming on, Staring spell, Seizure with a fever | 2 | 250–253 |
| Diabetic emergencies | Low blood sugar, High blood sugar | 2 | 248–249 |
| Fever in children | Fever in a child, Fever in an infant | 1 | 253–255 |
| Internal bleeding and belly pain | Severe abdominal pain, Bleeding in the stomach, Abdominal pain with internal bleeding | 1 | 151–153 (partly covered) |
| Severe bleeding | Severe bleeding, Deep cut | 2 | 145–150 |
| Amputations | Finger cut off, Hand or lower leg cut off, Partly severed hand or foot | 1 | 154–155 |
| Minor wounds | Minor cut, Scrapes, Scalp torn loose, Skin torn back, Pinched fingernail, Deep bruise | 2 | 164–170 |
| Objects in a wound | Object stuck in a wound, Stepped on a nail, Splinter, Fish hook in the hand | 1 | 170–171 |
| Nose, ears and teeth | Nosebleed, Bleeding from the ear, Something stuck in the ear, Knocked-out tooth | 1 | 172–177 |
| Arm, hand and shoulder injuries | Broken forearm, Broken wrist, Broken elbow, Broken upper arm, Shoulder or collarbone injury, Broken shoulder blade, Dislocated shoulder, Dislocated elbow, Dislocated finger, Broken hand, Hand or finger injury, Sprained wrist or knee | 3 | 197–209 |
| Hip, pelvis and leg injuries | Broken hip, Broken pelvis, Broken thigh bone, Broken lower leg, Open fracture, Knee injury, Broken kneecap, Dislocated kneecap, Ankle injury, Broken foot, Broken toe | 3 | 198–218, 230–231 |
| Head injuries and concussion | Head injury, Head injury with a possible skull fracture, Pressure building inside the skull, Motorcycle crash with a blocked airway | 2 | 221–226 |
| Broken bones in the face | Broken jaw, Broken cheekbone, Broken nose | 1 | 223 |
| Spinal injuries and back strain | Possible spine injury, Spinal cord injury in the neck, Spinal cord injury in the back, Strained back | 2 | 219, 227–229 |
| Chest injuries | Broken ribs, Flail chest, Broken breastbone, Collapsed lung, Collapsed lung under pressure, Bleeding into the chest, Open chest wound | 2 | 156–158 |
| Open belly wounds | Open belly wound | 1 | 160 |
| Crush and blast injuries | Crush injury, Blast injury | 1 | 159–163 |
| Stabbings and shootings | Stab wound, Gunshot wound | 1 | 156–160 |
| Animal and human bites | Animal bite, Human bite | 1 | 273–274 |
| Eye injuries | Something stuck in the eye, Chemical in the eyes, Grit in the eye, Cut eye, Cut eyelid, Blow to the eye, Eye out of its socket, Burned eyes from bright light | 2 | 178–184 |
| Burns | Burn, Burns over a large area, Burn all the way around an arm, Burn to the face and airway, Sunburn, Severe sunburn | 2 | 185–195 |
| Chemical and electrical burns | Chemical burn, Electrical burn, Hurt by lightning | 1 | 190–192, 260 |
| Heat illness | Heat cramps, Heat exhaustion, Heat stroke | 2 | 256–260 |
| Hypothermia | Mild hypothermia, Hypothermia, Severe hypothermia, Found frozen solid | 2 | 261–266 |
| Frostbite and trench foot | Frostnip, Frostbite, Deep frostbite, Trench foot | 1 | 267–270 |
| Drowning | Drowning | 1 | 271–272 |
| Diving sickness | Diving sickness | 1 | not in the guide |
| Opioid poisoning | Opioid emergency | 2 | 289–295 |
| Alcohol and other drugs | Intoxication, Alcohol poisoning, Stimulant drugs, Too much cannabis | 1 | 287–292 |
| Swallowed poisons | Swallowed poison, Took the wrong medicine, Swallowed someone’s medicine, Swallowed a corrosive, Bit into a detergent pod, Swallowed a button battery, Ate a poisonous plant | 2 | 281–285 |
| Inhaled poisons | Carbon monoxide, Breathed in chlorine gas, Smoke inhalation | 1 | 282–286 |
| Poisons on or under the skin | Poison absorbed through the skin, Injected with animal medicine by accident | 1 | 286–287 |
| Insect stings, ticks and leeches | Bee sting, Stung many times by wasps, Tick, Leech | 1 | 276–278 |
| Snake bites | Rattlesnake bite | 1 | 275 |
| Poison ivy | Poison ivy | 1 | not in the guide |
| Panic attacks and fast breathing | Panic attack, Hyperventilation | 1 | 244 |
| Pregnancy, childbirth and miscarriage | Miscarriage, with heavy bleeding, Bleeding late in pregnancy, Seizure late in pregnancy, Early labour, Childbirth | 3 | 298–308 (partly covered) |
| Mental health emergencies | Emotional distress, Occupational stress injury, Thoughts of suicide, Sudden confusion and fear | 2 | 232–246 |
