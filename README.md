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

## Running 100% Locally on Android (Termux)

```bash
pkg update && pkg upgrade
pkg install nodejs
cd /sdcard/Download/operation-bharat
npm install
npm run dev
```
Then open Chrome on your phone and go to `http://localhost:5173`.

## Upgrading to Photorealistic AAA Assets (Optional)

The game works out-of-the-box with procedural PBR models, and **automatically loads** any real `.hdr` or Draco `.glb` files you drop into `public/`:

- **HDRI Skies** (`public/hdri/`): `hyderabad.hdr`, `mumbai.hdr`, `bengaluru.hdr`, `delhi.hdr` (download 2K `.hdr` from Poly Haven).
- **Operator Character** (`public/models/operator.glb`): Rigged soldier from Mixamo/Blender.
- **Weapons** (`public/models/rifles/`): `ar_m4.glb`, `shotgun.glb`, `sniper_awp.glb`, `smg.glb`, `rpg.glb`.
- **City Landmarks** (`public/models/maps/`): `charminar.glb`, `gateway_of_india.glb`, `vidhana_soudha.glb`, `india_gate.glb`.

Compress heavy `.glb` models before adding them:
```bash
npx @gltf-transform/cli optimize raw.glb public/models/output.glb --compress draco --texture-compress webp
```
