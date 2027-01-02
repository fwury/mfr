# Graphics

The rules every graphics change has to keep, and what the user has asked for. The work itself is run from the "Graphics" chat.

## What the user asked for
- "The graphics should be more realistic, so you can really spot small abnormal findings." "Great variety in the physical appearance and clothing and names of the patients."
- "Settings for better graphics and more realistic models because the graphics right now are kinda crappy." "It's kind of ugly right now."
- "High-quality actual Toronto or Toronto-inspired environments. They should be varied: outdoors, indoors, different types of facilities and locations. Make sure to optimize the graphics though and include settings to change graphics so it doesn't cause a huge amount of lag." In the long term, real Toronto locations.
- "If the patient is bleeding, really render the blood oozing, spurting (for arterial), etc."
- "Really emphasize the paleness if showing signs of shock."
- It should feel "like an indie game you'd actually buy on Steam".

## Rules
- Findings are only ever rendered, never told in text. A graphics change must not hide a finding, or invent one: skin colour, sweat, pupils, breathing, bruises, bleeding, vein filling and deformity all mean something.
- Pallor, blueness and flushing have to read on every skin tone. On dark skin, pallor is ashen or grey, clearest at the lips, gums, palms and nail beds.
- Adults keep underwear on, and children always stay fully clothed. **Underwear is real cloth** (`WEAR` in `src/body.js`): a soft full bra and briefs, or boxer briefs, cut by `under()` in `tools/build_people.py` and pulled smooth over each body by `taut()`. Only grown-up patients have it, and it is drawn only where clothes are opened (`uInner`). A backing in the same colour stays painted on the skin, a few millimetres inside its edges, so nobody is ever bare. The bra's sides are cut high and its top edge low enough that both defibrillator pads (`PAD_SPOTS` in `src/chest.js`) lie on bare skin; a strap in the way of a pad comes off on that side (`uStrap`). It leaves every place in `AT` (`src/visible.js`) in view. `smoothBust()` takes the nipple shape off women and everyone under 18, so it can't show through a thin top either.
- It runs in a browser on a laptop, from its own files only. Every effect needs a setting it can be turned down with, and automatic step-down stays on.
- Reduced motion is respected. On-screen text is never under 13px.
- There is no music and no steady background noise.
- Outside art must be CC0 or CC BY, recorded with its source.

## Clothes for the day
`await setScene({ place, season, cold, weather, swim })` in `src/people.js` sets what everyone made afterwards dresses for, and gets new people ready. Call it before `nextPerson` or `makePerson` for a call.

**Nobody nearby is dressed alike.** `makePerson` remembers the last dozen people and keeps away from their garments and colours; what still clashes is dyed. `nextPerson` never returns the same person twice: when nobody is left ready it puts a new one together from what is loaded. `alike(lookA, lookB)` says how similar two outfits are (3 or more means the same top in the same colour). For the crowd in the distance use `await crowdOf(setting, 12)`, which dresses twelve different people for the place and weather.

Patients never wear hats, scarves, gloves, head coverings or tall boots, and their coats have a low collar. The game treats the head, neck and hands as always in view, and a rolled trouser leg as showing the shin. To put these on patients, the game first needs a way to take them off.

**Clothes bend by `draped(id)`**, not straight from the skin: each point shares its movement with the cloth round it, so armpits don't split or fold through. The simpler meshes for people further off are made with the same thing in mind, and skin under clothes sinks deeper there (`uTuck`). Tops are drawn slightly nearer than trousers (`TOP_LAYER`); that has to stay eased in, because a sudden step shows up as a dirty line in the contact shading.

After changing any mesh in `assets/people/`, run `node tools/light-bodies.mjs`, and `python3 tools/people-credits.py` for the CC BY list.

