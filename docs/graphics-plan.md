# Graphics plan

What would most improve how the game looks, most important first. Based on screenshots of all 11 places, before the Toronto places, people and lighting work was merged. Update it as things land.

## Where a frame's time goes
Measured with `tools/shots.mjs` at 640 × 400 in software rendering, in one view of each place. The shares are a guide only: a real graphics card will differ, so check on a laptop.

| Hidden or turned off | Hall (468 ms) | Street (519 ms) |
|---|---|---|
| Two bystanders | 230 ms less | 121 ms less |
| Everyone, patient included | 350 ms less | 247 ms less |
| Sun shadows | 220 ms less | 183 ms less |
| The whole place | 220 ms less | 192 ms less |

- **People cost the most.** Each has 54,000 to 59,000 triangles in 12 to 15 parts, drawn again for the shadow. The ravine trail is the heaviest place, with 1,000,000 triangles in view.
- Bystanders use the patient's full skin shader, although nobody examines them.

## Ranked
1. **Lighter bystanders.** A simpler body and a plain skin shader beyond about 2 m, and a simple stand-in for shadows. This pays for everything below.
2. **Contact shadows.** On cloudy days and indoors, people and objects look as if they float. Add soft dark patches under feet, bodies, cars and furniture, then ambient occlusion on High only.
3. **Paleness, sweat and bleeding.** Bleeding is built (`src/blood.js`). Paleness and sweat are in the skin shader (`src/pallor.js`).
4. **Healthy skin.** Done: medium-brown skin no longer comes out orange.
5. **Clothes that fit the weather.** Bystanders stand on winter ice in a tank top or a skirt. Add coats, hats, boots and rain jackets, chosen by season and weather.
6. **Light and weather.** Cloudy scenes are flat and dark, and rain is a few long lines. Add brighter cloudy light, wet reflective ground, splashes, and pools of lamplight at night.
7. **Places that look lived in.** Shop windows are flat black, cars are boxes, walls are bare and distant trees are paper cut-outs. Add window interiors, better cars, street furniture, signs and layered backgrounds. Do this for the Toronto places first.
8. **Ground.** Grass and floors visibly repeat, and the trail's hillside shows stripes. Mix two scales of texture, and add edges, leaves, dirt and cracks.
9. **Hair and cloth.** Hair edges are hard and folds are painted on.
10. **Bystanders who react.** They stand still with their arms at their sides. Add shifting weight, looking, pointing and phones.
11. **Equipment models,** seen close up in your hands.
12. **Children,** for the later multi-casualty mode, always fully clothed.

## Known faults
- **Black patches in the park lawn** on the practice ground, seen from outside the paved circle, for example from (7, 1.7, 8.5) looking at the patient. Hiding the grass tufts in `src/park.js` removes them. Turning off their blending, coverage, tone mapping, shadows or tints does not. Seen in software rendering only so far.

## Who is doing what
| Chat and branch | Files |
|---|---|
| Graphics, `claude/graphics` | `src/render.js`, `src/world.js`, `src/park.js`, `src/blood.js`, `src/pallor.js`, `src/car.js`, `src/fire.js`, and in `src/body.js` only `material()`, `FRAG`, `Human.update` and lighter bystanders |
| People, `claude/graphics-people` | `src/people.js`, `assets/people/`, `tools/build_people.py`, and in `src/body.js` everything else: shape, clothing, hair, children |
| Toronto places, `claude/graphics-places` | `src/toronto/`, `src/kit.js`, `src/places.js`, `assets/places/` |

## Settings that should really reduce lag
| Setting | Low | Medium | High |
|---|---|---|---|
| Sharpness | 0.8 | 1 | up to 2 |
| Shadows | contact patches only | sun, patient and close objects | sun, everything |
| Bystanders | light body | light body beyond 2 m | full body close by |
| Crowd and scenery | half | most | all |
| Blood | fewer drops, smaller ground picture | full | full |

The patient always keeps full detail, because every finding has to stay visible. Automatic step-down should lower shadows and bystanders before sharpness, since blurring hides small findings.
