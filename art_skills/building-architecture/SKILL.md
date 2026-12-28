# Building Architecture and Settlement Production Skill

## Mission

Replace repetitive box houses with a coherent, varied set of explorable Indian urban and semi-rural buildings. The player must be able to recognize districts, enter buildings, move through them, and find loot without invisible walls or hollow shells.

## Mandatory shared quality bar

Read [`../REALISM_STANDARD.md`](../REALISM_STANDARD.md) before making or approving any visible model. Building exteriors, interiors, landmarks, and attached props must meet its high-fidelity PBR target. Procedural geometry remains an explicitly lower-fidelity fallback; a textured GLB is not automatically realistic and must be visually inspected.

## Art direction

- Build for an Indian city-region, currently Hyderabad by default: Deccan basalt and local stone, plaster in weathered cream/ochre/teal, painted metal shutters, concrete, brick, tile, wood, cables, balconies, awnings, signage, rooftop tanks, and practical service details.
- Make a small kit of clearly different building families: compact courtyard homes, narrow bazaar shops, apartment blocks, civic/rail/industrial structures, and a landmark or fortified structure. Do not make variants by changing only the facade color.
- Distinguish old-city lanes from newer roads and edge settlements. Use varied footprints, heights, roofs, setbacks, and facade rhythm. Keep visual language plausible and avoid decorative motifs pasted without construction logic.
- Materials must respond to daylight with authored, physically plausible base color, roughness, normal, metallic and occlusion detail as applicable, glass response, and restrained edge wear. Prefer authored texture/model assets. If procedural geometry is retained as fallback, add real architectural depth and construction details; plain boxes with windows painted on are not accepted and must not be presented as meeting the final hyperrealism target.

## Functional building requirements

- Buildings have walkable interior floors, connected doorways, believable wall thickness, real windows/openings, roof slabs, and stairs where upper floors are shown.
- Collision meshes match visible geometry and keep doors usable. Include accessible loot locations with floors beneath them. No loot floating, no solid wall blocking an obvious opening, and no route that traps the player.
- Provide level-of-detail or sensible mesh counts for a browser 8 km square world. Reuse geometry and materials; avoid thousands of unique draw calls.
- Set placement pivots/orientation explicitly and document bounds in meters. Support a building catalog with unique IDs, footprints, floor count, and compatible district tags.

## Asset research and rights

Research official or creator-provided downloadable sources first. GLB/glTF with PBR materials is preferred for this Three.js project. Verify the original page and license for each bundled asset. Keep attribution/source records adjacent to assets. Do not use ripped game assets, unknown-license files, screenshots as textures, or web images as substitutes for 3D assets.

References to inspect:

- Poly Haven's PBR model library and CC0 asset approach: https://polyhaven.com/models and https://polyhaven.com/license
- Poly Haven's production model standards: https://docs.polyhaven.com/en/technical-standards/models
- Quaternius Ultimate Buildings Pack (modular/textured reference, CC0): https://quaternius.com/packs/ultimatetexturedbuildings.html
- User-provided browser battle-royale guide: use GLB, PBR, instancing, and LOD where appropriate.

Use these for quality and workflow inspiration, not to reproduce a copyrighted building or game map.

## Implementation boundaries

- Own [`src/buildings.js`](../../src/buildings.js) and [`public/models/buildings/`](../../public/models/buildings/) plus attribution. Also own building placement, interiors, and doorway wiring inside [`src/maps.js`](../../src/maps.js), because that file is what draws many of the structures. Leave terrain height, ground materials, and scatter to the world-design skill. Leave [`src/actors.js`](../../src/actors.js), [`src/weapons.js`](../../src/weapons.js), and the lobby alone.
- The catalog module already exists. Extend it. Do not invent a second buildings module or treat “create buildings.js” as remaining work.
- Export a stable catalog/build API with collision bounds and named doorway/interior metadata so district placement can use unique types.
- Include at least six visually distinct building prefabs and their allowed district tags. If asset sourcing yields fewer, create the missing prefabs rather than duplicating one model.
- Preserve the existing door interaction contract. If a prompt in [`src/main.js`](../../src/main.js) must change, report that change and keep it limited to the door contract.

## Acceptance evidence

Provide side-by-side screenshots or a browser scene showing each type, an interior walkthrough, asset/license list, bounds/collider notes, mesh/texture sizes, and exact files changed. Run `npm run build`. A build does not prove navigability: inspect doors, stairs, roofs, and loot elevations in runtime when browser tooling is available.
