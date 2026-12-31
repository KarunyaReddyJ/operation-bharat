# Operation Bharat — World, Entity & Interaction Specification (Issue #14)

> Status: **repository inventory / first-pass contracts**. This document separates code-confirmed current content from design targets. It is not a claim that every listed feature is polished or fully tested. Source references point to current `main` as inspected for this draft.

## 0. Specification rules

- Every entity/terrain feature must have an ID, source, state (authored / procedural / fallback / placeholder / unverified), visual contract, behavior contract, interaction contract, tests, and evidence.
- A model loading or a green build is not visual or gameplay acceptance.
- Unknown design intent is labeled **TBD**, not silently guessed.
- Requirements must be observable in actual gameplay; visual checks require normal rendering, not `?e2e=1&noRender=1`.
- Use a requirement → implementation → test → screenshot/trace chain.

## 1. Current source inventory (first pass)

| Domain | Current repository source | Observed scope / notes |
|---|---|---|
| World bounds and districts | `src/worldPlan.js` | 8 km × 8 km coordinate world; district plans, terrain tags, gameplay roles and landmarks. Hyderabad Deccan basin is default. |
| Maps and scene assembly | `src/maps.js` | City map builder, terrain material/color regions, buildings, vehicles, ground weapons, water/landmark dressing, planned battle-royale map. Region palette is a color mask over shared PBR micro-surface—not proof of unique biome textures. |
| Terrain shape/hydrology | `src/terrain.js` | Elevation/noise, ridges, district terrain regions, lake outlines, Musi river centerline/channel/floodplain, terrain surface and water sampling, optional DEM/OSM inputs. |
| Building catalog/geometry | `src/buildings.js` | Building families with dimensions, floors, assets, district placement, roof/palette/use; hand-authored details and world colliders. |
| Player/actor/animation | `src/actors.js` | Skinned character loading, animation retargeting, authored clip selection, procedural fallback/bind-pose fallback, weapons mounted to rig, movement-state animation and procedural limbs. Exact visible rig/clip quality must be checked in runtime. |
| Weapons | `src/weapons.js` | Six catalog entries: rifle, shotgun, bolt-action sniper, SMG, rocket launcher, service pistol; damage/rate/magazine/reload/spread/ADS metadata and GLB paths. Procedural resilience meshes are explicitly blockouts when fallback is active. |
| Vehicles | `src/vehicles.js` | Utility 4×4 and six-wheel rover catalog with model paths, footprint, max speed and drive type; additional authored/procedural vehicle construction. |
| Match orchestration | `src/main.js` | Renderer and WebGPU→WebGL fallback, mode launch, actor/world state, input, movement, combat, driving, interactions, HUD, diagnostics and E2E hooks. |
| Collision | `src/collision.js` | Actor-vs-solid and ray-vs-solid queries for oriented boxes/AABBs. |
| Physics queries | `src/physics.js` | Rapier-backed static ray queries, collider rebuild and projectile/query support. |
| Sound | `src/audio.js` | Procedural Web Audio firing/impact/explosion-style effects; catalog and event coverage need runtime audit. |
| Asset management | `src/assets.js` | GLB loading/cache and asset diagnostics; inventory every active path and fallback before quality claims. |
| Visual and QA standards | `art_skills/REALISM_STANDARD.md`, `art_skills/visual-gameplay-contracts.md`, `art_skills/gameplay-qa-matrix.md`, `art_skills/strict-game-verifier/SKILL.md` | Existing standards and QA documents; this specification should consolidate and link rather than contradict them. |
| Building/character/world art guidance | `art_skills/building-architecture/SKILL.md`, `art_skills/character-animation/SKILL.md`, `art_skills/world-design/SKILL.md` | Existing specialized guidelines. |
| Automated regression | `.github/workflows/game-regression.yml` | CI workflow; current scenario coverage and evidence artifacts to be mapped in follow-up. |

### Known current map/world planning details (code-confirmed, not a finished-art promise)

