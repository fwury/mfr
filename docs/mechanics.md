# Game mechanics (draft v1)

Companion to `scope.md`, which defines what is correct. This file defines how it plays.

**Design rule:** the game shows you what a rescuer would see, hear and feel. It never says what you found, what it means, what you missed, or what comes next. Spotting it is your job.

---

## 1. Shape of a call

1. **Dispatch.** One line, sometimes vague or wrong.
2. **Scene.** A wide view of the location. You can look around before stepping in.
3. **Patient.** A close view of the body, where most of the call happens.
4. **End.** EMS handover, discharge with advice, or a completed refusal.
5. **Debrief.**

Target length: 5–10 minutes of play.

## 2. Time

- The clock runs in real time. Every action takes a realistic amount of time, and the patient keeps changing while you work.
- Long tasks are shortened on screen but cost full time on the game clock. A femur splint might take 25 seconds to play and 4 minutes on the clock.
- **Watch and wait** fast-forwards. It stops when something visible changes, someone speaks or you cancel. It does not stop because vitals are due.
- **When paramedics arrive** is a setting:
  - *Timed:* a set number of minutes after 911 is called. A long wait makes the 5- and 15-minute vitals intervals matter.
  - *After the full sequence:* only once 911 has been called and you've done the scene survey, primary survey and secondary survey, and started ongoing care. In a cardiac arrest, CPR and the AED count instead.
- Pausing: always allowed in teaching mode. In exam mode, pausing hides the scene.

## 3. Controls

### Screen
- In 3D from the rescuer's own eyes. What follows is the mouse and keyboard version; phones and tablets have [their own controls](#phones-and-tablets)
- Every action has a key shown on screen, and can also be clicked
- The cursor is hidden: moving the mouse turns your head, and a dot in the centre marks what you're pointing at. Click to act on it
- **Options on screen:** whatever the dot is on lists its options beside it, each with a key. Techniques for that part come first, on letters; the numbers keep their meaning everywhere, and options that can't work on that part are left out. CSM is never listed
- **While you're holding something,** the same spot beside the dot lists what you can do from there. A prompt at the bottom shows the one key that hold needs and how to stop. With the head held still: jaw thrust, look in the mouth, watch the chest, feel the neck pulse, check the pupils, or hand over. These run together.
- **Switching:** starting something new lets go of light holds (pulse, nail bed, open airway, mask). Holding the head, pressing on a wound, tying and compressions are only let go with Esc.
- **Esc** undoes the latest thing: go back, close a list, stop, let go, or put an item away. With nothing left to undo, it pauses and opens the menu. A setting switches to drag-to-look
- **Centre:** the scene or patient
- **Edges:** what you carry is on the right (bag, moving the patient, talk, phone, notebook), with your watch below. Your two hands are at the bottom left: gloved or not, busy or free, and a picture of what you're holding
- **The real cursor comes back for anything you click, type in or scroll:** every popup, the notebook, the oxygen tank, the bag, the call to 911, the handover and the debrief. It goes away again once they close. During the handover, drag on the scene to look around
- **Popups look like the thing they are,** show everything at once, and are never more than one key away. Pick with the number keys, the arrow keys, or the mouse. Esc, clicking outside, or walking off closes them
  - *Bag (B):* the open bag, with a picture of every item and how many are left
  - *Turn or move them (M):* pictures of each position
  - *First aid post and kits (MFR):* the three kits to choose from, all as pictures. **Tab** turns to the next kit once they're beside the patient
  - *Partner:* click them, or press T, for every order at once
  - *Bandages and AED pads:* pictures of each way to use them
  - *AED:* the front of the machine, with its screen and buttons
  - *Phone:* only when picking from lists. Out loud, a small card shows the call instead
