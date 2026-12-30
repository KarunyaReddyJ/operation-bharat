# Operation Bharat Realism and Gameplay Reliability Plan

This is the current implementation record and review brief. Read it with `REALISM_STANDARD.md` and the relevant art skill before changing a visible model family.

Use [`reference-gap-review.md`](reference-gap-review.md) as the explicit visual comparison with the user's second image.

## User-approved constraints

- Bundle freely redistributable authored assets locally. Accepted licenses are CC0, CC-BY, and MIT.
- Ground the fictional Indian composite map in real elevation and water data, then tune routes for gameplay.
- OSM roads may use ODbL with visible attribution and share-alike obligations.
- Keep game logic, simulation, UI state, collision, and animation selection code-owned. Prefer authored models for visible graphics.

## Implemented

- Corrected Rocketbox to UAL animation retargeting in `src/actors.js`, mapping visible target bone names to the actual source rig bone names.
- Kept Battle Royale boarding actors inside the aircraft and added a boarding camera tied to the flight transform in `src/main.js`.
- Wired local authored GLBs for all weapon catalog entries and Battle Royale ground loot through `src/weapons.js` and `src/maps.js`.
- Added a licensed authored utility 4×4 model and retained the existing rover model. Vehicle behavior and sockets remain code-owned; the utility wheels are static geometry.
- Added local SRTM elevation crops and OSM major-road/water geometry for Hyderabad, Mumbai, Bengaluru, and Delhi. Terrain sampling blends data relief with gameplay-authored shape; OSM water is included in water queries.
- Added local Rapier physics for static-world ray queries and gravity-driven RPG projectiles. Dynamic doors and vehicles continue to use code-owned bounds checks.
- Added player-position-driven interior shell switching, moved bazaar furniture inside its footprint, gave player-blocking shop fixtures matching collision, and moved bazaar loot clear of shelves.
- Aircraft boarding now uses an eye-height anchor and hides the operator mesh while aboard because the bundled aircraft is exterior-only and has no finished cabin interior.
- Added automated open-door capsule sweeps for all seven building families and a bazaar loot/furniture overlap check.
- Replaced conservative rotated-building AABB collision with oriented boxes for player sweeps, ray tests, and Rapier static colliders; the rotated-wall regression test covers that contract.
- Added Playwright mode/relaunch and all-city placed-door/loot checks plus a GitHub Actions workflow for push, pull request, manual, and nightly runs.
- Added asset register and source/license records, including the OSM attribution shown in the game menu.
- Fixed model fitting for authored weapons and added resilient procedural fallback behavior when an asset fails to load.
- Added runtime weapon diagnostics distinguishing authored-model loading, authored model loaded, and visible procedural blockout; authored model stats (mesh/material/triangle counts) are exposed for QA. Asset load failures now warn explicitly.
- Added actor diagnostics labeling the bundled Rocketbox low GLB as an unverified low-baseline character and the code-built operator as an unverified blockout; asset failure no longer silently presents it as final art.
- Extended the E2E test snapshot to expose weapon asset diagnostics and assert the character's low-baseline status is not reported as visually verified.
- Extended artifact verification to enforce unique weapon ids and distinct authored asset paths, and check source/license entries for the locally bundled weapons and sniper credits.

## Visual world pass 01 — code changes