- Hyderabad district plan includes Golconda Ridge, HITEC City, Gandipet Lake, Old City, Hussain Sagar, Begumpet, Secunderabad Cantonment, and Musi corridor; inspect the complete `CITY_PLANS` table for all district IDs.
- Terrain source defines named lakes including Hussain Sagar, Gandipet, Shamirpet, Osman Sagar and airport reservoir; a sampled Musi river; and multiple ridge lines.
- Map builder defines city-specific terrain region palettes and uses a shared PBR surface with region color masking. A palette region does not itself define a separate grass/soil/rock biome texture.
- Buildings have a Hyderabad-oriented family catalog: haveli, bazaar shop, cantonment bungalow, apartment walk-up, Deccan farmhouse, workshop/warehouse, civic/transit and other catalog entries. Enumerate the full catalog from source in a generated audit rather than relying on this abbreviated list.
- Vehicles currently catalogued in `src/vehicles.js`: military utility 4×4 and Vajra six-wheel rover.
- Weapons currently catalogued in `src/weapons.js`: AR, combat shotgun, bolt-action sniper, tactical SMG, shoulder rocket launcher, service pistol.

## 2. Environment archetypes — proposed contracts

These are **target archetypes** to formalize and map to current terrain-region IDs. Do not assume every archetype already has bespoke art.

### ENV-ARID-01 — Deccan dry plateau / cracked earth
- Climate identity: hot semi-arid Deccan season; dusty, sun-baked appearance.
- Ground: dry earth and cracked patches with varied scale, roughness, exposed stone and natural transitions; cracks should not tile at obvious repeated scale.
- Vegetation: sparse drought-tolerant scrub, grasses and scattered trees; avoid lush dense tropical vegetation.
- Landform: rolling plateau, shallow gullies, granite outcrops/ridges and dry drainage channels.
- Structures: village/courtyard homes, farm compounds, road edges and regional stone/concrete details where map district supports them.
- Gameplay: exposed movement zones contrasted with rock/building cover; slope/collision must match rendered terrain.
- Negative criteria: no uniform flat beige sheet; no green-tinted cracked texture labeled as grassland; no vegetation floating or embedded unnaturally.

### ENV-GRASS-02 — Grassland / cultivated plain
- Ground must have a distinct grass/soil material identity from ENV-ARID-01; readable grass blades/clumps or authored ground cover at player scale, patch variation, soil breaks and plausible color range.
- Climate/season and whether it is wild grassland or cultivated farmland must be specified per map.
- Vegetation height/density must preserve combat visibility and traversal; avoid repetitive evenly spaced tufts.
- Negative criteria: cracked-earth macro pattern must not dominate green ground; no green tint alone as grass implementation; foliage must not obscure controls or hide enemies unfairly.

### ENV-SCRUB-03 — Rocky scrub / granite ridge
- Exposed granite, fractured boulders, shallow soil pockets and scrub; rock silhouettes vary and contact shadows/grounding read correctly.
- Traversal and cover are authored together: visible rock cover must match collision; steep cliffs must be blocked or climbable by explicit design.
- Negative criteria: rocks are not smooth repeated primitives, floating, or pass-through cover.

### ENV-RIVER-04 — River basin / lake margin
- Water body shape follows authored river/lake plan, not disconnected circular decorations; shoreline/floodplain transitions read from ground and elevation.
- Water surface, depth, shore wetness, banks and crossing points are visually and behaviorally coherent.
- Character water entry/swim/exit and vehicle access rules must be explicit; water level and actor surface lift cannot create hovering.
- Negative criteria: no abrupt water-to-dry texture seam, no walkable invisible water wall, no character sinking/floating unexpectedly.

### ENV-URBAN-05 — Hyderabad old city / bazaar
- Dense but navigable lanes, connected building footprints, storefronts/awnings, roof/courtyard variety and regionally coherent materials.
- Building entrances, doors, stairs, cover, interiors and collision are labeled functional or decorative.
- Negative criteria: decorative door treated as usable, collision blocks visible open path, repeated building clones obvious at close range.

### ENV-URBAN-06 — Modern urban / HITEC and apartment districts
- Concrete/glass/metal material families, varied height/massing, service alleys and readable street routes.
- Building density and sightlines support gameplay; facades and colliders align.
- Negative criteria: uniformly scaled/repeated towers, flat color blockouts presented as final, ungrounded architecture.

### ENV-CANTONMENT-07 — Military / industrial / airport edge
- Barracks, warehouses, workshop/civic structures, broad routes and practical props consistent with district role.
- Cover and vehicle lanes are intentional, collision and spawn clearance verified.
- Negative criteria: prop clutter blocks routes without visible cause, vehicle spawn overlaps, industrial assets randomly mixed with residential style.

