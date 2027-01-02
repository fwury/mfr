# Environments: proposal for discussion

**Status: all eleven places are built as first versions**, plain in detail and meant for variety. `scope.md` stays the rulebook; this file only says where calls happen. Section 0 describes what exists. Sections 1 to 5 are the original proposal, kept for its reasoning and sources.

## Decisions

1. **Build all the places,** without perfect detail, for the widest variety of random calls. (This replaced the earlier plan to start with the street, waterfront and fairground.)
2. **Standard First Aid mix:** half everyday places, half events attended as a guest.
3. **How an MFR call starts:** at the first aid post with a one-line radio call, sometimes vague or wrong. The player chooses what to bring, then walks to the patient with their partner.
4. **Hazards can hurt people:** an ignored hazard can injure the player, their partner or a bystander, shown without gore.
5. **Claude makes up the situation,** then picks the map that suits it best and the position the patient is found in.
6. **Marking time limits** for full marks and critical errors: as in the table under "Handover and debrief".

Suggested alongside these, with no objection but not explicitly confirmed:
- MFR calls are nearly all at events.
- At an event, an SFA player can send someone for the event's own first aiders. They arrive after a few minutes and take a handover as paramedics would.
- The MFR walk takes about 20–40 seconds. About 1 call in 4 starts another way: someone runs up, or it happens in front of the player on patrol.
- A "skip the walk" setting for quick practice.
- The partner can fetch equipment left behind, which costs time and a pair of hands.
- If the player is hurt, an exam call ends and goes to the debrief; teaching mode rewinds to just before the mistake. If a partner or bystander is hurt, they become a second patient and a lost helper.
- Danger depends on the situation, not a script. Every hazard can be seen or heard beforehand, and the debrief marks an ignored one even if nobody was hurt.

---

## 0. What is built

**How a call is made** (`src/situations.js`)
1. Claude gets a short random list of approved conditions, every map and spot, the possible positions, and what was played recently. It returns who the patient is, where, how they're found, and what they and a bystander would say.
2. The game checks the answer. An impossible place or position is replaced, and ages, pulse, breathing and injuries always come from the game's own limits, never from Claude.
3. Without Claude, or if it takes over 25 seconds, the game makes up the call itself from the same lists. Settings can force this.

**Places:** 11 places with 53 patient spots. Eight have both an event and an everyday version, the fairground and concert are events only, and the apartment is everyday only. Time, weather, season, crowd, shop fronts and stock vary.

**Positions:** on the back, face down, on the side, crumpled, sitting, leaning forward with a fist to the chest, tripod, slumped, sitting on the ground, holding an injury, standing, and hands at the throat. Moving someone off a seat puts them on clear ground beside it.

| Hazard | Where | Making it safe |
|---|---|---|
| Traffic | Street | Send someone to stop it, or time it. Drivers brake if they've had time to see you |
| Sleds | Toboggan hill | Send someone to stop them |
| Machine | Tractor | Stop lever |
| Electricity | Fairground, concert | Generator switch |
| Stove fire | Hall, apartment | Stove knob |
| Fire pit | Winter festival | Keep back |
| Chlorine gas | Pool | Fan switch, or keep out |
| Carbon monoxide | Apartment (alarm sounds), arena (no alarm; others feel ill too) | Open the window in the apartment. Nothing to control in the arena yet |

**First aid post and partner (MFR level)** (`src/partner.js`)
- You start at the post with a radio call and three kits: first aid, oxygen and AED. Their contents are in `scope.md`. You choose before knowing what's wrong. Each bag slows you by about 8%.
- A bystander waves from the scene. There's always a clear way there, and helpers find their own way round obstacles.
- You can tell your partner to: count the pulse or breathing, take a blood pressure, use the oximeter, check pupils, hold the head, press on a wound, do compressions, use the bag-valve-mask or hold its mask, give oxygen, suction, put in an OPA or NPA, put on a collar or pelvic binder, give naloxone or aspirin, put the AED on, radio for an ambulance, stop traffic, or go back for a bag.
- They repeat the order back, take a realistic time, and report only what they measured or felt. They follow a wrong order literally, ask if an oxygen order is unclear, finish one check before the next, and take their hands off for the AED. Compressions weaken after about two minutes.
- You can do the same checks yourself. The blood pressure cuff is read from the needle and the beats.
- The partner’s white shirt and dark trousers are a guess at the uniform.