- Battle Royale ground now samples the active city and terrainRegionAt for each terrain vertex, applying distinct Hyderabad Deccan, Mumbai coastal, Bengaluru plateau/garden, and Delhi ridge/plain palettes over the existing Poly Haven PBR micro-surface. A stable low-frequency modulation breaks large flat tint regions. Runtime metadata explicitly states this is a procedural color-mask layer, not authored per-biome PBR texture blending.
- Tree and ground-cover scatter now use region-specific density gates and reject sampled water. Scrub and lake margins are greener/denser; exposed granite, cultivated land, and urban/industrial terrain are more open. Ground cover scales are smaller on ridge zones.
- Rock scatter now uses three instanced silhouette families (dodecahedron, subdivided icosahedron, octahedron) with restrained material variation. Placement is limited to granite ridge/rocky plateau masks and excludes water; collision bounds remain separately registered. This reduces per-rock draw calls compared with the previous 520 individual meshes, but these are still procedural low-poly rock forms, not authored fractured geology.
- scripts/verify-artifacts.mjs checks all four city palettes, terrain-region color application, biome density gating, water exclusion, and instanced rocky-biome scatter.
- Scope is an honest visual step, not a realism pass: shared aerial PBR maps remain the micro-detail source; foliage is still procedural clustered-sphere canopy plus low-poly shrub/grass/rock; no authored tree pack, near-field fractured rock meshes, shoreline wet-silt PBR transition, or high-quality operator replacement shipped in this increment. Visual fidelity remains UNVERIFIED pending browser captures.

## Remaining review items

- Browser runtime review is still required for all mode launch flows, animation posture, camera placement, terrain seams, authored model scale/materials, weapon attachments, shell visibility from inside, and furniture collision. The artifact verifier cannot establish visual quality.
- Expand the regression suite as new modes, building families, vehicles, and interactions ship. A screenshot artifact and data-level checks do not replace human visual review; add stable visual baselines only on a pinned browser/OS runner.
- Buildings, characters, and much of the foliage still rely on the pre-existing asset families. Review them at gameplay and close range before calling the game hyperrealistic; replace any family that does not meet the target with an authorized authored model.
- The new utility vehicle's wheels are not separately animated. Replace or rig them if visual review shows this harms motion readability.
- Check OSM road overlap against hand-authored roads in each city and tune routes to preserve intended gameplay lanes.
- Replace the exterior-only cargo plane with a licensed model containing a usable cabin or author an interior-compatible variant; verify the first rendered boarding frame from both camera settings.
- Rapier is loaded from a local split bundle. Review the resulting chunk cost and configure further code splitting or a worker if it causes unacceptable load time on target devices.

## Change and review rules

- Read existing source, model licenses, and the applicable family skill before editing.
- Keep gameplay and simulation behavior in code. Do not use visual model assets to encode game rules.
- Add or replace visible art with authorized authored models when available; inspect actual model orientation, scale, rig, materials, and clips before wiring it.
- Do not claim hyperrealism or a visual pass from filenames or a successful build. Mark runtime visual claims `UNVERIFIED` when no browser evidence exists.
- After each fix, cite the source path and explain the behavior that changed. Run only checks needed to verify the requested changes.


## Visual world pass 02 — bank material transition

- Battle Royale lakes now use three separately roughness-calibrated annular bank bands (dark wet margin, damp earth, dry mineral shore) and a lower, less mirror-like water surface. This is an authored visual transition approximation around the existing gameplay lake circles; it does not add real shoreline geometry, depth-dependent shader blending, OSM riverbank materials, or photoreal water. Runtime seam and waterline review remain required.


## Visual world pass 03 — canopy silhouette variation

- Replaced the BR tree crown's identical low-segment sphere instances with low-poly icosahedron/dodecahedron crown variants and varied lobe rotations, while keeping trunks and branches instanced. This improves silhouette irregularity and draw-call efficiency but remains procedural low-poly vegetation, not creator-authored tree assets or photoreal leaf cards.
- The existing map's procedural foliage now has a less uniform silhouette family. No claim is made for close-range leaf geometry, species-authentic branch structure, wind animation, or LOD transitions; those remain open.


## Visual world pass 04 — irregular boulder geometry

- Battle Royale mid-distance boulders now use seeded displaced subdivided icosahedron geometry with asymmetric radial/vertical distortion and per-vertex variation, instanced across three geometry/material families. This adds a less regular broken-rock silhouette and keeps scatter hydrology-gated; the gameplay collision bounds remain conservative AABBs. These are procedural mid-distance forms, not hand-authored hero rock meshes or a true geological material/erosion pipeline.
- Current World work improves region color, canopy silhouette variation, mid-distance rock form, and lake shore color bands. The remaining large gaps still include authored photoreal character/weapon material skin families, authored foliage, true blended biome texture sets, shoreline mesh/depth transitions, interior architecture realism, aircraft cabin, and verified in-engine captures.