- **Menu (Esc):** the same pages as the main menu: your next call, Learn, your results, settings and keys. It opens from anywhere, including the handover and the debrief, and always has a way back to the main menu. Time stands still while it's open.
- **Your next call:** everything that shapes the next call is on one page. Kinds of call and Place are long lists, so they stay folded up, show what's chosen, and open in place, one at a time. Choosing a place folds the list again. A reset button appears once either is narrowed down.
- **Learn** (`src/caselog.js`, `src/learn.js`): lessons by topic, and the log of what you've passed. Every call you pass is logged under its injury or illness. Three different calls of a kind master it. Calls named for what happened, like a crash or a fall, go under the injuries themselves. A second or third injury only counts if you found it and dealt with it. Playing the same call again counts once. Mass casualty calls aren't in it.
- **Kinds of call:** turn any kind on or off, one by one or by group, plus children, people who are trapped, and carrying people out. A change applies from the next call.
- **Loading tips** (`src/tips.js`): 81 facts approved one by one by the user (82, less one about butter on burns that no good source backed up), one at a time. They're only in two places, by the user's ruling: the screen before the opening, and from pressing **Take a call** until the call's words appear. Never in the menu, on the practice ground's screen, or beside the call. They change every 5 to 13 seconds by length; **N**, a click or a tap brings the next. None comes back until 50 others have been shown. Responder-only ones never show to a first aider, and none about the injury or illness in the call that's loading. Each tip's `src` says where it's from. Don't add, change or reuse the number of one without the user's approval.
- **People skills:** a main switch and one for each of eleven situations, each with a **Practise** button. Crowds, upset bystanders and filming are on to begin with. See `environments.md`.
- No health bar, objective list, or highlighted "next" item

### Working on the body
Look at a body part. The numbers are the same everywhere:

| Key | Action | What it covers |
|---|---|---|
| Q, E, R | Techniques for that part | Head, face and neck: hold the head still, head tilt, jaw thrust. Shoulders: tap and call out, pinch. Chest: watch it, compressions |
| Click | Palpate | The whole region, with a close-up of the tissue under your fingers. 30 regions make a full head-to-toe, 4 of them on the head and face, and each is ticked once you've felt it |
| 1 | Look closely | Aim at an eye to check the pupils, or at the mouth to look inside |
| 2 | Rest your fingers here | A pulse beats only if you're over an artery. Also skin temperature |
| 3 | Press firmly and hold | Direct pressure |
| 4 | Slide a hand underneath | Feels the back of the head, the C-spine or a limb. Under the torso it only picks up blood; feeling along the back takes a roll |
| 5 | Use the item in your hand | Shown only while you hold one |
| 6 | Move clothing | Lift, roll up, take off a shoe, or cover again |
| 7 | Cut clothing off | The whole piece |

Techniques come first in the list, only for the part you're looking at. The list never depends on the patient's condition, so it doesn't hint at what's right. On a hand or bare foot, **Q** presses a nail for cap refill and **E** squeezes a finger or toe and asks which one. They act on the one under the dot, or else the middle finger or big toe.

**The close-up** appears on every palpation, normal or not, with no words. Paired regions use both hands and show a slice for each; with one hand busy you feel one side. Sweeping with H never shows it.

- **What it can show:** swelling, a step in the bone, rough ends that grate, bone that gives way, air under the skin, a windpipe off the midline, a flail section, a firm belly, and a belly that tightens under your hand. Severity varies, and some breaks show only swelling and pain.
- **Clothing:** through a jacket, suit or sweater, only a big deformity gets through.
- **Pressing again:** a broken place hurts more each time. An unstable pelvis also bleeds more inside. Nothing warns you.
- **In calls:** broken ribs sometimes bring a flail section or air under the skin. An injured belly guards, or turns firm if it's bleeding inside. A windpipe off the midline is only a practice patient so far.
- **Practice patients (Esc, then K):** one for each finding, and one that picks at random without telling you.

**What you can see and hear** is on the patient, never in the close-up or in words:
- **Skin:** bruises by age (red within minutes, purple after hours, yellow after days), grazes, punctures, cuts, burns, hives, needle marks, patches and old scars. Most are under clothing; nothing is ever hidden under underwear.
- **Head:** clear or pink fluid from the nose or ear, unequal pupils, broken teeth, a bitten tongue, soot, vomit. Aim at an ear, the nose, the mouth or an eye and press 1.
- **Neck and body:** neck veins, a chest section moving the wrong way, a swollen belly, bone through the skin, wet clothing, and a medical ID bracelet you turn to read, often under a sleeve.
- **Movement and feeling:** a weak or numb hand or foot shows only when you ask them to move it, or squeeze a finger or toe (**E**) and ask which one.
- **Sounds, from close by:** wheeze, stridor, gurgling, and snoring that stops when you open the airway. A sucking chest wound is heard with each breath.
- **False leads:** old scars, healing bruises, mild neck veins when lying flat, and slightly unequal pupils can mean nothing.
- **In calls** they fit the cause, and the same call always shows the same ones. Practice patients (Esc, then K) have one of each, and one picked without telling you.

