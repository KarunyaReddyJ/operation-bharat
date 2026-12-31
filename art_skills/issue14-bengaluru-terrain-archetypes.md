# Issue #14 — Bengaluru Terrain Archetypes (Step 7 city extension)

Status: source-grounded terrain/district draft, not visual or gameplay acceptance. Source: `src/worldPlan.js` → `CITY_PLANS.bengaluru`. Reuse the complete archetype/evidence checklist in `issue14-hyderabad-terrain-archetypes.md`.

## District mapping (8/8)

| District ID | Source region | Proposed archetype | Source-described role |
|---|---|---|---|
| `mg-road` | `urban` | BEN-TER-01 Commercial / transit urban | Commercial blocks, multi-level cover; metro interchange |
| `old-bengaluru` | `old-city` | BEN-TER-02 Pete market / courtyard | Market lanes, courtyard homes; market tower |
| `whitefield` | `industrial` | BEN-TER-03 Tech park / campus industrial | Campus roads, server-hall interiors; tech park |
| `lalbagh` | `scrub-thicket` | BEN-TER-04 Garden / dense green urban park | Walled garden paths, dense greenery; glasshouse |
| `hebbal` | `lake-margin` | BEN-TER-05 Lake / causeway | Lake causeway, highway ramps; lake viaduct |
| `nandi-spur` | `granite-ridge` | BEN-TER-06 Granite ridge / hill approach | Granite ridge, observatory; hilltop observatory |
| `electronic-city` | `urban` | BEN-TER-07 Ring-road / industrial urban | Wide ring roads, industrial courtyards; flyover junction |
| `yelahanka` | `industrial` | BEN-TER-08 Airfield / hangar edge | Runway edge, hangars; airfield |

## City-specific archetype targets

- **BEN-TER-01 Commercial/transit urban:** paved roads and junctions, commercial facade variety, multi-level cover and service access. Metro infrastructure is only a district landmark label in source; station interiors/train operation are TBD.
- **BEN-TER-02 Pete market/courtyard:** dense lanes, market fronts, masonry/roof/courtyard contrast, explicit functional door and interior labels. Negative: decorative alley/door mistaken as traversable.
- **BEN-TER-03 Tech park/campus industrial:** campus-scale roads, landscaped setbacks, glass/concrete/metal facades, service yard and server-hall building family. Negative: server-hall interior or tech assets assumed functional without catalog evidence.
- **BEN-TER-04 Garden/green park:** dense vegetation patches, garden paths, water/greenhouse features where source supports; vegetation collision, concealment and LOD must preserve fair combat sightlines. Plant species, seasonal blooms and actual glasshouse interaction are TBD.
- **BEN-TER-05 Lake/causeway:** lake waterline, embankment/causeway road, highway ramps and bridge transition; terrain elevation, water depth, bridge clearance and safe exit must agree. Negative: lake-margin palette alone treated as water art.
- **BEN-TER-06 Granite ridge/hill approach:** exposed granite, soil/scrub transitions, hill route, long-range view and observatory landmark; climbable/safe slope rules explicit. Negative: cliff collision mismatches visible slope or ridge cover.
- **BEN-TER-07 Ring-road/industrial urban:** broad paved road, flyover/junction geometry, industrial courtyard and vehicle-friendly cover spacing. Negative: road mesh disconnected from terrain, route pinched by invisible colliders.
- **BEN-TER-08 Airfield/hangar edge:** runway/apron surface, service roads, hangar massing, broad open sightlines and safe spawn/vehicle lanes. Negative: aircraft/vehicle spawn overlap, runway surface indistinguishable from cracked soil.

## Required common acceptance fields
For every row specify climate/season, landforms/transitions, actual ground material paths and texture scale, water/bank rules, vegetation asset/species/density/collision/LOD, building families/roads, props/ambient-life scope, sky/fog/lighting, cover/sightline, spawn safety, performance budgets, negative criteria and deterministic normal-render evidence. Unknown climate/season/plant species and dynamic weather remain TBD; do not assume Bengaluru climate simulation.

## Evidence required
District establishing capture, ground close-up, player-scale cover/path view, lake/causeway where relevant, near/mid/far LOD, material and region diagnostics, actor grounding/collision trace, and viewport/performance sample. No noRender-only screenshot counts as visual proof.

## Owner decisions
- Full playable city versus plan/palette only: TBD.
- Garden vegetation species/density and interaction: TBD.
- Metro station/train behavior: TBD.
- Target season/weather and visual budget: TBD.
- Canonical Bengaluru QA district/seed/camera: TBD.

Part of Issue #14. Terrain extension only; full entity/interaction/traceability/test coverage remains required.
