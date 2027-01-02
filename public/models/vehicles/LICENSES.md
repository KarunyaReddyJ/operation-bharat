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

## Military Utility 4×4 (current Cloudinary LOD asset)

- Creator: Tevy; pinned source page: https://tevy.dev/models/military-utility-vehicle
- Pinned source files: https://tevy.dev/models/military-utility-vehicle/v1/lod0.glb, lod1.glb, and lod2.glb.
- License: CC0 1.0 Universal (public-domain dedication); no attribution required.
- Source specifications: 47,458 / 21,011 / 5,844 triangles; 2.0 MB / 1.0 MB / 242 KB; dimensions 2.68 × 4.01 × 5.42 m. Named pivots include four wheels, front steering, four doors, and steering wheel.
- Cloudinary mirrors (version-pinned):
  - LOD0: https://res.cloudinary.com/dn9zudir8/raw/upload/v1798879135/operation-bharat/vehicles/military-utility-vehicle-lod0.glb
  - LOD1: https://res.cloudinary.com/dn9zudir8/raw/upload/v1798879139/operation-bharat/vehicles/military-utility-vehicle-lod1.glb
  - LOD2: https://res.cloudinary.com/dn9zudir8/raw/upload/v1798879144/operation-bharat/vehicles/military-utility-vehicle-lod2.glb
- SHA-256 LOD0: 309cefda2f13d48ca08ecbde71d9e1a0ab4f9aaed7516fbcdfaf1c7d684751d4
- SHA-256 LOD1: bd5f41dfe9490c560d08e640fb3bad8e85fa7cca426ff010d80799b4f3116449
- SHA-256 LOD2: 5fafc9aba1f1e072fbbc3bde654dea5f743cd5e915e73ad23f3dd804983aaa73
- Runtime: LOD0/1/2 loaded through the shared GLTF asset manager; the game scales the model to a 4.8 m length envelope, selects LODs at 115 m and 270 m, and drives the named wheel/steering pivots. The prior Mint single-mesh model remains only as a visible-warning fallback.

## Legacy Military Utility 4×4 fallback


- Creator: Mint; source page: https://mint.gg/free-3d-models/military-utility-4x4
- Bundled source file: `military-utility-4x4.glb`
- License: CC0 1.0 Universal; 19,152 triangles with three embedded textures per source page.
- Game use: uniformly scaled to a 4.8 m envelope; driving, collision, seat socket, and weapon holster are code-owned. The source is static geometry with a single mesh, so wheels do not animate.
- SHA-256: `78DE04ABB51EDE3190F6FD49F04DA1F8E118238AC1A73E7C391A27FA5D16EF4F`

All imported files are used without geometry or texture edits. The rover and plane keep their existing asset records; the utility model replaces the procedural Ratha at planned vehicle sites.