**M** turns or moves the whole patient. **G** lifts your hands, palms toward you, to check for blood. Movement is an ordinary line in Talk. When you squeeze a finger or toe, the patient names the one you're really on. For a survey, use **hands-on mode** (H).
- Clothing hides findings until you move or cut it. Exposure affects warmth and privacy. Shears take off the whole piece: the shirt, one pant leg, or the whole skirt.
- You get only what that action would reveal. Looking at a leg shows swelling; it doesn't reveal a missing pulse.
- Findings are never written out. They are drawn on the body, heard, or felt through your hands, and you have to recognize them.
- The only text is what people say, the AED's voice, and messages about the controls, such as "Your hands are full".

### Hands-on mode
There is no button that does a survey. You run your hands over each part yourself.
- Your hands follow where you look. Click palpates, and the number keys work as above.
- You can only touch what is within arm's reach, so you have to move along the body.
- Move off the body and your hands lift, palms toward you, to check for blood.
- Nothing shows which parts you've done or missed. The debrief will.

| Finding | How it appears |
|---|---|
| Bleeding | Blood on your gloves, a soaked sleeve, a pool on the ground |
| Fracture | Swelling, a bend, bruising, a grating sound when touched |
| Pain | A wince, a flinch, "Ow!" or a groan, depending on their response level. No reaction gets no comment |
| Skin temperature | On the forehead (**Z** on the head) or wherever your fingers rest on bare skin: a close-up with a mark that slides toward cooler or warmer than your own hand |
| Damp skin | A sheen, and beads of sweat in the close-up that come away on your fingers |
| Skin colour | The close-up shows it at the same moment. Pale skin turns white on light skin and grey on dark skin |
| Weak grip or foot push | A smaller movement |
| Blocked airway | The chest barely rises with a breath |

**Rapid body survey:** done only when you have felt the head, neck, chest, abdomen, pelvis, both arms and both legs. **Head-to-toe:** a separate second pass, by looking or feeling, that adds the face and shoulders.

### Phones and tablets

Chosen by itself on a touch screen. Settings, Controls, "Played with" switches it. The rules, the patients and the marking are the same.

