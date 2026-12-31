# Toronto asset credits

## Nathan Phillips Square (summer and winter)

The scans are CC0 (public domain): no attribution is required, but here is where each came from. `tools/fetch-toronto-downtown.py` downloads, shrinks and recolours them, and lays out the paving joints.

| Files | Asset | Author | Source |
|---|---|---|---|
| `brick_*` | Red Brick | Rob Tuytel | https://polyhaven.com/a/red_brick |
| `stone_*` | Sandstone Blocks 05 | Rob Tuytel | https://polyhaven.com/a/sandstone_blocks_05 |
| `formed_*` | Concrete Layers 02 | Rob Tuytel | https://polyhaven.com/a/concrete_layers_02 |
| `slabs_*`, `walk_*` | Granular Concrete | Dario Barresi, Michael Jenkins | https://polyhaven.com/a/granular_concrete |
| `road_*` | Asphalt 04 | Jenelle van Heerden, Sergej Majboroda | https://polyhaven.com/a/asphalt_04 |

Licence: https://polyhaven.com/license

The outlines of City Hall's towers and of the buildings around the square follow the City of Toronto's 3D Massing data (2025), simplified and rescaled. Contains information licensed under the Open Government Licence – Toronto: https://open.toronto.ca/open-data-license/

Everything else (arches, letters, walkways, food trucks, windows, signs, ice) is modelled and drawn in `src/toronto/`. The names on trucks and stalls are made up. No photographs of the place were used.

## Harbourfront and the construction site


The photographs behind these textures are CC0 (public domain, https://polyhaven.com/license): no attribution is required, but here is where each came from. They are shrunk and recoloured by `tools/fetch-harbour.py`.

| Files | Asset | Author | Source |
|---|---|---|---|
| `deck_*` | Weathered Brown Planks | Dimitrios Savva, Rico Cilliers | https://polyhaven.com/a/weathered_brown_planks |
| `dirt_*` | Rock Ground 02 | Rob Tuytel | https://polyhaven.com/a/rock_ground_02 |
| `mud_*` | Brown Mud Dry | Rob Tuytel | https://polyhaven.com/a/brown_mud_dry |
| `form_*` | Concrete Wall 008 | Dario Barresi, Charlotte Baglioni | https://polyhaven.com/a/concrete_wall_008 |
| `ply_color` | Plywood | Rob Tuytel | https://polyhaven.com/a/plywood |
| `corr_*` | Container Side | Dimitrios Savva | https://polyhaven.com/a/container_side |

Drawn for this game by the same script: `granite_*` (the promenade's stone setts).

Everything else at Harbourfront and the building site (buildings, landmarks, ship, ferry, vehicles, scaffold, crane, furniture, signs, building windows) is modelled or drawn in `src/toronto/`. No photographs of the real places, map data or building models were used. Business, developer and ship names are made up.

## The subway station

| Files | Asset | Author | Source | Licence |
|---|---|---|---|---|
| `terrazzo_*` | Terrazzo 012 (made greyer and quieter by `tools/halls-textures.py`) | ambientCG | https://ambientcg.com/a/Terrazzo012 | CC0 1.0, https://docs.ambientcg.com/license/ |

The subway station also uses `concrete_*` and `gravel_*` from `assets/places/` (see the credits there). Its tiles, signs, posters, map, lettering and train are drawn or modelled in `src/toronto/subway.js` and `src/toronto/parts-halls.js`. Photographs of real stations were looked at for proportions and materials; none are in the game. The station's name, its lines, shops and posters are made up.

## The Great Hall

| Files | Asset | Author | Source | Licence |
|---|---|---|---|---|
| `ashlar_*`, `limestone_*` | Terrazzo 019 L (recoloured, and laid out as blocks by `tools/halls-textures.py`) | ambientCG | https://ambientcg.com/a/Terrazzo019L | CC0 1.0, https://docs.ambientcg.com/license/ |
| `marble_*` | Marble 020 (recoloured, and laid out as a herringbone by the same script) | ambientCG | https://ambientcg.com/a/Marble020 | CC0 1.0, https://docs.ambientcg.com/license/ |

The hall itself, its signs, flags, clock and furniture are modelled or drawn in `src/toronto/greathall.js`. The shops, trains and events are made up. No photographs of the real station are in the game.