## Building visual pass 01 — interior finish layer

- `src/buildings.js` now adds ceiling soffits, restrained ceiling diffuser fixtures, baseboard trims, vertical service conduits/distribution boxes, and door hinge cylinders to the generated interior shell. These are presentation details over the existing navigable shell and are not a replacement for authored interior architecture, room-specific prop kits, physically correct light baking, or collision/visual browser review. Treat them as a near-term interior readability improvement, not a photoreal building pass.


## Visual pass 05 — presentation, atmosphere, and architecture dressing

- Reworked the lobby into a command-console layout with distinct operation cards, four selectable city identity cards, deployment metadata, responsive layout, and an honest visual-status note. The selected map card stays synchronized with the actual map selector; gameplay mode values and launch controls are preserved.
- Added interior ceiling, low-emissive fixture, baseboard, conduit, and hinge dressing to generated building shells. This adds room depth cues but remains procedural architecture rather than authored photoreal interiors.
- Tuned map-scale fog ranges and the directional-light shadow frustum separately for Battle Royale's 8 km map and small arenas. This is a render configuration improvement, not proof of shadow quality or performance.
- Verifier now checks lobby city selection, building finish details, and map-scale atmosphere/shadow setup. Browser screenshots and interactions still required.

- Lake water and wet/damp/dry bank material colors now vary by city to reinforce local coastal, plateau, and dry-capital environment identity. This remains a palette treatment over circular lake geometry; it does not implement actual shoreline profile, water depth, or river-specific material blending.


## Character presentation pass 01 — blockout gear separation

- Added separate low-detail material zones for plate panels, webbing, pouch fabric, helmet hardware, boot sole/laces, and attached kit details to the procedural fallback. These improve readability of the gear silhouette but do not turn the Rocketbox low model or capsule fallback into a high-fidelity final operator.
- The loaded operator weapon mount now exposes `UNVERIFIED_LOW_BASELINE_HAND_ALIGNMENT` and `offhandGripVerified: false`; a right-hand bone parent is not sufficient evidence that all weapon-class grips, offhand foregrips, muzzle direction, or animation posture are correct.
- Full character compliance still requires a better licensed human model, authored armed clips/weapon-class coverage, true finger/face detail, and in-engine hand/grip captures.


## Weapon skin production tracking

- `src/weapons.js` now exports `WEAPON_SKIN_STATUS` inventory for Indian service, arid, urban night, and ceremonial material-zone targets. Every target is explicitly `UNVERIFIED_MATERIAL_BLOCKOUT`; this does not imply the current GLB meshes already support four complete skins. Actual weapon compliance still needs a distinct authored material set per gun, fixed verified muzzle/sight/hand sockets, close/gameplay views, and a skin selector that applies those materials.

- E2E snapshots now expose actor art quality, weapon socket quality, and offhand-grip verification. The test asserts the current low-baseline character and hand alignment remain unverified, preventing a skeleton parent relationship from being treated as final animation/grip acceptance.

- Procedural vegetation placement now chooses a broadleaf, palm-like, dry-canopy, or urban-tree silhouette profile by ecological region, alongside varied crown geometry and rotations. These are stylized procedural forms—not true species-authored assets, leaf-card systems, wind animation, or final foliage art.

- Lake surface now receives a low-strength procedural ripple normal texture to break up highlights; city-specific water and bank palette remains. This is static, generated normal detail only, not dynamic wave simulation, shore depth blending, or physically based water optics.

- Procedural fractured boulders now have restrained per-face vertex-color variation based on normal orientation, height, and stable vertex index to suggest mineral/strata breakup. This is a low-detail visual cue, not a geology texture or photoreal surface shader.

- Generated building exteriors now add downspouts, a floor-course/expansion seam, window sill drip caps, and restrained plaster-weathering trim. These add scale cues and shadow-catching relief, but exterior GLB shells remain the authored base and all procedural additions still need in-game overlap/material review.

