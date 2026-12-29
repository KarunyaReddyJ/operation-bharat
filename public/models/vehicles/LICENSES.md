# Vehicle assets

## Pushpak drop aircraft

- Creator: Mint; source page: https://mint.gg/free-3d-models/cargo-transport-plane
- Bundled source file: `cargo-transport-plane.glb`
- License: CC0 1.0 Universal; static textured GLB with embedded textures.
- Game use: static aircraft model; flight path is driven by game code.

## Vajra Six-Wheel Rover

- Creator: Tevy; source page: https://tevy.dev/models/planetary-rover
- Source model: https://tevy.dev/models/planetary-rover/v1/lod0.glb
- License: CC0 1.0 Public Domain Dedication.
- Included files: LOD0/1/2; upstream triangle counts 12,006 / 8,290 / 3,210 and dimensions 2.62 × 2.23 × 2.88 m. The model includes named wheel, steering, suspension, arm, mast, and antenna nodes. The game adapter scales it to a 4.4 m vehicle envelope.
- SHA-256 LOD0: `f4c125e6eb2ac20868944b37336ab82310e0b27891cb584a314be4f7500a65f9`
- SHA-256 LOD1: `38df8df3bba43deb79126cedb1c08ca02ad66c6c4b6f30b474f1e9ea97d6c910`
- SHA-256 LOD2: `2ba9759c4d13a2c9eff3ec8a6cdad71dd3f885f614f13350f93ab28a30dfde65`

## Military Utility 4×4

- Creator: Mint; source page: https://mint.gg/free-3d-models/military-utility-4x4
- Bundled source file: `military-utility-4x4.glb`
- License: CC0 1.0 Universal; 19,152 triangles with three embedded textures per source page.
- Game use: uniformly scaled to a 4.8 m envelope; driving, collision, seat socket, and weapon holster are code-owned. The source is static geometry with a single mesh, so wheels do not animate.
- SHA-256: `78DE04ABB51EDE3190F6FD49F04DA1F8E118238AC1A73E7C391A27FA5D16EF4F`

All imported files are used without geometry or texture edits. The rover and plane keep their existing asset records; the utility model replaces the procedural Ratha at planned vehicle sites.