## Hair and head coverings
- **Under a hat**, `makePerson` gives ponytails or short cuts: long loose hair looks torn. Hats are drawn a touch nearer than the hair (`uOver.x`). A headscarf is tucked into a coat.
- **Glasses** stay out of the depth picture, or the contact shading turns the skin inside the frame brown.
- **The mouth** has its own dark red lining (in the skin shader, before pallor and blueness, so both still change it).
- **Short hair and beards are grown, not modelled** (`src/cuts.js`): the scalp is drawn again in 16 thin layers (5 a few steps away, 3 far off; fewer on Low), each holding the next slice of every strand. A new cut is one line of numbers: length on top and at the sides, how high the fade goes, which way it's combed, and how tight the curl is. No download. Keep the hairline in `thick()` the same as the painted scalp in the skin shader.
- Skin pictures of older people are brought back to the hue of the same skin when younger (`evened()` in `src/body.js`). They were orange enough to look flushed.
- No hairstyle may cover an eye, because pupils have to be seen. A test checks every style on a child and a grown-up.
- Hair pictures hold only light and dark strands. The colour comes from `look.hairColor`, so new styles go through `tools/build_people.py`.
- `person.job` says what someone at work does: construction worker (site), transit worker (subway) or lifeguard (pool).
- Hijab, turban and kippah are worn by bystanders and never by patients, for the reason above.

## Things worn on the head
Patients wear nothing on the head unless asked: `setScene({ …, headwear: true })` lets them wear hats, hijabs and turbans, and `makePerson({ helmet })` takes `bike`, `hockey`, `openFace` or `fullFace` (both motorcycle), or any of them with `Cracked` added, such as `hockeyCracked`. A full-face visor lifted with `takeOff('face')` shows the face and lets breathing be checked, but the chin bar still blocks a mask or suction: `takeOff('mouth')` takes the helmet off.

- `h.takeOff(part)`, with `head`, `face`, `mouth` (the airway) or `neck`, moves it only as far as that part needs. It answers `{ id, what, how, shows, prop }`, or `null` if nothing is in the way. `prop` is the piece to put down beside them.
- `how` is `off`, `visor` (lifted), `loosened` (a hijab opened at the neck) or `back` (a hijab eased onto the shoulders).
- A hijab always stays with the person, and hair stays covered unless the head itself has to be reached. Ask for the part you need, not `head` by habit. Put it back with `h.putBack()` once care allows.
- `h.bare('head')` and the rest answer `false` while something covers them, so ask it before showing or allowing a finding there.

**Caught in the skin:** `seen.stuck: [{ kind: 'hook', at }, { kind: 'ring', side: 'L', finger: 'ring', swollen: 0 to 1 }]`. Add a `fresh` mark for the colour of a swollen finger.

## Seated people
- **In the distance:** in a place's `crowd`, `{ x, z, w, d, n, face: 'z-', kind: 'sit', seats: 0.55, rows: [z, z, …] }` fills seats that far apart along x, in those rows, one person to a seat. Seats should be about 0.4 m high; `rise` works as it does for a standing crowd. `face` can also be an angle in radians, for seats turned sideways: 0 is z+, and half of π is x+.
- **Close by:** `new Human({ person, pose: 'seated' })` (hands in the lap) or `'seatedKnees'` (leaning forward), with `makePerson({ role: 'bystander', seated: true })`, which leaves out skirts. Bystanders breathe and look at the patient. Children sit at the same height with their feet off the ground.

## Children
Anyone under 18, and anyone whose age isn't known, stays fully clothed. The rule is in `src/minors.js`, applied in `src/body.js`, and tested in `test/minors.test.js`.

- **Parts that may be shown:** forearm, hand, lower leg and foot, on either side, always with the rest of the clothes on. A sleeve is rolled to the elbow, a trouser leg to the knee, and a glove or shoe comes off. The face, neck and head are never covered.
- **Everything else stays covered.** `setExposed` answers `false` and does nothing. `cut` never cuts anything on a child and returns `{ what, regions: [], refused: true }`. `garment` lists no regions for the shirt or trousers. The game has to read these answers, not assume that it worked.
- **There is nothing underneath.** A child's body is built without any skin on the trunk, shoulders or thighs, so hiding the clothes by mistake can't show it.
- **Clothes come from a short list** that is checked against the meshes: tops with sleeves, long trousers, and no skirts, shorts or tank tops. Building a child in anything else stops with an error. Add a garment to the list in `src/minors.js` only when the coverage test passes.
- **Findings on the trunk** have to be shown over the clothes: chest rise, a hand on the belly, blood soaking through. Dressings, bands and AED pads go on top of the clothes.
- **Lighter bodies too.** Bystanders swap to shorter triangle lists further away, and shadows use another. `lighten` passes each list through the same filter (`userData.trim`). Any new list must go through it.
- **Infants** are `makePerson({ age: 0.25 to 0.99 })`, in a one-piece sleeper with bare feet. Poses: `infant` (on the back) and `infantBlows` (face down for back blows). Compressions, back blows and AED pads all go over the sleeper.
- Never build, show or photograph a child without clothes, including in tests.

