# Operation Bharat — Three.js WebGPU Edition

A 3D third-person tactical jetpack arena shooter set across **Hyderabad (Charminar)**, **Mumbai (Gateway of India)**, **Bengaluru (Vidhana Soudha & Namma Metro)**, and **Delhi (India Gate)**.

Built on **Vite + Three.js r188 `WebGPURenderer`** (with automatic WebGL2 fallback), GPU-instanced foliage and city props, procedural PBR normal/albedo textures, and automatic drop-in support for `.glb` (Draco + KTX2) models and `.hdr` skies.

## Quick Start (PC & Local Wi-Fi Mobile)

1. Install Node.js 20+.
2. Unzip `operation-bharat.zip`, open a terminal inside `operation-bharat/`, and run:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173` on your PC, or open the `Network: http://192.168.x.x:5173` link on your phone (same Wi-Fi).

## Regression checks

```bash
npm run build
npm run verify:artifacts
npm run test:e2e
```

The artifact verifier checks local assets, terrain data, physics, rotated building doorways, and loot/collider overlap. Playwright starts the game in Chromium, launches every match mode, and checks placed buildings in all four cities. The development-only `?e2e=1` path forces a low-cost WebGL2 test renderer and exposes read-only scene snapshots; production does not include that test surface. GitHub Actions runs the same checks on pushes, pull requests, manual dispatch, and nightly.

## Running 100% Locally on Android (Termux)

```bash
pkg update && pkg upgrade
pkg install nodejs
cd /sdcard/Download/operation-bharat
npm install
npm run dev
```
Then open Chrome on your phone and go to `http://localhost:5173`.

## Art and fidelity status

The scene combines authored GLB models, PBR textures, terrain data, procedural terrain/building detail, and code-owned gameplay. It is not model-only and is not yet at the user's photorealistic reference target. See [`public/models/ASSET_REGISTER.md`](public/models/ASSET_REGISTER.md), [`art_skills/reference-gap-review.md`](art_skills/reference-gap-review.md), and the family skills before adding assets or claiming a visual pass.