**Handover and debrief** (`src/debrief.js`)
- *Handover:* you tell the paramedic in your own words, spoken or typed, in the scene. They ask once if there's anything else. Claude only writes down what you said. If Claude can't be reached, `src/handover.js` reads your words instead, and the debrief says so. The form is only for *From a list*, and is the same in every call.
- *Marking the handover:* by topic, not by blank. The topics are who they are, when it happened, what happened, the injuries or suspected illness, the main symptoms, level of response, the latest vital signs, treatment, allergies, medical history, and last food or drink. About a minute's worth, covering 80% of the topics by weight, earns full marks. Vital signs count as one topic: any 4 at MFR or 3 at SFA. Part of a topic earns part of its marks, and an injury list doesn't have to be complete. Only a wrong fact takes marks away.
- A wrong fact costs more than leaving it out, and leaving it out costs more than "I didn't check". Reporting a number nobody measured is marked "never checked".
- *Debrief:* the result and critical errors, a marking sheet with the reason and scope section for each item, a timeline beside the patient's true condition, and your handover beside the truth. Then the next call, a similar one, or the same one again.
- Marking uses the weights in `mechanics.md`. Each condition has its own list of what it needs. A category with nothing in it passes its weight to the others. And SFA players are never marked on MFR equipment.
- *Ending without paramedics:* "End the call here" in the menu goes straight to the debrief.

These time limits are agreed with the user. They count from reaching the patient:

| Action | Full marks | Critical error |
|---|---|---|
| Compressions | 1 minute after the arrest | 2 minutes after the arrest |
| Pressure on severe bleeding | 1 minute | 3 minutes |
| Breaths for someone not breathing properly | 2 minutes | 3 minutes |
| Calling 911 when needed | 3 minutes (90 seconds in cardiac arrest) | Not called at all |
| Holding the head, if the spine may be injured | 90 seconds | Moving them without the head held |

Abandoning the patient can't happen in the game yet, so it isn't marked.

**Patients who change** (`src/course.js`)
- Every condition has its own possible course, rolled when the call is made. The same condition often does nothing at all, so a quiet patient proves nothing.
- What can happen: vomiting, a seizure, sudden cardiac arrest, becoming less alert, slow blood loss inside, falling oxygen or blood pressure, a mild choking becoming complete, and getting better. The right care prevents or slows many of these.
- It is only ever seen and heard: they fall, jerk, gasp, gurgle, turn pale or say something. Nothing is captioned. The debrief timeline shows it afterwards.
- Someone who stops responding while upright falls or slides to the ground.
- Vomit blocks the airway of someone who can't protect it, unless they are on their side. It is cleared by turning them, sweeping the mouth or suction.
- A heart that stopped for lack of oxygen isn't shockable. It needs compressions and breaths that get in.
- An alert patient may refuse help (`src/refuse.js`). Most give in once you explain the risk. In 18 conditions, about 1 in 12 who are alert refuse firmly and never change their mind (about 1 call in 130 overall). It’s a basic skill, so there is no setting for it.
- **A firm refusal** is marked on its own list: explain the risk, have them say it back, check they know who and where they are and the day, tell them when to get help, call 911, stay and watch. Nothing hands-on is expected, and your partner won't touch them either.
- Touching them after they say no loses marks. Treating them, or touching them three times, is a critical error, as already listed in `mechanics.md`. So is not calling 911.
- **Consent withdrawn later:** in the same 18 conditions, about 1 in 25 alert patients (about 1 call in 250 overall) agree, then change their mind 40 seconds to 3½ minutes after you first touch them. Whatever anyone is doing to them stops. On top of the list above, you need their signature and two witnesses. A partner or bystander can witness. Both lines are always in the Talk list, and the signatures show in the notebook.
- Care that was due before they withdrew still counts. Care that wasn't due yet doesn't. It never happens in the apartment, because there is only one bystander there.
- Some get worse. Once they are no longer alert, consent is implied and the usual marking starts from that moment.

**Difficulty** (`src/hard.js`), chosen on the start screen or in Settings
- **Easy:** fewer serious calls, one injury, slower changes, and many of the bad surprises never come. **Standard:** as before, plus a second injury in about 1 trauma call in 5. **Hard:** more serious calls, changes come about a third sooner, most trauma calls have a second injury and many a third.
- On Hard, an alert patient only mentions the worst injury, and the bystander sometimes saw nothing.
- An illness can also cause a fall, with an injury from it. Every wound bleeds separately and needs its own pressure or bandage.
- New serious conditions: gunshot wound, stab wound, and a collapsed lung under pressure.

**Playing it down** (`src/modest.js`). In 19 conditions where people often do, such as a heart attack, angina, a TIA, a concussion or low blood sugar, a little under half say it’s nothing the first time they’re asked how they feel. Asked again, or asked something more exact, they tell the truth. There is no setting for it.

