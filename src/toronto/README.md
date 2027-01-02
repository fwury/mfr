# Toronto places

Each place is a real Toronto location, or closely inspired by one, in two files:

- `<id>.data.js` exports `place`: the same fields as an entry of `PLACES` in `../situations.js` (name, event, daily, where, aed, aedSay, times, weathers, hazards, spots). No imports of Three.js, so it works in Node.
- `<id>.js` exports `needs` (ground textures, by name) and `build(b, v, scene, o)`, the same as an entry of `BUILD` in `../places.js`: it fills `b` (see `../kit.js`) and returns `{ spots, post, entry, aed, bounds, … }`.

Then add one line to `data.js` and one to `build.js`. A picture for the start screen (480 × 270) goes in `assets/ui/places/<id>.jpg`.

Optional fields of `place`:

| Field | Meaning |
|---|---|
| `lanes: { hazard: 'traffic', spots: ['road'] }` | Moving traffic is a danger at these spots, and the marking expects it to be stopped |
| `cold: true` | People dress for winter |
| `far: true` | Paramedics take a long time |
| `helpers: 1` | Room for only one bystander near the patient (default 2) |
| `group: 'Toronto'` | Set for you: the heading it's listed under |

The shops on the streets are mostly real ones, by name only, with signs after photographs where we had any: `stores.js`. No logos. Brands, team names and transit logos are left out or made up. Buildings and public squares are recognizable by their shape.

`build` can also return:

| Field | Meaning |
|---|---|
| `skyline: false` | Leave out the painted skyline, because the place draws its own background |
| `hazards: [{ kind: 'machine', look: false, … }]` | Leave out the spinning yellow shaft, because the place shows its own machine |

## Good places to copy from
| Kind | Look at |
|---|---|
| Street with shops | `queenwest.js`, `kensington.js` |
| Big indoor hall, with light worked out beforehand | `greathall.js`, `subway.js` |
| Rooms and furniture | `condo.js` |
| Woods, water, seasons | `rouge.js`, `bluffs.js` |
| Public square, towers, winter | `nathan.js`, `nathanrink.js` |

## The parts box
| File | What's in it |
|---|---|
| `../kit.js` | `Build` (b.box, cyl, bar, ball, round, slab, floor, raw, picture, text, glow, shade, solid, soft, height, at, grove), `parts` (vehicle, car, bench, sofa, chair, table, round, tent, stall, truck, barrier, cone, bin, lamp, steps, bleachers, ladder, firstAid, cabinet for an AED…), `trees`, `shrubs`, `water`, `foam` |
| `../vehicles.js` | sedan, hatch, suv, van, taxi, bus, ambulance, truck: `parts.vehicle(b, kind, { color, lit })` |
| `../nature.js` | `terrain`, `strip` (paths), `conifers`, `tallGrass` (grass, dry, reeds, wheat, snow), `ferns`, `fallen` (leaves, petals), `stones`, `farHills`, `snowCap`, `scatter` for anything repeated |
| `../faces.js` | painted people: `bust` (into any canvas), `galley` (two cooks in a food truck), `vendor` (behind a counter) |
| `../fittings.js` | indoor things, as `P.…` from kit.js: `counter`, `plank`, `bleachers`, `prep`, `stove`, `fridge`, `hood`, `clock`, `exit`, `extinguisher`, `radiator`, `duct`, `pipe`, `notices`, `poster`, `trophies`, `hooks`, `kickboards`, `startBlock`, `skates`, `kitbag`, `resurfacer`, `iceMap`, `generator`, `hay` (round), `bale` (square), `tractor` |
| `../market.js` | `tent`, `stall`, `table`, `curtain`, `festoon`, `feather`, `snowman` |
| `parts-downtown.js` | `Dress` (materials, painted signs, soft shadows, `many` for repeats), `street` furniture, `streetTrees`, `block` (towers), `cnTower`, `litter`, `stain` |
| `signs.js` | `shopSign`, `lookFor`, `line`, `loadLetters`: lettering and where a sign hangs |
| `stores.js` | `STORES`, `dressed`: real shops and how their signs look. After adding Chinese, Greek, Hindi or Tamil text, run `tools/build-fonts.py` again |
| `parts-street.js` | `shopfront`, `shopWindow`, `streetcar`, `foodTruck`, `mural`, `bill`, `parasol` |
| `parts-halls.js` | `Shell` (indoor surfaces, lamps, signs, posters), `F` (station furniture), `moulding`, `chamfer` |

## Rules a place has to keep
- x and z are in metres. A spot is `[x, z, yaw, ground height]`: the head points to z-, and someone sitting faces z+, before turning by yaw. Always give the ground height if it isn't 0, and return `ground: (x, z) => height` if the land isn't flat.
- At least five or six spots, with varied tags (see other data files), and at least one seat with its real shape. A 2 m circle round each spot has to be nearly clear, because a medic kneels on both sides and lays the person flat. `tools/check-places.mjs` checks this.
- Everything big is `solid`. Nobody can walk through walls or off `bounds`.
- `b.height(w, d, h)` takes a height from the ground of the whole place, not from the `y` given to `b.at(x, z, yaw, fn, y)`. Inside a raised `b.at`, add that `y` yourself.
- Under about 230,000 triangles and 100 draw calls with the patient, in every view. Small things that repeat go through `many` or `scatter`. Keep materials few.
- Dispose of any texture you make per visit: `material.addEventListener('dispose', () => t.dispose())`. Better, keep one copy for good.
- No white light so strong, or coloured light so heavy, that paleness, blueness or flushing can't be read on skin. No music and no steady noise.
- Outdoors, return `skyline: false` if you draw your own background.
- Look at every spot from the way in, from beside the patient and from kneeling, in each time and a few weathers: `tools/look-places.mjs`.
| `covers: [{ x, z, hw, hd, yaw, y }]` | Up to 8 roofs or bridges that keep rain and snow off what's under them. `hw` and `hd` are half the width and depth, `y` is the height of the underside (3 if left out). Puddles still form there Tents, stalls and booths add themselves after the ones you list, nearest to a spot first. |
| `vehicle(q, i, colour, lit)` on a lane | Builds something other than a car, such as a streetcar, and returns half its length |

## Scanned surfaces, plants, rooms and furniture
Queen West, High Park, the Great Hall and the fair use these; other places still use the older drawn ones. Each module says how at its top.

| File | What | How a place switches over |
|---|---|---|
| `src/surfaces.js` | ground, walls, stone, bark, canvas | ask for them in `needs`, then `new Dress(b, v, { real: STREET })`, `new Shell(b, { ...o, real: HALL })` or `b.real = { grass: ['lawn', {…}] }` |
| `src/plants.js` | trees grown branch by branch, bushes, beds, lawns | `loadPlants([barks])`, `plantTrees`, `plantBushes`, `plantBeds`, `plantLawn`, `plantSpruces` |
| `src/rooms.js` | photographed rooms with depth behind windows | `D.room(…)`, `s.room(…)`; `shopfront` does it by itself |
| `src/props.js` | chairs, tables, planters, rocks | `loadProps([names])`, `placeProps(b, name, list)` |

On Low, surfaces are one 1K picture with no extra shading, trees are the light version and furniture has about a quarter of its triangles. Keep what one place fetches from `assets/surfaces` under 18 MB on High: take the 2K pack for the ground people stand on most and `:1k` for the rest; `snow:1k`, `timber:1k`, `sand:1k` and `limestone:1k` all come from one small pack. The packs are made by `tools/surfaces.py`, `leaves.py`, `plants.mjs`, `plants.py` and `props.mjs`.