## What the simulation provides
| Value | Meaning |
|---|---|
| `P.wound.vessel` | `artery` (spurts bright red with each heartbeat), `vein` (dark, steady flow) or `capillary` (oozes) |
| `P.wound.flow` | Blood leaving now, in ml a minute, after pressure, dressings and tourniquets |
| `P.wound.held` | How much is being held back, 0 to 1 |
| `P.wound.pooled`, `spread` | Blood lost to the ground, and how far the stain has spread |
| `P.beat` | Goes up by 1 with every heartbeat, and stops in cardiac arrest |
| `P.shockLevel` | 0 to 1. `signs(P)` turns it into `pale`, `wet`, `cyan`, `flush`, `cool` |

## Drawing several people at once
Everyone gets a simpler mesh further off: patients beyond about 4 m and again beyond 10 m, bystanders beyond about 2.5 m and 8 m. A patient's findings are drawn at every distance. This happens by itself in `Human.update`, as long as the world's `tick` is given the camera.

## Pregnancy, a birth and a newborn
For the optional childbirth pack. Nobody is ever undressed, nothing is modelled under the sheet, and the newborn has no body to unwrap.
- **Pregnant adult:** `makePerson({ look: { pregnant: 0 to 1 } })`, about 0.35 at 20 weeks and 1 at full term (`src/pregnant.js`). Clothes, `surface('abdomen')`, `mark('umbilicus')` and bandages follow the shape. It does nothing for anyone under 18.
- **Pose:** `birth`, lying back with head and shoulders raised, knees bent, hands folded on the belly.
- **Sheet:** `const sheet = drapeSheet(patient, { color, low }); scene.add(sheet.mesh)` from `src/birthlook.js` covers them from the ribs to the floor past the feet, under the arms. After they move, dispose of it and drape again.
- **Newborn:** from `src/birthlook.js` too, `const baby = await createNewborn({ kin, blanket, stripe, cap }); scene.add(baby.group)`. `baby.blue` goes from 1 (blue face and lips) to 0 (pink), `baby.crying` opens and closes the mouth, and `baby.tick(dt)` has to be called every frame. The face points along +z and the crown along +y; the origin is the middle of the bundle. The eyes stay closed.

## What caused an incident
In calls with several casualties, `src/wreck.js` draws what hurt them: a stand folded down like a fan, a striped tent blown flat, or the car that drove into the crowd. `createWorld` adds it when `sit.mciId` is `stand`, `tent` or `crash`, in the nearest clear space that isn't on the patient or across the way in, and makes it smaller if room is tight. It blocks walking, and `W.wreck` says where it is, or is missing if there was no room. Nobody is ever drawn under it.

## Frost
`P.seen.frost`, 0 to 1, puts rime on hair, brows and lashes, on the sides of clothes that face the sky, and thinly round the nose and mouth. `seenFor` sets it for anyone frozen solid. It is kept sparse on skin so paleness and other findings still show.

## Straps and the KED
`src/girdle.js` makes stiff bands that are fitted to the pose someone is in and pulled straight across hollows, so they don't cling like cloth.
- `patient.addStrap(key, y, { color, off, wide, at })`: a strap with a buckle round the trunk, at height `y` on the chart. It lies over a KED if they have one on.
- `patient.addKED()`: the vest, open down the front. `patient.addBrowStrap(key, { extra })`: round the forehead, and over any meshes in `extra`.
They follow the body afterwards. Remove each with `patient.remove(key)`. A KED with three straps takes about a quarter of a second in software drawing, so put them on during a task.

## Skin in poor light
Paleness and flushing must read at any hour. The evening sun is a soft orange, not a deep one, because deep orange hid paleness. At night outdoors the player carries a small white light (`W.torch` in `src/world.js`) that reaches about 3 m, so skin can be read up close. It costs up to about 4% of a frame in software drawing. Dark skin has its own look for both signs: ashen grey when pale, a deeper warm red when flushed.

