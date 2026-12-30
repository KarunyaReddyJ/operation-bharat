import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinnedModel } from 'three/addons/utils/SkeletonUtils.js';

export class AssetManager {
  constructor(renderer) {
    this.renderer = renderer;
    this.maxAniso = Math.min(8, renderer.getMaxAnisotropy ? renderer.getMaxAnisotropy() : 4);

    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');

    const ktx2 = new KTX2Loader();
    ktx2.setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/libs/basis/');
    try { ktx2.detectSupport(renderer); } catch (_) {}

    this.gltf = new GLTFLoader();
    this.gltf.setDRACOLoader(draco);
    this.gltf.setKTX2Loader(ktx2);
    this.gltf.setMeshoptDecoder(MeshoptDecoder);
    this.hdr = new HDRLoader();

    this.modelCache = new Map();
    this.modelPromises = new Map();
    this.glowTex = this.createGlowTexture();
    this.aoTex = this.createContactAOTexture();
  }

  /**
   * Attempts to load an optional .hdr sky from /public/hdri/<name>.hdr.
   * Returns true if loaded, false if not present (falls back to bright procedural sky).
   */
  async tryLoadHDRI(path, scene) {
    // Public assets need the Vite base path on project-hosted Pages, but stay
    // root-relative on Vercel and the local dev server.
    const assetUrl = path.startsWith('/') ? `${import.meta.env.BASE_URL}${path.slice(1)}` : path;
    try {
      const head = await fetch(assetUrl, { method: 'HEAD' });
      if (!head.ok) return false;
      const tex = await this.hdr.loadAsync(assetUrl);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = tex;
      scene.environmentIntensity = 0.85;
      return true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Attempts to load an optional Draco/KTX2 .glb from /public/models/...
   * Returns null if file doesn't exist so procedural mesh is used seamlessly.
   */
  async tryLoadGLB(path, { scale = 1, castShadow = true, receiveShadow = true } = {}) {
    // Catalog paths intentionally remain /models/...; Vite's BASE_URL adds
    // /operation-bharat/ for GitHub Pages and / for local/Vercel deployment.
    const localAssetUrl = path.startsWith('/') ? `${import.meta.env.BASE_URL}${path.slice(1)}` : path;
    // All catalog GLBs are mirrored in Cloudinary raw storage; try the cloud copy
    // first and retain Vite's local asset as a resilient fallback.
    const cloudinaryAssetUrl = path.startsWith('/models/') && path.toLowerCase().endsWith('.glb')
      ? `https://res.cloudinary.com/dn9zudir8/raw/upload/operation-bharat/${path.slice('/models/'.length).split('/').map(encodeURIComponent).join('/')}`
      : null;
    const assetUrls = cloudinaryAssetUrl ? [cloudinaryAssetUrl, localAssetUrl] : [localAssetUrl];
    if (this.modelCache.has(path)) {
      const cached = this.modelCache.get(path);
      if (!cached) return null;
      const model = cloneSkinnedModel(cached.model);
      model.traverse((obj) => { if (obj.isMesh) obj.userData.sharedAssetResources = true; });
      model.scale.setScalar(scale);
      return { model, animations: cached.animations };
    }
    let pending = this.modelPromises.get(path);
    if (!pending) {
      pending = (async () => {
        try {
          let res = null;
          let lastError = null;
          for (const assetUrl of assetUrls) {
            try {
              const head = await fetch(assetUrl, { method: 'HEAD' });
              if (!head.ok) continue;
              res = await this.gltf.loadAsync(assetUrl);
              console.info(`[Operation Bharat] Loaded model ${path} from ${assetUrl.startsWith('https://res.cloudinary.com/') ? 'Cloudinary' : 'local Vite assets'}`);
              break;
            } catch (error) {
              lastError = error;
              console.warn(`[Operation Bharat] Model source failed, trying fallback: ${assetUrl}`, error);
            }
          }
          if (!res) {
            if (lastError) console.warn(`[Operation Bharat] All model sources failed for ${path}`, lastError);
            this.modelCache.set(path, null);
            return null;
          }
          const model = res.scene;
          model.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = castShadow;
              obj.receiveShadow = receiveShadow;
              if (obj.material?.map) obj.material.map.anisotropy = this.maxAniso;
            }
          });
          this.modelCache.set(path, { model, animations: res.animations });
          return this.modelCache.get(path);
        } catch (_) {
          this.modelCache.set(path, null);
          return null;
        } finally {
          this.modelPromises.delete(path);
        }
      })();
      this.modelPromises.set(path, pending);
    }
    const cached = await pending;
    if (!cached) return null;
    const model = cloneSkinnedModel(cached.model);
    model.traverse((obj) => { if (obj.isMesh) obj.userData.sharedAssetResources = true; });
    model.scale.setScalar(scale);
    return { model, animations: cached.animations };
  }

  /**
   * Generates a complete procedural PBR material with Albedo + Sobel Normal + Roughness maps.
   */
  createPBRMaterial(kind, baseHex, { repeat = [1, 1], roughness = 0.8, metalness = 0.05, clearcoat = 0 } = {}) {
    const size = 256;
    const cAlb = document.createElement('canvas');
    cAlb.width = cAlb.height = size;
    const g = cAlb.getContext('2d');

    const cH = document.createElement('canvas');
    cH.width = cH.height = size;
    const gh = cH.getContext('2d');

    const cR = document.createElement('canvas');
    cR.width = cR.height = size;
    const gr = cR.getContext('2d');

    g.fillStyle = baseHex;
    g.fillRect(0, 0, size, size);
    gh.fillStyle = '#808080';
    gh.fillRect(0, 0, size, size);
    const roughnessValue = Math.round(roughness * 255);
    gr.fillStyle = `rgb(${roughnessValue},${roughnessValue},${roughnessValue})`;
    gr.fillRect(0, 0, size, size);

    const rand = (a, b) => a + Math.random() * (b - a);

    if (kind === 'asphalt') {
      for (let i = 0; i < 6500; i++) {
        const v = Math.random() < 0.5 ? 255 : 0;
        const a = rand(0.03, 0.14);
        const x = rand(0, size), y = rand(0, size), s = rand(1, 3);
        g.fillStyle = `rgba(${v},${v},${v},${a})`;
        g.fillRect(x, y, s, s);
        gh.fillStyle = `rgba(${v},${v},${v},0.22)`;
        gh.fillRect(x, y, s, s);
      }
      // Subtle road lane dashes & weathering
      g.fillStyle = 'rgba(235,195,70,0.75)';
      g.fillRect(size * 0.475, 0, size * 0.02, size);
      g.fillRect(size * 0.505, 0, size * 0.02, size);
      g.fillStyle = 'rgba(235,235,230,0.6)';
      g.fillRect(8, 0, 5, size);
      g.fillRect(size - 13, 0, 5, size);
    } else if (kind === 'stone' || kind === 'sandstone') {
      for (let y = 0; y < size; y += 32) {
        const off = ((y / 32) % 2) * 32;
        for (let x = -32; x < size; x += 64) {
          const shade = rand(-14, 14);
          g.fillStyle = shade > 0 ? `rgba(255,255,255,${shade / 255})` : `rgba(0,0,0,${-shade / 255})`;
          g.fillRect(x + off + 2, y + 2, 60, 28);
          g.strokeStyle = 'rgba(25,18,12,0.38)';
          g.lineWidth = 2;
          g.strokeRect(x + off, y, 64, 32);

          gh.fillStyle = '#9c9c9c';
          gh.fillRect(x + off + 2, y + 2, 60, 28);
          gh.strokeStyle = '#303030';
          gh.lineWidth = 3;
          gh.strokeRect(x + off, y, 64, 32);
        }
      }
      for (let i = 0; i < 2400; i++) {
        g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
        g.fillRect(rand(0, size), rand(0, size), rand(1, 3), rand(1, 3));
      }
    } else if (kind === 'facade' || kind === 'glass') {
      const isGlass = kind === 'glass';
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.04)';
        g.fillRect(rand(0, size), rand(0, size), rand(1, 4), rand(1, 4));
      }
      const cols = isGlass ? 4 : 2;
      const rows = isGlass ? 4 : 2;
      const cw = size / cols, rh = size / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wx = c * cw + cw * 0.16;
          const wy = r * rh + rh * 0.16;
          const ww = cw * 0.68, wh = rh * 0.68;
          g.fillStyle = isGlass ? '#1e354d' : '#f2e4c9';
          g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
          g.fillStyle = isGlass
            ? (Math.random() < 0.35 ? '#4da6d6' : '#1b3d5c')
            : (Math.random() < 0.35 ? '#ffca6b' : '#263142');
          g.fillRect(wx, wy, ww, wh);
          gh.fillStyle = '#353535';
          gh.fillRect(wx, wy, ww, wh);
        }
      }
    } else if (kind === 'ground') {
      for (let i = 0; i < 5000; i++) {
        g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,235,0.06)';
        g.fillRect(rand(0, size), rand(0, size), rand(1, 5), rand(1, 5));
        gh.fillStyle = Math.random() < 0.5 ? '#666' : '#999';
        gh.fillRect(rand(0, size), rand(0, size), rand(2, 4), rand(2, 4));
      }
    }

    // Fine surface grain keeps broad procedural surfaces from looking perfectly smooth.
    const grainCount = kind === 'glass' ? 900 : 4200;
    for (let i = 0; i < grainCount; i++) {
      const x = rand(0, size), y = rand(0, size), s = rand(1, 2.5);
      const delta = rand(-22, 22);
      const shade = Math.max(0, Math.min(255, roughnessValue + delta));
      gr.fillStyle = `rgba(${shade},${shade},${shade},${rand(0.15, 0.5)})`;
      gr.fillRect(x, y, s, s);
      if (kind !== 'glass' && Math.random() < 0.45) {
        gh.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.12)';
        gh.fillRect(x, y, s, s);
      }
    }

    const normalCanvas = this.heightToNormal(cH, 2.2);

    const map = new THREE.CanvasTexture(cAlb);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeat[0], repeat[1]);
    map.anisotropy = this.maxAniso;

    const normalMap = new THREE.CanvasTexture(normalCanvas);
    normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.repeat.set(repeat[0], repeat[1]);
    normalMap.anisotropy = this.maxAniso;

    const roughnessMap = new THREE.CanvasTexture(cR);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(repeat[0], repeat[1]);
    roughnessMap.anisotropy = this.maxAniso;

    if (clearcoat > 0) {
      return new THREE.MeshPhysicalMaterial({
        map,
        normalMap,
        roughnessMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness,
        metalness,
        clearcoat,
        clearcoatRoughness: 0.25
      });
    }

    return new THREE.MeshStandardMaterial({
      map,
      normalMap,
      roughnessMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness,
      metalness
    });
  }

  heightToNormal(heightCanvas, strength = 2.0) {
    const w = heightCanvas.width, h = heightCanvas.height;
    const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
    const outC = document.createElement('canvas');
    outC.width = w; outC.height = h;
    const ctx = outC.getContext('2d');
    const img = ctx.createImageData(w, h);
    const dst = img.data;

    const sample = (x, y) => {
      const cx = (x + w) % w, cy = (y + h) % h;
      return src[(cy * w + cx) * 4] / 255;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const tl = sample(x - 1, y - 1), t = sample(x, y - 1), tr = sample(x + 1, y - 1);
        const l = sample(x - 1, y), r = sample(x + 1, y);
        const bl = sample(x - 1, y + 1), b = sample(x, y + 1), br = sample(x + 1, y + 1);
        const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
        const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
        let nx = -dx * strength, ny = -dy * strength, nz = 1.0;
        const inv = 1 / Math.hypot(nx, ny, nz);
        const idx = (y * w + x) * 4;
        dst[idx] = (nx * inv * 0.5 + 0.5) * 255;
        dst[idx + 1] = (ny * inv * 0.5 + 0.5) * 255;
        dst[idx + 2] = (nz * inv * 0.5 + 0.5) * 255;
        dst[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return outC;
  }

  createSkyDome(topHex, midHex, horizonHex, sunDir) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0.0, topHex);
    gr.addColorStop(0.42, midHex);
    gr.addColorStop(0.54, horizonHex);
    gr.addColorStop(1.0, '#5a534a');
    g.fillStyle = gr;
    g.fillRect(0, 0, 1024, 512);

    // Soft bright cumulus clouds
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 1024;
      const y = 70 + Math.random() * 155;
      const rx = 28 + Math.random() * 75;
      const ry = 10 + Math.random() * 24;
      const q = g.createRadialGradient(x, y, 2, x, y, rx);
      q.addColorStop(0, 'rgba(255,255,255,0.28)');
      q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Sun disc
    if (sunDir) {
      const u = (Math.atan2(sunDir.x, sunDir.z) / (Math.PI * 2) + 0.5) * 1024;
      const v = (0.5 - Math.asin(THREE.MathUtils.clamp(sunDir.y, -1, 1)) / Math.PI) * 512;
      const sg = g.createRadialGradient(u, v, 4, u, v, 70);
      sg.addColorStop(0, 'rgba(255,252,235,1)');
      sg.addColorStop(0.25, 'rgba(255,230,175,0.65)');
      sg.addColorStop(1, 'rgba(255,210,140,0)');
      g.fillStyle = sg;
      g.fillRect(u - 70, v - 70, 140, 140);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const environment = new THREE.CanvasTexture(c);
    environment.mapping = THREE.EquirectangularReflectionMapping;
    environment.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(260, 32, 20),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    mesh.userData.environmentMap = environment;
    mesh.renderOrder = -1;
    return mesh;
  }

  createGlowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,220,140,0.7)');
    gr.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  createContactAOTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 8, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.48)');
    gr.addColorStop(0.7, 'rgba(0,0,0,0.22)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
}
