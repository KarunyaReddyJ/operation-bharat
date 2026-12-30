# Visible Model Inventory

Use this file with the family-specific skill and each model folder's license record. All dimensions are metres unless noted. Imported models are presentation only; game rules and simulation remain code-owned.

| Family | Bundled asset and current use | Source/license | Current gap |
|---|---|---|---|
| Characters | Rocketbox Military Male/Female low GLBs, UAL animation bank, and code-built attachment/effect fallbacks | Rocketbox and Quaternius terms in `characters/rocketbox/` | Not a high-fidelity final human yet. Retarget mapping is corrected, but gait, hands, props, and vehicle occupancy need runtime review. |
| Buildings | Seven Mint exterior GLBs plus code-generated explorable shells, interior furnishings, signs, doors, and AABB collision | Mint CC0; see `buildings/README.txt` | Mixed model/procedural family, not model-only. Check inside/outside shell visibility. Automated door capsule and bazaar loot overlap checks pass; runtime wall transparency and prop collision still need browser review. |
| Roads | OSM motorway, trunk, and primary road corridors are locally bundled as transformed data and rendered as code-generated terrain-following ribbons; gameplay connectors and bridges are code-built | OSM ODbL 1.0 in `maps/LICENSES.md`; original route geometry is data | Not 3D road models. OSM lines are simplified and road surfaces need runtime close-range review. |
| Vehicles | Mint cargo transport plane, Tevy six-wheel rover LOD0/1/2, and Mint Military Utility 4x4; covered car is static scenery. Aircraft GLB is an exterior model; boarding cabin is not authored | See `vehicles/LICENSES.md`; covered car source is in its GLTF folder | Utility is static geometry moved by code with approximate sockets and no wheel rig. Boarding hides the operator mesh and uses an eye-height anchor; do not label this a finished cabin. Verify all at runtime. |
| Weapons | Tevy assault rifle, pump shotgun, and service pistol; 3DAssets.dev suppressed SMG and shoulder launcher; Poly Haven bolt-action sniper. Fallback weapon/effects remain code-generated | CC0 new assets: `rifles/LICENSES.md`; sniper: `rifles/polyhaven/` | Authored weapon GLBs are used, but inspect orientation, hand sockets, muzzle alignment, material zones, and player/loot parity in-game. |
| Terrain / materials | Four compact 30 m SRTM elevation crops blended with authored gameplay landforms; OSM water feeds water rendering and surface queries; ground is textured geometry with generated scatter, not a terrain model | SRTM source notes in `terrain-dem/README.md`; OSM ODbL in `maps/LICENSES.md`; Poly Haven CC0 in `textures/README.txt` | Mixed data, authored code geometry, and texture art. Water level is sampled from terrain. Inspect banks, regional transitions, and terrain/road contact in-game. |

Do not treat this inventory as a realism pass. Mark visual fidelity `UNVERIFIED` until the browser review records gameplay-distance and close views under the actual lighting.


## Visual-pass-02 shoreline note

Battle Royale lakes currently use three procedural material rings for wet, damp, and dry bank coloration around circular water meshes. This is a useful color/material cue but not shoreline mesh shaping, depth blending, or a photoreal water solution. Rivers and OSM waterway banks still require a dedicated visual treatment and in-engine inspection.


## Visual-pass-03 canopy note

Battle Royale tree crowns use instanced low-poly icosahedron/dodecahedron lobes with variation and procedural trunks/branches. This is a silhouette improvement only; foliage remains procedural and low-detail, with no authored tree models, leaf-card PBR atlas, wind response, or visual LOD acceptance yet.


## Visual-pass-04 rock note

Battle Royale boulder instances now use seeded displaced subdivided icosahedron geometry for irregular silhouettes. This is procedural mid-distance detail; no hand-authored fractured-rock asset pack, close-range geology, erosion/strata shader, or visual acceptance capture is provided yet.


## Visual-pass building interior detail note

Procedural interior shells now include ceiling finish, low-emissive ceiling fixtures, baseboard trims, service conduit/distribution boxes, and door hinge hardware. This is added dressing over the current generated interior; it is not authored photoreal interior architecture or a runtime acceptance pass.


## Visual pass 05 note

Lobby uses a responsive operation/map command-console presentation with four map identity cards and synchronized select controls. Map-scale fog and directional-light shadow frustum are adjusted for the BR map. Visual result and mobile viewport behavior are still UNVERIFIED until inspected in browser captures.

Lake water and three shoreline color bands now have city-specific palette values. They remain procedural color/material layers over circular lake meshes, not depth-aware or photoreal shoreline systems.


