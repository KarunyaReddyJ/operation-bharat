import * as THREE from 'three/webgpu';

/**
 * Hand-authored, game-ready building families for the Hyderabad region.
 * All dimensions are metres. +Z is the street/front side; origin is footprint
 * centre at ground level. The returned colliders are world-space AABBs.
 */
export const BUILDING_CATALOG = Object.freeze({
  oldcity_haveli: { label: 'Old City Haveli', width: 8.5, depth: 8.85, floors: 2, asset: 'indian-haveli-mansion', districts: ['old-city', 'charminar-quarter'], roof: 'courtyard', palette: 'ochre', use: 'courtyard residence' },
  bazaar_shop: { label: 'Laad Bazaar Shop', width: 5.2, depth: 4.72, floors: 1, asset: 'indian-kirana-grocery-shop', districts: ['laad-bazaar', 'old-city'], roof: 'awning', palette: 'pink', use: 'street shop' },
  cantonment_bungalow: { label: 'Secunderabad Bungalow', width: 8, depth: 8, floors: 2, asset: 'indian-house', districts: ['secunderabad-cantonment', 'begumpet'], roof: 'tile', palette: 'cream', use: 'veranda home' },
  apartment_walkup: { label: 'HITEC Walk-up', width: 12, depth: 11.75, floors: 5, asset: 'indian-apartment-building', districts: ['hitec-city', 'madhapur'], roof: 'parapet', palette: 'concrete', use: 'apartment' },
  deccan_farmhouse: { label: 'Deccan Farm Courtyard', width: 8.2, depth: 8.86, floors: 1, asset: 'indian-village-house', districts: ['outer-villages', 'golconda-ridge'], roof: 'tile', palette: 'sandstone', use: 'courtyard farmhouse' },
  market_warehouse: { label: 'Musheerabad Workshop', width: 14, depth: 15.45, floors: 2, asset: 'indian-market-shop-row', districts: ['musheerabad', 'industrial-belt'], roof: 'shed', palette: 'brick', use: 'workshop / warehouse' },
  civic_hall: { label: 'Civic Transit Hall', width: 22, depth: 21.65, floors: 2, asset: 'indian-railway-station', districts: ['secunderabad', 'rail-yard'], roof: 'civic', palette: 'stone', use: 'public hall' }
});

const MODEL_ROOT = '/models/buildings/mint-cc0';
/** Load all real, textured Mint CC0 GLBs once. The returned scenes can be
 * cloned by each placement while geometry and image textures stay shared. */
export async function loadBuildingAssetLibrary(assets) {
  if (!assets?.tryLoadGLB) return {};
  const files = [...new Set(Object.values(BUILDING_CATALOG).map((entry) => entry.asset))];
  const loaded = await Promise.all(files.map(async (id) => [id, await assets.tryLoadGLB(`${MODEL_ROOT}/${id}.glb`, { scale: 1 })]));
  return Object.fromEntries(loaded.filter(([, value]) => value).map(([id, value]) => [id, value.model]));
}

