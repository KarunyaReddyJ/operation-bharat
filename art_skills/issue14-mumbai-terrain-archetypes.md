# Issue #14 — Mumbai Terrain Archetypes (Step 7 city extension)

Status: city-specific terrain/district draft. Source: `src/worldPlan.js` → `CITY_PLANS.mumbai`. This file documents plan tags and proposed targets; it does not prove Mumbai is a complete playable or art-accepted map. Reuse Hyderabad's field and acceptance rules in `issue14-hyderabad-terrain-archetypes.md`.

## District-to-archetype map (8/8)

| District ID | Source terrain ID | Proposed archetype | Source-described role |
|---|---|---|---|
| `south-mumbai` | `old-city` | MUM-TER-01 Dense waterfront urban | Waterfront blocks, narrow lanes; Gateway waterfront |
| `dharavi` | `industrial` | MUM-TER-02 Dense workshop / industrial fabric | Tight workshops, linked courtyards; rail viaduct |
| `bandra` | `urban` | MUM-TER-03 Coastal apartment / promenade urban | Coastal apartments, promenade, side streets; Bandra fort wall |
| `powai` | `lake-margin` | MUM-TER-04 Lake edge / urban ridge | Lake edge, towers, ridged approaches; Powai lake |
| `thane-creek` | `river-basin` | MUM-TER-05 Tidal creek / estuary | Tidal flats, bridge approaches; creek bridge |
| `sanjay-gandhi` | `granite-ridge` | MUM-TER-06 Wooded ridge / protected green | Wooded high ground, long ridge routes; national-park ridge |
| `navi-mumbai` | `industrial` | MUM-TER-07 Container / freight yard | Container yards, broad service roads; freight terminal |
| `juhu` | `lake-margin` | MUM-TER-08 Beach / dune shoreline | Open beach, hotels, dune cover; Juhu shoreline |

## Mumbai-specific target archetypes

### MUM-TER-01 — Dense waterfront urban
- Target: older mixed masonry/concrete blocks, narrow lanes, waterfront transition and readable cover.
- Required material distinction: paved lane, worn concrete/masonry, waterfront edge and dry soil pockets.
- Functional details: lane width, door status, roof access, water boundary and collision are TBD per asset/family.
- Negative: sea/waterfront backdrop must not imply traversable water; no narrow lane pinched shut by colliders.

### MUM-TER-02 — Workshop and linked-courtyard industrial
- Target: compact industrial lots, workshop facades, yard paving, metal/concrete surfaces, linked courtyard routes.
- Cover: equipment/yard props require explicit collision and LOS roles.
- Negative: random residential/industrial mixing, prop clutter blocking routes invisibly.

### MUM-TER-03 — Coastal apartment and promenade
- Target: apartment/civic blocks, promenade surface, coastal road and open sightline breaks.
- Humidity/weather effects, palm/coastal species and exact architectural styles remain TBD; do not invent dynamic weather.
- Negative: uniform city palette or generic skyline alone accepted as regional art.

### MUM-TER-04 — Lake margin and urban ridge
- Target: lake waterline, bank/shore transition, towers and ridge approaches; lake and city materials must read independently.
- Required: bank walkability, water level/depth, shoreline cover and tower/collider alignment.
- Negative: abrupt lake-to-road seam, invisible water collision or actor floating at water edge.

### MUM-TER-05 — Tidal creek / estuary
- Target: creek channel, tidal flat/shoreline ground, bridge approach and industrial/urban transitions.
- Tide cycle and changing water levels are **not** current-source facts; dynamic tide is TBD and must not be assumed.
- Required: bridge alignment, bank elevation, water/vehicle traversal rules and safe spawn routes.
- Negative: decorative tidal flat mistaken for walkable ground, bridge ramp disconnected from terrain.

### MUM-TER-06 — Wooded ridge
- Target: ridge rock/soil, dense but traversable wooded patches, high-ground route and controlled visibility.
- Species/season/forest density TBD. Sightlines, foliage collision and LOD must be measured.
- Negative: foliage conceals enemy unfairly, repeated primitive trees, rock/plant float or climbable-looking but blocked cliff.

### MUM-TER-07 — Container / freight yard
- Target: large service roads, container rows, yard asphalt/compacted ground, loading areas and deliberate cover corridors.
- Props: containers/vehicles must be collision/cover tagged and spaced for traversal.
- Negative: vehicle/container overlap, no viable route through yard, visible cover that does not block LOS.

### MUM-TER-08 — Beach / dune shoreline
- Target: sand or beach ground distinct from dry cracked Deccan soil; dune transitions, open beach and built promenade/hotel edge.
- Sand asset, wave simulation, surf/wading, beach vegetation and season are TBD; current lake-margin ID does not prove a sea/beach material.
- Negative: green tint or cracked earth used as sand; abrupt sea wall, floating dune vegetation, water plane with no bank/shore transition.

## Shared contract fields and evidence
For each archetype fill Hyderabad's full standard: climate/season, landform/transition, actual ground textures/material maps and scale, water geometry/levels/shoreline, vegetation asset/species/density/LOD, buildings/roads, props/ambient life, sky/fog/lighting, cover/sightline, spawn safety, device/performance budgets, negative criteria and deterministic evidence.

Required captures: district establishing view; ground close-up; player-scale movement/cover view; water/bridge edge where applicable; medium/far LOD; material/region diagnostics; grounding/collision trace. Normal renderer only; no noRender screenshots accepted as visual evidence.

## Open questions
- Is Mumbai intended to be fully playable or is this only plan/palette coverage? TBD.
- Is sea/coastal water actually modeled, or only lake/creek water? Source/runtime audit needed.
- Are beach sand, tidal changes, coastal vegetation and weather in scope? TBD.
- What is the target visual/performance budget? TBD.
- Which district is the canonical Mumbai visual baseline? TBD.

Part of Issue #14. Terrain specification extension only; entity contracts, interaction matrix, traceability and baseline tests must be completed for Mumbai before city acceptance.