Character blockout now separates gear materials and small procedural details. The Rocketbox low operator remains UNVERIFIED as final human art; weapon hand socket and offhand grip are explicitly unverified, with no authored armed clip family or close-range human/face/finger detail pass.


Weapon skin tracking lists Indian service, arid, urban-night, and ceremonial target material zones in code. These are not yet implemented authored skin sets; status is `UNVERIFIED_MATERIAL_BLOCKOUT` and weapon art remains open pending model/socket and material review.

Vegetation profiles now vary procedurally by wet bank, cultivated/scrub, ridge, and urban zones (broadleaf/palm-like/dry canopy). No authored species pack, PBR leaf cards, wind, or visual LOD acceptance is included.

Lake meshes have a low-amplitude generated ripple normal for highlight breakup. It is static procedural surface detail, not a dynamic water or depth-aware shoreline system.

Procedural boulder meshes have subtle vertex-color face breakup for mineral/strata cues. No authored geology texture or close-range rock material pass yet.

Generated exterior shells have added drainage/downspout, expansion-course, window sill drip-cap, and plaster-weathering detail. Visual overlap and material response remain unverified; this is not a final authored architecture pack.

Battle Royale grass uses crossed tapered low-poly blade geometry instanced by material instead of cone-only blades. It remains procedural far-field cover, not authored foliage or a high-detail grass material pack.

Ground-cover scatter now uses clustered crossed-blade instances and sets actual visible counts to the number placed rather than full allocated budgets. This is a procedural low-poly system and still lacks authored grass/leaf texture assets, wind animation, and visual LOD review.

Battle Royale road ribbons add gravel shoulder, compacted base, and paved center bands in generated geometry. Road surfaces remain procedural planar ribbons, with terrain contact, road markings, close material fidelity, and bridge transitions still needing runtime review.

Rocky plateau and smaller ridge outcrops receive sparse low-poly instanced grass tufts to soften rock-to-ground transitions. This is procedural set dressing; close-range placement and visual fidelity are unverified.

Lake banks include sparse low-poly pebble/gravel instancing near the shore band. The placement is procedural and not coupled to authored shoreline geology or erosion geometry; floating/overlap remains visually unverified.

Lake water now uses a subdivided radial mesh with shallow-to-deep color gradient and low-strength static ripple normal. It remains circular and does not provide true depth-aware shoreline geometry, irregular water outlines, animated waves, or refraction; visual quality unverified.

Battle Royale tree, ground-cover, and rock scatter use deterministic map-key seeded random streams for repeatable captures. Other procedural building/world placement is not fully seeded yet; no screenshot baseline has been captured.

Road asphalt, compacted base, and shoulder colors vary by city. They remain procedural planar ribbons and require in-game material/terrain contact review.

Shadow penumbra, bias, normal bias, and depth range are configured by graphics quality and Battle Royale map scale. No browser performance or shadow-artifact acceptance capture yet.

Canopy materials now use a subtle generated normal detail layer to reduce smooth plastic-like highlights. It is not a real leaf texture atlas or authored foliage material; visual effect unverified.

Canopy crowns use per-vertex color variation and a low-strength generated normal map. They remain procedural low-poly shapes without leaf alpha cards, species-authored meshes, or wind response.

Ground cover now uses four crossed low-poly blade planes per geometry clump. It is procedural, not authored grass/leaf art, and still needs close-range visual and performance review.

Procedural shrub instances use per-vertex color variation for tonal breakup; they remain low-poly generated geometry without authored branch/leaf texture assets.

Crossed grass blade geometry uses vertex-color height/tonal variation across its material variants. It remains procedural low-poly grass with no leaf/grass texture atlas or authored asset pack.

Grass blades use generated low-strength normal detail and per-vertex tonal variation. No authored grass/leaf atlas, alpha-card asset, or close-range visual acceptance yet.

Procedural rock instances use generated low-strength normal detail plus geometry displacement and vertex color. No authored fractured-rock texture pack or close-range rock art review.

Shoreline pebble instances use per-vertex tonal variation for gravel breakup. Still procedural low-poly shore dressing; no authored geology pack or close-range visual acceptance.

Procedural shrubs use a low-strength generated normal detail and per-vertex color variation. They remain low-poly geometry without authored leaf/branch textures or model pack.

Procedural tree trunks use vertex-color bark variation on shared instanced geometry. No authored bark texture, knots, roots, or species-specific trunk asset yet.

Procedural rock instances use generated roughness breakup plus normal and vertex-color layers. This is not an authored geology texture or final close-range rock art; visual result unverified.

Road surfaces have generated asphalt grain roughness/low-strength normal detail layered over city-specific ribbon bands. They remain planar code-generated ribbons and need in-engine material and terrain contact review.

