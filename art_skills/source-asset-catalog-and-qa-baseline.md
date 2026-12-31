# Operation Bharat — Source Asset Catalog & QA Baseline (Issue #14 supplement)

**Purpose:** Expand `world-entity-interaction-spec.md` with a concrete repository asset/file inventory and test baseline. This is an index, not a license or quality approval. Runtime-loaded Cloudinary copies and local fallback files must be tracked separately from files committed in `public/`.

## 1. Map keys and authored city plans

`src/worldPlan.js` exports `CITY_PLANS`; current plan keys observed in source:
- `hyderabad` — Deccan basin (default); 12 named districts in current plan, Musi connective spine, 5 authored route lines, 3 bridge definitions, and 10 placed vehicle definitions.
- `mumbai` — coastal basin; South Mumbai, Dharavi, Bandra, Powai, Thane Creek, Sanjay Gandhi Ridge, Navi Mumbai Yard, Juhu Shore; coastal/creek/lake geography and 2 route lines.
- `bengaluru` — granite plateau; map districts/roads and hydrology/terrain definitions exist in city plan/source.
- `delhi` — ridge/river basin; city plan and Yamuna/wetland terrain definitions exist.

**Important distinction:** a city plan key, district, landmark string, palette, or hydrology record does not prove a finished bespoke city map, landmark model, or full gameplay implementation. Runtime map selection, geometry generation, asset paths, and actual rendered evidence must be linked per map before marking “complete”.

## 2. Terrain source catalog

### Shared procedural terrain
- World bounds: `src/worldPlan.js`, `WORLD_BOUNDS`, 8,000 × 8,000 world units (coordinate comments define metres).
- Elevation and terrain region sampling: `src/terrain.js`, `terrainHeight`, `terrainRegionAt`, `terrainSurfaceHeight`.
- Procedural noise: deterministic hash/value noise and FBM helpers in `src/terrain.js`.
- River channel/floodplain: `RIVER`, `MUSI_POINTS`, `CITY_HYDROLOGY`.
- Lake outlines/levels: `LAKES`, per-city `CITY_HYDROLOGY`.
- Ridge/landform paths: `RIDGES`, `CITY_RIDGES`.
- Region tags currently include granite-ridge, rocky-plateau, scrub-thicket, cultivated-plain, river-basin, lake-margin, urban, old-city and industrial (actual region selection may vary by city).
- City-specific palettes in `src/maps.js` currently color shared surface material by vertex colors; distinct ground material archetypes need implementation and visual proof.
- Battle Royale ground uses Cloudinary Poly Haven Dry Ground 01 diffuse, normal and roughness maps; URL/version and tiling set in `getBattleRoyaleGroundMaterial`.

### Current committed texture families (tree inventory)
- `public/textures/polyhaven-aerial-grass-rock/`: diffuse, normal and roughness map trio.
- `public/textures/polyhaven-rocky-terrain/`: diffuse, normal and roughness map trio.
- `public/textures/terrain/dry-ground-01/`: asset metadata; runtime material points to Cloudinary.
- Additional procedural textures generated in `src/assets.js` via `createPBRMaterial`; list material kinds from callsites and classify as authored map / procedural fallback.
- `public/maps/osm-major-roads.json`: bundled major-road data; `src/maps.js` gracefully falls back to authored gameplay routes if unavailable.

## 3. Committed model asset families

Paths found in repository tree (source references and license metadata should be linked in the final asset register):

### Buildings
- `public/models/buildings/mint-cc0/indian-apartment-building.glb`
- `indian-haveli-mansion.glb`
- `indian-house.glb`
- `indian-kirana-grocery-shop.glb`
- `indian-market-shop-row.glb`
- `indian-railway-station.glb`
- `indian-village-house.glb`
- Building procedural/catalog families and dimensions: `src/buildings.js` → `BUILDING_CATALOG`; includes hand-authored catalog and per-building colliders, doors, loot anchors. Map family-to-GLB vs procedural geometry before claiming a given catalog entry uses a specific GLB.

### Characters and animation
- Quaternius: `public/models/characters/quaternius/Adventurer.glb`, `Casual.glb`, `Casual2.glb`, `Farmer.glb`, `Punk.glb`, `Swat.glb`, `Worker.glb`; licensing at `LICENSES.md`.
- Rocketbox runtime models: `Military_Female_01.low.glb`, `Military_Male_01.low.glb`; credits/license and `index.json` in same folder.
- Rocketbox/Quaternius UAL standard animation library: `public/models/characters/rocketbox/ual/Animation Library[Standard]/AnimationLibrary_Godot_Standard.glb`; licensing files adjacent.
- Runtime rig selection, clip mapping, fallback and diagnostics: `src/actors.js`; do not assume every GLB/clip combination has been visually validated.

### Weapons
- `public/models/rifles/assault-rifle.glb`
- `pump-shotgun.glb`
- `service-pistol.glb`
- `shoulder-rocket-launcher.glb`
- `suppressed-smg.glb`
- Poly Haven bolt-action rifle GLTF + binary + textures under `public/models/rifles/polyhaven/`
- Runtime weapon IDs/stats/model paths: `src/weapons.js`; licensing at `public/models/rifles/LICENSES.md`.
- Runtime fallback geometry is a blockout; diagnostics must distinguish it from authored final model.

### Vehicles and aircraft
- `public/models/vehicles/military-utility-4x4.glb`
- `planetary-rover-lod0.glb`, `lod1.glb`, `lod2.glb`
- `cargo-transport-plane.glb`
- Runtime vehicle types, dimensions, speed, drive model: `src/vehicles.js`; licensing at `public/models/vehicles/LICENSES.md`.
- Fallback aircraft and map vehicle placement are in `src/maps.js` and `src/worldPlan.js`; verify exact active model and fallback for each scenario.

