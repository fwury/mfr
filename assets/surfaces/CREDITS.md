# Surfaces
All scans are by [Poly Haven](https://polyhaven.com), licence CC0. Prepared by `tools/surfaces.py`: large stains evened out, colours moved towards the real material, joints added to the sidewalk.

| Surface | Scan |
|---|---|
| asphalt | asphalt_02 |
| sidewalk, path | gravel_concrete |
| brick | red_brick |
| paintedbrick | painted_worn_brick |
| concrete | concrete_wall_008 |
| grunge, scuffs | dirty_concrete |
| deck | weathered_planks |
| blocks, limestone | sandstone_blocks_08 |
| floor | marble: Marble 020 by [ambientCG](https://ambientcg.com/a/Marble020), licence CC0, laid out as a herringbone |
| lawn | leafy_grass |
| cherry | sakura_bark |
| willow | bark_willow_02 |
| leaves | forest_leaves_02 |
| snow | snow_02 |
| sand | playground_sand |
| timber | wood_planks_grey |
| boards | wood_floor |
| plaster | painted_plaster_wall |
| veneer | oak_veneer_01 |
| canvas | rough_linen |
| gravel | gravel_floor_02 |

# Rooms seen through windows (`rooms.bin`)
Cut from panoramas by [Poly Haven](https://polyhaven.com), licence CC0, by `tools/surfaces.py rooms`: comfy_cafe, cowboy_town_saloon, warm_restaurant_night, decor_shop, witsand_woolshop, lythwood_lounge, anniversary_lounge, hotel_room, reading_room, artist_workshop, workshop, entrance_hall, wooden_lounge. Bright daytime windows in them are turned to night, and a name on a cushion is blurred.

# Plants (`plants.bin`)
Leaves are scans by [ambientCG](https://ambientcg.com), licence CC0: LeafSet001, 002, 010, 014, 016, 019, 021, 027, 028 and 030, cut out by `tools/leaves.py` and arranged on twigs by `tools/plants.mjs`. Cherry blossom, forsythia, daffodils, tulips, reeds and grass are modelled in that file for this game. The trees themselves are grown by `src/plants.js`.

# Things (`props.bin` and `wildprops.bin`)
Models by [Poly Haven](https://polyhaven.com), licence CC0, simplified by `tools/props.mjs`: wooden_picnic_table, outdoor_table_chair_set_01, round_wooden_table_01, dining_chair_02, planter_box_02, potted_plant_02, exterior_aircon_unit, wicker_basket_01, standing_chalkboard_01, rock_moss_set_01, tree_stump_01, croissant, plastic_monobloc_chair_01, wooden_crate_01, cardboard_box_01, wooden_ladder.