## Necklace and wheelchair
- **Necklace** (`src/jewellery.js`): `patient.addNecklace({ metal: 'gold' | 'silver' })` hangs a chain and plain round pendant over the breastbone, under any clothes. `patient.moveNecklace('aside' | 'on' | 'off')` lays it over the shoulder, puts it back or takes it away, and answers whether there was one to move. `patient.jewel?.inTheWay` says if it is still where a pad or hands would go. Nobody under 18 gets one. Say nothing about it to the player.
- **Wheelchair** (`src/wheelchair.js`): `createWheelchair({ color, low })` fits an adult in the `sit` or `slump` pose with the same position and `around(yaw)`. `brake` and `plates` (`'up'`, `'down'`) can be set. `solids` is what it blocks, and `behind` is how far the back sticks out, for a rescuer reaching round the chest. About 15,000 triangles, fewer with `low`.

## Marks, eyes and limbs
Everything here goes in `P.seen` and is drawn by `patient.setSeen(P.seen, MARKS)`. Nothing is ever named to the player.

**Marks**, `{ kind, at, r, k, to? }`: `at` is a place on the chart, `r` a size in metres, `k` a strength from 0 to 1. They work on any part. Besides those in `src/visible.js`, `src/marks.js` adds these, with a sensible `r` for each in `SIZE`:

| Kind | Shows |
|---|---|
| `deep` | Deep bruise: swollen, dark in the middle, red at the edge |
| `laceration` | Ragged tear, deep and wet |
| `flap` | Skin torn and folded back, as on the scalp. Hair over a `flap`, `laceration`, `blast`, `cut` or the main wound is matted with blood |
| `blast` | Many small wounds |
| `bite` | Two arcs of tooth marks |
| `sunburn`, `blisters` | Red skin; red skin with clear blisters |
| `corrosive` | Pale and brown dead skin, as around the mouth |
| `frostnip`, `frostbite` | Pale patch; white, waxy and hard with a dusky edge |
| `trench` | Pale, wrinkled, blotched wet foot |
| `sting`, `stinger` | Welt; the same with the stinger still in |
| `tick`, `leech` | The animal, attached |
| `snakebite` | Two punctures with swelling and bruising |
| `fern` | Branching red lines from lightning |
| `splinter` | Dark sliver under the skin, one end showing |
| `nail` | Blood under a fingernail. The left index nail is at `[0.459, 0.980, 0.313]`; swap the sign of the first number for the right |
| `whip` | Jellyfish lines, which run from `at` to `to` |

**Eyes**, `seen.eyeMarks: { L: { red, blood, pool, speck, cut }, R: … }`, each 0 to 1: bloodshot, blood in the white, blood lying in the front of the eye, a speck, a cut. For watering, add a `clear` mark from the eye down the cheek.

**Limbs**, from `src/limbs.js`: `seen.joints: ['shoulderL', 'elbowR', 'fingerL', 'kneecapR']` for dislocations, `seen.lost: ['handL', 'footR', 'shinL']` for a hand, foot or lower leg that is gone, `seen.partly: ['handR', 'footL']` for one partly severed, `seen.eyeOut: 'L'` for an eye out of its socket, `seen.cramp` from 0 to 1 for cramped hands (wrists and knuckles bent, fingers straight). These are never drawn on anyone under 18. A bleeding wound at the end of a limb is still `P.wound`.

**Chest and ankles**, both allowed at any age: `seen.still: 'L'` for a side of the chest that hardly rises, `seen.ankles` from 0 to 1 for swelling on both sides.

**Face:** `seen.face: ['jawL', 'cheekR', 'noseL']` breaks bones of the face: an uneven outline with a step and swelling. Add a `fresh` or `deep` mark for the colour, and `mouth: { broken: 1 }` with a jaw. Never drawn on anyone under 18.

## Who owns what
- **Graphics chat:** `src/body.js`, `src/models.js`, `src/world.js`, `src/places.js`, `src/toronto/`, `src/render.js`, the viewers and `assets/`.
- **Main chat:** everything else, including `src/sim.js`, `src/game.js`, the marking, the tutorial and the live link.

## How helpers and bystanders move (`src/motion.js`)

Nothing is played back from a recording: each frame it is worked out from where the feet stand and what the hands are on. Feet plant and step, the hips carry the weight, the back bends only as far as the hands need, the arms reach with natural elbows, and the head and eyes go to what they are looking at. It is used for bystanders, partners and paramedics, never the patient.