- Replaced cone-only Battle Royale grass with crossed tapered blade geometry, instanced by material. This improves the ground-cover silhouette at distance while staying cheap; it is still low-poly procedural vegetation, not a textured grass/leaf asset system or close-up foliage.

- Ground cover now creates three crossed blade instances per accepted sample and compacts instance counts to actual accepted placements, fixing over-allocated grass/shrub buffers from the earlier density-gated scatter. This improves local clump silhouette and avoids rendering unused instance slots; still procedural low-poly cover.

- Battle Royale road ribbons now use three visual cross-section bands: gravel shoulder, compacted base, and paved center. This improves material depth and edge definition but remains code-generated flat ribbon geometry, not authored road models, cambered terrain-following mesh, or a close-range asphalt texture set.

- Added subdued continuous edge markings alongside existing centerline dashes to improve road read from the drop camera and ground level. Road width, terrain conformity, and marking visibility still need in-game inspection; it remains code-generated ribbon art.

- Sparse low-poly grass tufts are now instanced around smaller rocky-plateau and ridge outcrops to soften the boulder-to-ground transition. They remain procedural and are not a true crack/talus ecology mesh; close placement, shadows, and collision clearance require browser review.

- Lake shore bands now receive sparse instanced gravel/pebble scatter near the wet/damp transition rather than a smooth empty ring. Pebbles are still low-poly generated forms, and the visual scatter is not coupled to a true shoreline elevation/erosion mesh; browser review is needed for floating/intersection issues.

- Lake water is now a 12-ring radial mesh with city-tinted shallow edge and darker deep-center vertex color interpolation, plus a restrained static ripple normal. This improves the visual cue of depth but remains a circular flat surface and ring bank approximation; it does not follow the actual irregular hydrology outline, use depth-buffer shoreline blending, or simulate waves/refraction.

- Battle Royale forest, grass/shrub, and rock scatter now use separate deterministic map-key seeded random streams. This makes world visuals reproducible for browser screenshots and regression comparisons rather than changing every launch. Building placement and other non-BR procedural systems may still need seed audits.

- Road asphalt, compacted base, and gravel shoulder tones now vary by city in addition to the terrain and lake palette. This gives Mumbai coastal roads, Bengaluru plateau routes, Deccan and Delhi dry roads distinct authored color identities while remaining procedural flat ribbon geometry.

- Directional shadow radius, normal bias, bias, and camera far plane now respond to graphics preset and 8 km map scale. This is a configuration pass only; cascade shadows, actual contact/foliage shadow captures, acne/peter-panning, and low-device performance remain unverified.

- Added a very restrained generated foliage normal texture to the instanced canopy material family to break the smooth highlight response. It is a stylized micro-normal pattern on procedural crown geometry, not a proper leaf albedo/normal/alpha atlas or authored tree PBR pack.

- Canopy crowns now have deterministic vertex-color variation by crown family and height/normal cues, alongside the subtle generated normal map. This is still stylized procedural foliage and not a proper leaf atlas or authored species model.

- Ground-cover clump geometry now has four crossed tapered blade planes rather than two, with seeded placement and compact instanced counts. This helps volume at a distance but remains low-poly procedural grass and has not been judged at close range.

- Shrub instances now use vertex-color tonal breakup based on height and stable vertex pattern, reducing the uniform single-color low-poly appearance. This remains a procedural shrub mesh and does not replace authored branch/leaf geometry or a foliage material atlas.

- Crossed grass blades now have per-vertex height/tonal variation across material variants, helping the clumps read less like uniform flat green triangles. This remains generated low-poly grass, not a texture/alpha-card or authored plant asset pipeline.

- Grass material has a subtle generated normal stripe texture at low strength to break specular uniformity, paired with vertex color breakup and crossed blade geometry. This is still an art approximation and not authored grass/leaf PBR textures; visual effect and aliasing remain unverified.

