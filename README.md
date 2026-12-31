# On Scene

A first aid simulation game for the browser. Right now it is a sandbox: the park, the patients and the hands-on mechanics, with no scenarios yet.

- `docs/scope.md`: what each level may do, and what counts as correct
- `docs/mechanics.md`: how the game plays
- `docs/examination.md`: open design discussion for the hands-on examination

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. `npm test` runs the patient model's tests.

## Where things are

- `src/sim.js`: the patient model and the checks for each survey, with no graphics
- `src/game.js`, `src/ui.js`, `src/data.js`: the game, its panels, and its words and equipment
- `src/body.js`, `src/people.js`, `src/assets.js`: the 3D bodies, who they are, and loading
- `src/park.js`: the scene
- `tools/`: scripts that made the files in `assets/` (credits in each folder's `CREDITS.md`)
