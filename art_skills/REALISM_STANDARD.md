# Shared Hyperrealism and Model Quality Standard

This is the mandatory visual-quality contract for every contributor creating, sourcing, integrating, or reviewing a visible 3D model in Operation Bharat. It applies to characters, weapons, vehicles, buildings, landmarks, props, foliage, terrain, and environmental set dressing. Read it together with the relevant domain skill.

For the concrete comparison against the user's landscape target, read [`reference-gap-review.md`](reference-gap-review.md). That review records what the reference shows, where the current screenshot falls short, and the evidence required before saying the game is close.

## Target and honesty

- Target grounded, high-fidelity photorealism at normal gameplay distance, with physically plausible scale, construction, surface response, lighting, wear, and silhouette. Fictional near-future equipment may be original, but its materials and mechanical details must still feel buildable.
- “Hyperrealistic” is an acceptance target, not a label to attach to simple geometry. A successful build, an asset filename, a detailed texture, or a static screenshot alone does not prove it.
- A procedural or low-poly fallback is a resilience/blockout path, never an equivalent final-quality model. Identify every fallback as such and report missing authored high-fidelity assets as a gap; do not silently lower the target.
- Preserve the project's intended art direction and readable gameplay silhouettes. Realism must not obscure team, role, weapon, route, or interaction readability.
- Treat the scene as a mixed asset pipeline. Imported GLBs, generated meshes, texture/material maps, terrain grids, sprites, and code-rendered effects are different artifact types; record which one is actually visible for every family. “Uses models” is not a project-wide claim unless every visible family is model-backed.
- Keep graphics and logic responsibilities separate: authored models/materials own visible form; scripts own state, movement, collision, interaction, spawning, and animation selection. Where a code-generated visual remains necessary, list it as procedural art and keep it out of the final realism pass until reviewed.
- For every close-range interaction, test the visible geometry and the player capsule together. The player must not enter counters, shelves, walls, doors, loot, vehicles, or the aircraft shell; each opening must have a measured clear path and collision must agree with the opening.

## Model and material requirements

- Prefer creator-authorized, source-verifiable GLB/glTF assets with real modeled forms and PBR metallic-roughness materials. For bespoke models, use clean, intentionally authored topology, correct normals/tangents, non-overlapping purposeful UVs, named parts, sensible pivots, and realistic physical dimensions.
- Use appropriate authored texture channels where the material needs them: base color/albedo, tangent-space normal, roughness, metallic, and ambient occlusion; add emissive, opacity, or transmission only when physically justified. Use sufficient texture resolution/texel density for expected camera distance, avoid obvious tiling, and ensure texture color spaces are correct.
- Build realism from silhouette and construction first, then layered geometry, material separation, edge treatment, fasteners/seams, decals, and restrained wear. Do not fake major depth or openings solely with painted rectangles, random noise, or color swaps.
- Use measured references for scale, proportions, and material response. Keep local visual variation and believable contact with ground/other models. Avoid floating parts, intersecting assemblies, unsupported details, and inconsistent weathering.
- Calibrate assets under the game's actual HDRI/daylight, exposure, tone mapping, shadows, and browser renderer. Check neutral lighting as well as the intended scene so a model does not depend on a single flattering light.
- Use a layered material strategy by spatial scale: macro color/region variation, meso material breakup and decals, then micro normal/roughness detail. Keep layers tied to construction and environment, share shader/material variants, and profile texture-sampler cost. A texture stack is not a substitute for modeled silhouette or correct roughness.
- For repeated authored geometry, use instancing and distance-aware LOD/HLOD where it preserves silhouette. Decide shadow casting separately by distance and significance. Verify instance bounds and transitions after transforms; a performance optimization that drops whole clumps or makes foliage pop is a visual defect.
- Establish a stable lighting reference before tuning assets: one calibrated key sun, sky/environment fill, neutral exposure, grounded contact shadows, and restrained atmospheric perspective. Tune water and glass against that same reference. Do not fix a wrong albedo with excessive light or emissive color.

## Concrete fail cases

These are failures even when a build succeeds, a GLB loads, or a screenshot looks busy. Do not describe them as hyperrealistic, final, or “good enough for now” without labeling them as gaps.