- Irregular procedural boulders now have a low-strength generated normal stripe detail in addition to displaced geometry and vertex-color variation. This adds a restrained micro-surface cue but is not real fractured-rock PBR/strata texturing or close-range geology art.

- Shoreline pebble geometry now has per-vertex tonal breakup based on face orientation and stable vertex variation, helping gravel read less like one uniform color. Pebbles remain generated low-poly instances rather than authored shoreline geology.

- Shrub material now uses a low-strength generated normal pattern in addition to per-vertex tonal breakup. This is a small stylized surface-response cue, not a real branch/leaf PBR atlas or authored shrub model.

- Instanced tree trunks now use a shared bark geometry with restrained vertex-color stripe/radial variation, so the generated cylinder trunks are less uniform. It remains procedural bark detail and does not add authored bark UV textures, knots, roots, or species-specific trunk forms.

- Rock materials now include generated roughness breakup patches in addition to displaced geometry, vertex colors, and low-strength normal detail. This adds small highlight variation, but is still a generated procedural texture rather than authored mineral/strata PBR and may alias at distance; browser review needed.

- Road materials now include a generated asphalt-grain roughness/low-strength normal map shared with the compacted base and shoulder. This is micro-detail over planar road ribbons and is not a physically layered road asset, crack/puddle system, camber, or terrain-conforming authored mesh.

- Building interiors now include contrasting tiled floor bands and entry/wall-edge details in addition to ceiling, lighting, trim, and service dressing. These are procedural shell embellishments; the real interior art still needs authored furniture/room kits, proper materials, and camera/collision acceptance.

- Interior service conduits now include spaced clamp rings, adding small hardware detail and shadow cues. This remains procedural detail; close camera clipping, placement, and lighting are not browser-verified.

- Foliage instances now expose quality-aware intended LOD distances in userData (240/360/480 m) for runtime/profiling and later LOD implementation. This metadata does not implement an actual mesh swap or culling transition; LOD behavior remains open.

- Rocky outcrop instances expose intended quality-aware LOD distances (220/300/380 m) for later LOD/culling and profiling. No actual rock LOD swap is currently implemented; these are metadata only.

- Shoreline pebble instances expose intended LOD distance metadata by graphics preset (100/140/180 m) for future culling and performance work. No actual pebble LOD swap or culling is implemented yet.

- Canopy instances expose deterministic wind-phase seed and biome-specific intended amplitude metadata (stronger on moist margins, lower on ridges). This is groundwork for a later GPU wind deformation pass only; no actual foliage animation is applied yet.

- Canopy materials now include a generated roughness breakup layer in addition to vertex-color and normal detail, helping the procedural crowns avoid one uniform smooth response. This is stylized procedural material detail, not real leaf translucency, alpha cards, authored species PBR, or wind motion.

- Lake water now has spatial roughness variation layered with city palette, shallow/deep vertex color, and low-strength ripple normal. This is a static generated material approximation; actual wave motion, refraction, depth buffer blending, and irregular hydrology outlines remain open.

- The subdivided radial lake mesh now includes UV coordinates so its generated roughness/normal material maps can be sampled consistently. This enables the static water material layers but does not add wave/refraction/depth-aware shoreline rendering.

- Wet, damp, and dry shoreline bands now receive a low-strength generated normal texture to add subtle surface response across the shore transition. This remains static procedural bank material and does not create physically modeled wet sand, sediment, or water-edge deformation.

- Lake water material now uses restrained environment/specular intensity and a muted highlight tint to avoid an overly mirror-like blue plastic look under the current scene. This is a parameter calibration hypothesis; only in-engine capture can validate it across HDRI/daylight and WebGPU/WebGL.

- Interior floor slabs now have flush tile-joint strips, and room walls receive restrained plaster repair patches/material breakup. These are generated dressing details; actual close camera appearance, floor contact, and wall collision/visibility remain unverified.

- Exterior downspouts now include a drain elbow and small splash pad at grade. This adds a construction/ground-contact cue, but the procedural geometry still needs close inspection for model bounds, overlap with the imported shell, and whether the pad sits on actual terrain.

