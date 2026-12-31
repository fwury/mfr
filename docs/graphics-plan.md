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

Since then, bystanders and shadows have been made lighter. The same measurement on High and Low, before and after:

| Place | High | Low |
|---|---|---|
| Hall | 594 ms, 332,000 triangles → 478 ms, 198,000 | 315 ms, 196,000 → 203 ms, 107,000 |
| Street | 486 ms, 405,000 → 412 ms, 257,000 | 286 ms, 299,000 → 224 ms, 222,000 |
| Practice ground | 616 ms, 522,000 → 500 ms, 297,000 | 348 ms, 355,000 → 295 ms, 244,000 |

People differ from run to run, so small differences mean little. The street and practice figures were taken just before Low also dropped its finest skin and cloth detail.

## Ranked
1. **Lighter bystanders.** Done. They are drawn more simply beyond about 2.5 m and again beyond 8 m, and everyone casts a shadow from a light body. After changing any mesh in `assets/people/`, run `node tools/light-bodies.mjs`.
2. **Contact shadows.** On cloudy days and indoors, people and objects look as if they float. Add soft dark patches under feet, bodies, cars and furniture, then ambient occlusion on High only.
3. **Paleness, sweat and bleeding.** Bleeding is built (`src/blood.js`). Paleness and sweat are in the skin shader (`src/pallor.js`).
4. **Healthy skin.** Done: medium-brown skin no longer comes out orange.
5. **Clothes that fit the weather.** Built in `src/people.js` (`setScene`): coats, rain jackets, boots, hats, gloves, scarves and work clothes. They appear once `src/game.js` calls `setScene`.
6. **Light and weather.** Rain, splashes, puddles, snow, brighter cloudy days and more readable nights are done (`src/weather.js`, `src/world.js`). Still to do: pools of lamplight at night, keeping rain and snow out from under roofs, and checking that paleness reads at night.
7. **Places that look lived in.** Shop windows are flat black, cars are boxes, walls are bare and distant trees are paper cut-outs. Add window interiors, better cars, street furniture, signs and layered backgrounds. Do this for the Toronto places first.
8. **Ground.** Grass and floors visibly repeat, and the trail's hillside shows stripes. Mix two scales of texture, and add edges, leaves, dirt and cracks.
9. **Hair and cloth.** Hair is done: 13 new styles, depth, soft hairlines. Cloth folds are still painted on.
10. **Bystanders who react.** They stand still with their arms at their sides. Add shifting weight, looking, pointing and phones.
11. **Equipment models,** seen close up in your hands.
12. **Children,** for the later multi-casualty mode, always fully clothed. Built, from 1 to 17. The game must read refused exposing and cutting before it uses them.

## Known faults
- Black patches in the park lawn are gone since the new picture code in `src/render.js`. The cause was never found, so look out for them.
- Loose things left at the scene keep about 7 meshes in memory after each call, because `stage()` in `src/game.js` takes them away without disposing of them. Textures do not leak: they level off at about 135, as people's clothes and hair stay loaded.

## Who is doing what
| Chat and branch | Files |
|---|---|
| Graphics, `claude/graphics` | `src/render.js`, `src/world.js`, `src/park.js`, `src/blood.js`, `src/pallor.js`, `src/car.js`, `src/fire.js`, `src/weather.js`, and in `src/body.js` only `material()`, `FRAG`, `Human.update` and lighter bystanders |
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