### Props and environmental assets
- Poly Haven covered-car glTF, binary and texture maps: `public/models/props/polyhaven-covered-car/`.
- `public/models/maps/ASSET.md`, `public/models/ASSET_REGISTER.md`, model README and family READMEs contain sourcing/status notes; reconcile them against runtime loader paths.
- Terrain/grass/foliage may be generated procedurally in `src/maps.js`; procedural crossed-blade grass and canopy LOD currently have structural smoke tests, not a final realism acceptance.

## 4. Runtime asset loading / fallback contract

`src/assets.js`:
- GLTFLoader + Draco, KTX2/Basis and Meshopt decoder support.
- Asset manager has model cache and in-flight promise map (per running session); this is not yet proof of persistent browser cache across sessions.
- For catalog GLBs, Cloudinary raw URL is tried before local Vite fallback.
- Failed GLB load may return null; calling entity code often creates a procedural fallback. Each active asset should expose status/source/hash/license/visual QA level.
- Optional HDRI tries a local public asset then falls back.
- Runtime asset test should assert request outcomes and active fallback state, not only HTTP success.

## 5. Existing E2E test inventory

Current test files:
- `tests/e2e/action-circumstances.spec.js`: locomotion/jump/land, river/hydrology and ground maps, weapon fire/reload/switch, vehicle enter/accelerate/exit, door open/close, High quality grass/foliage LOD smoke, backward/strafe/diagonal controls, interaction range, mobile touch movement/sprint/jump/fire, crouch/prone/sit/ADS recovery, jetpack lift/fuel, weapon pickup/ammo.
- `tests/e2e/assets-runtime.spec.js`: character/animation/weapons load and diagnostics, plus rendered high-quality gameplay screenshots/camera change and browser error/request checks.
- `tests/e2e/gameplay.spec.js`: all menu modes relaunch, player rig/weapon mount diagnostics, animation pose change, spawn-vs-solid, building door/loot placement and reachability across city plans.
- `art_skills/gameplay-qa-matrix.md`: intended expansion list and evidence policy.
- `.github/workflows/game-regression.yml`: CI trigger/report artifact configuration; check actual job results per commit.

## 6. Known coverage gaps / requirement gaps

- Existing grass/foliage test verifies generated instance batches and no runtime errors, not that the grassland material looks distinct from cracked dry ground in a screenshot.
- Existing locomotion tests assert animation state/leg-pose change in simulation snapshots; they do not prove the legs/feet are visibly rendered, full-body proportion is acceptable, or gait looks non-creepy from the player camera.
- Existing vehicle test proves entering, moving and exiting; it does not assert left/right input produces the expected signed heading change or verify keyboard/mobile steering agreement. This is why reversed steering can escape.
- Existing rendered graphics smoke checks scene canvas, captures and camera response; it is not a complete visual-regression suite with semantic requirements for terrain, character silhouette, vehicle orientation, buildings or biome composition.
- Asset loading tests prove assets resolve and diagnostics exist, not that model silhouette, scale, materials, rig, hand/foot placement, grounding or animations meet the visual contracts.
- Interaction coverage remains partial: doors/loot/vehicle basics are tested, but slopes, stairs, water exit, cover, vehicle collision/entry side, weapon socket/aim/fire, character ↔ foliage/rock, and many state interruptions need dedicated tests.
- CI should distinguish simulated functional tests from actual rendered visual tests. The no-render mode cannot pass visual acceptance.

## 7. Baseline execution record

Run on a fresh clone of current `main` (repository snapshot at baseline date) with `npm ci`, `npm run build`, Playwright test discovery and Chromium under Xvfb. Record commit SHA, browser/runtime details, and full suite result in a follow-up update. A build or test discovery success is not the E2E baseline pass.

| Check | Result |
|---|---|
| `npm ci` | completed; audit reported 0 vulnerabilities |
| `npm run build` | passed; Vite emitted large-chunk advisory for main and Rapier bundles |
| Playwright test discovery | passed; 16 test cases found across 3 files |
| Full Playwright suite | execution launched under Xvfb; results must be captured from completion log before status is finalized |
| Visual semantic assertions for grass, visible full legs, natural locomotion, correct steering sign | currently not represented as robust rendered acceptance tests; add before visual/gameplay fix is considered complete |

## 8. Next test additions (derive directly from contracts)

1. `TERRAIN-SEMANTIC-01`: fixed camera at grassland and dry ground, assert expected material IDs/biome tags and attach screenshots; add human visual review gate or calibrated image test for grass-vs-cracked surface.
2. `CHAR-VISUAL-01`: deterministic idle/walk/run captures, inspect model bounds/skeleton leg bones and visible pixel region; screenshot at third-person and near gameplay distance.
3. `CHAR-GAIT-01`: actual rendered locomotion frames; assert upright root orientation and alternating foot/leg pose; no crawl unless prone.
4. `VEH-STEER-01`: enter each vehicle type, apply right input for fixed ticks, assert signed yaw/heading change; reset and assert left; isolate from camera input and test keyboard/touch mapping.
5. `VEH-COLLISION-01`: drive into obstacle and verify no penetration; check wheel/body grounding and exit position.
6. `ENV-PLACEMENT-01`: sample representative terrain/building/tree/rock/vehicle placements; assert bottom bounds align to terrain and collider footprint.
7. `INTERACT-MATRIX-01`: table-driven pairwise interactions, including invalid/out-of-range/repeated/interrupted actions; assert state transitions and no stuck/duplicate states.
8. `MAP-ARCHETYPE-01`: per-city representative district capture and region composition test; plan metadata must not be mistaken for actual map fidelity.
