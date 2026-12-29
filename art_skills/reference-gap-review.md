# Visual Gap Review: User's Landscape Reference

The user-provided second image is the quality and mood reference. Use it to judge fidelity, not as a map/layout to copy. Its main cues are natural scale, layered depth, and credible materials across terrain, water, vegetation, rocks, and the human figure.

## What the reference communicates

- **Terrain:** foreground has readable rock ledges, fractured surfaces, and varied slopes. Landforms repeat at multiple scales from the foreground out to distant mountain silhouettes.
- **Environment:** the lake has a broad, calm reflective surface, a legible shoreline, and a horizon softened by atmospheric perspective. Vegetation is dense where the terrain supports it and thins naturally with distance and elevation.
- **Lighting:** a coherent sun direction creates grounded shadows and readable roughness. Haze separates near, middle, and far terrain without erasing the silhouettes.
- **Character:** the operator is small enough against the landscape to establish scale, but the gear, anatomy, pose, contact with the ground, and material separation remain credible on close inspection.
- **Composition:** the view gives the eye a foreground anchor, a middle-distance water plane, and several distant layers. The environment does not read as a flat ground plane decorated with sparse props.

## Current project comparison

The supplied gameplay screenshot shows a low-detail shop interior and a low-baseline operator at extreme close range: large flat counter faces, chunky repeated merchandise, visible intersections, and a simplified character/material response. The outdoor project baseline uses authored height plus a small 30 m SRTM crop, repeated aerial ground textures, and generated scatter. That gives a useful playable world but cannot create the reference's close foreground geology by itself. The current Rocketbox `*.low` operator also does not meet the reference's close-range anatomy, gear, or material quality. The current plane model is exterior-only.

Therefore the present game is **far from the reference overall**. A sourced model or SRTM tile does not close the gap on its own. This is a family-by-family production target, not a visual claim based on builds or file presence.

## Work needed by family

### Terrain and water

- Keep DEM for broad elevation, ridges, basin, and coast; it is not close-range surface geometry. Add a higher-detail terrain source or authored rock meshes for foreground ledges and fractured outcrops.
- Break ground repetition with region masks and multiple scale layers: rock, talus, red soil, scrub, wet banks, irrigated plots, and urban hardscape. Inspect the material from standing height, not only from above.
- Shape water margins with shallow banks, wet silt, coves, and clear shore-to-deep-water transitions. Calibrate reflections and roughness under the actual renderer; no single flat blue patch.
- Use a consistent near/mid/far representation: detailed foreground geometry and materials, instanced mid-range vegetation and rocks, and atmospheric distant terrain silhouettes.

### Environment and vegetation

- Replace cone-shaped tree silhouettes and repeated isolated shrubs with varied licensed tree, bush, grass, and rock models. Use instances and LODs without repeating the same silhouette in a visible cluster.
- Match vegetation density to moisture, slope, soil, and settlement: lush shore and garden cover, sparse scrub on dry ridges, and open clearings around routes/buildings.
- Add grounded contact, cast shadows, non-uniform scale/rotation, and restrained color variation. A colorful texture on an unshaped plane is not an environment pass.
- Review skyline haze, sun angle, shadow softness, water highlights, and exposure together so foreground and distant layers remain distinct.

### Character

- Replace the low baseline human with a high-quality licensed humanoid GLB that has a full skeleton, hands/fingers, face/neck detail, layered gear, and appropriate PBR maps. Verify that the license permits local bundling and modification.
- Use authored locomotion and weapon-specific upper-body clips on that rig. Check feet on uneven ground, hand-to-grip contact, helmet/pack attachment, silhouette, and close-range material response.
- Review at the reference's landscape scale and at a close gameplay distance. The model must work at both; a distant silhouette alone does not pass.

### Buildings and props

- Treat the provided shop screenshot as a current failure example. Replace blocky counter/shelf construction with authored shop/interior assets or substantially richer modeled kits, and remove clipping by matching collision to visible prop bounds.
- Keep wall thickness, door aperture, interior floor, furniture, and shell visibility consistent. Test the camera both outside and inside each opening.

## Evidence required to claim progress

Capture an in-game comparison with the same approximate framing and camera height as the reference: one landscape view that shows foreground terrain, water/shore, vegetation, and distant layers; one close operator view; and one close building interior. Include current-vs-target notes for each family, asset/license evidence, and measured scale. Mark each family `PASS`, `FAIL`, or `UNVERIFIED`. Do not claim that the project is close to the reference until the screenshots demonstrate it under the game's actual lighting.
