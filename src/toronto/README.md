# Toronto places

Each place is a real Toronto location, or closely inspired by one, in two files:

- `<id>.data.js` exports `place`: the same fields as an entry of `PLACES` in `../situations.js` (name, event, daily, where, aed, aedSay, times, weathers, hazards, spots). No imports of Three.js, so it works in Node.
- `<id>.js` exports `needs` (ground textures, by name) and `build(b, v)`, the same as an entry of `BUILD` in `../places.js`: it fills `b` (see `../kit.js`) and returns `{ spots, post, entry, aed, bounds, … }`.

Then add one line to `data.js` and one to `build.js`. A picture for the start screen goes in `assets/ui/places/<id>.jpg`.

Optional fields of `place`:

| Field | Meaning |
|---|---|
| `lanes: { hazard: 'traffic', spots: ['road'] }` | Moving traffic is a danger at these spots, and the marking expects it to be stopped |
| `cold: true` | People dress for winter |
| `helpers: 1` | Room for only one bystander near the patient (default 2) |
| `group: 'Toronto'` | Set for you: the heading it's listed under |

Real shops, brands, team names and transit logos are left out or made up. Buildings and public squares are recognizable by their shape.

`build` can also return:

| Field | Meaning |
|---|---|
| `skyline: false` | Leave out the painted skyline, because the place draws its own background |
| `hazards: [{ kind: 'machine', look: false, … }]` | Leave out the spinning yellow shaft, because the place shows its own machine |