- **Ask for an action** with `h.act = { kind, at, at2, side, mood, t }` every frame, or `null` for ordinary idle life (weight shifting, arms changing, glances). `at` and `at2` are places in the scene; `t` is seconds since it began. An unknown kind is treated as `null`. Optional extras: `beat` (0 to 1, how far a compression or a bag squeeze has gone), `face` and `chest` (where to look now and then).
- **Standing:** wave, beckon, phone, film, panic, worry, lean, argue, threaten, calmed, shoo, point, carry, radio, crossed, talk. **Kneeling:** holdHead, press, cpr, bag, seal, pulse, watchChest, cuff, clip, pupils, mask, airway, collar, binder, pads, dress, jaw, tilt, roll, comfort. A kneeling kind is done standing if `at` is higher than about 0.7 m.
- **Walking and running need no action.** They come from how `h.pos` moves, so a planted foot does not slide. `walk` and `run` are accepted and mean the same as `null`. Phone, film, radio, panic, argue and carry go on with the arms while walking.
- **The old fixed poses still work.** If `h.act` is null and `h.over` or `h.grip` is set, they play as before.
- Changes take about 0.4 s, getting down or up just under a second, and no arm turns faster than a real one. With reduced motion the swaying, pacing and waving are made much smaller.
- It costs about 0.1 ms for each person each frame. `test/motion.test.js` checks jumps, reach, locked elbows, the wave's shoulder and elbow, and sliding feet.

## Faces

The modelled face scowls. `shape()` lets the brows and lids go for everyone, so a resting face is calm; the mouth is left alone, because changing it made it crooked and that would look like a droop. `test/patientlife.test.js` checks that both sides are level. On top of that:

- `h.pain`, 0 to 1, draws the brows down, narrows the eyes and stretches the mouth.
- `h.mood = [inner brows up, mouth corners up, whole brow up, lips drawn back]`, or `null` for calm. Bystanders and helpers get theirs from what they are doing (`FACES` in `src/motion.js`). Leave it alone on patients: fear or a smile would say something about them.
- Fair hair is paler and softer, and bright eyes are less vivid. No skin colour was changed.

## How an awake patient moves (`src/patientlife.js`)

`patient.mind = { awake, look, still, pain, sore, hand, restless, keep }`, or `null`. **It must only repeat signs that are already true of them.** With `null`, or with their eyes shut, they don't move at all.

- `awake` 0 to 1: how much they follow things. `look`: a place in the scene, usually the player. The eyes go first, then the head. They glance away now and then.
- `still: true` when the head is held, collared or strapped: only the eyes move.
- `pain` 0 to 1: comes in waves, on the face and as a tightening of the body. `restless` 0 to 1: how much they shift about (follows pain if left out). `keep: ['legL', 'legR']`: legs that must not move, such as a splinted or broken one.
- `sore`: a place on the chart, with `hand: 'L' | 'R'`, the arm they use to hold it. Use `null` for the hand when neither arm can (weak, injured, strapped) or when you need the place free to examine or treat.

## Small shadows, cloth, skin and hair

