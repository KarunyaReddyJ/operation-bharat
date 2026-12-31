# Issue #14 — Entity Visual and Behavior Contracts (Step 3)

Status: target acceptance contracts. Current implementation facts reference source files and must be verified against runtime before marking an asset/behavior accepted. Every unknown design choice remains TBD.

## Contract format

Each family must track: purpose; source/catalog ID; current implementation and asset path; authored/procedural/fallback/placeholder/unverified status; silhouette and scale; material/color; camera readability; animation/state presentation; grounding; lighting/shadow; LOD; collision/interaction; map compatibility; negative criteria; test IDs; evidence; known defects.

## Entity families

### CHAR-01 — Player and bot operator
- **Purpose:** playable operator and AI opponent with readable team/role silhouette.
- **Sources:** `src/actors.js`, `src/main.js`; rig/model and animation paths must be extracted from actor loader/catalog.
- **Current:** skinned character/animation loading and retargeting; procedural fallback/bind-pose fallback; movement and stance states. Actual rig quality, loaded model, clips and fallback activation require runtime evidence.
- **Visual target:** complete human silhouette including head, torso, both arms, both legs and feet at chase-camera scale; believable head/torso/limb proportions; readable team distinction TBD; feet grounded and shadow contact coherent.
- **States:** idle, walk, sprint, strafe, backward, jump/fall/land, crouch, prone, sit/recovery, aim/fire/reload, swim/water, jetpack, board/drive/exit, hurt/death/respawn. Unsupported states marked TBD.
- **Behavior target:** input velocity and animation agree; walk remains upright; sprint cadence/speed differs; idle does not foot-slide; jump/landing align with vertical physics; stance transitions restore valid locomotion; weapon and hand sockets survive transitions.
- **Negative:** missing lower body/feet, bind pose during active movement, crawling while upright, walk-in-place, floating feet, clipping through ground, disconnected weapon, wrong camera framing.
- **Evidence/tests:** fixed normal-render close/medium gameplay screenshots plus leg/foot world positions, clip name/state trace, movement speed and ground-height delta.

### WPN-01 — Six weapon families and pickup meshes
- **Sources:** `src/weapons.js`, `src/actors.js`, `src/main.js`, `src/maps.js`; actual GLB path for each catalog row.
- **Current catalog:** AR, combat shotgun, bolt-action sniper, tactical SMG, shoulder rocket launcher, service pistol. Confirm names/path/status from source export.
- **Visual target:** distinctive silhouette/length/stock/barrel/sight and recognizable catalog identity; material response matches intended metal/polymer/wood; held scale and muzzle orientation plausible from chase and first-person camera; pickup form remains identifiable.
- **States:** world pickup, held, aim/ADS, fire/recoil, reload, switch, empty/locked, dropped/respawn; each has explicit mesh visibility, animation and HUD expectation.
- **Behavior target:** catalog drives fire cadence, damage, magazine/reload, spread/ADS, ammo consumption, projectile/hitscan, hit feedback and weapon ownership; reload cannot refill before timer/state transition.
- **Negative:** placeholder cube/blockout passed off as final; floating or backward weapon; wrong weapon index; ammo/HUD mismatch; firing in reload; pickup through wall/out of range.
- **Evidence/tests:** each weapon catalog path + loaded/fallback status; held and pickup captures; ammo/weapon state trace; firing/reload/switch and collision/occlusion assertions.

### VEH-01 — Utility 4×4 and six-wheel rover
- **Sources:** `src/vehicles.js`, `src/main.js`, `src/maps.js`.
- **Current:** two drivable catalog types with model path, footprint, max speed and drive type; some construction/fallback may be procedural; active asset and pivot details must be audited.
- **Visual target:** correct vehicle category silhouette, wheel count, front/rear orientation, scale and grounded wheel/body; material/paint and wheel contact; visible steering pivots on both front wheels (rear pivot behavior must follow model rig design).
- **States:** parked/unoccupied, enter, occupied, forward, reverse, steering left/right, braking/coasting, collision, exit, damaged/disabled TBD.
- **Behavior target:** controls relative to camera/player convention are documented; D/right and A/left turn correctly when moving forward; reverse steering behavior defined; acceleration/braking bounded; obstacle/vehicle collision prevents overlap; exit selects safe free ground and restores actor/camera/input.
- **Negative:** inverted steering, crab motion, yaw change without travel where unintended, wheel pivot opposite chassis turn, floating/sunken wheels, exit inside solid, occupancy duplicate or stale prompt.
- **Evidence/tests:** normal-render all 4 wheel/pivot views, model bounds vs footprint/collider, deterministic input trace, keyboard and touch equivalence, safe exit assertions.

### AIR-01 — Aircraft and drop system
- **Sources:** `src/maps.js`, `src/main.js`, `src/worldPlan.js`, aircraft model asset path.
- **Current:** battle royale aircraft/drop lifecycle exists; exact aircraft mesh, path, staging anchor, flight heading and drop trigger require runtime capture.
- **Visual target:** aircraft body/wing/tail aligned with forward travel; actor boarding/drop pose belongs inside/at authored attachment point; scale and shadow grounded in scene lighting.
- **Behavior target:** aircraft route velocity, nose heading and camera direction agree; player drop exits aircraft and enters fall/landing states; no spawn in solid, water or unsafe terrain.
- **Negative:** sideways/crab flight, actor clipping outside opaque fuselage, drop prompt inconsistent with state, invalid spawn or infinite falling.
- **Evidence/tests:** fixed-route screenshots, aircraft forward-vector vs velocity check, staging/drop trace, spawn safety sampling.