### ENV-COASTAL-08 — Mumbai/coastal map (future or incomplete until source proves otherwise)
- Humid coastal palette, shoreline/estuary/sea or creek geography only where map plan supports it; wet ground, coastal vegetation and architecture must be regionally consistent.
- This archetype is a design template, not confirmation that the current Mumbai map is complete or coastal simulation exists.

## 3. Entity contracts (baseline)

Use one contract per entity family, then detailed subcontracts per model/variant.

### ENT-CHAR-01 — Player and bot soldier
**Visual:** recognizable full-body human silhouette; head/torso/arms/legs/feet readable from third-person gameplay camera; believable proportions, grounded feet, weapon held at intended sockets; no missing lower body.
**State visuals:** idle, walk, run/sprint, jump/fall/land, aim/fire/reload, crouch, prone, swim, jetpack and vehicle states each intentionally readable. Upright locomotion must not resemble crawl; prone pose is allowed only in prone state.
**Behavior:** movement speed and animation phase correspond; stop transitions to idle without sliding; jump/land timing matches vertical motion; weapons remain attached through state changes; camera does not hide legs through poor framing.
**Negative:** invisible legs/feet, broken retarget, bind-pose in live locomotion, crawling while upright, walking-in-place while stationary, floating/shadow mismatch.
**Tests:** CHAR-01 idle screenshot; CHAR-02 walk/run real-input capture; CHAR-03 jump/land; CHAR-04 crouch/prone transition; CHAR-05 weapon mount/aim/reload; CHAR-06 camera framing; CHAR-07 runtime missing-asset/clip fallback diagnostic.

### ENT-VEH-01 — Utility 4×4 / rover
**Visual:** correct scale and silhouette, visible wheel count and suspension/contact, grounded body, material zones; model/collider dimensions aligned.
**Behavior:** forward throttle accelerates along vehicle forward; reverse input reverses; right input turns right and left turns left under documented camera/control convention; braking reduces speed; steering while moving creates expected yaw; collision prevents overlap; enter/exit restores player control and visibility.
**Negative:** inverted steering, sideways/crab motion, rotation in place inconsistent with speed, floating/sunken wheels, exit inside obstacle, hidden occupied vehicle still interactable.
**Tests:** VEH-01 forward vector; VEH-02 right/left heading sign; VEH-03 reverse/brake; VEH-04 obstacle collision; VEH-05 enter/exit; VEH-06 mobile steering equivalence; VEH-07 model bounds vs collider.

### ENT-TERRAIN-01 — Surface region
**Visual:** each region ID maps to documented material signature and color/material response. Grass, dry cracked earth, sand, rock, road, cultivated ground and wet bank are visually distinct at player camera distance.
**Behavior:** height sampling, walkability, slope, water classification and collision correspond to visible surface.
**Negative:** green mask alone presented as grass; material transition unrelated to region; actor foot height inconsistent with terrain.
**Tests:** TER-01 material/region lookup; TER-02 actual screenshot at region; TER-03 region boundary blend; TER-04 actor grounding at sampled points.

### ENT-BUILD-01 — Building family
**Visual:** catalog label, dimensions/floors/roof/palette/use, facade/material variation, grounded placement and coherent style for assigned district.
**Behavior:** collision bounds match visible footprint; door/stair/interior states are explicit; cover and line-of-sight work as intended; actors can reach intended entrances.
**Negative:** false functional affordance, collider gap/overlap, float/sink, inaccessible door or blocked staircase.
**Tests:** BLD-01 placement/bounds; BLD-02 collision and ray occlusion; BLD-03 door open/close; BLD-04 entry/stair navigation if supported; BLD-05 district style visual review.

### ENT-VEG-01 — Grass/tree/shrub/rock/prop
**Visual:** biome fit, plausible size/shape/variation, density clusters rather than repeated uniform placement, contact shadow and correct LOD.
**Behavior:** collision, cover, concealment and visibility explicitly specified; decorative foliage cannot unexpectedly block or allow movement.
**Negative:** floating plants, uniform repeated billboard/sphere appearance, mismatch between visible cover and gameplay collision.
**Tests:** VEG-01 scale/grounding; VEG-02 density/variety capture; VEG-03 collision/cover; VEG-04 LOD/performance.