- **Small shadows** (`AO_F` in `src/render.js`): the shadow map is too coarse for a chin on a collar or a hand on a chest, so the contact shading pass also takes a short walk towards the light. `grade.contact` sets the strength (0.85); the third number of `ao` in a preset is how many steps. Low has none.
- **On the ground** everyone has soft dark patches under them (`patches()`), fainter where there are real shadows, and none for someone raised on a stretcher.
- **Cloth** (`DRAPE`, `WOVEN`, `SEWN` in `src/body.js`): long folds down the trunk, and tight ones at elbows and knees that deepen as the joint bends (`uBend`). Within 1.7 m you see the real threads, from scans at life size (`weave_a.jpg`, `weave_b.jpg`), hems with their stitching, and wear along the edge. `MADE` says what each garment is made of. `aHem` is how far a point is from the nearest edge. Low keeps one simple bump.
- **Skin** (`SKIN_RELIEF`): plates, furrows and pores at life size within 1.6 m, an oilier brow and nose, drier cheeks, wet lid edges. Lines from the photograph of the skin are used only on older people: on the young they turned freckles into pits, like a rash. Ears, and a little of the fingers and nose, let strong light through from behind (`thin()`), less when pale. The red eye make-up in the skin pictures is evened out, because it looked sore. Compare pale, blue, flushed and sweaty against healthy on light, medium and dark skin after any change here.
- **Eyes:** the iris lies behind the clear front and shifts as you move, with a dark edge. Low keeps it flat.
- **Stray hairs** (`strays()`) grow along the hairline and out of long styles, close up only, never on Low, and never near an eye.
- **Strips and brow hairs** (`strips()`, `browHairs()`): about 600 thin strips of seven hairs each follow a modelled long style and stray past its edge; 150 single hairs grow in each pair of brows, at places found by `tools/brow-roots.py` (run it again after changing a brow). Close up only, never on Low.
- **Folds in the shape** (`bulge()`): sleeves, trouser legs and waists really stand out in folds, always outwards, worked out once when someone is made. So bandages, splints and hands lie on top of them, and it costs nothing while playing. Finer folds are drawn on top (`SOFT_FOLDS`).
- **Small pieces stay whole:** buttons, flaps and tabs (`groups` in `draped()`) are moved as one piece, or folds tear them apart. No test catches this: look at all four coats up close after changing the folds.
- **Bent joints** (`CREASE`, and the same rings in `DRAPE`): cloth and bandages gather inside an elbow and behind a knee as it bends, and lie smooth over the point of it. Not on Low. A wrap over a splint is one smooth tube (`roundOff()`).
- **One shader for all cloth:** whatever differs between garments (how near it is drawn, collar cut away, creases) is a uniform (`uOver`, `uNeck`, `uCrease`), never a define. Eight mixed people need 18 programs on Low and 28 on High, down from 33 and 45; a define per garment brings that back and slows loading.
- **Where the lips are:** on the chart they part at y 1.478, and reach from about 1.465 to 1.489. Blueness and pallor use one mask for both (`lip`); it once sat too high, and the lower lip stayed pink. For test pictures call `setTier(0)` before moving the camera in, or the face is drawn with the mesh meant for far away.
- **Hands** (`under()`): tendons and faint veins on the back, stronger when lean or older, none on young children. Never put raised lines on the neck: there they mean swollen veins.
- **Lines that aren't wounds:** `tilt()` leaves out relief where a triangle is folded away from its smoothed direction; without that every hand had a line like a cut between two knuckles. `softFace()` smooths a crease beside the eye that the contact shading turned into a bar like a bruise. Look at hands and cheeks under cloud after any change to relief or shading.
- **Nobody is quite still:** heads drift, fingers of a resting hand stir, and bystanders nod or breathe deeper now and then. A patient does this only while awake (`patient.mind`), and stops while hands are on them or about to be (the glow), or when `mind.examined` is true.
- **Hair** breaks up into single strands close up (`LOCKS`), left out on Low. A modelled style ends strand by strand (`ENDS`), and the locks of loose wavy hair are rounded and fade only where strands end, not along their sides.
- **Short hair against a bright background:** seen edge on, the layers close up into tufts that are whole from root to tip, and the far side of the hair is drawn too, or snow and sky show through as white specks. Don't level the tufts off: short hair then looks like a bathing cap.
- **Sweat** has a dark rim round each bead (`src/pallor.js`), because under an even white sky there is nothing for it to mirror. Check it in snow.
- **Babies and toddlers:** `evenBrow()` evens the light on the forehead, where the big head made a hard line.

## The first aid post (`src/post.js`) and what's carried from it (`src/carried.js`)

Every MFR call starts at one. Places that call `parts.firstAid(b)` get the walk-in tent; anywhere else `world.js` puts up a small station near the place's `post`, with its back to a wall if it can (steel shelves indoors, a covered table outdoors). All 65 places find room.

- `world.start` faces it, `world.packs` is where to stand in front of the equipment, and `world.slots = { bag, oxygen, aed, board, ked, chair }` gives `{ x, y, z, yaw, tilt?, roll? }` for each, in the same coordinates as `packs`, `y` absolute, turned in the order YXZ. Put `stairChair(true)` (folded) in the `chair` slot and `kedFlat()` in the `ked` slot. The rack, shelf or stand is built; the item isn't.
- `slots` is missing only if nothing fits. Then `packs` is a spot on bare ground, as before.
- After dark outdoors the post has its own lamp.
- `h.carry = [ids]` or `null` shows somebody bringing things: the board under the left arm, the KED in its case on the back, the rest in the hands and then over the shoulder. Hands go back to work as soon as `h.act` is set.
- It is a plain white cross on green. No organisation's name or mark.

