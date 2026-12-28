# Shared Hyperrealism and Model Quality Standard

This is the mandatory visual-quality contract for every contributor creating, sourcing, integrating, or reviewing a visible 3D model in Operation Bharat. It applies to characters, weapons, vehicles, buildings, landmarks, props, foliage, terrain, and environmental set dressing. Read it together with the relevant domain skill.

## Target and honesty

- Target grounded, high-fidelity photorealism at normal gameplay distance, with physically plausible scale, construction, surface response, lighting, wear, and silhouette. Fictional near-future equipment may be original, but its materials and mechanical details must still feel buildable.
- “Hyperrealistic” is an acceptance target, not a label to attach to simple geometry. A successful build, an asset filename, a detailed texture, or a static screenshot alone does not prove it.
- A procedural or low-poly fallback is a resilience/blockout path, never an equivalent final-quality model. Identify every fallback as such and report missing authored high-fidelity assets as a gap; do not silently lower the target.
- Preserve the project's intended art direction and readable gameplay silhouettes. Realism must not obscure team, role, weapon, route, or interaction readability.

## Model and material requirements

- Prefer creator-authorized, source-verifiable GLB/glTF assets with real modeled forms and PBR metallic-roughness materials. For bespoke models, use clean, intentionally authored topology, correct normals/tangents, non-overlapping purposeful UVs, named parts, sensible pivots, and realistic physical dimensions.
- Use appropriate authored texture channels where the material needs them: base color/albedo, tangent-space normal, roughness, metallic, and ambient occlusion; add emissive, opacity, or transmission only when physically justified. Use sufficient texture resolution/texel density for expected camera distance, avoid obvious tiling, and ensure texture color spaces are correct.
- Build realism from silhouette and construction first, then layered geometry, material separation, edge treatment, fasteners/seams, decals, and restrained wear. Do not fake major depth or openings solely with painted rectangles, random noise, or color swaps.
- Use measured references for scale, proportions, and material response. Keep local visual variation and believable contact with ground/other models. Avoid floating parts, intersecting assemblies, unsupported details, and inconsistent weathering.
- Calibrate assets under the game's actual HDRI/daylight, exposure, tone mapping, shadows, and browser renderer. Check neutral lighting as well as the intended scene so a model does not depend on a single flattering light.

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

## Review and evidence gate

For each model family, capture the in-engine model at gameplay distance and close range under actual lighting; include a neutral material/lighting view when judging surface quality. Record source/license, scale, material channels, geometry/texture budgets, LOD coverage, and known gaps. Inspect runtime fetches and fallbacks. The reviewer must mark visual fidelity `PASS`, `FAIL`, or `UNVERIFIED` with evidence; do not claim a quality gate passed from static inspection or a production build alone.

## Current project baseline warning

The repository currently includes procedural primitives/materials, Rocketbox `*.low` character GLBs with Quaternius animation clips, box-built weapons, and one shared aerial grass-rock terrain texture. Treat these as a mixed-quality baseline, not as proof that the whole game is already hyperrealistic. The capsule operator and a single tiled ground are explicit fails under the cases above. Audit each model actually rendered by the game before replacing or approving it. Preserve graceful fallbacks for reliability, but make their lower fidelity explicit and keep them off the match camera and the lobby preview.
