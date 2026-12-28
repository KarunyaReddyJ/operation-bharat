# Vehicle assets

## Pushpak drop aircraft

- Creator: Mint; source page: https://mint.gg/free-3d-models/cargo-transport-plane
- Bundled source file: `cargo-transport-plane.glb`
- License: CC0 1.0 Universal; the source page identifies a static textured GLB with 19,104 triangles and three embedded textures.
- Game use: scaled uniformly to a 30 m span and placed on the west-to-east drop route. It is a static aircraft model; flight path is driven by game code.
- No geometry or texture changes were made to the upstream GLB.

## Vajra Six-Wheel Rover

- Creator: Tevy
- Source page: https://tevy.dev/models/planetary-rover
- Source model: https://tevy.dev/models/planetary-rover/v1/lod0.glb
- License: CC0 1.0 Public Domain Dedication (confirmed on source page)
- Included files: `planetary-rover-lod0.glb`, `planetary-rover-lod1.glb`, `planetary-rover-lod2.glb`
- Upstream page reports 12,006 / 8,290 / 3,210 triangles and dimensions of 2.62 × 2.23 × 2.88 m. The model includes named wheel, steering, suspension, arm, mast, and antenna nodes. The game adapter scales the model to a 4.4 m vehicle envelope and uses the wheel/steering nodes for runtime movement.
- No geometry or texture changes were made to the upstream GLBs.
- SHA-256 LOD0: `f4c125e6eb2ac20868944b37336ab82310e0b27891cb584a314be4f7500a65f9`
- SHA-256 LOD1: `38df8df3bba43deb79126cedb1c08ca02ad66c6c4b6f30b474f1e9ea97d6c910`
- SHA-256 LOD2: `2ba9759c4d13a2c9eff3ec8a6cdad71dd3f885f614f13350f93ab28a30dfde65`

## Deccan Rath

- Original vehicle authored in `src/vehicles.js` from Three.js geometry and PBR materials.
- No external mesh, texture, or copyrighted game asset is used.
- A separately researched Innerscene temple ratha model was not bundled because its endpoint returned a no-bulk-download warning GLB rather than the actual model. The current in-game design is independently authored.

All GLB files were parsed locally to confirm valid GLB 2.0 headers. Rover LOD0 includes 25 meshes, three materials, named wheel/suspension nodes, and no animation clips. Vehicle steering and wheel rotation are runtime hooks in `src/vehicles.js`.