const geometryCache = new Map();
const assetMaterialCache = new WeakMap();
const boxGeo = (w, h, d) => {
  const key = `${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
  if (!geometryCache.has(key)) geometryCache.set(key, new THREE.BoxGeometry(w, h, d));
  return geometryCache.get(key);
};

function getMaterials(assets) {
  if (assets && assetMaterialCache.has(assets)) return assetMaterialCache.get(assets);
  const pbr = (kind, color, repeat = [1, 1], roughness = 0.86) => assets?.createPBRMaterial
    ? assets.createPBRMaterial(kind, color, { repeat, roughness })
    : new THREE.MeshStandardMaterial({ color, roughness });
  const mats = {
    ochre: pbr('facade', '#b57952', [2, 2]),
    pink: pbr('facade', '#b66a61', [2, 2]),
    cream: pbr('facade', '#c7b38e', [2, 2]),
    concrete: pbr('concrete', '#777d7b', [3, 3], 0.91),
    sandstone: pbr('sandstone', '#bd936a', [2, 2], 0.92),
    brick: pbr('brick', '#965a43', [3, 2], 0.9),
    stone: pbr('stone', '#b7a783', [2, 2], 0.91),
    trim: new THREE.MeshStandardMaterial({ color: 0xd8c7a5, roughness: 0.74 }),
    darkTrim: new THREE.MeshStandardMaterial({ color: 0x313739, roughness: 0.74, metalness: 0.18 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x63432e, roughness: 0.88 }),
    woodLight: new THREE.MeshStandardMaterial({ color: 0x896545, roughness: 0.85 }),
    floor: pbr('stone', '#9b8c73', [3, 3], 0.94),
    interiorWall: pbr('facade', '#b5a58a', [2, 2], 0.91),
    interiorTile: pbr('stone', '#a89b83', [4, 4], 0.94),
    darkTile: pbr('stone', '#726c5f', [3, 3], 0.96),
    interiorGrout: new THREE.MeshStandardMaterial({ color: 0x5d5a50, roughness: 0.96 }),
    wallPatch: new THREE.MeshStandardMaterial({ color: 0x93836d, roughness: 0.97 }),
    plasterWear: new THREE.MeshStandardMaterial({ color: 0x93836d, roughness: 0.96 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0xb9ad98, roughness: 0.94 }),
    metalHardware: new THREE.MeshStandardMaterial({ color: 0x343a3a, roughness: 0.45, metalness: 0.62 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0x9b6548, roughness: 0.78 }),
    linen: new THREE.MeshStandardMaterial({ color: 0xb5a17f, roughness: 0.96 }),
    roofTile: pbr('roof', '#78443a', [2, 2], 0.9),
    roofDark: new THREE.MeshStandardMaterial({ color: 0x454744, roughness: 0.9 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x6e9ba1, roughness: 0.16, metalness: 0.15, transparent: true, opacity: 0.64, clearcoat: 0.8 }),
    glassDark: new THREE.MeshPhysicalMaterial({ color: 0x213940, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.82, clearcoat: 1 }),
    awning: new THREE.MeshStandardMaterial({ color: 0xa54435, roughness: 0.94 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x5e7446, roughness: 0.98 }),
    water: new THREE.MeshPhysicalMaterial({ color: 0x497f82, roughness: 0.18, metalness: 0.12, transparent: true, opacity: 0.82, clearcoat: 0.8 })
  };
  if (assets) assetMaterialCache.set(assets, mats);
  return mats;
}

function seeded(seed) {
  let s = (seed >>> 0) || 0x51f15e;
  return () => ((s = (1664525 * s + 1013904223) >>> 0) / 4294967296);
}

function worldBounds(local, position, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const xs = [], zs = [];
  for (const x of [local[0], local[3]]) for (const z of [local[2], local[5]]) {
    xs.push(position.x + x * c + z * s);
    zs.push(position.z - x * s + z * c);
  }
  const centerX = position.x + ((local[0] + local[3]) * 0.5) * c + ((local[2] + local[5]) * 0.5) * s;
  const centerZ = position.z - ((local[0] + local[3]) * 0.5) * s + ((local[2] + local[5]) * 0.5) * c;
  const centerY = position.y + (local[1] + local[4]) * 0.5;
  const bounds = [Math.min(...xs), position.y + local[1], Math.min(...zs), Math.max(...xs), position.y + local[4], Math.max(...zs)];
  // Preserve a conservative AABB for indexing/debugging while carrying the
  // exact oriented box for player sweeps and Rapier collider construction.
  bounds.center = [centerX, centerY, centerZ];
  bounds.half = [(local[3] - local[0]) * 0.5, (local[4] - local[1]) * 0.5, (local[5] - local[2]) * 0.5];
  bounds.yaw = yaw;
  return bounds;
}

export function createBuildingPrefab(type, { assets, models, position = { x: 0, y: 0, z: 0 }, yaw = 0, seed = 0 } = {}) {
  const spec = BUILDING_CATALOG[type];
  if (!spec) throw new Error(`Unknown building prefab: ${type}`);
  const p = new THREE.Vector3(position.x ?? position[0] ?? 0, position.y ?? position[1] ?? 0, position.z ?? position[2] ?? 0);
  const random = seeded(seed);
  const mat = getMaterials(assets);
  const wallMat = mat[spec.palette];
  const group = new THREE.Group();
  group.name = `building:${type}`;
  group.position.copy(p);
  group.rotation.y = yaw;
  const proceduralShell = new THREE.Group();
  proceduralShell.name = `${type}:procedural-shell-fallback`;
  const assetShell = new THREE.Group();
  assetShell.name = `${type}:authored-glb-shell`;
  group.add(proceduralShell, assetShell);
  const sourceModel = models?.[spec.asset];
  let interiorMode = false;
  let importedHeight = 0;
  if (sourceModel) {
    const visual = sourceModel.clone(true);
    const box = new THREE.Box3().setFromObject(visual);
    const size = box.getSize(new THREE.Vector3());
    const factor = size.x > 0 ? spec.width / size.x : 1;
    importedHeight = size.y * factor;
    visual.scale.setScalar(factor);
    visual.position.set(-box.getCenter(new THREE.Vector3()).x * factor, -box.min.y * factor, -box.getCenter(new THREE.Vector3()).z * factor);
    visual.traverse((object) => { if (object.isMesh) { object.castShadow = false; object.receiveShadow = true; } });
    visual.userData.assetPath = `${MODEL_ROOT}/${spec.asset}.glb`;
    assetShell.add(visual);
    proceduralShell.visible = false;
  }
  const setInteriorMode = (inside) => {
    const next = !!inside;
    if (next === interiorMode) return;
    interiorMode = next;
    if (!sourceModel) return;
    assetShell.visible = !interiorMode;
    proceduralShell.visible = interiorMode;
  };
  const localSolids = [];
  const doors = [];
  const lootAnchors = [];
  const W = spec.width, D = spec.depth, floors = spec.floors;
  const H = importedHeight > 0 ? importedHeight / floors : 3.1;
  const T = 0.28;
  const totalH = floors * H;

  function mesh(geometry, material, x, y, z, parent = group, options = {}) {
    const o = new THREE.Mesh(geometry, material);
    o.position.set(x, y, z);
    if (options.rotation) o.rotation.set(...options.rotation);
    o.castShadow = options.castShadow ?? false;
    o.receiveShadow = true;
    if (options.shell) {
      o.userData.buildingPart = 'procedural-shell-fallback';
      if (parent === group) parent = proceduralShell;
    }
    parent.add(o);
    return o;
  }
  function solidBox(x, y, z, w, h, d, material, collider = true, parent = group, shell = false) {
    const o = mesh(boxGeo(w, h, d), material, x, y + h / 2, z, shell ? proceduralShell : parent, { shell });
    if (collider) localSolids.push([x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2]);
    return o;
  }
  function addWindow(axis, along, floorY, width, height = 1.1, offset = 0, sill = 1.0) {
    const front = axis === 'front' || axis === 'back';
    const wallZ = axis === 'front' ? D / 2 + offset : axis === 'back' ? -D / 2 - offset : 0;
    const wallX = axis === 'right' ? W / 2 + offset : axis === 'left' ? -W / 2 - offset : 0;
    const cy = floorY + sill + height / 2;
    const x = front ? along : wallX;
    const z = front ? wallZ : along;
    const frameZ = axis === 'front' ? wallZ + 0.16 : axis === 'back' ? wallZ - 0.16 : wallZ;
    const frameX = axis === 'right' ? wallX + 0.16 : axis === 'left' ? wallX - 0.16 : wallX;
    // Glass sits inside a real aperture, with masonry left open above and below.
    mesh(boxGeo(width - 0.18, Math.max(0.1, height - 0.12), 0.045), mat.glass, x, cy, z, group, { shell: true });
    const rail = front ? boxGeo(width + 0.24, 0.1, 0.16) : boxGeo(0.16, 0.1, width + 0.24);
    mesh(rail, mat.trim, frameX, cy - height / 2 - 0.01, frameZ, group, { shell: true });
    mesh(rail, mat.trim, frameX, cy + height / 2 + 0.01, frameZ, group, { shell: true });
    const jamb = front ? boxGeo(0.1, height + 0.22, 0.16) : boxGeo(0.16, height + 0.22, 0.1);
    mesh(jamb, mat.trim, x - width / 2 - 0.02, cy, z, group, { shell: true });
    mesh(jamb, mat.trim, x + width / 2 + 0.02, cy, z, group, { shell: true });
    const grillMat = mat.darkTrim;
    for (let i = 1; i <= 2; i++) {
      const mullion = front ? boxGeo(0.045, height - 0.12, 0.06) : boxGeo(0.06, height - 0.12, 0.045);
      mesh(mullion, grillMat, x + (i / 3 - 0.5) * width, cy, z, group, { shell: true });
    }
    if (type === 'oldcity_haveli' || type === 'cantonment_bungalow' || type === 'civic_hall') {
      for (let i = -2; i <= 2; i++) {
        const bar = front ? boxGeo(0.035, height, 0.045) : boxGeo(0.045, height, 0.035);
        mesh(bar, mat.darkTrim, x + i * width / 5, cy, z + (axis === 'front' ? 0.06 : 0), group, { shell: true });
      }
    }
  }
  function wallAlong(axis, along, floorY, height, thickness, openings = []) {
    const length = (axis === 'front' || axis === 'back') ? W : D;
    const center = (axis === 'front' || axis === 'back') ? D / 2 * (axis === 'front' ? 1 : -1) : W / 2 * (axis === 'right' ? 1 : -1);
    const sorted = openings.slice().sort((a, b) => a.center - b.center);
    const wallX = (axis === 'front' || axis === 'back') ? 0 : center;
    const wallZ = (axis === 'left' || axis === 'right') ? 0 : center;
    let cursor = -length / 2;
    for (const opening of sorted) {
      const left = opening.center - opening.width / 2;
      const right = opening.center + opening.width / 2;
      if (left > cursor) {
        const span = left - cursor;
        solidBox((axis === 'front' || axis === 'back') ? (cursor + left) / 2 : wallX, floorY, (axis === 'left' || axis === 'right') ? (cursor + left) / 2 : wallZ,
          (axis === 'front' || axis === 'back') ? span : thickness, height, (axis === 'front' || axis === 'back') ? thickness : span, wallMat, true, group, true);
      }
      const sill = opening.bottom || 0;
      const top = opening.top ?? height;
      if (sill > 0.02) solidBox((axis === 'front' || axis === 'back') ? opening.center : wallX, floorY, (axis === 'left' || axis === 'right') ? opening.center : wallZ,
        (axis === 'front' || axis === 'back') ? opening.width : thickness, sill, (axis === 'front' || axis === 'back') ? thickness : opening.width, wallMat, true, group, true);
      if (height - top > 0.02) solidBox((axis === 'front' || axis === 'back') ? opening.center : wallX, floorY + top, (axis === 'left' || axis === 'right') ? opening.center : wallZ,
        (axis === 'front' || axis === 'back') ? opening.width : thickness, height - top, (axis === 'front' || axis === 'back') ? thickness : opening.width, wallMat, true, group, true);
      const aperturePos = (axis === 'front' || axis === 'back') ? opening.center : opening.center;
      if (!opening.door) addWindow(axis, aperturePos, floorY, opening.width, top - sill, axis === 'front' ? -0.1 : axis === 'back' ? 0.1 : axis === 'right' ? -0.1 : 0.1, sill);
      cursor = right;
    }
    if (cursor < length / 2) {
      const span = length / 2 - cursor;
      solidBox((axis === 'front' || axis === 'back') ? (cursor + length / 2) / 2 : wallX, floorY, (axis === 'left' || axis === 'right') ? (cursor + length / 2) / 2 : wallZ,
        (axis === 'front' || axis === 'back') ? span : thickness, height, (axis === 'front' || axis === 'back') ? thickness : span, wallMat, true, group, true);
    }
    return { x: wallX, z: wallZ };
  }
  function doorOpening(floorY = 0, width = 1.6) {
    const center = 0;
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-width / 2, floorY, D / 2 + T / 2);
    group.add(doorPivot);
    solidBox(-W / 2 + 0.55, floorY, D / 2 + 0.01, 0.12, 2.57, 0.16, mat.trim, false);
    solidBox(W / 2 - 0.55, floorY, D / 2 + 0.01, 0.12, 2.57, 0.16, mat.trim, false);
    const leaf = mesh(boxGeo(width - 0.08, 2.34, 0.11), mat.wood, width / 2 - 0.04, 1.17, 0, doorPivot);
    const inset = mesh(boxGeo(width - 0.28, 1.62, 0.035), mat.woodLight, width / 2 - 0.04, 1.34, 0.075, doorPivot);
    const molding = mesh(boxGeo(width - 0.43, 0.055, 0.04), mat.darkTrim, width / 2 - 0.04, 1.82, 0.1, doorPivot);
    void leaf; void inset; void molding;
    const localDoorSolid = [-width / 2, floorY, D / 2 - 0.05, width / 2, floorY + 2.45, D / 2 + 0.05];
    const door = { pivot: doorPivot, solid: worldBounds(localDoorSolid, p, yaw), x: p.x + Math.sin(yaw) * D / 2, z: p.z + Math.cos(yaw) * D / 2, angle: 0, target: 0, type };
    let opened = false;
    Object.defineProperty(door, 'open', {
      enumerable: true,
      get: () => opened,
      set: (value) => { opened = !!value; setInteriorMode(opened); }
    });
    doors.push(door);
    return center;
  }
  function addFloorsAndOuterWalls() {
    for (let level = 0; level < floors; level++) {
      const y = level * H;
      if (level === 0) {
        // The exterior terrain is the walkable ground floor. A collidable
        // floor slab here blocks approach to every wall and doorway.
        solidBox(0, y, 0, W, 0.28, D, mat.floor, false);
      } else {
        // Keep the upper floor solid except for the stairwell aperture.
        const stairX = -W / 2 + 1.25;
        const holeHalfWidth = 0.72;
        const holeLeft = stairX - holeHalfWidth, holeRight = stairX + holeHalfWidth;
        const holeBack = -D / 2 + 1.5;
        const holeFront = Math.min(D / 2 - 0.4, holeBack + 6.4);
        solidBox((-W / 2 + holeLeft) / 2, y, 0, holeLeft + W / 2, 0.28, D, mat.floor, true);
        solidBox((holeRight + W / 2) / 2, y, 0, W / 2 - holeRight, 0.28, D, mat.floor, true);
        solidBox(stairX, y, (-D / 2 + holeBack) / 2, holeHalfWidth * 2, 0.28, holeBack + D / 2, mat.floor, true);
        solidBox(stairX, y, (holeFront + D / 2) / 2, holeHalfWidth * 2, 0.28, D / 2 - holeFront, mat.floor, true);
      }
      const groundDoor = level === 0;
      const windowSet = Math.abs(random() - 0.5) * 0.16;
      const doorWidth = type === 'market_warehouse' ? 2.8 : 1.65;
      const frontOpenings = groundDoor
        ? [{ center: 0, width: doorWidth, bottom: 0, top: 2.42, door: true }, { center: -W * 0.3, width: Math.min(1.6, W * 0.18), bottom: 1.0, top: 2.2 }, { center: W * 0.3, width: Math.min(1.6, W * 0.18), bottom: 1.0, top: 2.2 }]
        : [{ center: -W * 0.28, width: 1.65, bottom: 1.0, top: 2.25 }, { center: W * 0.28, width: 1.65, bottom: 1.0, top: 2.25 }];
      wallAlong('front', 0, y + 0.28, H - 0.28, T, frontOpenings);
      wallAlong('back', 0, y + 0.28, H - 0.28, T, [{ center: -W * 0.25, width: 1.55, bottom: 1.0, top: 2.15 }, { center: W * 0.25, width: 1.55, bottom: 1.0, top: 2.15 }]);
      wallAlong('left', 0, y + 0.28, H - 0.28, T, [{ center: 0, width: 1.35, bottom: 1.05, top: 2.2 }]);
      wallAlong('right', 0, y + 0.28, H - 0.28, T, [{ center: 0, width: 1.35, bottom: 1.05, top: 2.2 }]);
      if (level === 0) doorOpening(0, doorWidth);
      // Keep loot on the central front-side aisle. This location clears the
      // stairs, partitions and furnished walls in every rotation and on each
      // apartment floor, while staying inside the player-accessible envelope.
      const lootLocalX = 0;
      const lootLocalZ = D * 0.3;
      lootAnchors.push({ x: p.x + lootLocalX * Math.cos(yaw) + lootLocalZ * Math.sin(yaw), y: p.y + y + 0.38, z: p.z - lootLocalX * Math.sin(yaw) + lootLocalZ * Math.cos(yaw), floor: level, building: type });
      // Recessed wall pilasters, lintel courses and corner quoins create depth
      // that reads in changing sun instead of relying on painted rectangles.
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        solidBox(sx * (W / 2 - 0.18), y + 0.28, sz * (D / 2 - 0.18), 0.2, H - 0.3, 0.2, mat.trim, false, group, true);
      }
      solidBox(0, y + H - 0.31, D / 2 + 0.02, W + 0.18, 0.12, 0.18, mat.trim, false, group, true);
      solidBox(0, y + H - 0.31, -D / 2 - 0.02, W + 0.18, 0.12, 0.18, mat.trim, false, group, true);
      // Interior partitions vary by archetype; these are solid, navigable walls.
      if (type === 'apartment_walkup') {
        solidBox(W * 0.18, y + 0.28, 0, 0.22, H - 0.28, D * 0.55, wallMat, true);
        solidBox(-W * 0.18, y + 0.28, -D * 0.2, 0.22, H - 0.28, D * 0.48, wallMat, true);
      } else if (type === 'cantonment_bungalow' || type === 'deccan_farmhouse') {
        solidBox(-W * 0.2, y + 0.28, -D * 0.12, W * 0.52, H - 0.28, 0.22, wallMat, true);
        solidBox(W * 0.1, y + 0.28, -D * 0.15, 0.22, H - 0.28, D * 0.46, wallMat, true);
      } else if (type === 'market_warehouse') {
        solidBox(-W * 0.2, y + 0.28, -D * 0.17, 0.24, H - 0.28, D * 0.58, wallMat, true);
      }
    }
  }
  function addStair() {
    if (floors < 2) return;
    const count = 11, rise = H / count, tread = 0.54;
    const x = -W / 2 + 1.25;
    for (let floorLevel = 0; floorLevel < floors - 1; floorLevel++) {
      const baseY = floorLevel * H + 0.28;
      for (let i = 0; i < count; i++) {
        const z = -D / 2 + 2 + (i + 0.5) * tread;
        const h = rise * (i + 1);
        solidBox(x, baseY, z, 1.0, h, tread, mat.woodLight, true);
        mesh(boxGeo(1.05, 0.06, tread + 0.05), mat.trim, x, baseY + h, z);
      }
      solidBox(x + 0.72, (floorLevel + 1) * H + 0.28, D * 0.18, 1.4, 0.18, 2.0, mat.floor, true);
    }
    // Rail posts and two handrails are render-only and leave the stair lane open.
    for (let i = 0; i < 6; i++) {
      const z = -D / 2 + 2.3 + i * 0.95;
      const y = 0.72 + i * 0.26;
      mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.8, 8), mat.darkTrim, x + 0.58, y, z);
    }
    const rail = mesh(boxGeo(0.08, 0.08, D - 3.8), mat.wood, x + 0.58, 1.65, 0);
    rail.rotation.x = -0.46;
  }
  function addBaseDetails() {
    // Deep plinth, drain course, service conduits, roof parapet and water tank.
    solidBox(0, 0, 0, W + 0.4, 0.24, D + 0.4, mat.darkTrim, false, group, true);
    solidBox(0, 0.24, D / 2 + 0.08, W + 0.42, 0.18, 0.28, mat.trim, false, group, true);
    // Exterior drainage and weathering details: downspout elbows, wall
    // expansion seams, and a shallow sill/drip edge are shared architectural
    // elements, with their placement driven by the building's measured shell.
    for (const side of [-1, 1]) {
      const downX = side * (W / 2 - 0.16), downZ = D / 2 - 0.18;
      mesh(new THREE.CylinderGeometry(0.045, 0.055, totalH - 0.42, 8), mat.metalHardware, downX, totalH / 2, downZ, group, { shell: true });
      mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.34, 8), mat.metalHardware, downX, 0.36, D / 2 + 0.02, group, { rotation: [Math.PI / 2, 0, 0], shell: true });
      // Drain outlet elbow and a small splash pad finish the base of the run.
      mesh(new THREE.TorusGeometry(0.12, 0.045, 6, 10, Math.PI / 2), mat.metalHardware, downX, 0.28, D / 2 + 0.12, group, { rotation: [0, Math.PI / 2, 0], shell: true });
      solidBox(downX, 0.03, D / 2 + 0.32, 0.72, 0.06, 0.38, mat.darkTile, false, group, true);
      for (let level = 1; level < floors; level++) {
        solidBox(0, level * H + 0.03, D / 2 + 0.16, W + 0.24, 0.055, 0.035, mat.plasterWear, false, group, true);
      }
    }
    // Window sill drip caps and layered facade trim cast small shadows at
    // grazing angles; they are separate geometry, not a flat texture decal.
    for (const along of [-W * 0.3, 0, W * 0.3]) {
      solidBox(along, 1.0, D / 2 + 0.18, 1.55, 0.07, 0.26, mat.trim, false, group, true);
    }
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = sx * (W / 2 + 0.03);
        const z = -D * 0.38 + i * D * 0.19;
        mesh(new THREE.CylinderGeometry(0.07, 0.07, H * floors - 0.5, 8), mat.darkTrim, x, (H * floors) / 2, z, group, { shell: true });
      }
    }
    if (spec.roof === 'parapet' || spec.roof === 'courtyard' || spec.roof === 'civic') {
      solidBox(0, totalH + 0.02, 0, W + 0.22, 0.24, D + 0.22, mat.roofDark, false, group, true);
      solidBox(0, totalH + 0.28, D / 2, W + 0.2, 0.44, 0.22, wallMat, false, group, true);
      solidBox(0, totalH + 0.28, -D / 2, W + 0.2, 0.44, 0.22, wallMat, false, group, true);
      solidBox(W / 2, totalH + 0.28, 0, 0.22, 0.44, D + 0.2, wallMat, false, group, true);
      solidBox(-W / 2, totalH + 0.28, 0, 0.22, 0.44, D + 0.2, wallMat, false, group, true);
      const tank = mesh(new THREE.CylinderGeometry(0.72, 0.8, 1.15, 16), mat.roofDark, W * 0.28, totalH + 1.0, -D * 0.27, group, { shell: true });
      mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.25, 8), mat.darkTrim, W * 0.28, totalH + 0.62, -D * 0.27, group, { shell: true });
      void tank;
    }
    if (spec.roof === 'tile' || spec.roof === 'shed') {
      const side = W / 2 + 0.8;
      for (const sign of [-1, 1]) {
        const roof = mesh(boxGeo(side * 1.44, 0.22, D + 1.1), mat.roofTile, sign * W * 0.25, totalH + 0.68, 0, group, { shell: true });
        roof.rotation.z = sign * 0.49;
      }
      const ridge = mesh(new THREE.CylinderGeometry(0.14, 0.14, D + 1.1, 10), mat.wood, 0, totalH + 1.44, 0, group, { rotation: [Math.PI / 2, 0, 0], shell: true });
      void ridge;
      for (let i = 0; i < 12; i++) {
        const z = -D / 2 + (i + 0.5) * D / 12;
        mesh(boxGeo(W + 1.2, 0.035, 0.055), mat.wood, 0, totalH + 0.92, z, group, { rotation: [0, 0, 0], shell: true });
      }
    }
    // Utility details are tied to the building type, not copied as identical props.
    if (type === 'bazaar_shop') {
      const awning = mesh(boxGeo(W + 0.75, 0.16, 2.05), mat.awning, 0, 2.85, D / 2 + 1.02, group, { shell: true });
      awning.rotation.x = -0.14;
      for (const x of [-W / 2 + 0.4, W / 2 - 0.4]) mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.8, 8), mat.darkTrim, x, 1.45, D / 2 + 1.75, group, { shell: true });
      for (let x = -W / 2; x < W / 2; x += 0.56) solidBox(x + 0.28, 0.3, D / 2 + 0.04, 0.035, 2.15, 0.07, mat.darkTrim, false, group, true);
      addSign('DECCAN PROVISIONS', -W * 0.34, 3.1, D / 2 + 0.2, W * 0.68, 0.54, 0x4e2d27);
    } else if (type === 'cantonment_bungalow') {
      for (const x of [-W * 0.37, -W * 0.12, W * 0.12, W * 0.37]) {
        mesh(new THREE.CylinderGeometry(0.13, 0.18, 2.75, 12), mat.trim, x, 1.63, D / 2 + 1.18, group, { shell: true });
        mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.12, 12), mat.trim, x, 0.33, D / 2 + 1.18, group, { shell: true });
        mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 12), mat.trim, x, 2.96, D / 2 + 1.18, group, { shell: true });
      }
      solidBox(0, 3.03, D / 2 + 1.18, W + 1, 0.18, 2.2, mat.roofTile, false, group, true);
    } else if (type === 'oldcity_haveli') {
      // Open-to-sky court with a stone basin and a shaded timber gallery.
      const court = 5.2;
      const basin = mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.5, 24), mat.trim, 0, 0.42, -0.4);
      mesh(new THREE.CircleGeometry(0.78, 24), mat.water, 0, 0.69, -0.4, group, { rotation: [-Math.PI / 2, 0, 0] });
      for (const x of [-court / 2, court / 2]) {
        solidBox(x, 0.28, -0.4, 0.16, 2.55, court, mat.trim, false);
        for (let z = -2.4; z <= 1.6; z += 1) mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.55, 8), mat.wood, x, 1.57, z - 0.4);
      }
      void basin;
      addSign('NIZAM COURT', -2.5, totalH + 0.55, D / 2 + 0.08, 5, 0.48, 0x67432e);
    } else if (type === 'apartment_walkup') {
      for (let floor = 1; floor < floors; floor++) {
        const y = floor * H;
      solidBox(0, y - 0.1, D / 2 + 0.6, W + 0.6, 0.2, 1.0, mat.floor, false, group, true);
        for (let x = -W / 2 + 0.5; x < W / 2; x += 1.1) {
          solidBox(x, y + 0.05, D / 2 + 1.1, 0.07, 0.82, 0.07, mat.darkTrim, false, group, true);
        }
        solidBox(0, y + 0.82, D / 2 + 1.1, W + 0.4, 0.08, 0.08, mat.darkTrim, false, group, true);
      }
      addSign('HITEC RESIDENCY', -5.2, totalH + 0.55, D / 2 + 0.17, 10.4, 0.55, 0x315058);
    } else if (type === 'market_warehouse') {
      for (const x of [-W / 2 + 1, W / 2 - 1]) {
        solidBox(x, 0.28, 0, 0.18, H * floors - 0.28, D - 1, mat.darkTrim, false);
        for (let y = 0.8; y < H * floors; y += 1.3) solidBox(x, y, 0, 0.32, 0.08, D - 0.8, mat.wood, false);
      }
      addSign('MUSHEERABAD WORKS', -7.3, 3.0, D / 2 + 0.18, 14.6, 0.6, 0x48312a);
    } else if (type === 'deccan_farmhouse') {
      // A small enclosed yard and hand pump identify the rural compound.
      const yardZ = D / 2 + 2.4;
      for (const x of [-W / 2, W / 2]) solidBox(x, 0.25, yardZ, 0.18, 1.25, 4.6, mat.sandstone, false);
      solidBox(0, 1.18, yardZ + 2.3, W, 0.18, 0.14, mat.sandstone, false);
      mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.4, 10), mat.darkTrim, W * 0.27, 0.95, yardZ);
      mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.14, 16), mat.water, W * 0.27, 0.28, yardZ);
      addSign('DECCAN FARM', -3.4, 3.0, D / 2 + 0.16, 6.8, 0.55, 0x51402e);
    } else if (type === 'civic_hall') {
      for (let x = -W / 2 + 1.5; x <= W / 2 - 1.5; x += 3) {
        mesh(new THREE.CylinderGeometry(0.28, 0.36, 4.5, 16), mat.trim, x, 2.52, D / 2 + 1.25);
        mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.2, 16), mat.trim, x, 0.42, D / 2 + 1.25);
        mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 16), mat.trim, x, 4.71, D / 2 + 1.25);
      }
      solidBox(0, 4.67, D / 2 + 1.25, W + 1.4, 0.24, 2.4, wallMat, false);
      const clock = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 32), mat.trim, 0, 5.15, D / 2 + 0.18, group, { rotation: [Math.PI / 2, 0, 0] });
      mesh(new THREE.BoxGeometry(0.05, 0.4, 0.035), mat.darkTrim, 0, 5.2, D / 2 + 0.1);
      mesh(new THREE.BoxGeometry(0.28, 0.05, 0.035), mat.darkTrim, 0.1, 5.15, D / 2 + 0.1);
      addSign('TRANSIT EXCHANGE', -5.8, 3.6, D / 2 + 0.2, 11.6, 0.62, 0x514635);
      void clock;
    }
  }
  function addSign(text, x, y, z, w, h, color) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`; ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = 'rgba(235,216,177,.9)'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 1004, 236);
    ctx.fillStyle = '#f3e6cb'; ctx.font = '700 112px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 512, 130, 950);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    const signMat = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0.04 });
    mesh(boxGeo(w, h, 0.12), mat.darkTrim, x, y, z, group, { shell: true });
    mesh(boxGeo(w - 0.12, h - 0.12, 0.035), signMat, x, y, z + 0.083, group, { shell: true });
  }

  addFloorsAndOuterWalls();
  addStair();
  addBaseDetails();
  // Interior finish layer: a continuous ceiling soffit with recessed service
  // strips, wall baseboards, believable door hardware and room-specific
  // material accents. It is generated as an interior presentation layer and
  // does not change the exterior asset or gameplay collider contracts.
  for (let level = 0; level < floors; level++) {
    const floorY = level * H;
    solidBox(0, floorY + H - 0.16, 0, W - 0.12, 0.12, D - 0.12, mat.ceiling, false);
    // Fine floor joint strips sit flush in the interior floor, not above the
    // actor's foot path. They give large floor slabs a readable tile scale.
    for (let tileZ = -D / 2 + 0.65; tileZ < D / 2 - 0.5; tileZ += 1.4) {
      solidBox(0, floorY + 0.006, tileZ, W - 0.5, 0.012, 0.018, mat.interiorGrout, false);
    }
    for (let tileX = -W / 2 + 0.65; tileX < W / 2 - 0.5; tileX += 1.4) {
      solidBox(tileX, floorY + 0.006, 0, 0.018, 0.012, D - 0.5, mat.interiorGrout, false);
    }
    // Room-specific floor finish: narrow tiled bands at entries and along
    // the wall edges break up the large plain floor slab.
    for (const side of [-1, 1]) {
      solidBox(side * (W / 2 - 0.42), floorY + 0.015, 0, 0.52, 0.03, D - 0.52, mat.darkTile, false);
      solidBox(0, floorY + 0.015, side * (D / 2 - 0.42), W - 0.52, 0.03, 0.52, mat.interiorTile, false);
    }
    for (let tileX = -W / 2 + 0.8; tileX < W / 2 - 0.5; tileX += 1.6) {
      solidBox(tileX, floorY + 0.012, -D / 2 + 0.36, 0.035, 0.018, 0.045, mat.darkTile, false);
    }
    // Baseboard strips follow the interior perimeter but break around the
    // entrance, so they read as architectural trim rather than a box outline.
    for (const side of [-1, 1]) {
      solidBox(side * (W / 2 - 0.22), floorY + 0.28, 0, 0.08, 0.18, D - 0.48, mat.trim, false);
      solidBox(0, floorY + 0.28, side * (D / 2 - 0.22), W - 0.48, 0.18, 0.08, mat.trim, false);
    }
    // Ceiling-mounted light fixtures use a metal housing and a restrained
    // emissive diffuser. Emission is kept low to avoid flattening the PBR room.
    const fixtureMat = new THREE.MeshStandardMaterial({ color: 0xd7cfb6, roughness: 0.45, emissive: 0xc2a46c, emissiveIntensity: 0.18 });
    for (const fixtureX of [-W * 0.28, W * 0.28]) {
      solidBox(fixtureX, floorY + H - 0.12, 0, 0.42, 0.035, 0.18, mat.metalHardware, false);
      solidBox(fixtureX, floorY + H - 0.09, 0, 0.32, 0.025, 0.12, fixtureMat, false);
    }
    // Restrained plaster repair patches and wall wear strips add material
    // breakup in interior rooms without changing navigation or collision.
    for (const patchSide of [-1, 1]) {
      solidBox(patchSide * (W / 2 - 0.31), floorY + 1.2, -D / 2 + 1.05, 0.025, 0.55, 0.72, mat.wallPatch, false);
      solidBox(0.42 * patchSide, floorY + 2.1, D / 2 - 0.34, 0.42, 0.28, 0.025, mat.plasterWear, false);
    }
    // Exposed cable conduit and a small distribution box add a functional
    // service detail without becoming player-blocking props.
    for (const side of [-1, 1]) {
      const conduitX = side * (W / 2 - 0.34);
      mesh(new THREE.CylinderGeometry(0.035, 0.035, H - 0.55, 8), mat.metalHardware, conduitX, floorY + H / 2, -D / 2 + 0.5);
      solidBox(conduitX - side * 0.12, floorY + H - 0.7, -D / 2 + 0.62, 0.22, 0.32, 0.12, mat.darkTrim, false);
      // Wall-mounted conduit clamps and cable clips are spaced on the run.
      for (let clampY = floorY + 0.65; clampY < floorY + H - 0.45; clampY += 0.82) {
        mesh(new THREE.TorusGeometry(0.052, 0.012, 5, 8), mat.metalHardware, conduitX, clampY, -D / 2 + 0.5, group, { rotation: [Math.PI / 2, 0, 0] });
      }
    }
    // Interior doorway jambs and hinges are visually separate from the door
    // leaf and remain outside the capsule's swept clear opening.
    for (const hingeY of [0.52, 1.62]) {
      mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), mat.metalHardware, -0.72, floorY + hingeY, D / 2 + 0.08);
    }
    if (type === 'bazaar_shop' || type === 'market_warehouse') {
      for (let x = -W / 2 + 0.55; x < W / 2 - 0.5; x += 1.15) {
        solidBox(x, floorY + 2.65, -D / 2 + 0.36, 0.16, 0.08, 0.18, mat.metalHardware, false);
      }
    }
  }
  // Furnishing is type-specific and placed inside the legal footprint.
  if (type === 'oldcity_haveli') {
    for (const z of [-D * 0.34, D * 0.34]) {
      const shelfX = -W * 0.3;
      solidBox(shelfX, 0.55, z, 1.45, 1.1, 0.38, mat.wood, true);
      solidBox(shelfX, 1.14, z, 1.52, 0.1, 0.44, mat.woodLight, false);
      for (let i = 0; i < 4; i++) solidBox(shelfX - 0.52 + i * 0.34, 1.3 + (i % 2) * 0.04, z + 0.02, 0.2, 0.28, 0.22, [mat.ochre, mat.pink, mat.cream, mat.sandstone][i], false);
    }
  } else if (type === 'bazaar_shop') {
    // Keep the shop counter and merchandise shelves inside the narrow 5.2 m
    // footprint and reserve a clear central aisle to the entrance.
    const counterX = -W * 0.31, counterZ = -D * 0.2;
    solidBox(counterX, 0.32, counterZ, W * 0.42, 0.92, 0.64, mat.wood, true);
    solidBox(counterX, 1.22, counterZ, W * 0.44, 0.12, 0.78, mat.woodLight, false);
    for (let z = -D * 0.34; z <= D * 0.12; z += 0.78) {
      solidBox(W * 0.34, 0.8, z, 0.28, 0.14, 0.72, mat.wood, true);
      solidBox(W * 0.34, 1.6, z, 0.28, 0.14, 0.72, mat.wood, true);
    }
  } else if (type === 'cantonment_bungalow') {
    solidBox(2.4, 0.38, -2.4, 2.4, 0.75, 1.2, mat.wood, false);
    solidBox(2.4, 0.82, -2.4, 2.55, 0.12, 1.3, mat.woodLight, false);
    for (const x of [-2, -0.7, 0.7, 2]) solidBox(x, 0.28, -4.1, 0.44, 0.12, 0.35, mat.trim, false);
  } else if (type === 'apartment_walkup') {
    for (let level = 0; level < floors; level++) {
      const y = level * H;
      solidBox(W * 0.25, y + 0.45, -D * 0.2, 1.8, 0.9, 0.55, mat.wood, false);
      solidBox(W * 0.25, y + 0.96, -D * 0.2, 1.9, 0.12, 0.62, mat.woodLight, false);
    }
  } else if (type === 'deccan_farmhouse') {
    solidBox(-2.8, 0.38, -2.7, 2.4, 0.78, 1.15, mat.wood, false);
    solidBox(-2.8, 0.84, -2.7, 2.55, 0.12, 1.24, mat.woodLight, false);
    mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.38, 10), mat.trim, 2.8, 0.48, 2.5);
    mesh(new THREE.SphereGeometry(0.22, 12, 10), mat.wood, 2.8, 0.76, 2.5);
  } else if (type === 'market_warehouse') {
    for (const x of [-6.6, -3.3, 0, 3.3, 6.6]) for (const z of [-4.2, 0, 4.2]) {
      solidBox(x, 0.28, z, 1.45, 1.9, 1.35, random() > 0.5 ? mat.wood : mat.darkTrim, false);
      for (let y = 0.5; y < 2.1; y += 0.5) solidBox(x, y, z + 0.72, 1.1, 0.04, 0.035, mat.trim, false);
    }
  }

  group.userData.buildingType = type;
  group.userData.districtTags = spec.districts;
  group.userData.visualQuality = sourceModel ? 'AUTHORED_BASE_WITH_PROCEDURAL_DETAIL' : 'UNVERIFIED_PROCEDURAL_BUILDING_BLOCKOUT';
  group.userData.exteriorQuality = sourceModel ? 'UNVERIFIED_AUTHORED_EXTERIOR' : 'UNVERIFIED_PROCEDURAL_EXTERIOR';
  group.userData.interiorQuality = sourceModel ? 'UNVERIFIED_PROCEDURAL_INTERIOR_SHELL' : 'UNVERIFIED_PROCEDURAL_BUILDING_BLOCKOUT_INTERIOR';
  group.userData.visualStatus = sourceModel ? 'UNVERIFIED_AUTHORED_MODEL_VISUAL_REVIEW' : 'UNVERIFIED_PROCEDURAL_ARCHITECTURE';
  group.userData.nearHeroAsset = false;
  group.userData.interiorQuality = 'UNVERIFIED_PROCEDURAL_INTERIOR_SHELL';
  group.userData.asset = sourceModel ? `${MODEL_ROOT}/${spec.asset}.glb` : null;
  group.userData.footprint = { width: W, depth: D, height: importedHeight || totalH };
  group.userData.setInteriorMode = setInteriorMode;
  group.userData.interiorBounds = { width: W, depth: D, height: totalH, position: p.clone(), yaw };
  const solids = localSolids.map((b) => worldBounds(b, p, yaw));
  return { type, group, solids, doors, lootAnchors, footprint: { width: W, depth: D, height: importedHeight || totalH, floors }, districtTags: spec.districts, label: spec.label, asset: group.userData.asset, setInteriorMode: group.userData.setInteriorMode };
}

export function createBuildingSet({ assets, models, placements = [] } = {}) {
  return placements.map((placement, index) => createBuildingPrefab(placement.type, {
    assets,
    models,
    position: placement.position,
    yaw: placement.yaw ?? 0,
    seed: placement.seed ?? index + 1
  }));
}