### BLD-01 — Building catalog
- **Sources:** `src/buildings.js`, `src/maps.js`, `src/collision.js`, `src/main.js`.
- **Current:** catalog families, dimensions/floors/roof/palette/use, GLB/procedural detail, colliders, doors and loot anchors; full family list and actual asset status must be generated.
- **Visual target:** district-appropriate architecture, distinct family silhouette/massing, coherent floors/roof/openings/materials, grounded placement and scale; repeated instances avoid obvious identical clone repetition at close range.
- **Behavior target:** collision footprint matches visible walls; door is usable only if declared; opening changes door visual/collider/interior state consistently; interior/stairs/roof access status documented per family; cover and LOS match geometry.
- **Negative:** decorative door advertised as functional; walk-through wall; collider blocking visible doorway; floating/sunk building; false interior access; roof/loot anchor unreachable.
- **Evidence/tests:** family thumbnail catalog, model path/quality status, collider vs bounds tolerance, door state and pathing, district camera review.

### ENV-01 — Terrain and water
- **Sources:** `src/terrain.js`, `src/maps.js`, `src/worldPlan.js`.
- **Current:** sampled height/noise/regions/ridges/lakes/Musi channel/floodplain, terrain mesh/material and water feature dressing; shared surface/color mask does not guarantee biome-specific texture.
- **Visual target:** region materials distinguish dry earth, cultivated field, grassland, rock/scrub, road, urban lot and wet bank; macro and micro texture scale plausible; terrain transitions continuous and water boundary readable.
- **Behavior target:** rendered ground and sampled height match; walkability/slope/collision/water depth and actor surface lift agree; vehicle terrain response and cover/sightline consistent.
- **Negative:** green tint-only grass, crack pattern dominating field, abrupt region seam, floating foliage/rock, invisible water wall, actor/vehicle hover or sink.
- **Evidence/tests:** fixed district screenshots at multiple distances; material/region diagnostics; ground sample and actor foot delta; slope/water traversal traces.

### VEG-01 — Grass, trees, shrubs, rocks and props
- **Sources:** `src/maps.js`, `src/terrain.js`, procedural placement and model/texture paths.
- **Current:** procedural foliage/instancing and terrain dressing; catalog, species, exact asset status and collision/cover need exhaustive inventory.
- **Visual target:** species/shape/height/density match archetype; nonuniform clusters and scale variation; contact shadows; near/mid/far LOD retains appropriate silhouette and ground contact.
- **Behavior target:** each item is tagged decorative, solid cover, concealment, climbable or interaction prop; collision and LOS reflect declared role; LOD switch does not create visible popping or gameplay collision changes.
- **Negative:** green mesh impostor for grass, repeated primitive spheres, float/sink, foliage unfairly hides opponent, visible cover without bullet/actor behavior, invisible blockers.
- **Evidence/tests:** close/medium/far normal-render captures, instance count and LOD diagnostics, movement/collision/LOS tests.

### LOOT-01 — Weapons, medkits, pickups and jetpack
- **Sources:** `src/maps.js`, `src/main.js`, weapon catalog, pickup/jetpack state.
- **Current:** world pickups and medkit/weapon interaction exist; full catalog and jetpack representation/activation/fuel state require audit.
- **Visual target:** distinct pickup icon/model, ground contact, active/consumed/respawn readability and HUD prompt.
- **Behavior target:** valid interaction range, no pickup through wall, inventory/weapon ownership/ammo/health/fuel update exactly once, consumed item becomes inactive, jetpack lift and fuel state agree.
- **Negative:** duplicate pickup, stale prompt, pickup out of range, medkit overcap, jetpack no lift or free fuel, impossible landing.
- **Evidence/tests:** interaction distance boundary traces, before/after HUD and authoritative state, rendered pickup/consumed capture.

### FX-01 — Projectile, firing, impact, explosion, hit/death effects and sound
- **Sources:** `src/main.js`, `src/audio.js`, `src/physics.js`.
- **Current:** procedural Web Audio and game effects; effect/audio inventory and events are not yet catalog-complete.
- **Visual target:** effect scale, lifetime, color and visibility fit weapon/action; no persistent leaks; projectile direction/impact point readable.
- **Behavior target:** hit, obstruction, damage, explosion radius, audio and HUD feedback agree with event; effects clean up resources.
- **Negative:** shots through solid, damage without hit, wrong muzzle direction, effect persists indefinitely, audio plays for invalid action.
- **Evidence/tests:** event→effect/audio trace, ray/physics assertions, frame capture, resource cleanup counts.

### UI-01 — HUD, menus, minimap, touch and keyboard controls
- **Sources:** HTML/CSS and `src/main.js`; enumerate exact UI files and IDs in inventory.
- **Current:** menu/match flows, HUD, radar/minimap and touch controls; current layout and accessibility behavior must be runtime-tested.
- **Visual target:** readable health/ammo/fuel/weapon/match prompts; no overlap or clipped controls at supported phone/desktop dimensions; orientation and safe-area behavior documented.
- **Behavior target:** each input maps to action; touch and keyboard have equivalent intended semantics; disabled/hidden state reflects gameplay; focus/labels/contrast meet agreed accessibility minimum.
- **Negative:** hidden button, stale HUD, control under browser safe area, portrait rotation with clipped canvas, inaccessible action or reversed touch stick.
- **Evidence/tests:** viewport matrix screenshots, interaction/control mapping tests, HUD state comparisons, labels/keyboard focus review.

## Family-level acceptance status

No family is marked accepted from source inspection alone. Every family requires a catalog row, current status, implementation path, runtime evidence, negative criteria and mapped tests. Intended behavior is a target contract; current behavior must be separately recorded in the inventory and baseline.

Part of Issue #14. Spec only; no gameplay/art changes.