Interior shells have tiled floor bands and entry/wall-edge contrast details alongside ceiling, fixture, trim, and service dressing. Still procedural shell art, not authored photoreal interiors; runtime visual/collision review needed.

Interior service conduit runs include spaced clamp-ring detail. Procedural embellishment only; runtime close-range overlap and lighting remain unverified.

Foliage instances expose intended LOD distances by quality preset (240/360/480 m), but no actual mesh LOD swap or transition is wired yet.

Rock instances expose intended LOD distance metadata by quality preset (220/300/380 m), but no actual LOD mesh transitions are implemented yet.

Shore pebble instances expose intended LOD distances by quality (100/140/180 m), but no actual LOD transition/culling is wired.

Canopy instances carry deterministic wind-phase and biome-specific wind amplitude metadata, but shader deformation/actual wind animation is not implemented yet.

Canopy crown materials use generated roughness breakup with vertex colors and normal detail. No authored leaf atlas/translucency or species-specific foliage PBR yet.

Lake water uses generated spatial roughness variation with city color, shallow/deep gradient, and static ripple normal. No wave simulation, depth-aware shore blending, refraction, or irregular outline rendering.

Subdivided radial lake surface includes UV coordinates for generated water roughness/normal maps; dynamic waves, refraction, and depth-aware shoreline blend remain absent.

Wet/damp/dry lake bank bands use a generated low-strength normal detail map. It remains static procedural material, not authored wet-silt or sediment PBR; shoreline shape and visual seams unverified.

Lake water specular/environment response is configured with reduced environment intensity and muted specular tint; actual render appearance across backends/lighting remains unverified.

Interior shell adds flush floor tile joints and restrained plaster repair/material patches. This is procedural dressing and remains visually/collision unverified in browser.

Downspout bases have drain elbow and splash pad detail. Procedural addition; actual ground contact, shell overlap, and close-range appearance remain unverified.

Forest placement reserves deterministic coarse 180 m cells to limit excessive overlapping tree clumps. Density and natural grouping still need visual review; this is not a true foliage ecology/collision system.

Ground cover uses deterministic 24 m spacing cells to limit repeated local clumps; true terrain/plant ecology and visual density remain unverified.

Forest placement reserves local 64 m clump cells and coarse 180 m cells to limit duplicate/overlapping tree patches. Density and natural forest grouping remain unverified.

Rock scatter reserves local 36 m cells to reduce repeated/overlapping boulders. Size-aware collisions, natural outcrop groupings, and visual density remain unverified.

Rock scatter count and attempts scale by graphics preset (Ultra/High/Medium: 520/360/220). Device performance and final visual density are unprofiled.

Forest scatter is bounded to 4× candidate attempts and stops when accepted tree capacity is reached, avoiding excessive generation work in sparse urban regions.

Ground-cover scatter is bounded to 2× candidate attempts and directly tracks accepted blades, reducing worst-case generation time when terrain/water/urban masks reject samples.

Rock scatter uses an explicit quality-scaled candidate attempt cap of eight times the accepted budget, keeping procedural generation bounded in sparse areas.

Shoreline gravel instance budget scales by quality preset (1600/1000/600) and caps per-lake scatter; device performance and edge density remain unprofiled.

Crossed grass blade instance capacity is sized from the quality preset's ground-cover count to avoid a fixed oversized buffer on mobile.

Shrub instance capacity is explicitly 28% of the quality-dependent ground-cover sample budget, rather than a separate fixed maximum.

Procedural tree branches use vertex-color tonal variation; no authored branch/root mesh family or species-specific model pack.

Ground cover has deterministic wind phase and city-specific intended amplitude/speed metadata; actual blade wind animation is not wired yet.

Rock scatter metadata includes a deterministic low wind phase/amplitude hint for future attached vegetation effects; the rock meshes themselves remain static.

Procedural crown and crossed grass planes render double-sided to reduce camera-facing culling artifacts. This is not authored volumetric foliage; overdraw and shadows remain unprofiled.

Ground cover carries shared wind parameters for a future shader pass; no actual grass vertex deformation or animation is active.

Ground-cover geometry includes explicit local bounds and uses instanced frustum culling. Verify foliage does not pop at camera edges in browser.

Instanced tree crowns, trunks, and branches compute bounds and enable frustum culling; browser view-edge/shadow popping needs review.

Rock and rocky ground-cover instance batches compute bounds and enable frustum culling; view-edge/shadow pop behavior still needs browser review.

Dense tree crown and branch shadows are disabled on Medium and enabled on High/Ultra. This quality/performance tradeoff needs lighting and contact-shadow review in browser.

