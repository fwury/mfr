# On Scene

A first aid simulation game for the browser. Right now it is a sandbox: the park, the patients and the hands-on mechanics, with no scenarios yet.

- `docs/scope.md`: what each level may do, and what counts as correct
- `docs/mechanics.md`: how the game plays
- `docs/examination.md`: the agreed design for the hands-on examination, and how much of it is built

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. `npm test` runs the tests for the patient model, the examination and the conversation.

## Where things are

- `src/sim.js`: the patient model and the checks for each survey, with no graphics
- `src/game.js`, `src/ui.js`, `src/data.js`: the game, its panels, and its words and equipment
- `src/exam.js`: the list of actions offered on every body part
- `src/talk.js`, `src/voice.js`: talking out loud: what Claude is told and how its answers are read, then the microphone and voices (only on the published page; the lists are used elsewhere)
- `src/body.js`, `src/people.js`, `src/assets.js`: the 3D bodies, who they are, and loading
- `src/park.js`: the scene
- `tools/`: scripts that made the files in `assets/` (credits in each folder's `CREDITS.md`)