- Forest tree placement now uses deterministic coarse 180 m cell reservation to reduce same-cell overplanting and obvious overlapping clumps. This is a spacing heuristic, not full canopy collision/cluster ecology; browser captures are still needed to tune density and natural grouping.

- Ground-cover scatter uses a deterministic 24 m local spacing cell to reduce duplicate grass/shrub placements and overly dense repeated clusters. This is a basic spacing heuristic, not terrain-aware plant collision or full ecological distribution; browser captures must tune it.

- Forest placement now reserves local 64 m clump cells in addition to a coarser 180 m cap, limiting same-patch overplanting while retaining wider tree spacing. This is a deterministic procedural grouping heuristic, not true ecology/plant collision; actual density must be tuned from browser screenshots.

- Rock scatter now reserves 36 m local cells to reduce duplicate boulder placements and visibly intersecting clumps. This is a simple spacing heuristic; size-aware overlap, slope-aware geology, and natural outcrop grouping still need browser review.

- Rock placement budget now scales with graphics quality (520/360/220) and limits scatter attempts proportionally, rather than always generating the Ultra count. This reduces low preset work; actual frame time, draw calls, memory, and visual density still need device/browser profiling.

- Forest scatter now bounds candidate attempts to four times the requested tree count and exits once the accepted instance budget is reached. This prevents an unbounded loop in sparse/urban regions; density distribution still needs visual tuning.

- Ground-cover scatter now bounds candidate attempts to twice the requested sample count and tracks accepted blade placements directly, preventing excessive generation when water/urban masks reject candidates. This is a generation-work bound, not a guarantee that the target density is reached.

- Rock scatter now has an explicit quality-scaled candidate attempt cap (8× accepted budget), improving predictability in sparse terrain. Density still depends on region masks and will need visual tuning and runtime profiling.

- Shoreline gravel instance count now scales by quality (1600/1000/600) and distributes a capped per-lake budget. This reduces low-preset shore scatter work; water-edge visual density and runtime still need profiling.

- Crossed grass blade instance capacity now scales explicitly with the quality-dependent ground-cover count, keeping the buffer budget bounded to accepted placement scale. This is a capacity/performance safeguard, not an LOD or density validation.

- Shrub instance capacity is now an explicit 28% of the quality-dependent ground-cover count. This aligns buffer allocation with the configured budget, though actual placed shrubs are still fewer when masks reject candidates.

- Instanced tree branches now use shared vertex-colored geometry with radial/stripe variation to reduce uniform cylinder appearance. Branch geometry remains procedural and is not a species-authored branch/root system.

- Ground-cover instances now expose deterministic wind phase and city-specific intended amplitude/speed metadata (higher coastal movement for Mumbai). This is data for a later GPU/vertex deformation pass only; grass currently remains static.

- Rocky biome instances expose deterministic low-amplitude wind metadata to support a future shared foliage shader/animation pass. No deformation is applied to rock geometry; this metadata is reserved for vegetation/scene effects and must not be interpreted as animated boulders.

- Thin crown and grass planes now use double-sided materials to avoid disappearing when their low-poly silhouettes rotate away from the camera. This is a rendering robustness fix, not a replacement for volumetric/authored leaf geometry; overdraw and shadow behavior need profiling.

- Grass instances now carry a shared wind-parameter vector for later shader integration. The current geometry is still static; adding a uniform and metadata alone does not animate foliage or establish wind compliance.

- Ground-cover instance geometries now carry explicit local bounds and enable frustum culling, avoiding a potential always-rendered large grass batch. This is a culling/performance change; it needs browser capture and edge-of-camera regression to ensure bounds do not pop foliage.

- Tree crown, trunk, and branch batches now update instance matrices/bounding spheres and enable frustum culling, reducing off-camera rendering. Verify culling at view edges and with shadows in the browser to catch popping or oversized batch bounds.

- Rock and rocky ground-cover instanced batches now update bounds and enable frustum culling. This should reduce off-camera work; browser view-edge and shadow-culling regression is required before claiming it is artifact-free.

