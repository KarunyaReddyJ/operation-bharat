# Issue #14 — Hyderabad Terrain Archetypes (Step 2)

Status: **pilot specification draft**. This records current source mapping and target acceptance contracts; it does not claim the terrain art or gameplay currently satisfies them. Source-backed facts are distinguished from TBD design decisions.

## Source anchors
- Districts and terrain tags: `src/worldPlan.js` → `CITY_PLANS.hyderabad.districts`
- Terrain region sampling, height, ridge, river and lake logic: `src/terrain.js`
- Scene construction, palette/material assignment, terrain meshes and foliage/water dressing: `src/maps.js`
- Terrain and visual QA rules: `art_skills/REALISM_STANDARD.md`, `art_skills/visual-gameplay-contracts.md`, `art_skills/gameplay-qa-matrix.md`

## Region-to-archetype mapping

| Archetype ID | Target name | Current region ID(s) | Target identity | Current implementation note |
|---|---|---|---|---|
| HYD-TER-01 | Dry plateau | `rocky-plateau` | Deccan sun-baked earth, shallow gullies, low rolling plateau | Verify whether distinct dry-ground material is applied in all views |
| HYD-TER-02 | Wild grassland | **No dedicated region ID** | TBD: wild grass species, height/density and season; must differ from farmland | Do not claim this exists from green tint or cultivated-plain |
| HYD-TER-03 | Cultivated plain / farmland | `cultivated-plain` | Field/soil mosaic, farm lanes, crop or fallow state TBD | Source has region tag; crop model and seasonal state need runtime audit |
| HYD-TER-04 | Rocky scrub | `granite-ridge`, `scrub-thicket` | Granite outcrops, exposed rock, drought scrub and soil pockets | Region palette alone does not prove varied rock/vegetation assets |
| HYD-TER-05 | River basin | `river-basin` | Musi channel, banks, floodplain and crossing routes | Water depth, bank transitions and playable crossing need visual/E2E validation |
| HYD-TER-06 | Lake margin | `lake-margin` | Reservoir shore, wet/dry bank transition, exposed and sheltered shoreline | Existing lake shapes are source-planned; water/shore art and interaction need acceptance |
| HYD-TER-07 | Old city | `old-city` | Dense bazaar/courtyard urban ground, narrow lanes and regional masonry | Terrain tag is also used as a district style input; verify materials and roads |
| HYD-TER-08 | Modern urban | `urban` | Roadside concrete, paved urban lots, towers and service alleys | Shared terrain surface and palette; unique road/ground treatment TBD |
| HYD-TER-09 | Cantonment / industrial | `industrial` | Compacted earth, apron/yard/road surfaces, barracks and warehouse context | Surface variation and playable vehicle routes require runtime inspection |

## Hyderabad district coverage (12/12)

| District ID | District | Region ID | Archetype | Terrain role / gameplay context from source |
|---|---|---|---|---|
| `golconda-ridge` | Golconda Ridge | `granite-ridge` | HYD-TER-04 | High ground and ruined fort approaches |
| `hitec-city` | HITEC City | `urban` | HYD-TER-08 | Glass towers, service alleys, close combat |
| `gandipet` | Gandipet Lake | `lake-margin` | HYD-TER-06 | Shoreline routes, reservoir roads, low cover |
| `old-city` | Old City | `old-city` | HYD-TER-07 | Dense bazaar lanes, rooftops, interiors |
| `hussain-sagar` | Hussain Sagar | `lake-margin` | HYD-TER-06 | Lake crossings, exposed promenades |
| `begumpet` | Begumpet | `urban` | HYD-TER-08 | Airport-edge warehouses, apartment blocks |
| `secunderabad-cantonment` | Secunderabad Cantonment | `industrial` | HYD-TER-09 | Drill grounds, barracks, vehicle lanes |
| `musi-corridor` | Musi River Corridor | `river-basin` | HYD-TER-05 | Riverbanks, industrial crossings, bridge fights |
| `shamirpet` | Shamirpet | `lake-margin` | HYD-TER-06 | Open scrub, rocky inlets, reservoir |
| `keesara-hills` | Keesara Hills | `granite-ridge` | HYD-TER-04 | High ridges, long-range sightlines |
| `shamshabad` | Shamshabad Airfield | `industrial` | HYD-TER-09 | Wide apron, service hangars, vehicle access |
| `shankarpally-farms` | Shankarpally Fields | `cultivated-plain` | HYD-TER-03 | Field lanes, wells, scattered farm compounds |

