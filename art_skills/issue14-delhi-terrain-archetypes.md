# Issue #14 — Delhi Terrain Archetypes (Step 7 city extension)

Status: source-grounded terrain/district draft, not proof of a complete or visually accepted Delhi map. Source: `src/worldPlan.js` → `CITY_PLANS.delhi`. Reuse the complete archetype/evidence checklist in `issue14-hyderabad-terrain-archetypes.md`.

## District mapping (8/8)

| District ID | Source region | Proposed archetype | Source-described role |
|---|---|---|---|
| `old-delhi` | `old-city` | DEL-TER-01 Walled market / dense lanes | Dense lanes, walled interiors; Red Fort quarter |
| `india-gate` | `urban` | DEL-TER-02 Formal civic avenue | Formal avenues, civic buildings; India Gate axis |
| `yamuna-banks` | `river-basin` | DEL-TER-03 River flat / embankment | River flats, embankment, bridge combat; Yamuna crossings |
| `ridge` | `granite-ridge` | DEL-TER-04 Ridge scrub / rocky forest | Scrub forest, rocky high ground; ridge watchtower |
| `dwarka` | `urban` | DEL-TER-05 Residential sector / parking court | Wide residential blocks, parking courts; sector plaza |
| `aerocity` | `industrial` | DEL-TER-06 Terminal services / hangar edge | Terminal services, hangars; airfield apron |
| `noida-yard` | `industrial` | DEL-TER-07 Warehouse / truck freight yard | Warehouse blocks, truck lanes; freight yard |
| `mehrauli` | `granite-ridge` | DEL-TER-08 Heritage stone / wooded approach | Heritage stone, wooded approaches; Qutb approach |

## City-specific archetype targets

- **DEL-TER-01 Walled market/dense lanes:** dense masonry/market fronts, narrow streets, courtyard and walled interior transitions. Door/stair/roof functionality per building catalog. Negative: blocked intended lane, decorative opening advertised as enterable, collider mismatch at wall/door.
- **DEL-TER-02 Formal civic avenue:** broad road/avenue surface, civic building massing, open sightlines with planned cover nodes and planted median/roadside assets if catalog supports them. Negative: generic urban palette alone presented as Central Vista visual identity; cover spacing leaves unfairly exposed route.
- **DEL-TER-03 Yamuna river flat/embankment:** river channel, bank/floodplain and bridge approach with explicit water depth, bank slope, embankment material and route/collision. Flood-season or changing river level is TBD, not current-source behavior. Negative: bridge ramp disconnect, water boundary invisible, walkable floodplain classification inconsistent.
- **DEL-TER-04 Ridge scrub/rocky forest:** rocky ridge, scrub/forest clusters, high-ground route and watchtower sightline. Species, seasonal state and forest density TBD. Negative: unfair concealment, floating rocks/trees, cliff looks traversable but collision blocks.
- **DEL-TER-05 Residential sector/parking court:** block-scale residential facades, paved parking/service courts, roads and vehicle lanes; collision and cover must match layout. Negative: repeating building clones, courtyard inaccessible, vehicles spawn into solids.
- **DEL-TER-06 Terminal services/hangar edge:** apron/terminal service surface, hangar scale, broad access routes and open runway-edge sightline. Airport operations/aircraft traffic not implied by district name. Negative: no spawn clearance, road/apron seam, aircraft assets considered functional without evidence.
- **DEL-TER-07 Warehouse/truck freight yard:** yard asphalt/compacted surface, warehouse massing, truck route and container/prop cover. Negative: props overlap, route is blocked by invisible collider, cover not matched to LOS/collision.
- **DEL-TER-08 Heritage stone/wooded approach:** heritage masonry/stone surface, wooded slope and approach routes with readable terrain transitions. Exact protected monument asset fidelity and interior access TBD. Negative: generic ruin model labeled as exact heritage site, steep approach causes grounding/physics failure.

## Required common acceptance fields
For each archetype fill climate/season, landforms/transitions, actual ground material paths and texture scale, water/bank rules, vegetation asset/species/density/collision/LOD, building families/roads, props/ambient life, sky/fog/lighting, cover/sightline, spawn safety, performance budgets, negative criteria and deterministic normal-render evidence. Climate/season, fog/air-quality simulation and dynamic river level are TBD; do not assume those systems exist.

## Evidence required
District establishing capture, ground close-up, player-scale cover/path view, river/bridge edge, near/mid/far LOD, material/region diagnostics, actor grounding/collision trace and viewport/performance sample. Visual evidence must use normal rendering; no noRender-only screenshot counts.

## Owner decisions
- Full playable city versus plan/palette only: TBD.
- District season/weather/lighting and dynamic river state: TBD.
- Heritage building fidelity/interior access: TBD.
- Target Android device and performance budget: TBD.
- Canonical Delhi QA district/seed/camera: TBD.

Part of Issue #14. Terrain extension only; full entity/interaction/traceability/test coverage remains required.