- Dense tree crown/branch shadow casting is disabled on Medium and enabled on High/Ultra with a quality budget annotation, reducing mobile shadow-map/fill work. This is a performance tradeoff; verify lighting consistency and ground contact at each preset before claiming visual acceptance.

- Shrub instances now compute bounds, enable frustum culling, and disable dense cast shadows on Medium quality while retaining them at High/Ultra. This reduces mobile rendering cost; verify edge popping and ground contact/shadow transitions in browser.

- Procedural boulder cast shadows are disabled on Medium and retained at High/Ultra, with explicit quality shadow-budget metadata. This trades some contact fidelity for mobile performance; actual lighting and rock grounding must be captured and reviewed.

- Rocky crack grass now uses vertex-color breakup and double-sided rendering to keep sparse tufts visible around boulder edges. It remains a low-poly procedural cone tuft and not a true crack vegetation model/asset.

- Shrub instances expose intended LOD distance metadata (120/170/220 m by quality). No actual shrub LOD swap or culling distance transition is wired yet; this is profiling/implementation groundwork only.

- Tree acceptance density now scales by quality (Ultra 100%, High 82%, Medium 62%) to reduce foliage cost on mobile. Visual density and the intended quality differences require runtime capture and device profiling; this does not replace per-region masks or LODs.

- Rocky outcrop scatter density scales by quality (Ultra 100%, High 78%, Medium 55%) to reduce mobile render load. Visual density/rock readability must be reviewed at each preset; no actual performance profile has been captured yet.

- Ground-cover scatter density scales by graphics quality (Ultra 100%, High 78%, Medium 55%) alongside tree/rock density budgets. This should reduce mobile workload but the look of each preset and actual frame-time must be checked in browser/device.

- Ground cover now records intended near/mid/far representations (crossed blade clump, reduced density, terrain-color-only) and transition distances. These are metadata only; actual LOD meshes/material switching or culling is not implemented yet.

- Rock instances now record near/mid/far target representations (fractured boulder, instanced low-poly, terrain silhouette) and distance thresholds. This is planning metadata only; actual LOD asset transitions and terrain silhouette rendering remain unimplemented.

- Tree crown batches record intended near/mid/far representations (irregular crown cluster, reduced instance density, horizon silhouette) and distances. This is metadata only; no actual mesh density swap, horizon billboard, or LOD transition is implemented.

- Ground-cover batches now expose quality-specific near-detail budget metadata in addition to intended LOD representations, so future mesh-density switching can follow the current graphics preset. No actual LOD switch is implemented and the metadata has no runtime rendering effect.

- Ground cover now records a map-specific intended wind direction vector (coastal/Deccan/plateau variation) alongside phase/amplitude/speed. This remains static metadata; no animated wind effect is currently visible in-game.

- Procedural fractured boulder materials use flat shading to preserve crisp faceted silhouettes, alongside geometry displacement, vertex color, normal, and roughness breakup. This is a stylized low-poly rock solution, not photoreal fractured geology or authored hero-rock art.

- Fractured boulder materials add a coarse generated weathering-stain roughness map on top of faceted geometry and normal/vertex color. It suggests surface age at distance but remains procedural noise, not authored mineral stain, lichen, strata, or erosion PBR.

- Wet/damp/dry lake bank materials now use a generated sediment-grain roughness map in addition to city color and shoreline normal detail. This is a static texture approximation, not real wet-silt/sediment PBR, waterline blending, or physically shaped shoreline.

- Wet bank material now has patchy roughness variation and a slightly stronger low-sheen response than damp/dry shore bands. This suggests wet sediment without a true wetness mask, puddle/reflection blend, or depth-aware waterline shader; the effect remains unverified in render.

- Canopy profile/species and lobe variation now use a dedicated deterministic random stream separate from tree acceptance placement, so density changes won't shift every crown shape. Reproducibility is source-level; no browser visual baseline has been recorded yet.

- Fractured boulder geometry now derives its seed from the map key, keeping each city's rock silhouette family reproducible for visual comparisons. This is repeatability, not species/geology authenticity.

