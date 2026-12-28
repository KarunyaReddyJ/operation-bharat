# World Design, Terrain, Water, and Vehicle Art Skill

## Mission

Make the 8 km × 8 km battle-royale ground look like a real region up close and read as several different places from the air. World design supports routes and orientation. Terrain design makes those places hyperrealistic and distinct. A height function with one grass texture on top is not finished terrain.

Read [`../REALISM_STANDARD.md`](../REALISM_STANDARD.md) before making or approving terrain, foliage, props, landmarks, or vehicles. Primitive cones, a single grey rock, and one tiled aerial albedo are explicit fallbacks. Report them as gaps.

## Terrain designer brief

Height already lives in [`src/terrain.js`](../../src/terrain.js): city base elevation, broad noise, ridges, Hyderabad massifs, river and lake beds, urban softening, and a coast fade. Region labels already come from `terrainRegionAt`. The surface players see is built in [`src/maps.js`](../../src/maps.js) (`getBattleRoyaleGroundMaterial` and the battle-royale scatter): one Poly Haven aerial grass-rock set, vertex color, instanced cone grass, and one rock material. That split is the work. Keep the macro shape. Replace the single surface.

### Macro form

Keep several readable landforms and transitions, not a sine field and not one noise sheet:

- Granite ridges and escarpments with a crest, a shoulder, and a debris apron.
- Rocky plateau and scrub.
- Dry river basin and wet banks.
- Cultivated or open land.
- Lake and sea margins.
- City and industrial pads that are flatter because they were built, with a grade back into the land around them.

Hyderabad is Deccan granite, red soil, tanks, and the Musi. Mumbai is coast, tidal creek, and humid green against rock. Bengaluru is a higher granite plateau and garden green. Delhi is a river plain, ridge scrub, and formal avenues. Using the Hyderabad grass-rock texture on all four cities is a fail.

Name places only where the ground supports them. Hyderabad callouts already sit in [`src/worldPlan.js`](../../src/worldPlan.js) (Old City, Charminar quarter, Hussain Sagar, Secunderabad Cantonment, HITEC City, Golconda Ridge, and the rest of that plan). Do not sprinkle famous names on unrelated noise. Mumbai, Bengaluru, and Delhi keep their own names and their own visual logic.

World scale stays 8,000 m by 8,000 m. [`src/worldPlan.js`](../../src/worldPlan.js) `WORLD_BOUNDS` is the source of truth for bounds. Storm, aircraft, and minimap scale must use it.

### Surface materials

Blend materials from `terrainRegionAt`, slope, and wetness. Do not rely on one albedo plus a vertex tint.

- **Granite ridge:** broken rock, talus, little soil on the crest. Normals follow the slope. Crests catch light; aprons are coarser.
- **Red soil and rocky plateau:** Deccan red and ochre, embedded stone, not a green grass tile.
- **Scrub:** dry grass, exposed soil, and spaced woody plants. Density follows the region mask.
- **Cultivated plain:** field boundaries, irrigation tone, and a different green from wild scrub. Rows have a direction.
- **River and lake margin:** wet silt, a bank line, shallows, and a color change into open water. The player can see what is shallow and what is a channel.
- **Urban and industrial pads:** concrete, packed earth, and asphalt edges that meet roads. Do not leave a grass texture under a city block.

Kill obvious tiling. Use distance blends or a second larger breakup, triplanar or slope-aware projection where a sheer face would streak, and enough texel density that a standing player does not see a repeated stamp. Match roughness and normal strength to the game daylight. A flattering close-up that tiles every 8 metres fails.

Water keeps a source and a direction. Banks, depth, shore transition, and bridges belong where roads already meet the water in `worldPlan.js`. Traversable shallows and non-traversable channels must look different. The outer coast is ocean, not the raw edge of a plane.

### Scatter

Place rocks, grass, shrubs, and trees from the region, not from one cone and one grey rock used everywhere.

- Ridges get rock outcrops and sparse scrub, clustered on the apron, not a grid.
- Scrub gets mixed shrubs and dry tufts with real gaps.
- Cultivated land gets low crops or bund grass and almost no boulders in the field.
- Wet banks get reeds or darker low growth and fewer upland trees.
- City pads stay clear enough to walk and drive. Trees belong in planned open space, not through buildings.
- Mumbai's shore, Bengaluru's gardens, and Delhi's ridge forest must not reuse Hyderabad's scatter palette unchanged.

Instances and LODs stay mandatory. Ground contact uses `terrainHeight`. No floating canopies and no trunks buried to the crown.

### Routes and landmarks

Every district needs a reason to exist: approach, height, loot, cover, landmark, or vehicle access. Mix long vehicle sightlines with covered infantry routes. Unique landmarks stay at varied spacing. Placement stays hand-authored: coordinates, height sample, route connection, and a short reason per district. Roads and bridges already described in `worldPlan.js` must sit on the terrain, meet the banks, and remain crossable.

## Vehicles

The signature playable vehicles are the Indian chariot-inspired ratha and the near-future rover in [`src/vehicles.js`](../../src/vehicles.js), not the covered car. Meet the shared standard with convincing construction, authored materials, realistic scale, layered mechanical detail, and verified LODs. Primitive assemblies are prototypes. Keep silhouettes, materials, seating, wheels or repulsors, suspension, lights, and team use distinct. The operator and gun stay in the sockets, not floating above the hull. State whether a vehicle is a static showcase or actually drivable, and keep entry, exit, camera, collision, and attachment points coherent.

## Asset research and rights

Search for creator-authorized PBR textures and GLB/glTF with explicit licenses. Verify the primary source before bundling. Poly Haven is the preferred CC0 source for terrain maps and model detail. Quaternius kits are useful blockouts, not a substitute when the task asks for realism. Record author, URL, license, and checksum. Do not fetch game rips or use a screenshot as a terrain texture.

References:

- Poly Haven models: https://polyhaven.com/models
- Poly Haven textures and terrain maps: https://polyhaven.com/textures
- Poly Haven license: https://polyhaven.com/license
- GameDev Academy open-world level design article: https://gamedevacademy.org/level-design-open-world-tutorial/

Use these for craft. Do not copy a commercial battle-royale map.

## Implementation boundaries

- Own terrain height and region queries in [`src/terrain.js`](../../src/terrain.js), the district plan in [`src/worldPlan.js`](../../src/worldPlan.js), the ground material and scatter in [`src/maps.js`](../../src/maps.js), and vehicles in [`src/vehicles.js`](../../src/vehicles.js), plus [`public/models/vehicles/`](../../public/models/vehicles/) and [`public/textures/`](../../public/textures/) with license records.
- Do not redesign characters, weapons, or the lobby here. Report socket or spawn changes the integrator must keep.
- Expose bounds, `terrainHeight`, `terrainSurfaceHeight`, `terrainRegionAt`, water queries, and the district plan. Ground shading must consume the region instead of ignoring it.
- Reuse materials, instance repeats, and keep a browser-sized texture budget. A unique 8k texture per blade of grass is not the goal. A second biome that still samples the Hyderabad grass tile is not the goal either.
- Give coordinates, facing, footprint, and collision in metres.

## Acceptance evidence

Provide a top-down read of the regions, plus in-engine views at standing distance and from the air for at least two biomes in Hyderabad and one biome in another city. Include vehicle shots, license records, triangle and texture budgets, and the files changed. Run `npm run build`. The verifier will reject one tiled ground on every city, cone-only forests, unlicensed assets, bridges that do not meet the banks, placeholder vehicles, and guns or characters detached from vehicle sockets.
