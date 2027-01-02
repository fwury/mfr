# On Scene

A first aid simulation game for the browser. Right now you can take random calls in eleven places, or use the practice ground. Each call ends with a handover and a marked debrief.

- `docs/scope.md`: what each level may do, and what counts as correct
- `docs/mechanics.md`: how the game plays
- `docs/environments.md`: the places, how calls are made up, and what is left to do
- `docs/examination.md`: the agreed design for the hands-on examination, and how much of it is built

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. `npm test` runs the tests for the patient model, the examination and the conversation.

## On GitHub Pages

`.github/workflows/pages.yml` builds the game and puts it online whenever `main` changes. It is at https://fwury.github.io/mfr/.

By itself that version uses no AI: talking works with the browser’s own microphone (Chrome, Edge and Safari) or by typing, the game makes up every call, and the handover and debrief are marked by the game as always. **Connect Claude** adds free conversation in any wording, calls written by Claude and a closer reading of your handover. It needs your own API key from the Claude Console, because Anthropic doesn’t let other sites sign people in with a claude.ai plan. The key goes only to Anthropic, and is forgotten when the tab closes unless you ask for it to be remembered. On claude.ai the game uses your plan instead, with no key. The people’s voices are the same everywhere and are made on your device.

## Where things are

- `src/sim.js`: the patient model and the checks for each survey, with no graphics
- `src/game.js`, `src/ui.js`, `src/data.js`: the game, its panels, and its words and equipment
- `src/ui.js`, `src/panels.js`, `src/icons.js`: prompts and popups on the screen, what each popup looks like, and the icons
- `tools/voices.mjs`, `src/localvoice.js`: the people's voices. The first build fetches them (75 MB) into `.cache/voices`; `NOVOICES=1` leaves them out
- `src/learn.js`, `src/lessons/`: the lessons and quizzes in the Learn tab, at both scopes, with their pictures in `assets/guide` (see `docs/learn-mode.md`). Lesson pictures © St. John Ambulance (sja.ca).
- `src/viewer-items.js`, `tools/pictures.mjs`: make the item pictures in `assets/ui/items` (`VIEW=items OUT=/tmp/items node build.js`, then `node tools/pictures.mjs /tmp/items`)
- `src/exam.js`: the actions and techniques offered on each body part
- `src/kids.js`: what is different about children and infants: vital signs, consent, pads and CPR
- `src/birth.js`, `src/mind.js`: the two optional packs, childbirth and mental health
- `src/tutorial.js`, `src/guide.js`: tutorial mode: the next step in the right order, and the card that shows it
- `src/treat.js`: blocked airways, the patient’s own medicines, sugar and cooling
- `src/course.js`: how patients change during a call
- `src/objects.js`: things that belong to a call, such as a medicine or a stuck object
- `src/visible.js`: what can be seen and heard on a patient, for each kind of call
- `src/findings.js`: what a palpating hand finds for each injury, and the practice patients
- `src/chart.js`, `src/regions.js`, `src/closeup.js`: the map of the body, the 30 regions you palpate, and the drawing of what your fingers feel
- `src/talk.js`, `src/voice.js`: talking out loud: what Claude is told and how its answers are read, then the microphone and voices
- `src/claudelink.js`, `src/claudeapi.js`: connecting Claude with the player’s own key outside claude.ai; the second is built by itself into `assets/claude.js` and fetched only then
- `src/plain.js`: conversation on any other page, with no AI: matches plain words to what people can be asked, and plays the 911 call-taker
- `src/body.js`, `src/people.js`, `src/assets.js`: the 3D bodies, who they are, and loading
- `src/situations.js`: the places, conditions and positions, the random call generator, and what Claude is asked for
- `src/debrief.js`: what each condition needs, the marking sheet, critical errors and handover marking
- `src/scans.js`, `tools/build-models.mjs`, `tools/models.json`: the scanned vehicles and street objects, and how they're made small enough to download
- `src/render.js`: how the picture is drawn, and the Low to Ultra presets. Automatic starts from the graphics chip's name and goes lower if drawing is slow
- `src/gear.js`, `src/kitwork.js`, `src/models.js`: the MFR equipment: its rules, using it by hand, and how it looks on the patient
- `src/partner.js`: the MFR kits, and what your partner can do and say
- `src/world.js`: puts a place together around the patient: light, weather, crowds, traffic, hazards and collisions
- `src/places.js`, `src/kit.js`: the eleven places and the parts they share. `src/park.js`: the park and the props
- `tools/playtest/`: an automatic rescuer that plays every condition in a browser. `TOUCH=phone`, `landscape` or `tablet` plays by touch instead
- `src/touch.js`, `src/touch.css`: the phone and tablet version
- `tools/`: scripts that made the files in `assets/` (credits in each folder's `CREDITS.md`)
- `VIEW=places node build.js` builds a test page for the places on their own