- Shoreline gravel and pebble scatter now uses a dedicated map-key seed stream so wet/dry shore dressing stays stable across captures. The placement is still procedural and needs screenshot-based floating/overlap review.

- Consolidated ground-cover wind parameters (phase, amplitude, speed, direction) and LOD/quality metadata on each render batch for future shader integration. These values are still inert metadata; the vegetation remains static and no actual near/mid/far switching exists.

- Rock batches now consolidate wind-phase metadata and explicitly mark the intended effect as attached-vegetation-only, avoiding a false implication that boulders themselves move. The metadata remains inactive until a future vegetation shader/animation uses it.

- Procedural rock batches now carry an explicit `UNVERIFIED_PROCEDURAL_ROCK` status and identify themselves as mid-distance forms, not hero assets. This keeps source diagnostics honest while the authored geology pack and close-up capture remain open.

- Procedural canopy batches now identify themselves as low-poly foliage, not hero assets, with `UNVERIFIED_PROCEDURAL_FOLIAGE` quality status. This is an honesty/diagnostic guard, not a claim that the vegetation meets authored realism standards.

- Ground-cover grass batches identify as procedural crossed-blade grass and carry `UNVERIFIED_PROCEDURAL_GROUND_COVER` status. This makes the quality boundary explicit; it does not pass the authored grass/leaf PBR requirement.

- Building prefab metadata now distinguishes an authored exterior base from procedural additions and explicitly marks the generated interior shell as unverified. This avoids claiming final architecture compliance before camera, collision, and close-up material review.

- Building status now reports exterior and interior quality separately: imported exterior bases remain unverified pending close visual review; generated interiors are explicitly procedural/unverified. This is a compliance-status clarification and does not add new authored architecture assets.

- The procedural fallback helmet now separates shell, liner padding, visor seal, and edge trim into distinct materials/geometries. This improves blockout readability only; it does not meet the required face/neck/finger anatomy or replace the low-baseline operator model.


## Character and weapon blockout detail pass 01

- Procedural operator blockout now separates cloth plate panels, MOLLE-like webbing strips, pouches, boot soles/laces, helmet hardware, and straps into additional material zones. It remains low-poly primitive geometry; no claim of realistic human anatomy, face, skin, cloth simulation, authored rig, or motion-captured animation.
- Weapon fallback geometry now separates metal, polymer, rubber, wood, rail, muzzle, and optic materials and adds family-specific sight, muzzle, rail, stock, and grip details. This is a more readable procedural blockout, not a final realistic weapon skin or verified authored model replacement. Existing diagnostics continue to label fallback as UNVERIFIED.
- The artifact verifier now checks for the new gear and weapon material zones, while visual quality remains UNVERIFIED pending browser captures and first-person review.

- Forest now builds independent near/mid/far instanced canopy groups with progressively reduced lobe scale and instance density, and a camera-distance controller switches visibility from the main render loop. This is a global camera-distance approximation (not per-cell streaming/LOD); trunks and branches remain a single shared high-density group and foliage is still procedural low-poly. Browser capture and performance acceptance are still pending.

- Rocky outcrops now also use separate near/mid/far instance groups populated from the same scatter and switched by the active camera through the shared LOD controller. Far bands reduce count and scale; the rock asset remains procedurally displaced low-poly geometry and the controller uses global distance from world origin rather than per-cell visibility. Visual captures and performance tests remain required.


## Weapon visual pass 01 — differentiated blockout detail

- Added distinct secondary form details to all six procedural weapon fallback families: rifle magazine/handguard/loops, shotgun pump/shell carrier, sniper cheek rest/bipod/bolt housing, SMG folded stock/magazine/vents, launcher shoulder pad/grip/optic/warning ring, and pistol trigger guard/grip/slide serrations/sights.
- These additions improve silhouette and material separation but do not satisfy final authored weapon art, skin families, asset licensing, hand socket/ADS/ground-loot alignment, or visual acceptance. Weapon runtime still labels procedural fallbacks UNVERIFIED.