### ENT-WPN-01 — Weapon/pickup
**Visual:** distinct readable silhouette and catalog identity; held model aligned to hands; procedural fallback visibly tagged as blockout in diagnostics.
**Behavior:** catalog stats drive fire cadence, ammo, reload, spread, damage and pickup/switch state; aim/fire/reload animation transitions; projectile/hit effect and audio correspond to action.
**Negative:** mesh blockout presented as authored final art; wrong weapon held; ammo/UI mismatch; firing without valid ammo or reload state.
**Tests:** WPN-01 pickup/swap; WPN-02 fire cadence/ammo; WPN-03 reload; WPN-04 aim/recoil; WPN-05 projectile/hit/occlusion; WPN-06 HUD synchronization.

### ENT-WORLD-01 — Loot, medkit, jetpack, aircraft/drop and match entities
**Visual:** recognizable pickup/indicator, correct grounding, readable active/inactive state, HUD reflects real state.
**Behavior:** range checks, pickup consumption, inventory/health/fuel changes, aircraft route/forward alignment, safe spawn/drop/landing, match-state transitions.
**Negative:** duplicate pickup, out-of-range interaction, stale HUD, aircraft crab/sideways flight, spawn in solid/water/unsafe region.
**Tests:** INT-01 loot range; INT-02 heal/health; INT-03 jetpack lift/fuel/landing; INT-04 aircraft route/velocity; INT-05 spawn safety; INT-06 match lifecycle.

### ENT-UI-01 — HUD and control
**Visual:** legible, non-overlapping at phone and desktop dimensions; safe-area aware; orientation behavior defined.
**Behavior:** each control maps to intended game action and displayed state; touch and keyboard mappings agree; feedback follows actual game state.
**Negative:** reversed controls, misleading status, touch control hidden behind HUD/browser safe area, unreadable rotated UI.
**Tests:** UI-01 viewport/overlap; UI-02 input mapping; UI-03 HUD state; UI-04 portrait/landscape touch smoke.

## 4. Interaction contract matrix

| Pair / system | Expected interaction | Failure assertions |
|---|---|---|
| Character ↔ terrain | terrain-following feet, slope limits, stable movement, no ground penetration | float/sink, infinite/NaN movement, walk through blocked cliff |
| Character ↔ water | defined wade/swim/exit state and surface lift; health/state rules TBD per game design | water classification mismatch, impossible exit, unexpected drowning/hover |
| Character ↔ building | visible opening, collision/cover, stairs/door behavior per catalog contract | collider through wall, doorway inaccessible, false opening |
| Character ↔ vegetation/rock | collision and concealment match declared role | invisible blockers, visible cover with no protection, foliage blocks camera |
| Character ↔ weapon/pickup | interaction radius, pickup/swap, ammo/inventory update and animation | pickup through walls/out of range, duplicate, HUD divergence |
| Character ↔ vehicle | proximity/occupancy, enter, drive, exit at safe position; camera and control ownership switch | duplicate occupancy, reversed steer, stuck exit, player hidden/still moving |
| Vehicle ↔ terrain/obstacle | traction/heading, slope behavior, collision, wheel/body grounding | tunnel/float, collision ignores visible obstacle |
| Weapon ↔ character | socket alignment, aim/fire/reload state, muzzle direction | floating weapon, muzzle points away, animation clips legs/arms badly |
| Weapon ↔ target/world | hitscan/projectile, obstruction, damage, effects | shoot through solid, damage mismatch, no feedback |
| HUD ↔ gameplay | health/ammo/fuel/weapon/match/vehicle state reflects authoritative local state | stale or impossible values, button gives no action |
| Match lifecycle ↔ actors | launch → spawn/drop → play → death/respawn/end; safe valid positions | stuck loading, duplicate actor, invalid state transition |

## 5. Requirement/test traceability seed