**Trouble at the scene** (`src/trouble.js`). A confused patient or a new hazard: never on Easy, now and then on Standard, more often on Hard. An upset or violent person only comes with the people skills below, at any difficulty.
- **A worried bystander** shouts at you. Two calm sentences or a small job settles them.
- **A violent bystander** warns you, shoves you, then hits you, which ends the call. Back away, and ask 911 for the police. The right words, each one something new, can bring most of them down.
- **A confused patient** can lash out. Let go and give them room, and it passes in about half a minute, or sooner if you speak calmly.

**People skills** (`src/skills.js` for the rules and words, `src/skillplay.js` in the scene). Now and then an ordinary call is also about the people. Each has its own switch in *Your next call*, its own rate, and a **Practise** button that starts a call with it. At most one in a call, never in a mass casualty, and nothing ever says that a call is one of these. Calls made by Claude are replaced by the game’s own when one comes up.

| Skill | About 1 call in | On to begin with | What gets you through |
|---|---|---|---|
| Crowds | 30 | yes | Two or three extra people crowd in. Ask any one of them for room and they all leave. Whoever was there to help stays |
| Upset bystanders and relatives | 30 | yes | Calm words, or a small job |
| People filming | 40 | yes | Ask them to stop |
| Doesn’t speak English | 50 | | A translation app, a bystander who speaks it (half the time), 911’s interpreter, or your hands. Spanish, Portuguese, Mandarin, Punjabi, Tagalog, Arabic |
| Dementia (65 and older) | 60 | | Ask whoever is with them what’s normal and for the history. One short thing at a time |
| Violent bystanders and patients | 75 | | Distance, calm words, police. Never caused by confusion, which is part of the game anyway |
| Deaf or hard of hearing | 75 | | Let them see your face, and type or write. Someone hard of hearing wears hearing aids, which are only ever shown |
| Developmental disability | 100 | | Explain each step, and ask them, not only the person with them |
| Blind or low vision | 120 | | Say who you are, and describe each touch before it happens |
| Can’t speak | 120 | | Nods, a pen, and asking whether it’s normal for them |
| Possible abuse | 150 | | Treat the injury, ask in private, write down their exact words, tell the paramedics privately, accuse nobody |

- **Gesture (`U`)** is there on every call: pointing, showing, a sign for yes and no, typing on your phone, the notebook and pen, and a translation app that can listen for the language.
- The app takes short, plain sentences. Long ones, and medical words, come out wrong the first time. Someone interpreting shortens an answer until you ask for the exact words.
- A nod counts as consent. If you’ve tried and can’t get through, and it’s serious, consent is implied.
- A line in another language is spoken by the browser’s own voice for it. If it has none, the caption says which language it is.
- People with dementia or a developmental disability are never aggressive.
- **Possible abuse:** half of these are only an accident and look the same at first. About 1 in 5 is a child, with the case that used to be among the ordinary calls. Nothing is shown happening, and nobody is ever named as having done it. The questions after the handover only appear while this skill is on, or on one of these calls.
- The debrief has its own section for these, which is left out when there was nothing of the kind.
- **A new danger** can start partway through: a stove fire, a sparking cable or a machine starting up.
- These are marked under scene safety. The time limits are guesses, not yet agreed: 1 minute to settle someone or back away, 90 seconds to ask for the police, and 4 to 5 minutes to find a second bleeding wound.

**Treatments** (`src/treat.js`; the kits are in `src/gear.js`)
- **Choking:** back blows, abdominal thrusts and chest thrusts, one press each, and you count. Rounds of five work best. A large person needs chest thrusts. Once they are unresponsive, compressions bring the object up to where you can see it and sweep it out.
- **Their own bag** is beside every patient, with labels to read: a juice box always, and sometimes an auto-injector, inhaler, nitroglycerin or pills. Other people carry these too, so finding one proves nothing.
- Medicines take a minute or more to work, and the wrong one counts against you.
- **Wounds and burns:** cooling, flushing chemicals, rinsing eyes, taking off rings, pinching the nose, padding around an object, moist dressings, and looking after a finger or tooth.

**Which calls cover which part of the rulebook.** `test/treat.test.js` fails if one of these can't come up at both levels, or has nothing to do for it.

