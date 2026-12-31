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
- Adults keep underwear on, and children always stay fully clothed.
- It runs in a browser on a laptop, from its own files only. Every effect needs a setting it can be turned down with, and automatic step-down stays on.
- Reduced motion is respected. On-screen text is never under 13px.
- There is no music and no steady background noise.
- Outside art must be CC0 or CC BY, recorded with its source.

## What the simulation provides
| Value | Meaning |
|---|---|
| `P.wound.vessel` | `artery` (spurts bright red with each heartbeat), `vein` (dark, steady flow) or `capillary` (oozes) |
| `P.wound.flow` | Blood leaving now, in ml a minute, after pressure, dressings and tourniquets |
| `P.wound.held` | How much is being held back, 0 to 1 |
| `P.wound.pooled`, `spread` | Blood lost to the ground, and how far the stain has spread |
| `P.beat` | Goes up by 1 with every heartbeat, and stops in cardiac arrest |
| `P.shockLevel` | 0 to 1. `signs(P)` turns it into `pale`, `wet`, `cyan`, `flush`, `cool` |

## Who owns what
- **Graphics chat:** `src/body.js`, `src/models.js`, `src/world.js`, `src/places.js`, `src/toronto/`, `src/render.js`, the viewers and `assets/`.
- **Main chat:** everything else, including `src/sim.js`, `src/game.js`, the marking, the tutorial and the live link.