Shrub batches compute bounds and use frustum culling; cast shadows are disabled on Medium and enabled on High/Ultra. Browser edge and shadow transition review remains required.

Procedural boulder cast shadows are disabled on Medium and enabled on High/Ultra; shadow/contact appearance and performance are not yet browser-verified.

Rock-edge grass tufts use vertex-color breakup and double-sided rendering; they remain low-poly procedural forms rather than authored crack vegetation.

Shrub batches expose intended LOD distances by graphics quality (120/170/220 m), but no actual mesh LOD transition is active.

Forest density acceptance scales by quality (Ultra 100%, High 82%, Medium 62%) for mobile performance. Visual density still needs screenshot/device review.

Rock scatter density scales by graphics quality (Ultra 100%, High 78%, Medium 55%); device performance and visual density remain unprofiled.

Grass/shrub scatter density scales by quality (Ultra 100%, High 78%, Medium 55%); visual density and performance have not been measured.

Ground cover declares intended near/mid/far representation and distances, but no actual mesh/material LOD switch is implemented.

Rock batches declare intended near/mid/far representation and distances; no actual rock LOD asset switching is active.

Tree crown batches declare near/mid/far LOD representation and distance metadata; actual mesh density/horizon silhouette transitions are not implemented.

Ground-cover batches record quality-specific near-detail budgets for future LOD selection; metadata currently has no rendering effect.

Ground-cover wind metadata includes city-specific direction vectors, but no actual wind animation is applied.

Procedural boulders use flat-shaded facets with geometry displacement and generated normal/roughness/color layers. No authored photoreal rock pack or hero-rock capture.

Procedural rock materials include coarse generated weathering-stain roughness breakup; no authored mineral/lichen/strata textures or erosion material.

Lake bank materials include generated sediment-grain roughness breakup, alongside city palette and low-strength normal detail. Not a true wet-silt PBR or depth-aware shoreline system.

Wet lake-bank material has patch roughness and a subtle low-sheen response distinct from damp/dry bands. No real wetness mask, puddle/reflection blend, or depth-aware waterline.

Canopy species/profile and lobe variations use a dedicated map-key seeded stream separate from accepted tree placement for repeatable comparisons.

Fractured rock geometry family is seeded by map key for repeatable city visual review; no authored geology assets are included.

Shoreline pebble scatter uses a dedicated map-key deterministic seed stream for repeatable city captures; visual floating/intersection remains unverified.

Ground-cover render batches consolidate wind phase/amplitude/speed/direction and intended LOD/quality metadata. No active wind deformation or LOD switching yet.

Rock batches carry wind metadata explicitly scoped to attached vegetation only; rock geometry remains static and no shader consumes this metadata yet.

Procedural boulder batches identify themselves as mid-distance forms and carry `UNVERIFIED_PROCEDURAL_ROCK`; they are not approved hero assets.

Procedural canopy batches identify as low-poly non-hero foliage and carry `UNVERIFIED_PROCEDURAL_FOLIAGE` art status.

Procedural crossed-blade grass batches carry `UNVERIFIED_PROCEDURAL_GROUND_COVER` art status and are not final authored foliage.

Building prefab diagnostics distinguish authored base with procedural detail from unverified procedural interior shell; final architecture art status remains unverified.

Building quality status is split by exterior and interior; imported exterior models remain unverified, and generated interiors remain procedural/unverified.

Procedural actor blockout adds distinct helmet shell, liner padding, visor seal, and edge trim. It remains a blockout; final human anatomy, face/neck/hands, rig, and authored animation still fail the art target.


## Character/weapon procedural detail pass

Operator fallback: added separate plate/cloth, webbing, pouch, boot, helmet hardware, and strap details/materials; remains primitive low-poly blockout, not realistic character art or a reviewed rig/animation.
Weapon fallback: added distinct metal/polymer/rubber/wood/rail/muzzle/optic material zones and family-specific small parts; remains procedural fallback and must never be reported as final realistic skin/model. The asset diagnostics continue to expose fallback status.

Forest LOD implementation: separate near/mid/far low-poly canopy instance groups, camera-distance visibility switch, and reduced mid/far crown scale/density. Approximate global camera distance; not per-cell streaming. Tree trunks/branches remain shared procedural mesh group. Visual performance and appearance unverified.

Rock LOD: separate near/mid/far instanced boulder groups, reduced density/scale with distance, camera-driven visibility controller. Global camera distance approximation; procedural geometry remains unverified and not close-range hero asset.


## Weapon visual pass 01 note

Procedural fallback weapons now have differentiated secondary details for each family. They remain blockout meshes; no final authored models, validated 4-skin material sets, source/license records, or hand/ADS alignment acceptance is claimed.