## Rain and light after dark (`src/weather.js`)

- **Rain** falls in drops of different size, speed and slant, with slow gusts, and splashes up from flat ground near you (not on Low). Everything that lies open to it is darker and shinier (`soak`), besides the puddles. Reduced motion still thins it out.
- **Pools of light** (`findLamps`, `pools`): after a place is built, small bright things 2.2 to 9 m up are taken for lamps, and the ground under each is brightened, with a soft halo round the lamp. Places need to do nothing, as long as the lamp is drawn bright (`b.glow`, or a `glow` part). Lamps that hang close together are weaker each. People aren't lit by this, so skin reads the same as before.
- Stove fires use the same flames as `blaze()`.

- **Leaves near your face** fade out within 2.4 m, unless they're down at your feet (`CLOSE` in `src/park.js`, in every `foliage()` material). For solid things that hang among leaves, such as fruit, wrap the material in `fadeClose()`.
- **On snow** the soft patches under people lie 5 cm higher (`setSnow` in `src/body.js`), because banks and drifts would bury them. Keep anything raised that people can stand or lie on below that, or give its height in the place's `ground`.

## Sky and light (`src/sky.js`, `src/light.js`)

- **Skies are photographs** (11, CC0, about 2.5 MB together, one loaded per call). `tools/fetch-skies.mjs` packs the picture and measures the sun's direction and the light of the sky from it into `src/skydata.js`, with the sun's disc taken out so it isn't counted twice. `KINDS` in `src/sky.js` says which sky each time and weather gets, how strong it is and how the picture is exposed.
- **Light from all around** is measured for each place at the end of `createWorld` (`W.measure()`, `measure()` in `src/light.js`): a grid over the place records how much sky each spot sees (shadow maps from 20 to 56 directions), so it's darker under awnings, in alleys and behind furniture, with no work for the place. Indoors the ceiling lights take the part of the sky. Leaves, and materials with `userData.sheer`, let half of it through. Call `W.measure()` again if something big is added later.
- **Bounce**: the ground is photographed from just above head height and its colour thrown back at what stands on it (Medium and up). **Lamps, signs and lit windows** light what's near them (`findGlows`): anything unlit and brighter than 1, or lit pictures, counts. Keep drawing lamps with `b.glow` or a `glow` part.
- **Reflections**: shiny things reflect the place itself, photographed from its middle, and on High and Ultra whatever is on the screen (`mirror()`), for anything with roughness under 0.42. Low reflects only the sky.
- It reaches every `MeshStandardMaterial` by itself through one change to Three.js's shaders. So use honest colours, metal 0 or 1, and never paint light or shade into a texture. `LIT.uLitOn`: 0 off, 1 full, 2 the simpler way for Low and Medium.
- **Exposure**: a film-like curve (`filmic` in `src/render.js`). It first takes away the thin veil of glare every surface has: with none of that, healthy dark skin turns grey and paleness is harder to see; with all of it, dark skin in the shade turns red and could pass for flushed. Measured on a cheek, red against green should stay near: healthy dark skin 1.7 to 1.9, pale 1.2 to 1.3, flushed above 2. After any change to light or exposure, compare healthy, pale, blue, flushed and sweaty on light, medium and dark skin by day, under cloud, at night and indoors.
- About three quarters of the colour is taken out of skylight and half out of bounce (`wash`), so shade on skin is never mistaken for cyanosis.
- **Real shop names**: shop signs may carry the names of shops that really are in that street, with looks of our own (`src/toronto/stores.js`); the user asked for it. No copied logos, and no brands anywhere else: products, vehicles, clothing.
- **People under the light** (`LIT_PERSON` in `src/light.js`, every skinned mesh): what falls on them from all around has nearly no colour, so a blue morning sky can't look like cyanosis; they never mirror the screen, and glare off the street is capped. Check a clear morning too when comparing signs: it's the hardest light.
- **Loading** is mostly shaders being built. Count them with `tools/programs.mjs`. Low and Medium leave the full light out of their shaders altogether (`whole()`), and a place is measured with the same number of lamps it's drawn with. Don't write numbers into shader text or cache keys: pass uniforms. Queen West in rain is the yardstick: about 61 on Low, 82 on Medium.