| In `scope.md` | Calls |
|---|---|
| Choking: mild, severe, unresponsive | Choking (3 versions) |
| Not breathing, arrest, drowning | Opioid, drowning, cardiac arrest, electrical arrest, and arrests during other calls |
| Bleeding and shock | Severe bleeding, internal bleeding, struck by a vehicle |
| Wounds | Minor cut, object stuck in a wound, object in the eye, open belly wound, finger cut off, animal bite, nosebleed, knocked-out tooth |
| Burns | Heat, chemical, chemical in the eyes, electrical, smoke inhalation |
| Head, chest, spine, pelvis | Head injury, possible skull fracture with ear bleeding, spine injury, open chest wound, broken ribs (sometimes with a collapsing lung), broken hip, crush |
| Bones and joints | Collarbone or shoulder, upper arm, forearm, finger, thigh, knee, lower leg, ankle |
| Medical | Heart attack, angina, stroke, TIA, asthma, COPD, mild allergy, anaphylaxis, low and high blood sugar, epilepsy before and after a seizure, opioid, hypothermia, frostbite, heat exhaustion, heat stroke, fainting, panic, abdominal pain |
| Poisoning | Swallowed, inhaled (carbon monoxide, chlorine, smoke), absorbed (pesticide), injected (opioid) |

**Time limits for changes and new treatments (agreed).** clearing vomit 30 seconds, back blows 75 seconds, CPR once a choking patient is unresponsive 1 minute, epinephrine 3 minutes, eye rinsing 90 seconds, cooling a burn 2 minutes, turning them after a seizure 90 seconds, going back to the primary survey when they get worse 1 minute. None is a critical error.

**How the calls were tested**

An automatic rescuer plays each condition at both levels in a real browser, using only what the game offers on screen, then checks the marking sheet for anything it couldn't do or that wasn't credited. It knows the diagnosis, so it tests whether a call can be done, not how hard it is. The script is `tools/playtest/`.

The rescuer also deals with patients who change: vomiting, seizures, an arrest part-way through, and food stuck in the throat during CPR. Someone standing or lying at a spot with a seat is placed on clear floor beside it, never in the furniture.

**Not done yet**
- In the rulebook but not playable: anything with children, choking alone, choking in pregnancy, stretchers, boards, scoop, KED and lifts, traction splint, helmet removal, cutting someone out of a car, an extruded eyeball, and suspected abuse.
- There are no glucose tablets, because they aren't in the kit list. Sugar comes from the juice box.
- A partner can't be told to give back blows or medicines from the patient's own bag.
- Only the player can be hurt so far, not a partner or bystander.
- There's no optional third rescuer.
- The walk from the post is 7 to 60 metres, about 3 to 25 seconds. That's shorter than the 20 to 40 seconds suggested.
- An event's own first aiders can't take over yet.
- Drowning patients wear ordinary wet clothes. There is no swimwear.
- Speed on a real laptop hasn't been measured.

---

## 1. What medical first responders in Ontario actually cover