## Required contract fields for every archetype

- **Climate/season:** Hyderabad semi-arid / Deccan baseline is a proposed framing; exact season, recent rainfall and map-wide weather are TBD. Do not add a dynamic climate simulation unless separately scoped.
- **Landform and transitions:** state height range, slope limits, drainage, erosion shape, and blend behavior to neighboring region IDs. Transition geometry must be authored, not a hard color seam.
- **Ground material:** list actual diffuse/albedo, normal, roughness and any macro detail assets by path; state tiling scale and close/medium/far appearance. Record whether authored texture, procedural material, vertex tint or fallback.
- **Water:** identify feature source, water surface height, shoreline width, bank material, depth, wetness, collision and character/vehicle crossing behavior.
- **Vegetation:** species/asset IDs, height, density range, placement rule, season/state, collision/cover behavior, shadows and LOD. Wild grass and farmland are separate categories.
- **Buildings and roads:** list permitted building families, road surface, lane width, shoulder, curb/ditch, district-specific style and whether road/building elements are functional or decorative.
- **Props and ambient life:** list source assets and procedural elements; ambient animals/people/traffic remain TBD until confirmed. Do not invent a populated-world expectation.
- **Sky, fog and lighting:** define expected time-of-day, sun direction, color temperature, fog/visibility range and contrast. Current single lighting setup is not proof of a season/weather system.
- **Cover and sightlines:** specify player-height cover, high-ground visibility, grass concealment, safe routes, and what can block camera or bullets.
- **Spawn safety:** require spawn points to be grounded, outside water/solid/steep terrain, not trapped by vehicle/building/foliage, and not exposed to immediate unavoidable damage.
- **LOD/performance:** define view distances, instance/mesh counts, target frame rate and memory/download budget. Target device and budgets are TBD; measure current baseline before promising thresholds.
- **Negative criteria:** no green-tinted cracked soil as grass, no floating/sunken vegetation or rock, no abrupt biome seams, no visible cover that fails collision/LOS expectations, no road mesh through terrain, no unfair foliage concealment, no spawn overlap.
- **Evidence:** fixed map seed (if available), named district camera coordinates, same camera/time/quality, normal renderer, close/medium/far screenshots, region/material/instance diagnostics, movement/grounding trace and performance measurement.

## Acceptance and validation checklist

- [ ] Every district maps to exactly one primary archetype and any secondary transition archetypes are named.
- [ ] All nine current region IDs are mapped; a dedicated wild-grassland region is either added with code or explicitly not supported.
- [ ] Each archetype has all contract fields above populated or marked **TBD** with owner/decision needed.
- [ ] Actual material and asset paths are enumerated from code and runtime; palette-only regions are not counted as unique biomes.
- [ ] Rendered evidence is captured at deterministic cameras using normal rendering, not `?e2e=1&noRender=1`.
- [ ] Grounding, slopes, water boundary, collision, cover, sightline and spawn safety have integration/E2E assertions.
- [ ] Target phone/FPS/memory/download budget is measured and agreed before performance pass/fail is claimed.

## Owner decisions (open; suggested defaults are not approved)
- Pilot city: Hyderabad (plan default).
- Wild grassland versus cultivated field: specify separately; no wild-grassland region ID is currently present.
- Season/weather and dynamic weather: TBD.
- Current districts intended to be fully playable versus planned/placeholder: TBD.
- Target Android device and performance budget: TBD.
- Canonical deterministic visual QA camera/seed: TBD.

Part of Issue #14. No gameplay or art implementation is included in this spec-only PR.