- **Creature stand-in.** A capsule, sphere, or tube body, a floating backpack, a head that is a ball with a visor slab, or a whole mesh tinted team-blue or team-red reads as a different creature. It is not an operator. The same fail applies to a low mannequin presented as the finished human, and to a menu or HUD that previews that stand-in instead of the match character.
- **Hue-swap gun.** A weapon built from a few boxes and cylinders, or one mesh with a single new color, is not a skin. A finished weapon has its own silhouette and separate metal, polymer, wood, glass, and wear. Recoloring the whole gun fails.
- **One tiled ground.** One albedo, one normal, cone grass, and one grey rock repeated across every biome and every city fails. Terrain must change material with region and city: rock, soil, dry grass, irrigated field, wet bank, and urban hardscape, without an obvious repeating tile.
- **Low baseline treated as final.** A `*.low.glb`, a procedural shell, or a primitive blockout is a resilience or blockout path. Name it as such. It is not the finished model.

## All-model coverage

- Characters: measured human proportions at about 1.78 m, connected joints, planted feet, visible hands on the weapon, layered gear, skin kept separate from team-colored cloth and armor, and authored clips per weapon class. Helmets and jetpacks stay attached to the body.
- Weapons: a distinct assembly per weapon class, with receiver, barrel, stock, magazine, sights, and grip, plus material-set skins that keep muzzle, sight, and hand sockets fixed.
- Vehicles: coherent chassis, wheels/suspension or repulsors, seating, controls, lights, contact shadows, named gameplay sockets, correct scale, and purposeful LODs. Decorative detail must not conceal missing functional geometry.
- Buildings/landmarks: plausible structural thickness, actual apertures, roof/eave/foundation details, accessible interiors when gameplay requires them, and collision matching visible geometry.
- Terrain/vegetation/props: authored macro shape and ecological/material variation per region and city, believable scale and placement, grounded contact, and no conspicuous repetitive tiling or copy-paste clusters.

## Asset provenance and technical budgets

- Verify the original creator/source and exact license before bundling. Record author, canonical source URL, license, modifications, and checksum or stable source identifier. Never infer permission from a mirror or filename.
- Keep the browser target viable using shared materials/geometries, instancing for repeated detail, compressed textures, Draco/Meshopt/KTX2 where supported, and distance-aware LODs. Keep high-detail close assets and cheaper far-field representations visually consistent.
- Report triangle counts by LOD, texture dimensions/formats, approximate memory cost, physical bounds, and any unavailable source files. A budget is a design constraint, not permission to substitute visibly crude geometry without disclosure.

Useful primary references: [Khronos glTF PBR](https://www.khronos.org/gltf/pbr) for channel/color-space/material behavior and [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) for repeated mesh batching and its bounds/update contract.

## Review and evidence gate

For each model family, capture the in-engine model at gameplay distance and close range under actual lighting; include a neutral material/lighting view when judging surface quality. Record source/license, scale, material channels, geometry/texture budgets, LOD coverage, and known gaps. Inspect runtime fetches and fallbacks. The reviewer must mark visual fidelity `PASS`, `FAIL`, or `UNVERIFIED` with evidence; do not claim a quality gate passed from static inspection or a production build alone.

Gameplay regression evidence is separate from art evidence. Add repeatable checks for doorway capsule sweeps, loot and furniture overlap, collision/render agreement, plane boarding anchors, and mode start/cleanup. A green artifact verifier can establish data and geometry contracts; only browser interaction can establish that the player can navigate the scene and see it correctly.

## Current project baseline warning

The project is a mixed-quality baseline. Rocketbox `*.low` characters use the Quaternius UAL and must pass rig-retarget inspection; weapons and several vehicles use authored GLBs but code fallbacks remain; building exteriors use authored GLBs while the explorable shell, interior details, and most collision are generated by code; roads are data ribbons; and terrain combines SRTM crops, authored height shaping, textures, and generated scatter. Do not describe these systems as hyperrealistic until runtime evidence confirms them. Preserve graceful load fallbacks, label their lower fidelity in the asset register, and keep fallback paths out of the match camera whenever the authored asset loads.