| Evidence | Source |
|---|---|
| Sports tournaments, fairs, fundraising walks (York, Simcoe, Muskoka) | [centralhealthline.ca](https://www.centralhealthline.ca/displayService.aspx?id=194632) |
| Community walks, runs, festivals and concerts (London, Sarnia, Chatham, Windsor) | [volunteerlondon.ca](https://volunteerlondon.ca/nonprofit-organizations/st-john-ambulance-d0001l/) |
| Car shows, fishing derbies, tractor pulls, seasonal fairs (Peterborough and Lindsay area) | [volunteerpeterborough.ca](https://volunteerpeterborough.ca/opportunities/medical-first-responder-volunteer/) |
| Winterfest and a dragon boat festival (Stratford) | [mystratfordnow.com](https://www.mystratfordnow.com/150744/st-john-ambulance-volunteers-an-important-presence-at-community-events/) |
| Canada Day (Stratford) | [mystratfordnow.com](http://www.mystratfordnow.com/155215/155215/) |

What tends to happen at such events:
- **Races:** heat illness was the most common diagnosis, then muscle and joint complaints, then fluid problems. 6.2 medical events per 1,000 finishers across 19 races, not in Ontario ([study](https://pmc.ncbi.nlm.nih.gov/articles/PMC7371445)).
- **Music festivals:** 16.5 patients per 1,000 people at four large North American festivals. Only 1.5% were sent off site, most often for bone and joint injuries ([study](https://www.cambridge.org/core/journals/prehospital-and-disaster-medicine/article/on-the-way-out-an-analysis-of-patient-transfers-from-four-largescale-north-american-music-festivals-over-two-years/2D24B2134C89B53D3673851D0B770422)). Minor calls should therefore be common.
- **Drowning in Ontario, 2018–2022:** 45% in lakes or ponds, 21% rivers, 16% bathtubs, 11% pools. Only 1% were in lifeguard-supervised settings ([Lifesaving Society](https://www.barrie.ca/sites/default/files/2026-07/ON_Snapshot_EN-2026.pdf)).
- **Arenas:** Health Canada reports carbon monoxide poisonings in Canadian arenas, often when the ice is resurfaced a lot, as in tournaments ([Health Canada](https://www.canada.ca/en/health-canada/services/publications/healthy-living/factsheet-improving-air-quality-ice-arenas.html), read as a search summary only).

**Not confirmed:**
- No source names hockey, swim meets, banquets or indoor cultural events specifically. They rest on "sports tournaments", "cultural events" and "festivals".
- What safety equipment Ontario pools must keep: the regulation would not open. Check before building the pool.
- Ontario's 2020 public AED law was marked "not yet in force" in the copy a search found. So a venue AED should be plausible, not guaranteed.

---

## 2. The places

"Help" lists what exists there. In play nothing is announced: the player has to see it, hear it or ask.

### A. Main street — *road race (MFR); ordinary day (SFA)*
- **Calls, event:** heat illness, collapse and cardiac arrest near the finish, fainting, asthma, low blood sugar, ankle and knee injuries, falls on the curb
- **Calls, ordinary day:** pedestrian or cyclist struck, driver who fell ill first, opioid emergency in a doorway, stroke at a bus stop, assault wound
- **Hazards:** live traffic, runners still coming, a car with its engine running, broken glass, a needle, an agitated person
- **Survey decisions:** wait for a gap or stop traffic first? Use a parked car, a marshal or a bystander as a block? Is moving the patient justified?
- **Who is around:** marshals, police at closures, runners, shopkeepers, a cyclist's friend
- **Help:** shop AED, water station, folding barriers; first aid tent on race day
- **Paramedics:** easy on an ordinary day. On race day the closed road means someone must meet them at a named cross-street
- **Randomised:** road open, half closed or closed; rain, heat, dusk; traffic amount; sirens and music; patient on road, sidewalk, bus shelter or alley

### B. Waterfront — *dragon boat festival or fishing derby (MFR); public beach (SFA)*
- **Calls:** drowning (already out of the water), diving head or spine injury, hypothermia, shoulder dislocation, fish hook in hand or eye, sunstroke, stings, anaphylaxis, seizure, slip on the dock
- **Hazards:** water's edge, wet dock, boats moving, waves, lightning, broken glass in sand, wet chest before the AED
- **Survey decisions:** stay out of the water; pull the patient off a dock edge or treat there? Is anyone else missing? Did they dive?
- **Who is around:** paddlers, lifeguard on some beaches only, boat crew, anglers, family
- **Help:** lifebuoy, towels, canteen AED, lifeguard's board; first aid tent at the festival
- **Paramedics:** ambulance stops at the parking lot, then sand or a long dock. Send someone to guide them
- **Randomised:** wind, cold water, sun, storm approaching; lifeguard on or off duty; patient on beach, dock, boat ramp or in the shallows held by others

### C. Fairground — *fall fair, tractor pull, car show (MFR)*
- **Calls:** crush injury, amputated finger, burns, electrical injury, chemical splash or pesticide, wasp stings, anaphylaxis at a food stall, chest injury, pelvic or thigh fracture, heart attack, choking, visitor pinned in a car
- **Hazards:** running machinery, vehicles reversing, propane, live cables, livestock, hay fire, fuel spill
- **Survey decisions:** who can shut the machine off? Is the power off? Stay upwind? Call fire services?
- **Who is around:** exhibitors, vendors, security, farmers who want to help too much
- **Help:** first aid post, fire extinguisher, ice, water, golf cart, radio to event control
- **Paramedics:** soft ground, one gate, crowds. Pick the gate
- **Randomised:** mud, dust, heat, dusk; which stalls and machines are set up; crowd; generator and engine noise

### D. Outdoor concert — *same ground at night (MFR)*
- **Calls:** opioid emergency, intoxication look-alikes, seizure, heat illness, panic attack, crowd crush, assault, falls from the stage or barrier, asthma, dehydration and fainting
- **Hazards:** crowd surge, darkness, strobe lights, fights, needles, cables, broken glass
- **Survey decisions:** ask security to open a space, or move the patient? Can you hear breathing or a blood pressure here? Is the person safe to approach?
- **Who is around:** security, friends who hide what was taken, strangers filming
- **Help:** security radio, first aid tent, water station, stage crew who can cut sound or raise lights
- **Paramedics:** slow; back-of-stage lane
- **Randomised:** loudness, crowd density, light, rain, how honest the friends are

### E. Community arena — *sports tournament (MFR); spectator (SFA)*
- **Calls:** skate cut to neck, wrist or thigh, concussion, spine injury against the boards, tooth or nose injury, collarbone and shoulder injuries, cardiac arrest, fall down the stands, carbon monoxide affecting several people
- **Hazards:** ice, players still skating, resurfacer, blades, stairs, bad air with nothing visible: only several people with similar complaints
- **Survey decisions:** is play stopped? How do you walk on ice? Why do three people have headaches? Get everyone out?
- **Who is around:** coaches, trainers, referees, parents, arena staff
- **Help:** AED on the wall, ice, benches, stretcher door; first aid room
- **Paramedics:** resurfacer door is best; the front door means stairs
- **Randomised:** ice in or floor in (volleyball, trade show), patient on ice, bench, stands, stairs or change room; crowd and buzzer noise

### F. Winter festival — *the park in winter (MFR)*
- **Calls:** frostbite, hypothermia, wrist and ankle fractures, tobogganing head, spine and abdominal injuries, heart attack, burn from a fire pit or hot drink, asthma in cold air
- **Hazards:** ice, sleds still coming down, fire pit, thin pond ice, early dark
- **Survey decisions:** stop the hill first; get the patient off the snow; how much clothing to open
- **Who is around:** skaters, volunteers, vendors
- **Help:** warming tent, blankets, hot chocolate, sleds
- **Paramedics:** unploughed path
- **Randomised:** snowfall, wind, temperature, dusk; patient at the hill, rink, fire pit or path

### G. Festival in the park — *Canada Day, charity walk (MFR); ordinary day (SFA)*
- **Calls:** heat illness, stroke, heart attack, fainting, low blood sugar, choking on food, stings, firework burn or eye injury, fall from the bandstand
- **Hazards:** barbecue and propane, tent ropes, unlit fireworks, lightning, dogs
- **Survey decisions:** shade or shelter? Is the firework area clear?
- **Who is around:** families, performers, volunteers
- **Help:** first aid tent, hall AED, food stalls for sugar, ice
- **Paramedics:** along the main path, through the crowd
- **Randomised:** time, weather, crowd, which tents, position. The park exists, so this is mostly new props

### H. Community hall — *wedding, cultural festival, bingo (MFR); guest (SFA)*
- **Calls:** choking, anaphylaxis from food, heart attack, stroke, low blood sugar, fall on stairs, kitchen burn or cut, abdominal pain, fainting, panic attack, nosebleed on blood thinners
- **Hazards:** kitchen, wet floor, narrow stairs, chairs in the way, smoke, cleaning chemicals
- **Survey decisions:** clear tables; which exit; can the patient stay seated?
- **Who is around:** relatives, some speaking another language, caterer, caretaker
- **Help:** AED in lobby, venue epinephrine in some halls, sugar, ice, lift that may be out of order
- **Paramedics:** stairs or lift
- **Randomised:** layout, event, music, light, floor

### I. Indoor pool — *swim meet (MFR); public swim (SFA)*
- **Calls:** drowning, diving spine injury, cardiac arrest on a wet deck, seizure, slip, chlorine gas, asthma
- **Hazards:** wet deck, water's edge, pump-room fumes, glass
- **Survey decisions:** is the smell chemical? Leave and call, or treat? Dry the chest first?
- **Who is around:** lifeguards who may already be working, coaches, swimmers
- **Help:** lifeguards, spine board, oxygen at some pools, AED
- **Paramedics:** through change rooms, or a fire door
- **Randomised:** patient on deck, stands, change room or shower; lifeguard skill; echo

### J. Apartment and stairwell — *SFA only*
- **Calls:** fall on stairs or from a ladder, hip and wrist fractures, bathtub drowning, kitchen burn, swallowed poison, carbon monoxide, overdose, stroke found late, low blood sugar, signs of abuse
- **Hazards:** gas or smoke, an alarm sounding, dog, stove on, electrical cord, tight bathroom
- **Survey decisions:** go in or not? Turn off, air out or get out? Who has the key?
- **Who is around:** often one person, a neighbour, or nobody
- **Help:** cushions, blankets, ice, medicine bottles; lobby AED
- **Paramedics:** buzzer code, floor number, elevator
- **Randomised:** room, furniture, items on the counter, floor, who answers

### K. Ravine trail — *SFA; also a charity trail run (MFR)*
- **Calls:** fall from a height, thigh and lower-leg fractures, open fracture, embedded branch, chest and pelvic injury, stings, anaphylaxis, hypothermia, cyclist's helmet injury
- **Hazards:** unstable slope, loose branches, wasps' nest, creek, bikes coming, dark
- **Survey decisions:** is there a safe way down? Will you become the second patient?
- **Who is around:** one hiker or nobody
- **Help:** almost none; jackets, sticks, phone with weak signal
- **Paramedics:** slowest of all; describe the trail marker, send a guide
- **Randomised:** season, light, slope, position, trail marker

---

## 3. Does every condition have a home?

Letters are the places above. **Bold** is the most natural home.

| From `scope.md` | Homes |
|---|---|
| Choking (adult, pregnant or large, becomes unresponsive) | **H**, C, G |
| Choking alone | **J** |
| Cardiac arrest, AED | **A**, E, I, G, H |
| Drowning | **B**, I, J (bathtub) |
| Rescue breaths, opioid emergency, naloxone | **D**, A, J |
| Severe bleeding, shock, tourniquet | **E**, C, A |
| Internal bleeding, abdominal pain | **F**, H, A |
| Minor wounds | all |
| Embedded object | **K**, C |
| Eye injuries | **B** (hook), G (firework), E |
| Evisceration | **C**, A |
| Thermal burn | **G**, H, F, J |
| Chemical, electrical, inhalation burns | **C**, I, J |
| Nosebleed, tooth, ear bleeding | **E**, H, A (fall on the face), D (assault) |
| Amputation, crush injury | **C** |
| Head and spinal injury, concussion | **E**, B, K, F |
| KED, cutting a seatbelt, breaking a window | **C** (car show), A |
| Full-face helmet, airway emergency | **C** (motorsport), A (motorcycle), K (downhill bike) |
| Open chest wound, tension pneumothorax | **C**, D, A |
| Ribs, flail chest | **C**, K, A |
| Pelvic fracture, binder | **C**, K, A, J |
| Collarbone, shoulder, upper arm, elbow | **E**, B |
| Forearm, wrist, hand, finger | **F**, E, A |
| Thigh bone, traction splint | **K**, C, A |
| Knee, lower leg, ankle | **A**, E, K |
| Open fracture | **K**, A |
| Angina, heart attack, nitroglycerin | **H**, F, G |
| Stroke, TIA | **G**, H, A, J |
| Asthma, inhaler | **A**, F, I, D |
| Allergy, anaphylaxis | **H**, C, B, K |
| Low blood sugar | **A**, H, G |
| Seizure | **D**, B, I |
| Hypothermia, frostbite | **F**, B (hypothermia), K (hypothermia) |
| Heat illness | **A**, D, G |
| Poisoning: swallowed / inhaled / absorbed / injected | **J**, D / **E**, I, C (generator exhaust) / **C** / **D** and stings |
| Bites and stings | **K**, C, G |
| Fainting | **G**, A, D |
| Panic attack | **D**, H |
| COPD with home oxygen | **H**, G, J |
| Triage, several patients (MFR) | **E** (carbon monoxide), D, A |
| Stair chair | **E**, H |
| Suspected abuse or neglect | **J**, H |
| Refusal and consent withdrawn | all, especially D |

### Without a good home
- **Children** are in the game now: see `scenarios.md`, batch 7.
- **Scuba emergencies** (listed under high-flow oxygen). Only a dive club demonstration at the waterfront would fit. I suggest leaving them out for now.
- **Childbirth, miscarriage and mental health crises** are optional packs, off by default. Mental health calls only happen in ordinary, quiet places (`calmPlace` in `src/mind.js`).

### Where places press on the rulebook
Nothing below changes a ruling.
1. **SFA AED.** `scope.md` says the person you send returns quickly. That is hard to believe on the ravine trail, so I'd keep SFA cardiac arrests off it.
2. **Water.** Swimming rescues are excluded, so the patient is always on land, or being brought ashore by others. The player's job is to stay dry and start care.
3. **SFA naloxone and epinephrine** are not in the kit. A place must supply the authorized venue epinephrine, or a naloxone kit, whenever a call needs one.
4. **Entering an unsafe scene is an automatic fail.** So every hazard needs a cue you can see or hear, and a way to make it safe or a good reason to stay back.
5. **Swimwear.** The drowning patients need it. It counts as the underwear layer, but no swimwear exists among the current clothes.

---

## 4. Building variety without building eleven worlds

Five **grounds** cover nine of the places; pool and apartment stand alone.

| Ground | Places |
|---|---|
| Park (exists) | G festival, F winter festival, K trail (its trees, with a slope) |
| Street block | A race day, A ordinary day |
| Open field | C fairground, D concert at night |
| Shore | B festival, B public beach |
| Large hall | E arena, H community hall (smaller, warmer version) |
| Separate, later | I pool, J apartment |

**Shared kits, built once:**
- **Event kit:** canopy tents, folding tables and chairs, barriers, cones, banners, garbage bins, portable toilets, first aid tent, extension cables, generator
- **People kit:** marshal, security, lifeguard, vendor and paramedic outfits; far crowd as flat pictures
- **Vehicle kit:** car, van, ambulance
- **Hazard kit:** traffic, moving machine, electricity, fire and smoke, fumes, water's edge, falling or sliding things, aggressive person. Each has a cue, a danger area and ways to control it, and can be used in any place
- **Conditions:** time, weather, season, crowd, sound, applied to any outdoor place

Each place defines **spots** where a patient can be found, with which mechanisms make sense there and which hazards can reach them. The generator picks the spot after the problem, so calls stay plausible.

### Art
Checked in Poly Haven's catalogue (CC0): road barriers, chain-link fence, fire hydrant, manhole cover, covered car, outdoor table set, lifebuoy, life jacket, wooden pier, flood lights, ladder, extinguisher, wet-floor sign, propane tank, metal trash can, coffee cart; surroundings such as streets, lakes, beaches, snow, a gym, an indoor pool and a parking lot.

**Missing there:** traffic cones, tents, ordinary cars, ambulance, stairs. Cones, tents and stairs are simple to model ourselves, like the existing bag and AED. Vehicles are the hard part: [Kenney's Car Kit](https://www.kenney.nl/assets/car-kit) is CC0, but its toy-like style would clash with the realistic people up close. It could serve for distant traffic; near cars probably need our own modelling.

### Keeping it light
Measured now: the park folder is 6.2 MB, of which sky and paving are over half; the people folder is about 24 MB, though each person needs only part of it.

Proposed limits, to be tested on a laptop:
- Load only the current place; fetch the next one during the debrief
- About 4 MB of new files per ground, and 1 MB or less per variation
- At most about 8 full people close by; everyone further away is a flat picture
- Night, rain and snow reuse the same ground with different light and surface settings

---

## 5. What to build first (recommendation)

1. **Main street.** Race day and ordinary street from one ground, so it serves both levels. It is the only one with traffic, and forces the clearest scene-survey decision.
2. **Waterfront.** The best home for drownings, for both levels, and a confirmed kind of St. John event.
3. **Fairground, with the concert at night.** The home for the MFR trauma calls that fit nowhere else. Reuses the park's grass, trees and light.

With the existing park dressed as a Canada Day festival using the same event kit, that gives **four grounds and seven settings**. By the table above they give every adult condition in scope at least a plausible home, except choking alone, frostbite, suspected abuse and the stair chair.

**Next:** arena, then winter festival (small job, adds frostbite), community hall, apartment, trail, pool.

---

## 6. Open questions

None about the plan. The unconfirmed suggestions under "Decisions" still need a yes or no.

## Several casualties (MCI)

Chosen with the difficulty setting, and always played as a Medical First Responder with a partner. `src/mci.js` holds the rules and needs no graphics. `src/mciplay.js` plays it.

- **Incidents**: a stand collapses, a crowd crush, a tent blows down, or a car goes into a crowd. Six to eight adults are hurt, or five on the low graphics setting. There is always someone whose tongue blocks their airway and someone bleeding heavily, and sometimes someone who can't be saved.
- **Lightning** is the exception to the order: anyone not breathing is red, not black, and CPR on them comes first. Your partner keeps compressing after you move on.
- **Playing it**: walk up to anyone and your hands are on them. Say "If you can walk, come over here" to everyone, and the walking wounded do. Press `0` to tie on a tag. Bystanders keep pressing or holding a head after you move on.
- **People get worse while you're away.** A blocked airway kills in about 8 minutes. It closes again if you leave them flat on their back with nothing holding it open.
- **911** can be told how many of each colour there are. When the ambulances arrive, you choose who goes first.
- **START**: walking is green. Not breathing after the airway is opened is black. Red is breathing only once the airway is opened, breathing over 30 a minute, no radial pulse or refill over 2 seconds, or not following instructions. Everyone else is yellow.
- **Marking**: a tag is right if it matched START when you tied it on or at the end. Tagging someone who could be saved as deceased, or someone in danger as minor, fails the call.
- **Time limits are guesses**, not from the manual: ask people to walk within 90 seconds, call 911 within 2 minutes, reach every red within 5 minutes, open airways within 5, control heavy bleeding within 6, and tag everyone within 2 minutes plus one for each person.

## Conditions from the scenario queue
Each lives in one entry in `src/more/`, and `src/more/index.js` explains what an entry can hold. Marking, tutorial, changes during the call, signs, pain answers and difficulty all read from that entry.

**Time limits for the new care are guesses**, like the earlier ones: a loose eye cover within 8 minutes, a moist one or getting a tick, leech or stinger off within 7, splinting a bitten limb within 10, finding out how long a seizure has lasted within 4, and laying a diver flat within 5.