- **Hardly any walking.** One tap goes to the patient. After that you stay beside them: **Other side** (or **Move round them**, if they're sitting or standing), **Step back** and **Look around** are buttons. Carrying someone steers itself. Tapping a thing that's out of reach walks you to it.
- **Tap a part of the patient to choose it.** The view centres on it and the list of what you can do there opens, with the main one in orange. Tap it again to feel it. The list doesn't depend on what's wrong, as with the mouse.
- **Drag** to look, **pinch** to look closer. Moving goes back to the normal view.
- **Hold** the large button for what takes time: pressing a nail, tightening a bandage, shining the penlight. Hold a finger on the chest to listen with the stethoscope.
- What you carry is along the bottom on an upright screen and down the side on a wide one. Popups are sheets from the bottom on a phone.
- An AED within reach has its own button.
- **Tutorial:** each step turns you to its place once, and its button or the ring is marked in orange. A tap inside the ring means the part the ring is on, because a fingertip is wider than an ear. Without the tutorial, you get exactly what you tapped, and its name is above the list.

Code: `src/touch.js` (where to stand, wording), `src/touch.css` (layout), `tapped()` and `inRing()` in `src/game.js`. Check with `TOUCH=phone`, `landscape` or `tablet` before `node tools/playtest/run.mjs`, which plays a call by tapping only what the tutorial marks.

### Talking
**T** opens the microphone and you say it out loud. Press T again when you're done, or just pause. Claude answers as whoever you were speaking to: the person you addressed, or the one you're looking at. It also notes what your words covered (consent, allergies, "call 911" and so on), so the surveys still count and bystanders do what they agree to.
- Claude is given only what that person would know. It never confirms a finding or hints at a step. A patient who can't answer stays silent.
- When someone asks you a question, the microphone opens by itself as soon as they finish speaking. If the browser insists on a key press, the question stays on screen and your next key or click opens it. Staying silent closes it, and Esc declines.
- Nobody chats. Patients and bystanders answer and stop, "okay, thanks" needs no reply, and the microphone reopens by itself at most twice in a row for them.
- **P** dials 911 on speaker. After that, P talks to the dispatcher and **X** hangs up. The call counts as made once you've said that you need an ambulance and where you are. The dispatcher asks only for what's missing (ambulance, where, what happened, age, awake, breathing; "I don't know" is an answer), then says help is on the way and hangs up. Calling back is for an update: they take it down and end the call. What you report is noted in your own words, without comment.
- Without a microphone you type instead. Without Claude, or if you prefer it (Settings), you pick from the lists below.

**Lists.** Every line is on one screen, grouped by topic, with a tab for each person. The same full set of lines appears in every call, in the same order, including poor choices such as "You'll be fine". Its presence is therefore never a clue.
- Patients answer according to their consciousness, pain, language, honesty and mood.
- Leading questions can get misleading answers.

### Bag
Opens to real pockets with a picture of every item, every time, in the same order. A used-up item leaves an empty pocket. Scene objects can be picked up and used as improvised equipment.

### Responder equipment (`src/gear.js`, `src/kitwork.js`)
Nothing sets itself up, and nothing says when it's wrong. You see or hear the result.

| Item | What you do | What can go wrong |
|---|---|---|
| Oxygen tank | The regulator is on from the start of the shift. Open the valve with the key, plug in a tube, set the dial, and for a non-rebreather hold the inner valve until the bag fills | Any order is allowed. A shut valve gives nothing, a flat bag gives less oxygen, and the tank runs down |
| OPA | Measure it, then choose how it goes in | They gag if they're awake enough. Straight in pushes the tongue back |
| NPA | Jelly, then along the floor of the nose or upward | Bleeds without jelly. Not for facial injury or a possible basilar skull fracture |
| Suction | Squeeze the handle until the mouth is clear | Vomit or blood spoils every breath until it's out. Turning them on their side drains it too |
| Bag-valve-mask | Alone you seal and squeeze with less air. With your partner on the mask, breaths are full | Too fast or too much fills the stomach |
| Tourniquet | Choose the place, turn the rod, lock it, write the time | Too loose bleeds more. Over a joint it doesn't work |
| Pressure dressing | Place it and pull it tight | Too tight cuts off circulation |
| Pelvic binder | Choose the height, then pull it snug | Too high doesn't hold the pelvis |
| Collar | Goes on with someone holding the head | Without that, the neck moves |
| Naloxone | Read the label, one spray in one nostril | Testing it wastes the dose. It takes about two minutes, and some people need a second |
| Aspirin | Read the label, choose how many and how it's taken | Allergy, not fully alert, wrong dose |
| Cold and heat packs | Squeeze to start, wrap, place | Bare skin burns. Heat goes on the core first |
| Penlight | Shine it in each eye and compare with the printed gauge | |
| Cuff | Listen at the elbow for both numbers, or feel the wrist for the top one | |

Misusing any of these costs marks as harm. It isn't a critical error.

## 4. Measuring, not reading

Nothing is measured for you if you would do it yourself in real life.

| Check | How it plays |
|---|---|
| Pulse | Feel a beat (visual and sound) and count it against your watch. You decide when to stop and do the multiplication |
| Respirations | Watch the chest rise. Rhythm and depth are visible |
| Skin | Colour and sheen are seen; temperature needs touch on bare skin |
| Cap refill | Press, release and judge the time |
| CSM | **Q** for cap refill, **E** to squeeze a finger or toe and ask, Talk for movement. Compare both sides |
| Pupils | Compare size; at MFR level, swing the penlight and use the gauge |
| Blood pressure (MFR) | Inflate, deflate, and read the needle as sounds start and stop; palpation uses the returning pulse |
| SpO2 (MFR) | A reading after a delay. Unreliable with cold hands or poor circulation |
| GCS (MFR) | You choose the stimuli, see the responses and score it yourself |

Counting for 10 seconds is quicker but less precise than 30. That trade-off is real, so the game doesn't enforce it artificially.

## 5. Hands and helpers

Everyone has **two hands**, which is the main constraint in the game.

| Task | Hands | Can you do anything else? |
|---|---|---|
| In-line stabilization | 2 | Talk only |
| Direct pressure | 1 | One-handed tasks |
| CPR | 2 | No |
| 911 on speaker | 0 | Yes |
| Bandaging, splinting | 2 | Talk only |

Letting go has consequences: bleeding resumes, or the neck moves.

### Bystanders (SFA, and sometimes MFR)
- Each has hidden traits: calm or panicked, strong, trained, squeamish, related to the patient.
- Pick **one person** and give one task. Calling to "someone" may get no response.
- Skilled tasks must be **shown** first. A bystander taught to hold the head does it well; one who isn't drifts.
- Ask the AED runner to come back and tell you. Otherwise you won't know whether they found one.

### Partner (MFR)
Built, with the first aid post and three kits. See `environments.md` for what they can do so far.
- Give a task, and optionally a detail such as "non-rebreather, 15 litres".
- The partner repeats it back, does it at realistic speed, and reports the result.
- They follow unclear or wrong orders literally, with one exception: they refuse anything dangerous or out of scope.
- They mention changes they can directly see or feel, such as "I've lost the pulse". They never say you forgot a step.
- They get tired in CPR, and compression quality falls unless you swap.

**Jobs that go together** (`plan` in `src/partner.js`). An order never has to be preceded by "let go", and never costs something the same hands could keep:
- A head tilt or jaw thrust stays on while they fit the bag-valve-mask, hold the mask, squeeze the bag or connect oxygen, in either order. OPA, NPA, suction and naloxone fit in during a head tilt.
- Oxygen ordered for the bag ends with the bag on an unresponsive patient's face and your partner holding the mask, ready for you to squeeze. If they're on the chest, or you have the bag, it's only connected.
- Several orders in one sentence are all carried out. Short jobs come before ones that go on until told to stop.
- Anything that really needs other hands makes them swap, then go back to what they were holding.

**Compressions and breaths.** While you push, a partner on the bag waits for you: stop after a set and they give 2 breaths, or press **R** and they give one each time. If they hold only the mask, **R** squeezes the bag yourself. Starting compressions while your partner is on the chest makes them switch to the bag. Taking the bag while they're bagging leaves them on the mask.

## 6. Hands-on skills

Short interactions, used only where technique is part of the knowledge.

- **CPR:** tap the rhythm at 100–120 per minute, count your own 30, then give breaths. Too fast, too slow or too long a pause lowers perfusion. After two good cycles it can continue automatically until something changes.
- **AED:** switch on, expose, dry or shave if needed, place the pads yourself, clear everyone, shock, and resume compressions.
- **What's under the pads** (`src/chest.js`): some chests are wet, hairy, or have a medication patch or a lump with a scar over an implanted device. You have to see it. **R** on a bare chest, *Get the skin ready for pads*, always offers the same three things: dry, shave, or peel off what's stuck there. Pads on wet or hairy skin, or over a patch, fall off and the AED says to check them. Nothing warns you about a device: move the pad about 2.5 cm away. Your partner deals with all of this if you ask them to put the AED on.
- **Bandaging:** choose a dressing, cover the wound, choose a bandage, set the tension. Too tight harms circulation; too loose lets it bleed.
- **Splinting:** support, check CSM, choose and pad the splint, place each bandage, tie in order, recheck CSM. You must know the number and positions.
- **Slings:** choose the type, the tie side and the supporting broad bandage.
- **Auto-injector / inhaler / naloxone:** check the medication, then do the steps in order.
- **Oxygen, OPA/NPA, suction, tourniquet, binder, collar, traction splint (MFR):** size, position, setting and order are all your choice.
- **Log roll (MFR):** a partner or bystander rolls the patient towards themselves on your count and holds them, so you can see and feel the back. Have someone hold the head first.
- **Lung sounds (MFR, optional):** with the stethoscope in hand, hold a click on the chest or back. Clothing muffles it. Off by default in Settings.

## 7. The patient simulation

### Hidden state, updated every second

| System | Variables |
|---|---|
| Airway | Openness, obstruction, fluid |
| Breathing | Drive, effort, lung function, oxygen level |
| Circulation | Blood volume, bleeding rate for each wound, vessel tone, heart function |
| Brain | Oxygen and sugar supply, injury, consciousness |
| Other | Temperature, blood sugar, pain, anxiety, drug effects |

Each condition acts on these variables, and everything you observe is calculated from them. No reading stays still: pulse, breathing, blood pressure and oxygen wander slowly within a few percent, no two breaths are the same length, pain and being moved push the numbers up for a few minutes, and calm words bring them back down (`src/vitals.js`). A bleeding patient's pulse rises, then their skin cools, then they become confused, without a script. Combined conditions therefore behave sensibly.

### Rules
- Blood sugar exists internally but is never shown, because neither level measures it.
- Treatment changes the variables, not a hidden "correct" flag. Nitroglycerin lowers blood pressure, and is dangerous with an erectile dysfunction drug.
- Children compensate for longer, then deteriorate faster. Older patients and some medications hide signs, such as a beta blocker masking a fast pulse.
- A patient can change during the call (`src/course.js`), and what you do shapes how. See `environments.md`, section 0.
- Treatments have delays: naloxone takes 2–3 minutes and may wear off in 20–30.
- Some patients deteriorate despite perfect care, and some recover despite poor care. **Outcome and score are separate.**
- Cardiac arrest is possible. Death is never declared; you continue until EMS takes over.

### Example: untreated heavy forearm bleeding (illustrative timings)

| Time | What you can observe |
|---|---|
| 0–2 min | Blood on the sleeve, anxious, pulse about 100 |
| 2–5 min | Pale, cool, damp; pulse 120; thirsty |
| 5–8 min | Confused, breathing fast, weak radial pulse |
| 8+ min | Responds only to pain, no radial pulse |

## 8. Building a scenario

Built so far: Claude or the game picks the problem, place, position and people's words. See `environments.md`. Twists, difficulty and seed codes are not built.

1. **Scope:** SFA or MFR, plus your settings.
2. **Core problem and severity,** weighted toward your weak areas.
3. **Patient:** age, history, medications, allergies, personality, all plausible together.
4. **Setting:** location, weather, hazards, objects, bystanders, EMS time.
5. **Story:** the mechanism that connects them, and what the caller thinks happened.
6. **Twist** (about 1 in 3 calls).
7. **Checks:** signs match, required objects exist or a safe alternative does, and an ideal rescuer can score full marks.

### Twists
- Medical cause behind a trauma: a low-sugar driver, a faint before a fall
- Second, quieter injury
- Unreliable story from a bystander or patient
- Consent withdrawn mid-care
- Hazard that appears later
- Expired medication, or one that belongs to someone else
- Helper who quits or panics
- Second patient; full triage at MFR level only
- Equipment fault, such as a low oxygen cylinder (MFR)

### Look-alike groups
The generator uses these deliberately, so that you can't match by keyword:
- Low blood sugar / stroke / intoxication / head injury / after a seizure
- Panic / asthma / anaphylaxis / heart attack
- Fainting / arrhythmia / internal bleeding / heat illness
- Opioid emergency / stroke / cardiac arrest with gasping

### Difficulty
- **Routine:** clear signs, helpful people, one problem
- **Realistic:** incomplete information, distractions, occasional twists
- **Challenging:** look-alikes, few helpers, long EMS time, frequent twists

Minor calls appear at every level, so not every patient is dying.

A **seed code** recreates a call exactly, given the same actions.

## 9. 911, notes and handover

- **911:** you choose who calls. Out loud, you decide what to report. From the lists, you build each report yourself: response, breathing, pulse, skin, or an injury and where it is. Every option is always listed, right or wrong. The dispatcher takes it down without saying whether it's correct, and the debrief compares it with the truth. Update them if things change.
- **Notebook:** you decide what to record. Choose from your own actions and findings, or type freely, then enter the time from your watch. Nothing is logged for you.
- **Handover:** when paramedics walk up, you tell them everything in your own words, in the scene, out loud or typed. Nothing lists what to mention. Your notebook stays in view. Pause as often as you like, switch between speaking and typing with Tab, and press Enter when that's everything. They ask once if there's anything else, never about something you left out. Only the tutorial shows an order to follow. The form with choices is only for players who set *How you talk* to *From a list*. A wrong statement counts more heavily than an honest "I didn't check".

## 10. Scoring

Built, apart from the points listed in `environments.md`, which also has the time limits used.

Each call builds its own marking sheet from `scope.md` and the hidden condition. Items have a time window and an order, not just done or not done.

| Category | Weight |
|---|---|
| Scene safety and consent | 15% |
| Primary survey and life threats | 25% |
| Secondary survey and history | 15% |
| Treatment choice and technique | 25% |
| Ongoing care and reassessment | 10% |
| Communication, notes and handover | 10% |

- Unneeded weights are redistributed. A cardiac arrest isn't marked down for lacking a head-to-toe.
- Harmful or unnecessary treatment loses marks. Harmless extra checks only cost time.
- Reasonable alternative orders are accepted.

### Critical errors (automatic fail in exam mode)
- Entering an unsafe scene
- Treating a capable patient who refused
- Missing or badly delaying treatment for a life threat
- Not calling 911 when it was needed
- Giving a contraindicated medication
- Moving a suspected spinal injury without need or support
- Working outside scope in a way that causes harm
- Abandoning the patient

**Pass:** at least 80% with no critical errors.

### Debrief
1. What was wrong, in two sentences
2. Timeline: your actions beside the patient's hidden condition
3. Critical errors and missed items, each with the reason and source
4. Your recorded vitals beside the true values
5. One thing done well and one priority to practise
6. Replay the same seed, or try a similar call

## 11. Exam and teaching modes

| | Exam | Teaching |
|---|---|---|
| Wrong action | Patient reacts | Flagged at once, with the reason |
| Missed step | Shown in the debrief | Gentle flag when it becomes important |
| Hints | None | On request, in three steps: a question, a direction, the answer |
| Undo | No | Rewind to just before the mistake |
| Pause | Hides the scene | Free |
| Results | Count toward your record | Recorded separately |

Teaching mode flags only real errors, not a different but valid order.

## 12. Progress and fun

- **Skill map:** strength in each topic, based on exam calls. Weak and long-unseen topics come up more often.
- **Casebook:** each condition you've handled correctly, with your best result.
- **Shift mode:** 3–5 calls in a row, restocking between them from a limited supply.
- **Daily call:** one seed for everyone.
- **Tone:** illustrated, not gory, with some humour in minor calls and none at a patient's expense.

## 13. Build order

1. **Slice:** one setting and one patient, with severe bleeding, SFA, both modes, and debrief. Proves the controls are fun.
2. **SFA release:** about 12 conditions, 4 settings, generator, seeds, skill map.
3. **MFR release:** partner, equipment, oxygen, more conditions, triage.
4. **Extras:** shift mode, casebook, daily call, childbirth and other optional skills.

### Technical shape
- 3D in a browser, on a laptop, a tablet or a phone. Graphics start on Automatic: Low on basic laptops, Medium on newer ones and on touch screens, High with a separate graphics card, and lower by itself if the computer can’t keep up. Low is meant for any mid-range laptop.
- Talking uses Claude on the claude.ai page, on the player's own Claude usage. Anywhere else, the player can connect with their own API key (**Connect Claude**), kept in the browser tab unless they ask for it to be remembered. Without either, the game works out plain words by itself. Fuller sound may come later.
- There is no music. Each place has its own background sound (traffic, birds, waves, a crowd indoors), with its own volume in Settings. It fades when you listen to the chest, feel a pulse, take a blood pressure or talk. A siren gets closer over the last 34 seconds before paramedics arrive. The recordings are real, by Joseph Sardin (BigSoundBank.com, CC0); the siren is made in the browser.
- Runs entirely in the browser, with no account; progress is stored on the device.
- Clinical rules live in data files, separate from the code, so corrections don't need programming.
- The simulation runs without graphics, so automated tests can play thousands of generated calls and check that signs and scoring make sense.

## Tutorial
Off by default. Turn it on from the start screen: **Tutorial: show me each step**.
- A card shows the next step of emergency scene management, why it matters, and the keys for it. A ring marks the place, and the right choice in a list is outlined
- It reads the same marking sheet as the debrief (`src/tutorial.js`), so it only asks for things that are marked, in the order they matter
- It never names a finding. A step that depends on one only appears once you've made that check
- **J** skips a step. When the patient changes, it goes back to breathing, just as you should
- In mass-casualty mode it teaches triage first: move the walkers, then breathing, circulation and commands for each person, a tag, and the numbers to 911
- Once you've found a second injury, or checked the whole body, it covers that one too
- Alone in a cardiac arrest, it always follows 30 compressions with 2 breaths
- If an alert adult refuses care, it switches to explaining the risk, checking they understand, and staying nearby

## People's voices

- **Everyone has one voice that fits their age and sex,** and keeps it. The same name always gets the same voice, and no two people at a call share one. 911, the AED and the paramedics have voices nobody else gets.
- They come from **Phonon**, an open source voice made by Gradium (Apache 2.0). It runs in the page: no AI account, and nothing is sent anywhere. The first visit downloads about 80 MB, after the game is up, and the browser keeps it.
- **Children and older people** are adult voices made smaller or slower as they speak (`shifter` in `src/localvoice.js`), because no openly licensed child's voice was good enough.
- 911 sounds like a phone and the AED like a small speaker. Everyone else is heard from where they are, quieter further away.
- **Settings > Natural voices** turns them off. They start off on phones and tablets, to save mobile data and memory. Everyone uses them: patients, bystanders, your partner, 911, the AED and the paramedics. While they load, people's words are only written. A slower device starts each line a little later instead of breaking it up. The browser's own voices are used only if these are off, don't load, or the device is far too slow. Claude's voices aren't used.
- `tools/voices.mjs` fetches the model when the game is built, from fixed versions listed in `tools/voices.json`, and checks each file.

## Getting equipment yourself

- **At the start (MFR)** you choose from everything the first aid post keeps: the three kits, the long board, the KED and the stair chair. You and your partner carry two things each. More and heavier things make you slower. Nothing says what this call needs.
- **During a call, B** opens the bags, with a button to go to the first aid post. It walks you there along a clear way; any walking key takes over. You can also just walk there and click what you want.
- **You can carry two things.** You see them in your hands, and they go down beside the patient when you're back. **B** walks you back.
- **The patient is on their own while you're gone**, unless your partner or someone else is with them. Time keeps running. You can't leave while you're holding something, such as pressure on a wound.
- **The public AED** hangs in a cabinet or stands on a post. In SFA, **B** offers to get it yourself when nobody has brought one. On calls where the nearest is far off, it's too far to leave them for.
- **Sending someone still works**, and is often better: you stay with the patient.
- The rules are in `src/haul.js`, the cabinet in `src/aedbox.js`. Places can say where each thing is kept with `world.slots`; without it they stand in a row.

## Carrying someone out to the paramedics
On some responder calls the ambulance can't reach you (`src/evac.js` for the rules, `src/evacplay.js` for the doing, `src/evacgear.js` for the models). After the 911 call your partner passes on the message, and the stretcher waits 9 to 19 metres back the way you came.
- **Fetching:** the KED, the long board and the stair chair are at the first aid post. They aren't in the kit you carry. Get one yourself or send your partner: choosing is part of the test
- **Long board**, for a possible spinal injury: collar on with the head held, circulation and movement checked, log roll, click the board to slide it in, straps in any order you like, then check again. The body is strapped before the head (Canadian Red Cross skills checklist)
- **KED**, for someone in a car seat: middle, bottom, legs, head, top (the maker's manual). Then out onto the long board, because a KED isn't for carrying
- **Stair chair**, for someone alert who shouldn't walk and has no spinal injury: heart attack, angina, asthma, COPD, broken lower leg
- **Lifting** takes four people for the board and two for the chair, you included. Anyone still busy can't help. **W A S D** walks the team, **Esc** sets them down
- If they get worse before they're packaged, none of this is marked: care comes first. If their heart stops, the paramedics come to you on foot

## Getting someone out of danger
Some calls have a fire near the patient that keeps spreading and can't be switched off (`src/extricate.js`).
- **M, Drag them clear:** hands under the shoulders, with the head held between your forearms. **S** walks backwards, **A** and **D** steer, **Esc** lowers them
- Alone you manage about half a metre a second. With a partner or helper beside you, it's faster. Large people are slower
- Left too long, the fire reaches the patient, which ends the call as a critical error
- The time limits for everything else start once they're clear
- Dragging someone when nothing threatens them loses marks, more so if the spine may be injured

### Someone still in a crashed car

The driver is belted into a crumpled car on the rural road. Everything on the car works by clicking on it:

- **Car door:** nothing inside can be reached until it's open. About a third are jammed and need a second pull
- **Ignition and hazard lights:** the engine is running when you arrive, and turning it off is marked
- **Seat belt:** press the button, or cut it with your shears. About 3 in 10 buckles won't let go
- **M, Get them out of the car:** needs the door open and the belt off. It takes longer alone than with someone holding the head

Someone breathing, with nothing threatening them, should stay in the seat with their head held still. Taking them out anyway is marked as harm. Danger or a need for CPR are the reasons to move them. About a third of these calls have a fire under the hood. It spreads more slowly than the other fires, because there's more to do first.

In cardiac arrest, the time limits for CPR start once they're out of the car, or 75 seconds after you could have started, whichever comes first.

## Children and infants

- A parent or guardian decides for a child who's too young to. If none is there, consent is implied. From about 14, they can decide for themselves.
- The parent also knows what a small child can't tell you: allergies, medicines, past illness and the last meal.
- Children's clothes stay on. You can roll up a sleeve or a pant leg, or take off a shoe, and AED pads go on without the chest being shown.
- Child pads go where their picture shows. With only adult pads, one goes on the front and one on the back. From 8 years old, adult pads are used.
- With two rescuers, children get 15 compressions and 2 breaths.

## A birth (optional pack)

- **L** on the belly or legs puts you at their feet, with a sheet over them. Nothing under it is shown: you check by asking, listening and feeling.
- Contractions are shortened to 20 seconds, 40 seconds apart. A coached birth takes about 2 to 3 minutes.
- The choices are always the same, whatever is happening, and they include the harmful ones.
- The newborn is only ever shown wrapped.

## Listening (optional pack)

- A "Listening" list, or your own words, with lines that help mixed in with lines that don't.
- They start guarded, and open up as you notice, ask, listen and stay. Being brushed off closes them down again.
- Asking directly about suicide is part of the marking, and so is connecting them with 9-8-8 or 911 and staying.