| Requirement | Contract | Test level | Setup/action | Observable pass condition | Evidence |
|---|---|---|---|---|
| TER-GRASS-01 | ENV-GRASS-02 | Visual E2E | deterministic grassland camera; inspect and move through patch | grass/soil signature clearly distinct from cracked ground; appropriate blade/clump detail; no dominant crack texture | rendered screenshot + region/material diagnostics |
| TER-DRY-01 | ENV-ARID-01 | Visual E2E | dry plateau camera | cracked earth is dry-earth identity; no accidental green biome tint; scale/variation acceptable | screenshot |
| CHAR-01 | ENT-CHAR-01 | Visual E2E | idle in third-person camera | full model, both legs/feet visible, grounded | screenshot + bounds |
| CHAR-02 | ENT-CHAR-01 | E2E | hold forward then sprint | upright gait, visible leg cycle, movement and animation agree, no crawl/sliding | before/during/after screenshots + trace |
| CHAR-03 | ENT-CHAR-01 | E2E | jump then land | jump/landing state and feet-ground contact match physics | trace + capture |
| VEH-01 | ENT-VEH-01 | Unit/integration | vehicle yaw and input mapping | forward vector and throttle sign consistent | deterministic assertion |
| VEH-02 | ENT-VEH-01 | E2E | enter vehicle, hold right then left independently | right changes heading rightward; left opposite; mobile and keyboard signs agree | input trace + actual gameplay capture |
| VEH-03 | ENT-VEH-01 | E2E | accelerate/reverse/brake | speed changes in correct direction and braking decelerates | runtime state trace |
| BLD-01 | ENT-BUILD-01 | Integration/visual | sample catalog placement | visible bounds and collider footprint within tolerance | diagnostics + screenshot |
| VEG-01 | ENT-VEG-01 | Visual E2E | near/mid/far foliage shots | biome fit, grounding, variation and LOD readable | three distance captures |
| INT-VEH-01 | interaction matrix | E2E | approach, enter, drive into safe obstacle, exit | no overlap/stuck state; control and visibility restored | trace + screenshot |
| INT-WPN-01 | interaction matrix | E2E | pickup, equip, aim, fire, reload, switch | model, ammo, HUD, animation and hit result stay consistent | trace + screenshots |
| INT-WATER-01 | interaction matrix | E2E | enter river, swim, leave bank | intended water state and terrain grounding work | trace + captures |
| UI-MOBILE-01 | ENT-UI-01 | viewport/E2E | phone portrait/landscape and touch controls | no overlap/cutoff; controls produce correct actions; HUD readable | viewport captures + action trace |

## 6. Existing test coverage / evidence standard

Existing repository QA documentation already distinguishes simulation-only tests from actual rendered visual E2E. Preserve that distinction:
- `art_skills/gameplay-qa-matrix.md`: browser scenarios, development-only setup hooks, no-render mode limitations, visual test requirements, CI evidence.
- `art_skills/visual-gameplay-contracts.md`: asset validation, aircraft alignment, locomotion, weapon sockets, camera, collision bounds, doors, loot, vehicle boarding and spawn checks.
- `.github/workflows/game-regression.yml`: CI entry point to inspect and map against requirements.
- `art_skills/strict-game-verifier/SKILL.md`: verification protocol.

Do not mark tests as passing from this draft alone. Next phase must enumerate current test files/scenarios, run them, capture baseline failures, and fill source references for every catalog entity/region.

## 7. Open design decisions (do not invent answers)
- Which city/map should be the first fully art-directed and QA-gated map?
- Are current additional city keys intended to be full playable maps or only plan/palette support?
- Which grassland definition: wild tall grass, short dry savanna grass, cultivated field, or multiple subtypes?
- Which vegetation species are canonically allowed per archetype and map district?
- Which buildings are enterable; which doors/stairs/interiors are decorative only?
- Are vehicle collision/handling arcade-like or more simulation-inspired?
- Which actions/states are supported for bots and multiplayer?
- Target device baseline, minimum FPS, maximum memory/asset download budget, visual LOD distances?
- Which map is the canonical deterministic visual-regression test scene?

## 8. Completion gate for Issue #14
- [ ] Full source-backed catalog of all current maps, terrain regions, buildings, vegetation/props, characters/rigs/animations, weapons, vehicles, pickups, UI, and gameplay systems.
- [ ] Each catalog row links source, assets, current status, fallback and test coverage.
- [ ] Each supported terrain archetype has a written climate/landform/material/vegetation/building/lighting/gameplay/performance contract.
- [ ] Entity visual and behavior acceptance criteria are approved or clearly marked TBD.
- [ ] Interaction graph/state transitions and negative cases are documented.
- [ ] Requirement IDs trace to automated test and actual evidence.
- [ ] Baseline tests are run; existing gaps/failures reported.
- [ ] Current reported defects are represented as explicit failing tests before fixes.
