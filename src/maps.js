import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { terrainHeight, terrainRegionAt, terrainSurfaceHeight, waterAt, getWaterFeatures } from './terrain.js';
import { buildWeaponMesh } from './weapons.js';
import { getCityPlan, findDistrictAt, WORLD_BOUNDS } from './worldPlan.js';
import { BUILDING_CATALOG, createBuildingSet, loadBuildingAssetLibrary } from './buildings.js';
import { createVehiclePrefab } from './vehicles.js';

let battleRoyaleGroundMaterialPromise;
let osmRoadsPromise;
const yieldMapFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

function loadOsmMajorRoads() {
  if (!osmRoadsPromise) {
    osmRoadsPromise = fetch('/maps/osm-major-roads.json')
      .then((response) => { if (!response.ok) throw new Error(`OSM roads returned ${response.status}`); return response.json(); })
      .catch((error) => { console.warn('Bundled OSM road geometry unavailable; using authored gameplay routes.', error); return null; });
  }
  return osmRoadsPromise;
}

// Region-driven albedo breakup layered over the shared Poly Haven PBR micro-surface.
// This is a color mask, not a claim that each biome has its own authored texture set.
const TERRAIN_REGION_PALETTES = {
  hyderabad: { 'granite-ridge': '#83796b', 'rocky-plateau': '#a08a6b', 'scrub-thicket': '#68744b', 'cultivated-plain': '#85834c', 'river-basin': '#716b55', 'lake-margin': '#71825b', urban: '#77766e', 'old-city': '#927d68', industrial: '#73776f' },
  mumbai: { 'granite-ridge': '#777b78', 'rocky-plateau': '#8d8875', 'scrub-thicket': '#4f7653', 'cultivated-plain': '#6f895a', 'river-basin': '#667d71', 'lake-margin': '#54836d', urban: '#777d80', 'old-city': '#8e8175', industrial: '#717b7e' },
  bengaluru: { 'granite-ridge': '#77776b', 'rocky-plateau': '#8b876d', 'scrub-thicket': '#597b4d', 'cultivated-plain': '#78905b', 'river-basin': '#697d61', 'lake-margin': '#688a68', urban: '#777b7a', 'old-city': '#8d806c', industrial: '#707977' },
  delhi: { 'granite-ridge': '#8a7965', 'rocky-plateau': '#a08b70', 'scrub-thicket': '#72794e', 'cultivated-plain': '#8c8b59', 'river-basin': '#77745d', 'lake-margin': '#788263', urban: '#817e75', 'old-city': '#957d66', industrial: '#777873' }
};

function addTerrainRegionColors(geometry, cityKey) {
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const palette = TERRAIN_REGION_PALETTES[cityKey] || TERRAIN_REGION_PALETTES.hyderabad;
  const color = new THREE.Color();
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = -positions.getY(i), y = positions.getZ(i);
    const region = terrainRegionAt(x, z, cityKey);
    color.set(palette[region] || '#827b68');
    // Stable low-frequency breakup prevents large region masks reading as flat paint.
    const broadNoise = Math.sin(x * 0.0017 + cityKey.length * 9.1) * Math.cos(z * 0.0013 - 4.7);
    const fineNoise = Math.sin(x * 0.014 + z * 0.011) * 0.035;
    let variation = 0.91 + (broadNoise * 0.055) + fineNoise;
    // Exposed high ground leans slightly cooler and darker; no steepness is inferred
    // from the DEM alone, so this is only a restrained elevation cue.
    if (region === 'granite-ridge' && y > 45) variation *= 0.94;
    color.multiplyScalar(variation);
    colors[i * 3] = color.r; colors[i * 3 + 1] = color.g; colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

const TERRAIN_PBR_SETS = [
  { id: 'dry-ground-01', color: '#77694f', roughness: 0.92, normalStrength: 0.72,
    diffuse: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798689478/operation-bharat/textures/terrain/dry-ground-01/dry_ground_01_diff_2k.jpg',
    normal: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798689478/operation-bharat/textures/terrain/dry-ground-01/dry_ground_01_nor_gl_2k.jpg',
    rough: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798689478/operation-bharat/textures/terrain/dry-ground-01/dry_ground_01_rough_2k.jpg' },
  { id: 'rock-ground-02', color: '#777267', roughness: 0.94, normalStrength: 0.88,
    diffuse: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798868692/operation-bharat/textures/terrain/rock-ground-02-diff.jpg',
    normal: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798868696/operation-bharat/textures/terrain/rock-ground-02-normal-gl.jpg',
    rough: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798868700/operation-bharat/textures/terrain/rock-ground-02-rough.jpg' },
  { id: 'dirt-aerial-02', color: '#77694f', roughness: 0.96, normalStrength: 0.78,
    diffuse: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798868706/operation-bharat/textures/terrain/dirt-aerial-02-diff.jpg',
    normal: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798868711/operation-bharat/textures/terrain/dirt-aerial-02-normal-gl.jpg',
    rough: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798868716/operation-bharat/textures/terrain/dirt-aerial-02-rough.jpg' },
  { id: 'coast-sand-01', color: '#9a8968', roughness: 0.91, normalStrength: 0.62,
    diffuse: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798872215/operation-bharat/textures/terrain/coast-sand-01-diff.jpg',
    normal: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798872218/operation-bharat/textures/terrain/coast-sand-01-normal-gl.jpg',
    rough: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798872222/operation-bharat/textures/terrain/coast-sand-01-rough.jpg' },
  { id: 'asphalt-02', color: '#5b5b58', roughness: 0.86, normalStrength: 0.5,
    diffuse: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798872202/operation-bharat/textures/terrain/asphalt-02-diff.jpg',
    normal: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798872206/operation-bharat/textures/terrain/asphalt-02-normal-gl.jpg',
    rough: 'https://res.cloudinary.com/dn9zudir8/image/upload/v1798872210/operation-bharat/textures/terrain/asphalt-02-rough.jpg' }
];

function terrainMaterialIndex(region) {
  if (region === 'granite-ridge' || region === 'rocky-plateau') return 1;
  if (region === 'scrub-thicket' || region === 'cultivated-plain' || region === 'river-basin') return 2;
  if (region === 'lake-margin') return 3;
  if (region === 'urban' || region === 'old-city' || region === 'industrial') return 4;
  return 0;
}

function assignTerrainMaterialGroups(geometry, mapKey) {
  const index = geometry.getIndex();
  const position = geometry.getAttribute('position');
  const buckets = TERRAIN_PBR_SETS.map(() => []);
  for (let offset = 0; offset + 5 < index.count; offset += 6) {
    let x = 0, z = 0;
    for (let j = 0; j < 6; j++) {
      const vertex = index.getX(offset + j);
      x += position.getX(vertex) / 6;
      z -= position.getY(vertex) / 6;
    }
    const materialIndex = terrainMaterialIndex(terrainRegionAt(x, z, mapKey));
    for (let j = 0; j < 6; j++) buckets[materialIndex].push(index.getX(offset + j));
  }
  const orderedIndices = [];
  const groups = [];
  geometry.clearGroups();
  for (let materialIndex = 0; materialIndex < buckets.length; materialIndex++) {
    const bucket = buckets[materialIndex];
    if (!bucket.length) continue;
    const start = orderedIndices.length;
    for (let i = 0; i < bucket.length; i++) orderedIndices.push(bucket[i]);
    geometry.addGroup(start, bucket.length, materialIndex);
    groups.push({ material: TERRAIN_PBR_SETS[materialIndex].id, triangles: bucket.length / 3 });
  }
  geometry.setIndex(orderedIndices);
  return groups;
}

function getBattleRoyaleGroundMaterial(assets) {
  if (!battleRoyaleGroundMaterialPromise) {
    battleRoyaleGroundMaterialPromise = Promise.all(TERRAIN_PBR_SETS.map(async (spec) => {
      try {
        const loader = new THREE.TextureLoader();
        const [map, normalMap, roughnessMap] = await Promise.all([
          loader.loadAsync(spec.diffuse), loader.loadAsync(spec.normal), loader.loadAsync(spec.rough)
        ]);
        map.colorSpace = THREE.SRGBColorSpace;
        [map, normalMap, roughnessMap].forEach((texture) => {
          texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
          texture.repeat.set(420, 420);
          texture.anisotropy = assets.maxAniso;
        });
        const material = new THREE.MeshStandardMaterial({
          map, normalMap, roughnessMap, vertexColors: true,
          normalScale: new THREE.Vector2(spec.normalStrength, spec.normalStrength),
          roughness: spec.roughness
        });
        material.name = spec.id;
        return material;
      } catch (error) {
        console.warn('[Operation Bharat] Terrain PBR set unavailable; using procedural material for ' + spec.id, error);
        return assets.createPBRMaterial('ground', spec.color, { repeat: [420, 420], roughness: spec.roughness });
      }
    }));
  }
  return battleRoyaleGroundMaterialPromise;
}

function makeMedkitMesh() {
  const kit = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({ color: 0xe6e6dc, roughness: 0.68 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd7423e, roughness: 0.58 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x343b3c, roughness: 0.6, metalness: 0.3 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.62), caseMat);
  box.castShadow = true; kit.add(box);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.10, 0.66), caseMat);
  lid.position.y = 0.25; lid.castShadow = true; kit.add(lid);
  const vert = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.42), redMat);
  vert.position.set(0, 0.31, 0); kit.add(vert);
  const horiz = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.16), redMat);
  horiz.position.set(0, 0.31, 0); kit.add(horiz);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 6, 12, Math.PI), darkMat);
  handle.rotation.x = Math.PI / 2; handle.position.y = 0.32; kit.add(handle);
  return kit;
}

function makeGroundWeapon(index, assets) {
  const weapon = buildWeaponMesh(index, assets);
  weapon.scale.setScalar(0.9);
  return weapon;
}

function makeFallbackAircraft() {
  const group = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xc8c3b4, roughness: 0.72, metalness: 0.18 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x39434a, roughness: 0.62, metalness: 0.42 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x4b7789, roughness: 0.16, metalness: 0.18, clearcoat: 0.9 });
  const add = (geometry, material, position, rotation = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position); mesh.rotation.set(...rotation);
    mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
    return mesh;
  };
  // Local +Z is the nose; the flight route rotates the aircraft to world +X.
  add(new THREE.CylinderGeometry(1.35, 1.65, 24, 16), body, [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(new THREE.SphereGeometry(1.35, 16, 10), body, [0, 0, 12]);
  add(new THREE.ConeGeometry(1.15, 4.2, 16), body, [0, 0, 14], [Math.PI / 2, 0, 0]);
  add(new THREE.BoxGeometry(4.8, 0.32, 2.8), body, [0, 0.25, 0.8]);
  add(new THREE.BoxGeometry(30, 0.38, 4.8), body, [0, 0, -1.5]);
  add(new THREE.BoxGeometry(12, 0.28, 2.2), body, [0, 0, -10.3]);
  add(new THREE.BoxGeometry(0.35, 4.2, 2.4), body, [0, 2.0, -10.4]);
  add(new THREE.BoxGeometry(2.0, 1.2, 0.08), glass, [0, 0.75, 12.3]);
  for (const side of [-1, 1]) {
    const x = side * 6.3;
    add(new THREE.CylinderGeometry(0.72, 0.82, 4.2, 12), dark, [x, -0.5, -1.4], [Math.PI / 2, 0, 0]);
    add(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 8), dark, [x, -0.5, 0.8], [0, 0, Math.PI / 2]);
    add(new THREE.BoxGeometry(0.12, 0.9, 0.06), glass, [side * 14.5, 0.26, -1.4]);
  }
  return group;
}

function makeCharminarLandmark() {
  const group = new THREE.Group();
  group.name = 'Original Hyderabad Charminar landmark';
  const lime = new THREE.MeshStandardMaterial({ color: 0xd8c6a3, roughness: 0.86 });
  const paleStone = new THREE.MeshStandardMaterial({ color: 0xe8dec8, roughness: 0.78 });
  const shadowStone = new THREE.MeshStandardMaterial({ color: 0xb6a17e, roughness: 0.9 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x846b45, roughness: 0.48, metalness: 0.34 });
  const add = (geometry, material, position, rotation = [0, 0, 0], parent = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position); mesh.rotation.set(...rotation);
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  };
  // Four open monumental arches support a compact two-storey pavilion; the
  // four minarets and domed finials form Charminar's recognizable skyline.
  add(new THREE.BoxGeometry(31, 0.85, 31), shadowStone, [0, 0.42, 0]);
  add(new THREE.BoxGeometry(24, 0.55, 24), paleStone, [0, 1.12, 0]);
  for (const side of [-1, 1]) {
    for (const across of [-1, 1]) {
      add(new THREE.BoxGeometry(1.55, 12.8, 1.55), lime, [across * 4.2, 7.65, side * 11.45]);
      add(new THREE.BoxGeometry(1.55, 12.8, 1.55), lime, [side * 11.45, 7.65, across * 4.2]);
    }
    add(new THREE.TorusGeometry(4.25, 0.38, 10, 32, Math.PI), paleStone, [0, 11.25, side * 11.45]);
    add(new THREE.TorusGeometry(4.25, 0.38, 10, 32, Math.PI), paleStone, [side * 11.45, 11.25, 0], [0, Math.PI / 2, 0]);
    add(new THREE.BoxGeometry(23.2, 0.8, 1.1), shadowStone, [0, 13.15, side * 11.45]);
    add(new THREE.BoxGeometry(1.1, 0.8, 23.2), shadowStone, [side * 11.45, 13.15, 0]);
  }
  add(new THREE.BoxGeometry(24, 1.0, 24), paleStone, [0, 13.8, 0]);
  add(new THREE.BoxGeometry(20, 0.75, 20), shadowStone, [0, 14.55, 0]);
  add(new THREE.BoxGeometry(17, 4.4, 17), lime, [0, 17.0, 0]);
  add(new THREE.BoxGeometry(19, 0.7, 19), paleStone, [0, 19.55, 0]);
  add(new THREE.ConeGeometry(2.5, 3.3, 8), paleStone, [0, 21.45, 0]);
  const minaretMaterials = [lime, paleStone, shadowStone];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 11.6, z = sz * 11.6;
    const shaft = add(new THREE.CylinderGeometry(0.74, 1.36, 10.5, 14), lime, [x, 19.2, z]);
    shaft.material = minaretMaterials[(sx === sz ? 0 : 1)];
    for (const y of [15.2, 19.2, 23.0, 26.8, 30.6]) {
      const radius = y < 17 ? 1.85 : y < 22 ? 1.52 : y < 27 ? 1.25 : 1.0;
      add(new THREE.CylinderGeometry(radius, radius * 1.04, 0.48, 16), paleStone, [x, y, z]);
      add(new THREE.TorusGeometry(radius * 0.9, 0.12, 8, 20), bronze, [x, y - 0.23, z], [Math.PI / 2, 0, 0]);
      if (y > 17) add(new THREE.BoxGeometry(0.11, 1.7, 0.08), shadowStone, [x, y + 0.1, z + radius * 0.94]);
    }
    add(new THREE.CylinderGeometry(0.38, 0.86, 3.7, 14), paleStone, [x, 33.0, z]);
    add(new THREE.SphereGeometry(0.85, 14, 10), paleStone, [x, 35.0, z]);
    add(new THREE.ConeGeometry(0.58, 2.0, 12), bronze, [x, 36.2, z]);
  }
  return group;
}

export const MAP_CONFIGS = {
  hyderabad: {
    label: 'HYDERABAD',
    skyTop: '#2e64a8',
    skyMid: '#7cb0d8',
    skyHorizon: '#f2c896',
    fogColor: '#e4c29a',
    sunColor: 0xffe4b8,
    sunPos: [48, 72, -32],
    hemiSky: 0xc8e0ff,
    hemiGround: 0x7c5a42,
    groundHex: '#6c5d4c',
    landmarkGLB: '/models/maps/charminar.glb'
  },
  mumbai: {
    label: 'MUMBAI',
    skyTop: '#235e9c',
    skyMid: '#6ea8d6',
    skyHorizon: '#d9e6f0',
    fogColor: '#c7d9e6',
    sunColor: 0xfff0d4,
    sunPos: [-52, 68, 40],
    hemiSky: 0xd4ecff,
    hemiGround: 0x4b5c69,
    groundHex: '#595d62',
    landmarkGLB: '/models/maps/gateway_of_india.glb'
  },
  bengaluru: {
    label: 'BENGALURU',
    skyTop: '#1f6fb8',
    skyMid: '#7bc0eb',
    skyHorizon: '#d8eef5',
    fogColor: '#cde4ec',
    sunColor: 0xfff5e0,
    sunPos: [42, 78, 38],
    hemiSky: 0xd8f0ff,
    hemiGround: 0x4a6345,
    groundHex: '#4f6346',
    landmarkGLB: '/models/maps/vidhana_soudha.glb'
  },
  delhi: {
    label: 'DELHI',
    skyTop: '#3165a6',
    skyMid: '#86b0d2',
    skyHorizon: '#f0cfa0',
    fogColor: '#e6c8a2',
    sunColor: 0xffe0ad,
    sunPos: [55, 64, 28],
    hemiSky: 0xd4e4f7,
    hemiGround: 0x785a3e,
    groundHex: '#6e5c45',
    landmarkGLB: '/models/maps/india_gate.glb'
  }
};

export async function buildCityMap(mapKey, scene, assets, quality = 'ultra', mode = 'arena') {
  const cfg = MAP_CONFIGS[mapKey] || MAP_CONFIGS.hyderabad;
  if (mode === 'battle-royale') return buildPlannedBattleRoyale(mapKey, scene, assets, quality, cfg);
  const mapGroup = new THREE.Group();
  scene.add(mapGroup);

  const solids = [];
  if (mode === 'battle-royale') {
    const size = 8000;
    const groundMaterials = await getBattleRoyaleGroundMaterial(assets);
    const land = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 320, 320), groundMaterials);
    land.rotation.x = -Math.PI / 2;
    land.receiveShadow = true;
    const pos = land.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = -pos.getY(i);
      pos.setZ(i, terrainHeight(x, z, true, mapKey));
    }
    land.geometry.computeVertexNormals();
    const terrainMaterialGroups = assignTerrainMaterialGroups(land.geometry, mapKey);
    addTerrainRegionColors(land.geometry, mapKey);
    land.userData.terrainVisualLayers = {
      macro: 'city terrain height field + authored ridge/hydrology shaping',
      meso: 'city-specific terrainRegionAt color mask with deterministic low-frequency breakup',
      micro: 'five region-assigned CC0 PBR texture sets',
      authoredBiomeTextureBlend: true,
      materialGroups: terrainMaterialGroups,
      visualQuality: 'region-assigned photogrammetric PBR ground materials; in-engine review still required'
    };
    mapGroup.add(land);
    // Physically restrained water with a three-band shore transition. The shore is
    // a visual bank layer (not a substitute for the terrain's hydrology query).
    const cityWaterPalette = {
      hyderabad: { water: 0x3f8795, wet: 0x625b48, damp: 0x81765d, dry: 0x9b916f },
      mumbai: { water: 0x376f86, wet: 0x4e6258, damp: 0x74796a, dry: 0x99927b },
      bengaluru: { water: 0x477f88, wet: 0x5f6b50, damp: 0x81806b, dry: 0xa19a7b },
      delhi: { water: 0x477b8a, wet: 0x665b47, damp: 0x817660, dry: 0xa49a7d }
    }[mapKey] || { water: 0x3f8795, wet: 0x625b48, damp: 0x81765d, dry: 0x9b916f };
    const waterMat = new THREE.MeshPhysicalMaterial({ color: cityWaterPalette.water, roughness: 0.22, metalness: 0.04, clearcoat: 0.7, clearcoatRoughness: 0.2 });
    waterMat.envMapIntensity = 0.35;
    waterMat.specularIntensity = 0.5;
    waterMat.specularColor = new THREE.Color(0x9bbec5);
    const waterRoughnessCanvas = document.createElement('canvas');
    waterRoughnessCanvas.width = 128; waterRoughnessCanvas.height = 128;
    const waterRoughnessCtx = waterRoughnessCanvas.getContext('2d');
    waterRoughnessCtx.fillStyle = '#bdbdbd'; waterRoughnessCtx.fillRect(0, 0, 128, 128);
    for (let ripple = 0; ripple < 96; ripple++) {
      waterRoughnessCtx.fillStyle = ripple % 2 ? '#a4a4a4' : '#d2d2d2';
      waterRoughnessCtx.fillRect((ripple * 31) % 128, (ripple * 17) % 128, 5 + ripple % 7, 1 + ripple % 2);
    }
    const waterRoughness = new THREE.CanvasTexture(waterRoughnessCanvas);
    waterRoughness.colorSpace = THREE.NoColorSpace;
    waterRoughness.wrapS = waterRoughness.wrapT = THREE.RepeatWrapping;
    waterRoughness.repeat.set(4, 4);
    waterMat.roughnessMap = waterRoughness;
    // Gentle shore-to-deep gradient on the circular lake surface. It is a
    // vertex-color approximation and not a depth-buffer shoreline shader.
    const shallowColor = new THREE.Color(cityWaterPalette.water).lerp(new THREE.Color(0x6d9d9a), 0.24);
    const deepColor = new THREE.Color(cityWaterPalette.water).multiplyScalar(0.82);
    const waterRings = 12, waterSegments = 96;
    for (let i = 0; i < waterPositions.count; i++) {
      const vertexRadius = Math.hypot(waterPositions.getX(i), waterPositions.getY(i));
      const ringBlend = vertexRadius < 0.001 ? 0 : THREE.MathUtils.smoothstep(vertexRadius, 0.05, 0.92);
      const color = shallowColor.clone().lerp(deepColor, ringBlend);
      waterColors[i * 3] = color.r; waterColors[i * 3 + 1] = color.g; waterColors[i * 3 + 2] = color.b;
    }
    // CircleGeometry only emits perimeter vertices plus center; subdivide a
    // radial disk so the shallow/deep vertex tint has interior interpolation.
    const waterIndex = [];
    const waterVertexCount = 1 + waterRings * waterSegments;
    const waterGridPositions = new Float32Array(waterVertexCount * 3);
    const waterGridColors = new Float32Array(waterVertexCount * 3);
    const waterGridUvs = new Float32Array(waterVertexCount * 2);
    const setWaterVertex = (index, x, z) => {
      waterGridPositions.set([x, 0, z], index * 3);
      waterGridUvs.set([(x + 1) * 0.5, (z + 1) * 0.5], index * 2);
      const blend = THREE.MathUtils.smoothstep(Math.hypot(x, z), 0.05, 0.92);
      const color = shallowColor.clone().lerp(deepColor, blend);
      waterGridColors.set([color.r, color.g, color.b], index * 3);
    };
    setWaterVertex(0, 0, 0);
    for (let ring = 1; ring <= waterRings; ring++) {
      const radius = ring / waterRings;
      for (let segment = 0; segment < waterSegments; segment++) {
        const angle = segment / waterSegments * Math.PI * 2;
        setWaterVertex(1 + (ring - 1) * waterSegments + segment, Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
    }
    for (let segment = 0; segment < waterSegments; segment++) waterIndex.push(0, 1 + segment, 1 + ((segment + 1) % waterSegments));
    for (let ring = 1; ring < waterRings; ring++) {
      const inner = 1 + (ring - 1) * waterSegments, outer = 1 + ring * waterSegments;
      for (let segment = 0; segment < waterSegments; segment++) {
        const next = (segment + 1) % waterSegments;
        waterIndex.push(inner + segment, outer + segment, outer + next, inner + segment, outer + next, inner + next);
      }
    }
    const waterLayerGeometry = new THREE.BufferGeometry();
    waterLayerGeometry.setAttribute('position', new THREE.BufferAttribute(waterGridPositions, 3));
    waterLayerGeometry.setAttribute('color', new THREE.BufferAttribute(waterGridColors, 3));
    waterLayerGeometry.setAttribute('uv', new THREE.BufferAttribute(waterGridUvs, 2));
    waterLayerGeometry.setIndex(waterIndex);
    waterLayerGeometry.computeVertexNormals();
    waterMat.vertexColors = true;
    // Small ripple normal is procedural and subdued; it adds specular breakup
    // without claiming a physically depth-aware or animated water simulation.
    const rippleCanvas = document.createElement('canvas');
    rippleCanvas.width = 128; rippleCanvas.height = 128;
    const rippleCtx = rippleCanvas.getContext('2d');
    rippleCtx.fillStyle = '#808080'; rippleCtx.fillRect(0, 0, 128, 128);
    rippleCtx.strokeStyle = '#a0a0a0'; rippleCtx.lineWidth = 1.2;
    for (let row = 0; row < 9; row++) {
      rippleCtx.beginPath();
      for (let col = 0; col <= 32; col++) {
        const x = col * 4, y = row * 14 + Math.sin(col * 0.58 + row * 0.9) * 2.3;
        if (col === 0) rippleCtx.moveTo(x, y); else rippleCtx.lineTo(x, y);
      }
      rippleCtx.stroke();
    }
    const rippleNormal = new THREE.CanvasTexture(rippleCanvas);
    rippleNormal.wrapS = rippleNormal.wrapT = THREE.RepeatWrapping;
    rippleNormal.repeat.set(5, 5);
    rippleNormal.colorSpace = THREE.NoColorSpace;
    waterMat.normalMap = rippleNormal;
    waterMat.normalScale.set(0.12, 0.12);
    const wetSandMat = new THREE.MeshStandardMaterial({ color: cityWaterPalette.wet, roughness: 0.98 });
    const dampBankMat = new THREE.MeshStandardMaterial({ color: cityWaterPalette.damp, roughness: 0.94 });
    const dryShoreMat = new THREE.MeshStandardMaterial({ color: cityWaterPalette.dry, roughness: 0.96 });
    const shoreWetCanvas = document.createElement('canvas');
    shoreWetCanvas.width = 64; shoreWetCanvas.height = 64;
    const shoreWetCtx = shoreWetCanvas.getContext('2d');
    shoreWetCtx.fillStyle = '#808080'; shoreWetCtx.fillRect(0, 0, 64, 64);
    for (let wetPatch = 0; wetPatch < 48; wetPatch++) {
      shoreWetCtx.fillStyle = wetPatch % 3 ? '#686868' : '#9a9a9a';
      shoreWetCtx.fillRect((wetPatch * 23) % 64, (wetPatch * 37) % 64, 2 + wetPatch % 5, 2 + wetPatch % 4);
    }
    const shoreWetMap = new THREE.CanvasTexture(shoreWetCanvas);
    shoreWetMap.colorSpace = THREE.NoColorSpace;
    shoreWetMap.wrapS = shoreWetMap.wrapT = THREE.RepeatWrapping;
    shoreWetMap.repeat.set(2, 2);
    wetSandMat.roughnessMap = shoreWetMap;
    wetSandMat.roughness = 0.94;
    wetSandMat.metalness = 0.025;
    dampBankMat.roughness = 0.97;
    dryShoreMat.roughness = 0.99;
    const shoreColorCanvas = document.createElement('canvas');
    shoreColorCanvas.width = 128; shoreColorCanvas.height = 128;
    const shoreColorCtx = shoreColorCanvas.getContext('2d');
    shoreColorCtx.fillStyle = '#808080'; shoreColorCtx.fillRect(0, 0, 128, 128);
    for (let sediment = 0; sediment < 120; sediment++) {
      const sx = (sediment * 17) % 128, sy = (sediment * 43) % 128;
      shoreColorCtx.fillStyle = sediment % 4 ? '#777777' : '#a0a0a0';
      shoreColorCtx.fillRect(sx, sy, 2 + sediment % 6, 1 + sediment % 4);
    }
    const shoreColorMap = new THREE.CanvasTexture(shoreColorCanvas);
    shoreColorMap.colorSpace = THREE.NoColorSpace;
    shoreColorMap.wrapS = shoreColorMap.wrapT = THREE.RepeatWrapping;
    shoreColorMap.repeat.set(3, 3);
    [wetSandMat, dampBankMat, dryShoreMat].forEach((material) => { material.roughnessMap = shoreColorMap; });
    const shoreNormalCanvas = document.createElement('canvas');
    shoreNormalCanvas.width = 64; shoreNormalCanvas.height = 64;
    const shoreNormalCtx = shoreNormalCanvas.getContext('2d');
    shoreNormalCtx.fillStyle = '#8080ff'; shoreNormalCtx.fillRect(0, 0, 64, 64);
    for (let ripple = 0; ripple < 24; ripple++) {
      shoreNormalCtx.strokeStyle = ripple % 2 ? '#8b8bff' : '#7777ff';
      shoreNormalCtx.beginPath(); shoreNormalCtx.moveTo(0, ripple * 3);
      shoreNormalCtx.lineTo(64, ripple * 3 + Math.sin(ripple) * 2); shoreNormalCtx.stroke();
    }
    const shoreNormal = new THREE.CanvasTexture(shoreNormalCanvas);
    shoreNormal.colorSpace = THREE.NoColorSpace;
    shoreNormal.wrapS = shoreNormal.wrapT = THREE.RepeatWrapping;
    [wetSandMat, dampBankMat, dryShoreMat].forEach((material) => { material.normalMap = shoreNormal; material.normalScale.set(0.06, 0.06); });
    const shorePebbleMat = new THREE.MeshStandardMaterial({ color: 0x756e5c, roughness: 0.98, vertexColors: true });
    const shorePebbleGeometry = new THREE.DodecahedronGeometry(1, 0);
    const shorePebblePositions = shorePebbleGeometry.attributes.position;
    const shorePebbleColors = new Float32Array(shorePebblePositions.count * 3);
    const shoreBaseColor = new THREE.Color(shorePebbleMat.color);
    for (let vertex = 0; vertex < shorePebblePositions.count; vertex++) {
      const slopeCue = Math.abs(shorePebblePositions.getY(vertex)) * 0.08;
      const variation = 0.78 + slopeCue + ((vertex * 7) % 11) * 0.016;
      const color = shoreBaseColor.clone().multiplyScalar(variation);
      shorePebbleColors.set([color.r, color.g, color.b], vertex * 3);
    }
    shorePebbleGeometry.setAttribute('color', new THREE.BufferAttribute(shorePebbleColors, 3));
    const shorePebbleBudget = quality === 'ultra' ? 1600 : quality === 'high' ? 1000 : 600;
    const shorePebbles = new THREE.InstancedMesh(shorePebbleGeometry, shorePebbleMat, shorePebbleBudget);
    const shorePebbleLodDistance = quality === 'ultra' ? 180 : quality === 'high' ? 140 : 100;
    const shorePebbleSeed = (mapKey.length * 0x85ebca6b + 0x1f123bb5) >>> 0;
    let shorePebbleRandomState = shorePebbleSeed;
    const shorePebbleRandom = () => ((shorePebbleRandomState = (1664525 * shorePebbleRandomState + 1013904223) >>> 0) / 4294967296);
    const shoreDummy = new THREE.Object3D();
    let shorePebbleCount = 0;
    for (const lake of LAKES) {
      const bankBands = [
        { inner: 0.90, outer: 1.04, material: wetSandMat, y: lake.level - 0.16 },
        { inner: 1.04, outer: 1.19, material: dampBankMat, y: lake.level - 0.11 },
        { inner: 1.19, outer: 1.36, material: dryShoreMat, y: lake.level - 0.07 }
      ];
      for (const band of bankBands) {
        const shore = new THREE.Mesh(new THREE.RingGeometry(lake.radius * band.inner, lake.radius * band.outer, 96), band.material);
        shore.rotation.x = -Math.PI / 2; shore.position.set(lake.x, band.y, lake.z); shore.receiveShadow = true; mapGroup.add(shore);
      }
      const water = new THREE.Mesh(waterLayerGeometry.clone().scale(lake.radius * 0.99, lake.radius * 0.99, 1), waterMat);
      water.rotation.x = -Math.PI / 2; water.position.set(lake.x, lake.level - 0.025, lake.z); water.receiveShadow = true; mapGroup.add(water);
      // Pebbles and gravel are concentrated at the wet edge, not scattered
      // uniformly through the lake or across all terrain regions.
      for (let i = 0; i < Math.min(400, Math.floor(shorePebbleBudget / LAKES.length)); i++) {
        const angle = shorePebbleRandom() * Math.PI * 2;
        const radius = lake.radius * (0.98 + shorePebbleRandom() * 0.17);
        const px = lake.x + Math.cos(angle) * radius, pz = lake.z + Math.sin(angle) * radius;
        const py = terrainHeight(px, pz, true, mapKey);
        shoreDummy.position.set(px, py + 0.06, pz);
        const pebble = 0.08 + shorePebbleRandom() * 0.28;
        shoreDummy.scale.set(pebble * (0.8 + shorePebbleRandom()), pebble * 0.35, pebble * (0.65 + shorePebbleRandom()));
        shoreDummy.rotation.set(shorePebbleRandom() * 0.2, shorePebbleRandom() * 6.28, shorePebbleRandom() * 0.2);
        shoreDummy.updateMatrix(); shorePebbles.setMatrixAt(shorePebbleCount++, shoreDummy.matrix);
      }
    }
    shorePebbles.count = shorePebbleCount; shorePebbles.instanceMatrix.needsUpdate = true;
    shorePebbles.castShadow = true; shorePebbles.receiveShadow = true;
    shorePebbles.userData.lodDistance = shorePebbleLodDistance;
    mapGroup.add(shorePebbles);
    // Procedural low-poly forest silhouettes remain a documented limitation.
    // Use asymmetric multi-lobe crowns, varied crown rotations, and separate
    // trunk/branch instances to break the old identical sphere-cluster look.
    const leafMats = [0x376b3a, 0x467a43, 0x587d3c, 0x6c8050].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.94, vertexColors: true, side: THREE.DoubleSide }));
    const leafColorGeometry = (geometry, variant) => {
      const positions = geometry.attributes.position, normals = geometry.attributes.normal;
      const colors = new Float32Array(positions.count * 3);
      const color = new THREE.Color();
      for (let i = 0; i < positions.count; i++) {
        const heightCue = positions.getY(i) * 0.045;
        const normalCue = normals ? Math.max(0, normals.getY(i)) * 0.06 : 0;
        const variation = 0.86 + ((i * 17 + variant * 31) % 13) * 0.012 + heightCue + normalCue;
        color.setHex(leafMats[variant].color.getHex()).multiplyScalar(variation);
        colors.set([color.r, color.g, color.b], i * 3);
      }
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return geometry;
    };
    const leafNormalCanvas = document.createElement('canvas');
    leafNormalCanvas.width = 64; leafNormalCanvas.height = 64;
    const leafNormalCtx = leafNormalCanvas.getContext('2d');
    leafNormalCtx.fillStyle = '#8080ff'; leafNormalCtx.fillRect(0, 0, 64, 64);
    leafNormalCtx.strokeStyle = '#8c8cff'; leafNormalCtx.lineWidth = 1;
    for (let leafRow = 0; leafRow < 8; leafRow++) {
      for (let leafCol = 0; leafCol < 8; leafCol++) {
        leafNormalCtx.beginPath(); leafNormalCtx.moveTo(leafCol * 8 + 1, leafRow * 8 + 1);
        leafNormalCtx.lineTo(leafCol * 8 + 6, leafRow * 8 + 6); leafNormalCtx.stroke();
      }
    }
    const leafNormal = new THREE.CanvasTexture(leafNormalCanvas);
    leafNormal.colorSpace = THREE.NoColorSpace;
    leafNormal.wrapS = leafNormal.wrapT = THREE.RepeatWrapping;
    const leafRoughnessCanvas = document.createElement('canvas');
    leafRoughnessCanvas.width = 64; leafRoughnessCanvas.height = 64;
    const leafRoughnessCtx = leafRoughnessCanvas.getContext('2d');
    leafRoughnessCtx.fillStyle = '#bdbdbd'; leafRoughnessCtx.fillRect(0, 0, 64, 64);
    for (let leafPatch = 0; leafPatch < 80; leafPatch++) {
      leafRoughnessCtx.fillStyle = leafPatch % 2 ? '#a5a5a5' : '#d7d7d7';
      leafRoughnessCtx.fillRect((leafPatch * 19) % 64, (leafPatch * 31) % 64, 2 + leafPatch % 4, 1 + leafPatch % 3);
    }
    const leafRoughness = new THREE.CanvasTexture(leafRoughnessCanvas);
    leafRoughness.colorSpace = THREE.NoColorSpace;
    leafRoughness.wrapS = leafRoughness.wrapT = THREE.RepeatWrapping;
    leafMats.forEach((material) => { material.normalMap = leafNormal; material.normalScale.set(0.12, 0.12); material.roughnessMap = leafRoughness; });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x60472f, roughness: 0.95, vertexColors: true });
    const barkGeometry = new THREE.CylinderGeometry(0.38, 0.52, 3.5, 8, 8);
    const barkPositions = barkGeometry.attributes.position;
    const barkColors = new Float32Array(barkPositions.count * 3);
    const barkBaseColor = new THREE.Color(trunkMat.color);
    for (let vertex = 0; vertex < barkPositions.count; vertex++) {
      const radial = Math.abs(barkPositions.getX(vertex)) + Math.abs(barkPositions.getZ(vertex));
      const stripe = ((vertex * 11) % 17) * 0.012;
      const color = barkBaseColor.clone().multiplyScalar(0.76 + radial * 0.12 + stripe);
      barkColors.set([color.r, color.g, color.b], vertex * 3);
    }
    barkGeometry.setAttribute('color', new THREE.BufferAttribute(barkColors, 3));
    const treeCount = quality === 'ultra' ? 5600 : quality === 'high' ? 3600 : 2200;
    const treeDensityScale = quality === 'ultra' ? 1 : quality === 'high' ? 0.82 : 0.62;
    let canopySeed = (mapKey.length * 0x9e3779b1 + 0x51f15e) >>> 0;
    const canopySeedRandom = () => ((canopySeed = (1664525 * canopySeed + 1013904223) >>> 0) / 4294967296);
    // Real representation switching is implemented as separate draw groups
    // so distant forests can trade canopy complexity and density for silhouette.
    const canopyNearMidFar = { near: 'irregular-crown-cluster', mid: 'sparse-irregular-crown', far: 'low-poly-horizon-silhouette' };
    const foliageLodBands = [
      { distance: 100, representation: 'near', densityScale: 1, crownScale: 1 },
      { distance: 300, representation: 'mid', densityScale: 0.62, crownScale: 0.86 },
      { distance: 620, representation: 'far', densityScale: 0.28, crownScale: 0.68 }
    ];
    const treeShadowBudget = quality === 'ultra' ? 1 : quality === 'high' ? 0.65 : 0.35;
    const treeScatterAttempts = treeCount * 4;
    const treeClumpCellSize = 64;
    const treeClumpCells = new Set();
    const treeClumpKey = (x, z) => `${Math.floor(x / treeClumpCellSize)}:${Math.floor(z / treeClumpCellSize)}`;
    const forestCellSize = 180;
    const forestCells = new Map();
    const forestCellKey = (x, z) => `${Math.floor(x / forestCellSize)}:${Math.floor(z / forestCellSize)}`;
    const reserveForestCell = (x, z, radius = 1) => {
      const key = forestCellKey(x, z);
      if (forestCells.has(key)) return false;
      forestCells.set(key, radius);
      return true;
    };
    const foliageLodDistance = quality === 'ultra' ? 480 : quality === 'high' ? 360 : 240;
    // Deterministic world scatter makes map reviews and screenshot comparisons
    // repeatable; city/map key seeds placement rather than using canopySeedRandom().
    let forestSeed = (mapKey.length * 0x9e3779b1 + 0x51f15e) >>> 0;
    const forestRandom = () => ((forestSeed = (1664525 * forestSeed + 1013904223) >>> 0) / 4294967296);
    const makeCanopySet = (countScale, crownScale, suffix) => [
      new THREE.InstancedMesh(leafColorGeometry(new THREE.IcosahedronGeometry(1, 1), 0), leafMats[0], Math.ceil(treeCount * countScale)),
      new THREE.InstancedMesh(leafColorGeometry(new THREE.DodecahedronGeometry(1, 1), 1), leafMats[1], Math.ceil(treeCount * countScale)),
      new THREE.InstancedMesh(leafColorGeometry(new THREE.IcosahedronGeometry(1, 1), 2), leafMats[2], Math.ceil(treeCount * countScale) * 2),
      new THREE.InstancedMesh(leafColorGeometry(new THREE.DodecahedronGeometry(1, 1), 3), leafMats[3], Math.ceil(treeCount * countScale) * 2)
    ];
    const nearTrees = makeCanopySet(1, 1, 'near');
    const midTrees = makeCanopySet(0.62, 0.86, 'mid');
    const farTrees = makeCanopySet(0.28, 0.68, 'far');
    const lodInstanceCounters = foliageLodBands.map(() => [0, 0, 0, 0]);
    // LOD geometry sets are separate objects, and the renderer switches their
    // visibility by camera distance. Each band keeps independent capacity and
    // count; authored hero foliage remains a future art requirement.
    const foliageLodGroups = [nearTrees, midTrees, farTrees];
    foliageLodGroups.forEach((set, lodIndex) => set.forEach((mesh) => {
      mesh.userData.geometryQuality = 'procedural-low-poly-canopy';
      mesh.userData.nearHeroAsset = false;
      mesh.userData.visualStatus = 'UNVERIFIED_PROCEDURAL_FOLIAGE';
      mesh.userData.lodBand = foliageLodBands[lodIndex].representation;
      mesh.userData.lodDistance = foliageLodBands[lodIndex].distance;
    }));
    const canopyWindSeed = (mapKey.length * 0x27d4eb2d + 0x165667b1) >>> 0;
    const canopyWindPhase = (canopyWindSeed % 6283) / 1000;
    const trunks = new THREE.InstancedMesh(barkGeometry, trunkMat, treeCount);
    const branchGeometry = new THREE.CylinderGeometry(0.12, 0.24, 3.6, 7, 4);
    const branchPositions = branchGeometry.attributes.position;
    const branchColors = new Float32Array(branchPositions.count * 3);
    const branchBaseColor = new THREE.Color(trunkMat.color);
    for (let vertex = 0; vertex < branchPositions.count; vertex++) {
      const radial = Math.abs(branchPositions.getX(vertex)) + Math.abs(branchPositions.getZ(vertex));
      const variation = 0.78 + radial * 0.14 + ((vertex * 5) % 9) * 0.015;
      const color = branchBaseColor.clone().multiplyScalar(variation);
      branchColors.set([color.r, color.g, color.b], vertex * 3);
    }
    branchGeometry.setAttribute('color', new THREE.BufferAttribute(branchColors, 3));
    const branches = new THREE.InstancedMesh(branchGeometry, trunkMat, treeCount * 2);
    const counts = [0, 0, 0, 0];
    const dummy = new THREE.Object3D();
    let treeIndex = 0;
    for (let i = 0; i < treeScatterAttempts && treeIndex < treeCount; i++) {
      const x = (canopySeedRandom() - 0.5) * 7900, z = (canopySeedRandom() - 0.5) * 7900;
      if (Math.hypot(x, z) < 180 || !reserveForestCell(x, z, 1)) continue;
      const region = terrainRegionAt(x, z, mapKey);
      const clumpKey = treeClumpKey(x, z);
      if (treeClumpCells.has(clumpKey)) continue;
      const density = ({
        'granite-ridge': 0.12, 'rocky-plateau': 0.22, 'scrub-thicket': 0.68,
        'cultivated-plain': 0.28, 'river-basin': 0.42, 'lake-margin': 0.62,
        urban: 0.08, 'old-city': 0.06, industrial: 0.06
      })[region] ?? 0.2;
      if (canopySeedRandom() > density * treeDensityScale || waterAt(x, z, mapKey)) continue;
      treeClumpCells.add(clumpKey);
      const y = terrainHeight(x, z, true, mapKey);
      const scale = (region === 'granite-ridge' ? 0.48 : 0.7) + canopySeedRandom() * (region === 'granite-ridge' ? 0.55 : 0.8);
      const species = region === 'lake-margin' || region === 'river-basin'
        ? (canopySeedRandom() < 0.72 ? 'broadleaf' : 'palm')
        : region === 'cultivated-plain' || region === 'scrub-thicket'
          ? (canopySeedRandom() < 0.58 ? 'broadleaf' : 'dry-canopy')
          : region === 'granite-ridge' ? 'dry-canopy' : 'urban-tree';
      const crownSpec = [
        { dx: 0, dy: 6.2, dz: 0, sx: 2.5, sy: 2.25, sz: 2.4, family: 0 },
        { dx: -1.1, dy: 7.65, dz: 0.35, sx: 1.65, sy: 1.6, sz: 1.7, family: 1 },
        { dx: 1.05, dy: 5.75, dz: -0.35, sx: 1.8, sy: 1.55, sz: 1.75, family: 2 },
        { dx: 0.45, dy: 8.25, dz: 0.2, sx: 1.25, sy: 1.35, sz: 1.3, family: 3 }
      ];
      for (const [lobe, spec] of crownSpec.entries()) {
        const family = spec.family, index = counts[family]++;
        const palmLike = species === 'palm' && lobe > 0;
        const dryCanopy = species === 'dry-canopy';
        const lobeScale = palmLike ? 0.52 : dryCanopy ? 0.78 : 1;
        const crownY = palmLike ? 9.2 + lobe * 0.15 : dryCanopy ? 5.6 + lobe * 0.7 : spec.dy;
        const crownX = palmLike ? x + Math.sin(lobe * 2.1) * 0.65 * scale : x + spec.dx * scale;
        const crownZ = palmLike ? z + Math.cos(lobe * 2.1) * 0.65 * scale : z + spec.dz * scale;
        const lobePosition = new THREE.Vector3(crownX, y + crownY * scale, crownZ);
        const lobeSize = new THREE.Vector3(spec.sx * scale * lobeScale, spec.sy * scale * (palmLike ? 0.48 : dryCanopy ? 0.76 : 1), spec.sz * scale * lobeScale);
        const lobeRotation = new THREE.Euler(palmLike ? (lobe - 2) * 0.24 : (canopySeedRandom() - 0.5) * 0.22, canopySeedRandom() * 6.28, palmLike ? (lobe - 2) * 0.22 : (canopySeedRandom() - 0.5) * 0.24);
        // Populate independent mesh sets for real camera-driven LOD switching.
        for (const lod of foliageLodBands) {
          const lodGroup = lod.representation === 'near' ? nearTrees : lod.representation === 'mid' ? midTrees : farTrees;
          const target = lodGroup[family];
          target.userData.writeCount = target.userData.writeCount || 0;
          const writeIndex = lodInstanceCounters[foliageLodBands.indexOf(lod)][family]++;
          dummy.position.copy(lobePosition);
          dummy.position.y = y + (crownY * scale * lod.crownScale);
          dummy.position.x = x + (dummy.position.x - x) * lod.crownScale;
          dummy.position.z = z + (dummy.position.z - z) * lod.crownScale;
          dummy.scale.copy(lobeSize).multiplyScalar(lod.crownScale);
          dummy.rotation.copy(lobeRotation);
          dummy.updateMatrix(); target.setMatrixAt(writeIndex, dummy.matrix);
          target.userData.windPhaseSeed = canopyWindPhase;
          target.userData.windAmplitude = region === 'lake-margin' || region === 'river-basin' ? 0.12 : region === 'granite-ridge' ? 0.045 : 0.08;
        }
      }
      dummy.position.set(x, y + 1.75 * scale, z); dummy.scale.set(scale, scale, scale); dummy.rotation.set(0, canopySeedRandom() * 6.28, 0); dummy.updateMatrix(); trunks.setMatrixAt(treeIndex, dummy.matrix);
      // Main branch lengths and angles vary per tree; a modest lateral spread
      // makes the procedural silhouette less like a vertical pole + ball.
      for (const [branchIndex, side] of [-1, 1].entries()) {
        dummy.position.set(x + side * 0.62 * scale, y + 3.3 * scale, z + (canopySeedRandom() - 0.5) * 0.5 * scale);
        dummy.scale.set(0.85 * scale, scale, 0.85 * scale); dummy.rotation.set(0, 0, side * (0.42 + canopySeedRandom() * 0.28));
        dummy.updateMatrix(); branches.setMatrixAt(treeIndex * 2 + branchIndex, dummy.matrix);
      }
      treeIndex++;
    }
    foliageLodGroups.forEach((set, lodIndex) => {
      set.forEach((mesh, familyIndex) => {
        mesh.count = lodInstanceCounters[lodIndex][familyIndex];
        mesh.instanceMatrix.needsUpdate = true;
        mesh.castShadow = quality !== 'medium' && lodIndex === 0;
        mesh.receiveShadow = lodIndex === 0;
        mesh.computeBoundingSphere(); mesh.frustumCulled = true;
        mesh.userData.shadowBudget = treeShadowBudget;
        mesh.userData.lodRepresentations = canopyNearMidFar;
        mesh.userData.lodDistances = foliageLodBands.map((band) => band.distance);
        mesh.userData.lodBands = foliageLodBands;
        mesh.userData.lodIndex = lodIndex;
        mesh.userData.lodDistance = foliageLodBands[lodIndex].distance;
        mapGroup.add(mesh);
      });
    });
    // Camera distance is updated by the map's existing render/update path.
    // Start with near group enabled and mid/far disabled until the first update.
    midTrees.forEach((mesh) => { mesh.visible = false; });
    farTrees.forEach((mesh) => { mesh.visible = false; });
    mapGroup.userData.foliageLodGroups = foliageLodGroups;
    mapGroup.userData.foliageLodBands = foliageLodBands;
    trunks.count = treeIndex; branches.count = treeIndex * 2;
    trunks.instanceMatrix.needsUpdate = true; branches.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere(); branches.computeBoundingSphere();
    trunks.frustumCulled = true; branches.frustumCulled = true;
    trunks.castShadow = quality !== 'medium'; branches.castShadow = quality !== 'medium';
    trunks.userData.shadowBudget = treeShadowBudget; branches.userData.shadowBudget = treeShadowBudget;
    trunks.userData.lodDistance = foliageLodDistance; branches.userData.lodDistance = foliageLodDistance;
    mapGroup.add(trunks, branches);
    // Layer the forest floor with low shrubs and grass so the large terrain
    // reads as a lived-in landscape at ground level, without adding collision.
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x4b7838, roughness: 0.96 });
    const grassMats = [0x71864b, 0x879052, 0x5f7944].map((color) =>
      new THREE.MeshStandardMaterial({ color, roughness: 1, vertexColors: true, side: THREE.DoubleSide })
    );
    const grassBladeColors = grassMats.map((mat, variant) => {
      const base = new THREE.Color(mat.color), colors = new Float32Array(bladePositions.length);
      for (let vertex = 0; vertex < bladePositions.length / 3; vertex++) {
        const height = bladePositions[vertex * 3 + 1];
        const face = (vertex * 7 + variant * 3) % 5;
        const shade = 0.72 + height * 0.34 + face * 0.025;
        colors[vertex * 3] = THREE.MathUtils.clamp(base.r * shade, 0, 1);
        colors[vertex * 3 + 1] = THREE.MathUtils.clamp(base.g * shade, 0, 1);
        colors[vertex * 3 + 2] = THREE.MathUtils.clamp(base.b * shade, 0, 1);
      }
      return colors;
    });
    const groundCoverNormalCanvas = document.createElement('canvas');
    groundCoverNormalCanvas.width = 64; groundCoverNormalCanvas.height = 64;
    const groundCoverNormalCtx = groundCoverNormalCanvas.getContext('2d');
    groundCoverNormalCtx.fillStyle = '#8080ff'; groundCoverNormalCtx.fillRect(0, 0, 64, 64);
    groundCoverNormalCtx.strokeStyle = '#8a8aff'; groundCoverNormalCtx.lineWidth = 1;
    for (let stripe = 0; stripe < 16; stripe++) {
      groundCoverNormalCtx.beginPath(); groundCoverNormalCtx.moveTo(stripe * 4, 0);
      groundCoverNormalCtx.lineTo(stripe * 4 + 2, 64); groundCoverNormalCtx.stroke();
    }
    const groundCoverNormal = new THREE.CanvasTexture(groundCoverNormalCanvas);
    groundCoverNormal.colorSpace = THREE.NoColorSpace;
    groundCoverNormal.wrapS = groundCoverNormal.wrapT = THREE.RepeatWrapping;
    grassMats.forEach((material) => { material.normalMap = groundCoverNormal; material.normalScale.set(0.08, 0.08); });
    const detailCount = quality === 'ultra' ? 18000 : quality === 'high' ? 11000 : 6000;
    const groundDensityScale = quality === 'ultra' ? 1 : quality === 'high' ? 0.78 : 0.55;
    const groundScatterAttempts = detailCount * 2;
    let grassBladePlaced = 0;
    const groundCellSize = 24;
    const groundCells = new Set();
    let groundSeed = (mapKey.length * 0x85ebca6b + 0x1f123bb5) >>> 0;
    const groundRandom = () => ((groundSeed = (1664525 * groundSeed + 1013904223) >>> 0) / 4294967296);
    const groundCellKey = (x, z) => `${Math.floor(x / groundCellSize)}:${Math.floor(z / groundCellSize)}`;
    const shrubGeometry = new THREE.IcosahedronGeometry(1, 0);
    const shrubBudget = Math.floor(detailCount * 0.28);
    const shrubPositions = shrubGeometry.attributes.position;
    const shrubColors = new Float32Array(shrubPositions.count * 3);
    const shrubNormalCanvas = document.createElement('canvas');
    shrubNormalCanvas.width = 64; shrubNormalCanvas.height = 64;
    const shrubNormalCtx = shrubNormalCanvas.getContext('2d');
    shrubNormalCtx.fillStyle = '#8080ff'; shrubNormalCtx.fillRect(0, 0, 64, 64);
    shrubNormalCtx.strokeStyle = '#8a8aff'; shrubNormalCtx.lineWidth = 1;
    for (let row = 0; row < 16; row++) {
      shrubNormalCtx.beginPath(); shrubNormalCtx.moveTo(0, row * 4);
      shrubNormalCtx.lineTo(64, row * 4 + (row % 2) * 1.5); shrubNormalCtx.stroke();
    }
    const shrubNormal = new THREE.CanvasTexture(shrubNormalCanvas);
    shrubNormal.colorSpace = THREE.NoColorSpace;
    shrubNormal.wrapS = shrubNormal.wrapT = THREE.RepeatWrapping;
    shrubMat.normalMap = shrubNormal; shrubMat.normalScale.set(0.1, 0.1);
    const shrubBaseColor = new THREE.Color(shrubMat.color);
    for (let vertex = 0; vertex < shrubPositions.count; vertex++) {
      const heightCue = shrubPositions.getY(vertex) * 0.06;
      const patchCue = ((vertex * 13) % 9) * 0.014;
      const color = shrubBaseColor.clone().multiplyScalar(0.82 + heightCue + patchCue);
      shrubColors.set([color.r, color.g, color.b], vertex * 3);
    }
    shrubGeometry.setAttribute('color', new THREE.BufferAttribute(shrubColors, 3));
    shrubMat.vertexColors = true;
    const shrubs = new THREE.InstancedMesh(shrubGeometry, shrubMat, shrubBudget);
    const shrubLodDistance = quality === 'ultra' ? 220 : quality === 'high' ? 170 : 120;
    const shrubShadowBudget = quality === 'ultra' ? 1 : quality === 'high' ? 0.6 : 0.25;
    // Grass blades are crossed tapered blades rather than a single cone;
    // geometry remains deliberately low-poly and is treated as far-field cover.
    const grassBlade = new THREE.BufferGeometry();
    const grassBladeBudget = detailCount * 3;
    const grassWindSeed = (mapKey.length * 0x165667b1 + 0x9e3779b9) >>> 0;
    const grassWindPhase = (grassWindSeed % 6283) / 1000;
    const grassWindAmplitude = mapKey === 'mumbai' ? 0.1 : mapKey === 'hyderabad' ? 0.07 : 0.08;
    const grassWindUniform = new THREE.Vector3(grassWindPhase, grassWindAmplitude, mapKey === 'mumbai' ? 1.15 : 0.9);
    const grassWindDirection = mapKey === 'mumbai' ? new THREE.Vector2(1, 0.18) : mapKey === 'hyderabad' ? new THREE.Vector2(0.7, 0.4) : new THREE.Vector2(0.8, 0.3);
    grassWindDirection.normalize();
    const bladePositions = new Float32Array([
      -0.08, 0, 0, 0.08, 0, 0, 0.01, 0.78, 0,
      0, 0, -0.08, 0, 0, 0.08, 0, 0.01, 0.78,
      -0.05, 0, -0.05, 0.05, 0, 0.05, -0.02, 0.64, 0.02,
      0.05, 0, -0.05, -0.05, 0, 0.05, 0.02, 0.64, -0.02
    ]);
    grassBlade.setAttribute('position', new THREE.BufferAttribute(bladePositions, 3));
    grassBlade.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    grassBlade.computeVertexNormals();
    const grass = grassMats.map((mat, variant) => {
      const geometry = grassBlade.clone();
      geometry.setAttribute('color', new THREE.BufferAttribute(grassBladeColors[variant], 3));
      const bladeBounds = new THREE.Box3().setFromBufferAttribute(geometry.attributes.position);
      geometry.boundingBox = bladeBounds;
      geometry.boundingSphere = new THREE.Sphere(bladeBounds.getCenter(new THREE.Vector3()), bladeBounds.getSize(new THREE.Vector3()).length() * 0.5);
      const mesh = new THREE.InstancedMesh(geometry, mat, grassBladeBudget);
      mesh.userData.instanceLod = { near: 'crossed-blade-clump', mid: 'reduced-density', far: 'terrain-color-only' };
      mesh.userData.lodDistances = [80, 180, 320];
      mesh.userData.qualityVariant = quality;
      mesh.userData.nearDetailBudget = quality === 'ultra' ? 1 : quality === 'high' ? 0.78 : 0.55;
      mesh.userData.wind = { phase: grassWindPhase, amplitude: grassWindAmplitude, speed: mapKey === 'mumbai' ? 1.15 : 0.9, direction: grassWindDirection.clone() };
      mesh.userData.geometryQuality = 'procedural-crossed-blade-grass';
      mesh.userData.visualStatus = 'UNVERIFIED_PROCEDURAL_GROUND_COVER';
      return mesh;
    });
    const grassCounts = [0, 0, 0];
    let shrubCount = 0;
    for (let i = 0; i < groundScatterAttempts && grassBladePlaced < detailCount * 3; i++) {
      const x = (groundRandom() - 0.5) * 7900, z = (groundRandom() - 0.5) * 7900;
      // Leave room around avenues and distribute ground cover by biome, not
      // uniformly across roads, water, rock crests, and city hardscape.
      if (Math.abs(x) < 9 || Math.abs(z) < 9) continue;
      const region = terrainRegionAt(x, z, mapKey);
      const cellKey = groundCellKey(x, z);
      if (groundCells.has(cellKey)) continue;
      const detailDensity = ({
        'granite-ridge': 0.24, 'rocky-plateau': 0.48, 'scrub-thicket': 0.92,
        'cultivated-plain': 0.34, 'river-basin': 0.62, 'lake-margin': 0.74,
        'urban': 0.08, 'old-city': 0.06, 'industrial': 0.05
      })[region] ?? 0.28;
      if (groundRandom() > detailDensity * groundDensityScale || waterAt(x, z, mapKey)) continue;
      groundCells.add(cellKey);
      const y = terrainHeight(x, z, true, mapKey);
      const scale = (region === 'granite-ridge' ? 0.22 : 0.35) + groundRandom() * 0.6;
      dummy.position.set(x, y + 0.25 * scale, z);
      dummy.scale.set(scale, scale * (0.8 + groundRandom() * 0.5), scale);
      dummy.rotation.y = groundRandom() * 6.28;
      dummy.updateMatrix();
      for (let blade = 0; blade < 3; blade++) {
        const grassType = (i + blade) % grass.length, grassIndex = grassCounts[grassType]++;
        grassBladePlaced++;
        dummy.position.set(x + (blade - 1) * 0.14 * scale, y + 0.25 * scale, z + (blade % 2 ? 0.11 : -0.11) * scale);
        dummy.scale.set(scale * (0.5 + groundRandom() * 0.55), scale * (0.7 + groundRandom() * 0.6), scale * (0.5 + groundRandom() * 0.55));
        dummy.rotation.y = groundRandom() * 6.28;
        dummy.updateMatrix();
        grass[grassType].setMatrixAt(grassIndex, dummy.matrix);
      }
      if (i % 4 === 0 && shrubCount < shrubs.instanceMatrix.count) {
        dummy.position.set(x + (groundRandom() - 0.5) * 2, y + 0.55 * scale, z + (groundRandom() - 0.5) * 2);
        dummy.scale.set(scale * 1.3, scale * 0.8, scale * 1.1);
        dummy.rotation.set(groundRandom() * 0.2, groundRandom() * 6.28, groundRandom() * 0.2);
        dummy.updateMatrix();
        shrubs.setMatrixAt(shrubCount++, dummy.matrix);
      }
    }
    grass.forEach((mesh, index) => {
      mesh.count = grassCounts[index]; mesh.instanceMatrix.needsUpdate = true; mesh.receiveShadow = true;
      mesh.frustumCulled = true;
      mesh.userData.windPhaseSeed = grassWindPhase;
      mesh.userData.windAmplitude = grassWindAmplitude;
      mesh.userData.windSpeed = mapKey === 'mumbai' ? 1.15 : 0.9;
      mesh.userData.windUniform = grassWindUniform.clone();
      mesh.userData.windDirection = grassWindDirection.clone();
      mapGroup.add(mesh);
    });
    shrubs.count = shrubCount; shrubs.instanceMatrix.needsUpdate = true;
    shrubs.computeBoundingSphere(); shrubs.frustumCulled = true;
    shrubs.castShadow = quality !== 'medium';
    shrubs.userData.shadowBudget = shrubShadowBudget;
    shrubs.userData.lodDistance = shrubLodDistance;
    mapGroup.add(shrubs);

    // Rock scatter is batched by silhouette/material and restricted to rocky
    // terrain. Instancing avoids hundreds of individual draw calls; collider
    // bounds stay independent from the render mesh and remain conservative.
    const rockMaterials = [0x77766c, 0x8b8172, 0x686b66].map((color) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.94, metalness: 0.015, vertexColors: true, flatShading: true })
    );
    const rockWeatherCanvas = document.createElement('canvas');
    rockWeatherCanvas.width = 128; rockWeatherCanvas.height = 128;
    const rockWeatherCtx = rockWeatherCanvas.getContext('2d');
    rockWeatherCtx.fillStyle = '#808080'; rockWeatherCtx.fillRect(0, 0, 128, 128);
    for (let stain = 0; stain < 90; stain++) {
      const sx = (stain * 23) % 128, sy = (stain * 41) % 128;
      rockWeatherCtx.fillStyle = stain % 3 ? '#727272' : '#969696';
      rockWeatherCtx.fillRect(sx, sy, 2 + stain % 7, 2 + stain % 5);
    }
    const rockWeatherMap = new THREE.CanvasTexture(rockWeatherCanvas);
    rockWeatherMap.colorSpace = THREE.NoColorSpace;
    rockWeatherMap.wrapS = rockWeatherMap.wrapT = THREE.RepeatWrapping;
    rockWeatherMap.repeat.set(2.5, 2.5);
    rockMaterials.forEach((material) => { material.roughnessMap = rockWeatherMap; material.roughness = 0.92; });
    const rockNormalCanvas = document.createElement('canvas');
    rockNormalCanvas.width = 64; rockNormalCanvas.height = 64;
    const rockNormalCtx = rockNormalCanvas.getContext('2d');
    rockNormalCtx.fillStyle = '#8080ff'; rockNormalCtx.fillRect(0, 0, 64, 64);
    rockNormalCtx.strokeStyle = '#7777ff'; rockNormalCtx.lineWidth = 2;
    for (let band = 0; band < 12; band++) {
      rockNormalCtx.beginPath(); rockNormalCtx.moveTo(0, band * 6);
      rockNormalCtx.lineTo(64, band * 6 + (band % 3) * 2); rockNormalCtx.stroke();
    }
    const rockNormal = new THREE.CanvasTexture(rockNormalCanvas);
    rockNormal.colorSpace = THREE.NoColorSpace;
    rockNormal.wrapS = rockNormal.wrapT = THREE.RepeatWrapping;
    const rockRoughnessCanvas = document.createElement('canvas');
    rockRoughnessCanvas.width = 64; rockRoughnessCanvas.height = 64;
    const rockRoughnessCtx = rockRoughnessCanvas.getContext('2d');
    rockRoughnessCtx.fillStyle = '#d0d0d0'; rockRoughnessCtx.fillRect(0, 0, 64, 64);
    for (let patch = 0; patch < 48; patch++) {
      const px = (patch * 29) % 64, py = (patch * 17) % 64;
      rockRoughnessCtx.fillStyle = patch % 3 ? '#b5b5b5' : '#e2e2e2';
      rockRoughnessCtx.fillRect(px, py, 3 + patch % 5, 2 + patch % 4);
    }
    const rockRoughness = new THREE.CanvasTexture(rockRoughnessCanvas);
    rockRoughness.colorSpace = THREE.NoColorSpace;
    rockRoughness.wrapS = rockRoughness.wrapT = THREE.RepeatWrapping;
    rockMaterials.forEach((material) => { material.normalMap = rockNormal; material.normalScale.set(0.16, 0.16); material.roughnessMap = rockRoughness; });
    // Jagged boulder forms: triangulated, flattened, asymmetrically scaled
    // silhouettes with deterministic vertex displacement and per-face material
    // breakup. Still procedural; intended as mid-distance rock LOD, not hero art.
    function makeFracturedRockGeometry(seed, detail = 2) {
      const geometry = new THREE.IcosahedronGeometry(1, detail);
      const positions = geometry.attributes.position;
      let state = seed >>> 0;
      const random = () => ((state = (1664525 * state + 1013904223) >>> 0) / 4294967296);
      const noise = new Float32Array(positions.count);
      for (let i = 0; i < positions.count; i++) {
        const p = new THREE.Vector3().fromBufferAttribute(positions, i);
        const radial = 0.78 + random() * 0.28;
        p.multiplyScalar(radial);
        p.y *= 0.72 + random() * 0.2;
        positions.setXYZ(i, p.x, p.y, p.z);
        noise[i] = random();
      }
      geometry.setAttribute('rockNoise', new THREE.BufferAttribute(noise, 1));
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      return geometry;
    }
    const rockGeometries = [
      makeFracturedRockGeometry(21 + rockGeometrySeed, 2),
      makeFracturedRockGeometry(91 + rockGeometrySeed, 2),
      makeFracturedRockGeometry(177 + rockGeometrySeed, 1)
    ];
    // Rock faces use a low-amplitude vertex-color palette variation. This
    // provides strata/oxide hints at distance but is not an authored geology
    // texture or a physically layered erosion material.
    rockGeometries.forEach((geometry, type) => {
      const positions = geometry.attributes.position;
      const colors = new Float32Array(positions.count * 3);
      const base = new THREE.Color(rockMaterials[type].color);
      const normal = new THREE.Vector3();
      for (let i = 0; i < positions.count; i++) {
        normal.fromBufferAttribute(geometry.attributes.normal, i);
        const heightBand = positions.getY(i) * 0.12;
        const faceVariation = 0.88 + Math.abs(normal.y) * 0.08 + heightBand + (i % 7) * 0.006;
        colors[i * 3] = THREE.MathUtils.clamp(base.r * faceVariation, 0, 1);
        colors[i * 3 + 1] = THREE.MathUtils.clamp(base.g * faceVariation, 0, 1);
        colors[i * 3 + 2] = THREE.MathUtils.clamp(base.b * faceVariation, 0, 1);
      }
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      rockMaterials[type].vertexColors = true;
    });
    const rockLodBands = [
      { distance: 90, representation: 'near-fractured-boulder', densityScale: 1, scale: 1 },
      { distance: 240, representation: 'mid-instanced-boulder', densityScale: 0.68, scale: 0.82 },
      { distance: 480, representation: 'far-rock-silhouette', densityScale: 0.32, scale: 0.64 }
    ];
    const rockLodCounts = rockLodBands.map(() => [0, 0, 0]);
    const rockLodGroups = rockLodBands.map((band) => rockGeometries.map((geometry, type) => {
      const mesh = new THREE.InstancedMesh(geometry, rockMaterials[type], Math.ceil(520 * band.densityScale));
      mesh.userData.geometryQuality = 'procedural-mid-distance-fractured-form';
      mesh.userData.nearHeroAsset = false;
      mesh.userData.visualStatus = 'UNVERIFIED_PROCEDURAL_ROCK';
      mesh.userData.lodBand = band.representation;
      mesh.userData.lodDistance = band.distance;
      return mesh;
    }));
    const rockLodDistance = quality === 'ultra' ? 380 : quality === 'high' ? 300 : 220;
    const rockNearMidFar = { near: 'fractured-boulder', mid: 'instanced-low-poly', far: 'terrain-silhouette' };
    const rockWind = { phase: rockWindPhase, amplitude: 0.018, intendedEffect: 'attached-vegetation-only' };
    const rockShadowBudget = quality === 'ultra' ? 1 : quality === 'high' ? 0.7 : 0.3;
    const rockCellSize = 36;
    const rockClumpBudget = quality === 'ultra' ? 520 : quality === 'high' ? 360 : 220;
    const rockDensityScale = quality === 'ultra' ? 1 : quality === 'high' ? 0.78 : 0.55;
    const rockGeometrySeed = (mapKey.length * 0x27d4eb2d + 0x165667b1) >>> 0;
    const rockAttemptBudget = rockClumpBudget * 8;
    const rockWindSeed = (mapKey.length * 0x51f15e + 0x27d4eb2d) >>> 0;
    const rockWindPhase = (rockWindSeed % 6283) / 1000;
    const rockCells = new Set();
    const rockCellKey = (x, z) => `${Math.floor(x / rockCellSize)}:${Math.floor(z / rockCellSize)}`;
    const rockGrassMats = [0x626e4e, 0x707b58, 0x8a8a68].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.98 }));
    const rockGrassGeometry = new THREE.ConeGeometry(0.18, 0.72, 4);
    const rockGrassPositions = rockGrassGeometry.attributes.position;
    const rockGrassColors = new Float32Array(rockGrassPositions.count * 3);
    const rockGrassBaseColor = new THREE.Color(rockGrassMats[0].color);
    for (let vertex = 0; vertex < rockGrassPositions.count; vertex++) {
      const heightCue = rockGrassPositions.getY(vertex) * 0.12;
      const variation = 0.78 + heightCue + ((vertex * 7) % 9) * 0.016;
      const color = rockGrassBaseColor.clone().multiplyScalar(variation);
      rockGrassColors.set([color.r, color.g, color.b], vertex * 3);
    }
    rockGrassGeometry.setAttribute('color', new THREE.BufferAttribute(rockGrassColors, 3));
    rockGrassMats.forEach((material) => { material.vertexColors = true; material.side = THREE.DoubleSide; });
    const rockGrass = rockGrassMats.map((mat) => new THREE.InstancedMesh(rockGrassGeometry, mat, 1800));
    const rockGrassCounts = [0, 0, 0];
    let rockSeed = (mapKey.length * 0xc2b2ae35 + 0x6d2b79f5) >>> 0;
    const rockRandom = () => ((rockSeed = (1664525 * rockSeed + 1013904223) >>> 0) / 4294967296);
    let rockCounts = [0, 0, 0], rockPlaced = 0, rockAttempts = 0;
    const rockDummy = new THREE.Object3D();
    while (rockPlaced < rockClumpBudget && rockAttempts++ < rockAttemptBudget) {
      const x = (rockRandom() - 0.5) * 7800, z = (rockRandom() - 0.5) * 7800;
      const region = terrainRegionAt(x, z, mapKey);
      const rockCell = rockCellKey(x, z);
      if (rockCells.has(rockCell)) continue;
      const rockDensity = region === 'granite-ridge' ? 0.82 : region === 'rocky-plateau' ? 0.2 : 0;
      if (rockRandom() > rockDensity * rockDensityScale || waterAt(x, z, mapKey)) continue;
      rockCells.add(rockCell);
      const y = terrainHeight(x, z, true, mapKey), size = 1.2 + rockRandom() * 5.8;
      const type = Math.floor(rockRandom() * rockGeometries.length);
      rockCounts[type]++;
      rockDummy.position.set(x, y + size * 0.24, z);
      rockDummy.scale.set(size, size * (0.36 + rockRandom() * 0.3), size * (0.62 + rockRandom() * 0.42));
      rockDummy.rotation.set(rockRandom() * 0.24, rockRandom() * Math.PI * 2, rockRandom() * 0.2);
      rockDummy.updateMatrix();
      // Populate the three rock LOD groups with the same authored scatter,
      // progressively reduced scale and density for distant representation.
      for (const [lodIndex, lodBand] of rockLodBands.entries()) {
        if (rockRandom() > lodBand.densityScale) continue;
        const target = rockLodGroups[lodIndex][type];
        const writeIndex = rockLodCounts[lodIndex][type]++;
        rockDummy.position.set(x, y + size * 0.24 * lodBand.scale, z);
        rockDummy.scale.set(size * lodBand.scale, size * (0.36 + rockRandom() * 0.3) * lodBand.scale, size * (0.62 + rockRandom() * 0.42) * lodBand.scale);
        rockDummy.rotation.set(rockRandom() * 0.24, rockRandom() * Math.PI * 2, rockRandom() * 0.2);
        rockDummy.updateMatrix(); target.setMatrixAt(writeIndex, rockDummy.matrix);
      }
      // Small, sparse tufts collect in cracks and at the foot of outcrops.
      if (region === 'rocky-plateau' || (region === 'granite-ridge' && size < 3.4)) {
        for (let tuft = 0; tuft < 3; tuft++) {
          const grassType = (type + tuft) % rockGrass.length, grassIndex = rockGrassCounts[grassType]++;
          rockDummy.position.set(x + (rockRandom() - 0.5) * size * 1.2, y + 0.06, z + (rockRandom() - 0.5) * size * 1.2);
          rockDummy.scale.set(0.45 + rockRandom() * 0.8, 0.45 + rockRandom() * 0.75, 0.45 + rockRandom() * 0.8);
          rockDummy.rotation.set((rockRandom() - 0.5) * 0.25, rockRandom() * 6.28, (rockRandom() - 0.5) * 0.2);
          rockDummy.updateMatrix(); rockGrass[grassType].setMatrixAt(grassIndex, rockDummy.matrix);
        }
      }
      solids.push([x - size, y, z - size, x + size, y + size, z + size]);
      rockPlaced++;
    }
    rockLodGroups.forEach((set, lodIndex) => set.forEach((mesh, type) => {
      mesh.count = rockLodCounts[lodIndex][type];
      mesh.castShadow = quality !== 'medium' && lodIndex === 0;
      mesh.receiveShadow = lodIndex === 0;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere(); mesh.frustumCulled = true;
      mesh.userData.lodDistance = rockLodBands[lodIndex].distance;
      mesh.userData.lodRepresentations = rockNearMidFar;
      mesh.userData.lodIndex = lodIndex;
      mesh.userData.shadowBudget = rockShadowBudget;
      mesh.userData.windPhaseSeed = rockWindPhase;
      mesh.userData.windAmplitude = 0.018;
      mesh.userData.wind = { ...rockWind };
      mapGroup.add(mesh);
    }));
    rockLodGroups[1].forEach((mesh) => { mesh.visible = false; });
    rockLodGroups[2].forEach((mesh) => { mesh.visible = false; });
    mapGroup.userData.rockLodGroups = rockLodGroups;
    mapGroup.userData.rockLodBands = rockLodBands;
    rockGrass.forEach((mesh, type) => {
      mesh.count = rockGrassCounts[type];
      mesh.castShadow = false; mesh.receiveShadow = true;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere(); mesh.frustumCulled = true;
      mapGroup.add(mesh);
    });
    const paintMats = ['#bd9b70', '#c98969', '#829994', '#c2a76f', '#a88778', '#9da77c'].map((color) => assets.createPBRMaterial('facade', color, { repeat: [2, 2], roughness: 0.86 }));
    const windowMat = new THREE.MeshPhysicalMaterial({ color: 0x70a7b6, roughness: 0.16, metalness: 0.28, transparent: true, opacity: 0.54, clearcoat: 0.9 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe0cfaa, roughness: 0.72 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x624736, roughness: 0.78 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xb7a684, roughness: 0.94 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x765a3d, roughness: 0.82 });
    const bookMats = [0x8a493c, 0x35566a, 0x9c7848, 0x506440].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.92 }));
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x4d514b, roughness: 0.88 });
    const lootSpots = [];
    const medkitSpots = [];
    const doors = [];
    const settlements = [[-2900, -2100], [2700, -2300], [-2600, 2500], [2800, 2450], [200, -3400], [3650, 300], [-100, 3350], [-3650, -350], [-800, 400], [900, 1800], [-1700, -500], [1750, -900]];
    for (const [cx, cz] of settlements) {
      for (let j = 0; j < 7; j++) {
        const townMat = paintMats[Math.abs(j + Math.round((cx + cz) / 34)) % paintMats.length];
        const x = cx + (j % 3) * 12 - 12, z = cz + Math.floor(j / 3) * 13 - 9, h = 5 + Math.random() * 8;
        const y = terrainHeight(x, z);
        const wall = (wx, wy, wz, ww, wh, wd) => {
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), townMat);
          mesh.position.set(wx, wy + wh / 2, wz); mesh.castShadow = mesh.receiveShadow = true; mapGroup.add(mesh);
          solids.push([wx - ww / 2, wy, wz - wd / 2, wx + ww / 2, wy + wh, wz + wd / 2]);
        };
        const wallT = 0.32, doorW = 2.2, doorH = 2.35, seg = (8 - doorW) / 2;
        const base = y + 0.18;
        const floor = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.18, 7.8), floorMat);
        floor.position.set(x, y + 0.09, z); floor.receiveShadow = true; mapGroup.add(floor);
        wall(x, base, z - 4 + wallT / 2, 8, h, wallT);
        const windowWidth = 1.8, sill = 1.25, windowTop = 3.15;
        for (const side of [-1, 1]) {
          const wx = x + side * (4 - wallT / 2);
          const frameSide = side * (4 - wallT * 1.3);
          wall(wx, base, z - 2.45, wallT, h, 3.1);
          wall(wx, base, z + 2.45, wallT, h, 3.1);
          wall(wx, base, z, wallT, sill, windowWidth);
          if (h > windowTop) wall(wx, base + windowTop, z, wallT, h - windowTop, windowWidth);
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.045, windowTop - sill - 0.08, windowWidth - 0.08), windowMat);
          pane.position.set(frameSide, base + (windowTop + sill) / 2, z); pane.castShadow = true; mapGroup.add(pane);
          for (const hz of [-windowWidth / 2 - 0.06, windowWidth / 2 + 0.06]) {
            const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.12, windowTop - sill + 0.22, 0.12), trimMat);
            jamb.position.set(frameSide, base + (windowTop + sill) / 2, z + hz); jamb.castShadow = true; mapGroup.add(jamb);
          }
          for (const hy of [sill - 0.05, windowTop + 0.03]) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, windowWidth + 0.22), trimMat);
            rail.position.set(frameSide, base + hy, z); rail.castShadow = true; mapGroup.add(rail);
          }
          const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, windowTop - sill - 0.08, 0.07), trimMat);
          mullion.position.set(frameSide + side * 0.04, base + (windowTop + sill) / 2, z); mapGroup.add(mullion);
        }
        wall(x - (doorW + seg) / 2, base, z + 4 - wallT / 2, seg, h, wallT);
        wall(x + (doorW + seg) / 2, base, z + 4 - wallT / 2, seg, h, wallT);
        wall(x, base + doorH, z + 4 - wallT / 2, doorW, h - doorH, wallT);
        const doorwayZ = z + 4 - wallT / 2;
        const hinge = new THREE.Group();
        hinge.position.set(x - doorW / 2, base, doorwayZ);
        mapGroup.add(hinge);
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.13), doorMat);
        leaf.position.set(doorW / 2, doorH / 2, 0); leaf.castShadow = leaf.receiveShadow = true; hinge.add(leaf);
        const inset = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.35, doorH - 0.45, 0.035), new THREE.MeshStandardMaterial({ color: 0x806047, roughness: 0.76 }));
        inset.position.set(doorW / 2, doorH / 2 + 0.03, 0.08); hinge.add(inset);
        for (const py of [0.18, doorH - 0.18]) {
          const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 8), trimMat);
          pin.position.set(0.08, py, 0); hinge.add(pin);
        }
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), trimMat);
        knob.position.set(doorW - 0.2, doorH * 0.48, 0.12); hinge.add(knob);
        const solid = [x - doorW / 2, base, doorwayZ - 0.12, x + doorW / 2, base + doorH, doorwayZ + 0.12];
        solids.push(solid);
        doors.push({ pivot: hinge, solid, x, z: z + 4.5, open: false, angle: 0, target: 0 });
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 0.46), woodMat);
        shelf.position.set(x - 2.85, base + 1.45, z - 3.52); shelf.castShadow = true; mapGroup.add(shelf);
        const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 0.5), woodMat);
        cabinet.position.set(x - 2.85, base + 0.68, z - 3.47); cabinet.castShadow = true; mapGroup.add(cabinet);
        solids.push([x - 3.48, base + 0.16, z - 3.72, x - 2.22, base + 1.2, z - 3.22]);
        for (let book = 0; book < 4; book++) {
          const tome = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34 + (book % 2) * 0.1, 0.24), bookMats[book]);
          tome.position.set(x - 3.42 + book * 0.34, base + 1.73, z - 3.52); mapGroup.add(tome);
        }
        const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.12, 0.9), woodMat);
        tableTop.position.set(x - 1.45, base + 0.77, z + 1.2); tableTop.castShadow = true; mapGroup.add(tableTop);
        for (const tx of [-0.55, 0.55]) for (const tz of [-0.34, 0.34]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.09), woodMat);
          leg.position.set(x - 1.45 + tx, base + 0.37, z + 1.2 + tz); leg.castShadow = true; mapGroup.add(leg);
        }
        solids.push([x - 2.15, base, z + 0.7, x - 0.75, base + 0.78, z + 1.7]);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.35, 8.5), roofMat);
        roof.position.set(x, base + h + 0.16, z); roof.castShadow = true; mapGroup.add(roof);
        // A real stepped stair and loft landing make taller houses explorable.
        if (h > 6.2) {
          const steps = 9, rise = (h - 2.6) / steps, tread = 0.5;
          const stairMat = new THREE.MeshStandardMaterial({ color: 0x816747, roughness: 0.9 });
          for (let step = 0; step < steps; step++) {
            const stepY = base + rise * (step + 1);
            const stepZ = z + 2.5 - step * tread;
            const stair = new THREE.Mesh(new THREE.BoxGeometry(1.35, rise, tread), stairMat);
            stair.position.set(x + 2.25, base + rise * (step + 0.5), stepZ); stair.castShadow = stair.receiveShadow = true; mapGroup.add(stair);
            solids.push([x + 1.575, base, stepZ - tread / 2, x + 2.925, stepY, stepZ + tread / 2]);
          }
          const loftY = base + h - 2.6;
          const loft = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.16, 2.4), floorMat);
          loft.position.set(x + 2.1, loftY, z - 2.65); loft.receiveShadow = true; mapGroup.add(loft);
          solids.push([x + 0.35, loftY - 0.08, z - 3.85, x + 3.85, loftY + 0.08, z - 1.45]);
          if (j === 0) lootSpots.push([x + 2.1, z - 2.6, loftY + 0.12]);
        }
        if (j === 0) lootSpots.push([x - 1.4, z - 0.7, base]);
        if (j === 3) medkitSpots.push([x + 0.45, z + 0.3, base]);
      }
    }
    const roadCityPalette = {
      hyderabad: { asphalt: 0x464746, base: 0x635c4e, shoulder: 0x827661 },
      mumbai: { asphalt: 0x3c4548, base: 0x58635d, shoulder: 0x777e75 },
      bengaluru: { asphalt: 0x434745, base: 0x615e4f, shoulder: 0x7c8066 },
      delhi: { asphalt: 0x494844, base: 0x6b6253, shoulder: 0x8a7d67 }
    }[mapKey] || { asphalt: 0x464746, base: 0x635c4e, shoulder: 0x827661 };
    const roadMat = new THREE.MeshStandardMaterial({ color: roadCityPalette.asphalt, roughness: 0.95 });
    const roadBaseMat = new THREE.MeshStandardMaterial({ color: roadCityPalette.base, roughness: 0.98 });
    const shoulderMat = new THREE.MeshStandardMaterial({ color: roadCityPalette.shoulder, roughness: 0.98 });
    const roadGrainCanvas = document.createElement('canvas');
    roadGrainCanvas.width = 128; roadGrainCanvas.height = 128;
    const roadGrainCtx = roadGrainCanvas.getContext('2d');
    roadGrainCtx.fillStyle = '#808080'; roadGrainCtx.fillRect(0, 0, 128, 128);
    for (let grain = 0; grain < 320; grain++) {
      const gx = (grain * 37) % 128, gy = (grain * 19) % 128;
      roadGrainCtx.fillStyle = grain % 2 ? '#727272' : '#929292';
      roadGrainCtx.fillRect(gx, gy, 1 + grain % 3, 1);
    }
    const roadGrain = new THREE.CanvasTexture(roadGrainCanvas);
    roadGrain.colorSpace = THREE.NoColorSpace;
    roadGrain.wrapS = roadGrain.wrapT = THREE.RepeatWrapping;
    roadGrain.repeat.set(36, 36);
    roadMat.roughnessMap = roadGrain;
    roadMat.normalMap = roadGrain; roadMat.normalScale.set(0.05, 0.05);
    roadBaseMat.roughnessMap = roadGrain;
    shoulderMat.roughnessMap = roadGrain;
    for (const [x, z, w, d] of [[0, 0, 16, 8000], [0, 0, 8000, 16], [-3000, 0, 10, 5200], [3000, 0, 10, 5200], [0, -2600, 5200, 10], [0, 2600, 5200, 10], [-1850, -1750, 3200, 10], [1900, 1600, 3000, 10]]) {
      // Layered road cross-section: compacted earth/gravel shoulders and a
      // darker paved center. The ribbon remains code-generated map geometry.
      const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(w + 3.2, d + 3.2), shoulderMat);
      shoulder.rotation.x = -Math.PI / 2; shoulder.position.set(x, 0.055, z); shoulder.receiveShadow = true; mapGroup.add(shoulder);
      const base = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.0, d + 1.0), roadBaseMat);
      base.rotation.x = -Math.PI / 2; base.position.set(x, 0.062, z); base.receiveShadow = true; mapGroup.add(base);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
      road.rotation.x = -Math.PI / 2; road.position.set(x, 0.07, z); road.receiveShadow = true; mapGroup.add(road);
    }
    // Faded lane dashes and roadside gravel make the road network legible from
    // the drop camera while keeping every decoration out of the collision list.
    const laneMat = new THREE.MeshStandardMaterial({ color: 0xc9b98e, roughness: 0.9, transparent: true, opacity: 0.72 });
    const dashCount = 250;
    const zDashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 12), laneMat, dashCount);
    const xDashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(12, 0.28), laneMat, dashCount);
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xe0d2aa, roughness: 0.92, transparent: true, opacity: 0.42 });
    const zEdges = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 8000), edgeMat, 2);
    const xEdges = new THREE.InstancedMesh(new THREE.PlaneGeometry(8000, 0.16), edgeMat, 2);
    const dashTransform = new THREE.Object3D();
    dashTransform.position.set(-7.4, 0.086, 0); dashTransform.rotation.set(-Math.PI / 2, 0, 0); dashTransform.updateMatrix(); zEdges.setMatrixAt(0, dashTransform.matrix);
    dashTransform.position.set(7.4, 0.086, 0); dashTransform.updateMatrix(); zEdges.setMatrixAt(1, dashTransform.matrix);
    dashTransform.position.set(0, 0.086, -7.4); dashTransform.updateMatrix(); xEdges.setMatrixAt(0, dashTransform.matrix);
    dashTransform.position.set(0, 0.086, 7.4); dashTransform.updateMatrix(); xEdges.setMatrixAt(1, dashTransform.matrix);
    let dashIndex = 0;
    for (let p = -3980; p <= 3980 && dashIndex < dashCount; p += 32, dashIndex++) {
      dashTransform.position.set(0, 0.085, p); dashTransform.rotation.set(-Math.PI / 2, 0, 0); dashTransform.updateMatrix(); zDashes.setMatrixAt(dashIndex, dashTransform.matrix);
      dashTransform.position.set(p, 0.085, 0); dashTransform.updateMatrix(); xDashes.setMatrixAt(dashIndex, dashTransform.matrix);
    }
    mapGroup.add(zDashes, xDashes, zEdges, xEdges);

    // A few recognizable field structures break up the skyline and give
    // squads useful visual bearings across the open terrain.
    const outpostMat = assets.createPBRMaterial('facade', '#8c7658', { repeat: [2, 2], roughness: 0.9 });
    const outposts = [[-1500, 1200], [1500, -1250], [2700, 1750], [-2700, -1600], [0, 2500], [200, -2650], [-3500, 250], [3400, -3200], [-700, -3650], [1050, 3350]];
    outposts.forEach(([x, z], i) => {
      const y = terrainHeight(x, z);
      const w = i === 2 ? 12 : 10, h = i === 2 ? 6.5 : 5.5;
      const addWall = (cx, cy, cz, ww, wh, wd) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), outpostMat);
        wall.position.set(cx, cy + wh / 2, cz); wall.castShadow = wall.receiveShadow = true; mapGroup.add(wall);
        solids.push([cx - ww / 2, cy, cz - wd / 2, cx + ww / 2, cy + wh, cz + wd / 2]);
      };
      const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, 8), roofMat);
      floor.position.set(x, y + 0.11, z); floor.receiveShadow = true; mapGroup.add(floor);
      const wallT = 0.36, doorW = 2.5, doorH = 2.65, segment = (w - doorW) / 2;
      addWall(x, y + 0.22, z - 4 + wallT / 2, w, h, wallT);
      addWall(x - w / 2 + wallT / 2, y + 0.22, z, wallT, h, 8);
      addWall(x + w / 2 - wallT / 2, y + 0.22, z, wallT, h, 8);
      addWall(x - (doorW + segment) / 2, y + 0.22, z + 4 - wallT / 2, segment, h, wallT);
      addWall(x + (doorW + segment) / 2, y + 0.22, z + 4 - wallT / 2, segment, h, wallT);
      addWall(x, y + 0.22 + doorH, z + 4 - wallT / 2, doorW, h - doorH, wallT);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.45, 8.6), roofMat);
      roof.position.set(x, y + h + 0.22, z); roof.castShadow = true; mapGroup.add(roof);
      solids.push([x - w / 2, y + h, z - 4, x + w / 2, y + h + 0.45, z + 4]);
      // Water tank on a short frame gives the outpost a distinct silhouette.
      const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4, 6), trunkMat);
      frame.position.set(x + w / 2 + 2, y + 2, z); frame.castShadow = true; mapGroup.add(frame);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.5, 10), roofMat);
      tank.position.set(x + w / 2 + 2, y + 4.65, z); tank.castShadow = true; mapGroup.add(tank);
      lootSpots.push([x - 2, z - 1, y + 0.22]);
    });
    const spawns = Array.from({ length: 64 }, () => { const a = Math.random() * Math.PI * 2, r = 900 + Math.random() * 2700; return [Math.cos(a) * r, Math.sin(a) * r]; });
    const pickups = [];
    for (let i = 0; i < 100; i++) {
      const a = Math.random() * Math.PI * 2, r = 350 + Math.random() * 3500, x = Math.cos(a) * r, z = Math.sin(a) * r;
      const y = terrainHeight(x, z);
      const weapon = (Math.random() * 6) | 0;
      const m = makeGroundWeapon(weapon, assets); m.position.set(x, y + 0.22, z); mapGroup.add(m);
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.14), new THREE.MeshStandardMaterial({ color: [0x4d8cff, 0xffaa48, 0xc7e5ff, 0x60d6be, 0xff5d32, 0x75d7ed][weapon], emissive: [0x173166, 0x5a3310, 0x31506e, 0x0c4538, 0x541a0c, 0x104350][weapon], roughness: 0.4 }));
      marker.position.set(x, y + 1.4, z); mapGroup.add(marker);
      pickups.push({ m, marker, y, t: 0, loot: true, weapon });
    }
    for (const [x, z, y] of lootSpots) {
      const weapon = (Math.random() * 6) | 0;
      const m = makeGroundWeapon(weapon, assets); m.position.set(x, y + 0.22, z); mapGroup.add(m);
      pickups.push({ m, y, t: 0, loot: true, weapon });
    }
    for (const [x, z, y] of medkitSpots) {
      const m = makeMedkitMesh(); m.position.set(x, y + 0.42, z); mapGroup.add(m);
      pickups.push({ m, y, t: 0, loot: true, kind: 'medkit' });
    }
    const vehicleSites = [[-2950, -2050, 0.55], [2750, -2250, 2.1], [-2550, 2450, -1.0], [2850, 2400, 0.2], [150, -3400, 1.45], [3600, 350, -0.2], [-3550, -320, 0.9], [1200, 1700, 2.7], [-1750, -550, -1.2], [1750, -950, 0.4], [-700, 3450, 1.8], [3250, -3150, 2.5], [-3350, 2300, -0.7], [2300, 3300, 0.1], [-1200, -3700, -2.2], [3900, -1200, Math.PI]];
    const vehicles = [];
    for (const [x, z, yaw] of vehicleSites) {
      const loaded = await assets.tryLoadGLB('/models/props/polyhaven-covered-car/covered_car.gltf', { scale: 1 });
      if (loaded) {
        const car = loaded.model;
        const bounds = new THREE.Box3().setFromObject(car);
        const size = bounds.getSize(new THREE.Vector3());
        if (size.x > 0 && size.z > 0) {
          const factor = 4.4 / Math.max(size.x, size.z);
          car.scale.multiplyScalar(factor);
        }
        car.position.set(x, terrainHeight(x, z), z);
        car.rotation.y = yaw;
        car.traverse((object) => { if (object.isMesh) object.castShadow = object.receiveShadow = true; });
        mapGroup.add(car);
        const solid = [x - 2.25, terrainHeight(x, z), z - 2.25, x + 2.25, terrainHeight(x, z) + 2.1, z + 2.25];
        solids.push(solid);
        vehicles.push({ mesh: car, x, z, yaw, speed: 0, wheels: [], solid, occupied: false });
      }
    }
    // Original low-poly transport aircraft, authored from primitive meshes.
    // Its broad silhouette stays readable during the high-altitude drop.
    const aircraft = new THREE.Group();
    const airframe = new THREE.MeshPhysicalMaterial({ color: 0x58645d, roughness: 0.48, metalness: 0.55, clearcoat: 0.3 });
    const canopy = new THREE.MeshPhysicalMaterial({ color: 0x78b7cc, roughness: 0.14, metalness: 0.35, transparent: true, opacity: 0.86 });
    const wing = new THREE.Mesh(new THREE.BoxGeometry(29, 0.55, 4.4), airframe);
    wing.position.y = 0.2; aircraft.add(wing);
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.85, 26, 12), airframe);
    fuselage.rotation.x = Math.PI / 2; fuselage.position.y = 0.1; aircraft.add(fuselage);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.45, 5, 12), airframe);
    nose.rotation.x = Math.PI / 2; nose.position.z = 15; aircraft.add(nose);
    const tailWing = new THREE.Mesh(new THREE.BoxGeometry(10, 0.35, 2.7), airframe);
    tailWing.position.set(0, 1.1, -12); aircraft.add(tailWing);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.6, 3.2), airframe);
    fin.position.set(0, 2.4, -11.7); aircraft.add(fin);
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 4.2), canopy);
    cockpit.position.set(0, 1.25, 5.5); aircraft.add(cockpit);
    for (const side of [-1, 1]) {
      const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 4.4, 10), airframe);
      nacelle.rotation.x = Math.PI / 2; nacelle.position.set(side * 7.5, -0.3, 1.6); aircraft.add(nacelle);
      const prop = new THREE.Group(); prop.position.set(side * 7.5, -0.3, 4.1); aircraft.add(prop);
      for (let blade = 0; blade < 4; blade++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.32), airframe);
        b.rotation.z = blade * Math.PI / 2; prop.add(b);
      }
    }
    aircraft.traverse((object) => { if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; } });
    aircraft.position.set(-3900, 190, 0);
    aircraft.rotation.y = Math.PI / 2;
    mapGroup.add(aircraft);
    const border = new THREE.Mesh(new THREE.CylinderGeometry(5650, 5650, 260, 128, 1, true), new THREE.MeshBasicMaterial({ color: 0x2db8ff, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false }));
    border.position.y = 42; mapGroup.add(border);
    return { cfg, mapGroup, solids, spawns, pickups, battleRoyale: true, border, aircraft, doors, vehicles };
  }
  const spawns = [
    [0, 14], [0, -14], [-22, -22], [22, -22],
    [-22, 22], [22, 22], [-34, 0], [34, 0]
  ];
  const packs = [];

  // Shared procedural PBR materials
  const asphaltMat = assets.createPBRMaterial('asphalt', '#3b3e42', { repeat: [1, 10], roughness: 0.72, clearcoat: mapKey === 'mumbai' ? 0.35 : 0.08 });
  const groundMat = assets.createPBRMaterial('ground', cfg.groundHex, { repeat: [12, 12], roughness: 0.92 });
  const stoneMat = assets.createPBRMaterial('sandstone', mapKey === 'delhi' ? '#c99363' : '#d8c298', { repeat: [2, 2], roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf2e5c9, roughness: 0.75 });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x1b8a7e, roughness: 0.65 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.55, metalness: 0.45 });
  const glassMat = assets.createPBRMaterial('glass', '#2d5373', { repeat: [2, 3], roughness: 0.18, metalness: 0.65, clearcoat: 0.8 });

  const facades = ['#c97b5d', '#d8ab6a', '#7da6a0', '#b86e7d', '#d2be96'].map((hex) =>
    assets.createPBRMaterial('facade', hex, { repeat: [2, 2], roughness: 0.84 })
  );

  const aoMat = new THREE.MeshBasicMaterial({
    map: assets.aoTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.75
  });

  const addAO = (x, z, w, d) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.35, d * 1.35), aoMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, 0.025, z);
    mapGroup.add(p);
  };

  const addBox = (x, y, z, w, h, d, mat, collide = true, withAO = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = h > 0.2;
    m.receiveShadow = true;
    mapGroup.add(m);
    if (collide) solids.push([x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2]);
    if (withAO && y <= 0.05) addAO(x, z, w, d);
    return m;
  };

  const addCyl = (x, y, z, rTop, rBot, h, mat, segs = 14) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    mapGroup.add(m);
    return m;
  };

  // Ground plane (96x96 playable + outer apron)
  addBox(0, -1, 0, 120, 1, 120, groundMat, true);

  // Crossed asphalt avenues
  const r1 = new THREE.Mesh(new THREE.PlaneGeometry(10, 92), asphaltMat);
  r1.rotation.x = -Math.PI / 2; r1.position.y = 0.012; r1.receiveShadow = true;
  mapGroup.add(r1);
  const r2 = new THREE.Mesh(new THREE.PlaneGeometry(10, 92), asphaltMat);
  r2.rotation.x = -Math.PI / 2; r2.rotation.z = Math.PI / 2; r2.position.y = 0.016; r2.receiveShadow = true;
  mapGroup.add(r2);

  // Arena perimeter walls
  for (const s of [-1, 1]) {
    addBox(0, 0, s * 46, 92, 6, 1.4, stoneMat, true);
    addBox(s * 46, 0, 0, 1.4, 6, 92, stoneMat, true);
  }

  // Optional .glb landmark override; otherwise build detailed city centerpiece
  const customLandmark = await assets.tryLoadGLB(cfg.landmarkGLB, { scale: 1 });
  if (customLandmark) {
    mapGroup.add(customLandmark.model);
    solids.push([-6, 0, -6, 6, 12, 6]);
  } else if (mapKey === 'hyderabad') {
    // Charminar centerpiece
    for (const x of [-6.5, 6.5]) {
      for (const z of [-6.5, 6.5]) {
        addBox(x, 0, z, 2.5, 11, 2.5, stoneMat, true, true);
        addCyl(x, 11, z, 0.85, 1.05, 8.5, stoneMat);
        [8, 11.2, 15.5].forEach((y) => addCyl(x, y, z, 1.65, 1.65, 0.4, trimMat));
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), trimMat);
        dome.position.set(x, 19.5, z); dome.castShadow = true; mapGroup.add(dome);
        addCyl(x, 20.6, z, 0.02, 0.1, 1.1, saffronMat);
      }
    }
    addBox(0, 7.6, 0, 13.4, 0.8, 13.4, stoneMat, true);
    addBox(0, 8.4, 0, 12.6, 0.9, 12.6, trimMat, false);
    packs.push([0, 0, 8.4]);
  } else if (mapKey === 'mumbai') {
    // Gateway of India + Arabian Sea promenade on +Z
    addBox(-5.5, 0, 0, 4.5, 13, 5.5, stoneMat, true, true);
    addBox(5.5, 0, 0, 4.5, 13, 5.5, stoneMat, true, true);
    addBox(0, 9.2, 0, 15.5, 4.2, 5.5, stoneMat, true);
    addBox(0, 13.4, 0, 16.2, 0.7, 6.0, trimMat, true);
    [-6.5, 6.5].forEach((x) => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), trimMat);
      d.position.set(x, 14.1, 0); mapGroup.add(d);
    });
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 110),
      new THREE.MeshPhysicalMaterial({ color: 0x1b6485, roughness: 0.14, metalness: 0.3, clearcoat: 0.9 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -0.25, 102);
    mapGroup.add(sea);
    packs.push([0, 0, 14.1]);
  } else if (mapKey === 'bengaluru') {
    // Vidhana Soudha steps + Namma Metro elevated viaduct
    addBox(0, 0, 0, 16, 1.2, 12, stoneMat, true, true);
    addBox(0, 1.2, 0, 13, 7.5, 9, stoneMat, true);
    addBox(0, 8.7, 0, 13.8, 0.6, 9.8, trimMat, true);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), trimMat);
    dome.position.set(0, 9.3, 0); dome.castShadow = true; mapGroup.add(dome);
    // Elevated Namma Metro track spanning across arena
    addBox(0, 9.5, -24, 90, 1.2, 5.4, darkMat, true);
    [-32, -16, 0, 16, 32].forEach((x) => addCyl(x, 0, -24, 0.9, 1.1, 9.5, stoneMat));
    packs.push([0, -24, 10.7]);
  } else {
    // Delhi: India Gate + Amar Jawan Jyoti
    addBox(-5.2, 0, 0, 4.2, 15, 5.2, stoneMat, true, true);
    addBox(5.2, 0, 0, 4.2, 15, 5.2, stoneMat, true, true);
    addBox(0, 10.2, 0, 14.8, 5.0, 5.2, stoneMat, true);
    addBox(0, 15.2, 0, 15.6, 0.8, 5.8, trimMat, true);
    addBox(0, 0, 0, 2.2, 0.9, 2.2, darkMat, true);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({
      map: assets.glowTex, color: 0xff8822, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    flame.position.set(0, 1.8, 0); flame.scale.set(1.3, 1.8, 1); mapGroup.add(flame);
    packs.push([0, 0, 16.0]);
  }

  // Surrounding urban blocks with ledges, rooftop AC/domes, and ground AO
  const blocks = [
    [-28, -28, 12, 7, 12], [-12, -31, 10, 5, 9], [12, -30, 11, 9, 10], [30, -28, 11, 6, 13],
    [-31, -8, 10, 9, 13], [31, -7, 10, 8, 10], [-29, 16, 12, 5, 10], [30, 17, 11, 10, 11],
    [-28, 33, 13, 8, 9], [-9, 32, 12, 6, 10], [13, 32, 10, 8, 9], [31, 33, 10, 5, 9]
  ];
  blocks.forEach(([x, z, w, h, d], i) => {
    const isModern = (mapKey === 'bengaluru' || mapKey === 'mumbai') && i % 2 === 0;
    addBox(x, 0, z, w, h, d, isModern ? glassMat : facades[i % facades.length], true, true);
    addBox(x, h, z, w + 0.7, 0.35, d + 0.7, trimMat, true);
    // Balcony/canopy
    addBox(x, 3.1, z + (z < 0 ? 1 : -1) * (d / 2 + 0.55), w * 0.65, 0.22, 1.2, i % 2 ? tealMat : saffronMat, false);
    if (i % 3 === 0) addBox(x + 1.8, h + 0.35, z - 1.2, 2.2, 1.4, 2.0, darkMat, true);
  });

  // Auto-rickshaws & Jersey tactical barriers
  const coverSpots = [[-16, -11], [16, 11], [-15, 17], [16, -16], [0, -20], [0, 19], [-20, 3], [20, -3]];
  const autoYellow = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.45, metalness: 0.25 });
  const autoGreen = new THREE.MeshStandardMaterial({ color: 0x1e6b45, roughness: 0.5, metalness: 0.2 });

  coverSpots.forEach(([x, z], i) => {
    if (i % 2 === 0) {
      // Tactical auto-rickshaw prop
      addBox(x, 0.25, z, 1.5, 0.85, 2.6, autoGreen, true, true);
      addBox(x, 1.1, z - 0.15, 1.42, 0.75, 1.9, autoYellow, false);
      addBox(x, 1.85, z - 0.15, 1.46, 0.12, 2.0, darkMat, false);
    } else {
      // Concrete Jersey barriers
      addBox(x, 0, z, 3.2, 1.05, 0.8, stoneMat, true, true);
      addBox(x + 2.4, 0, z + 1.2, 0.8, 1.05, 3.0, stoneMat, true, true);
    }
  });

  // GPU-Instanced Trees (Neem / Palm canopy + trunks) for high FPS
  const treeCoords = [
    [-21, -9], [-23, -2], [22, 8], [20, 15], [-13, -37], [13, -37],
    [-9, 38], [10, 38], [-38, 24], [38, -17], [-39, -14], [39, 18],
    [-38, -36], [38, -36], [-38, 36], [38, 36]
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.92 });
  const leafMats = [0x2f6e36, 0x42783c, 0x5a8242].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.36, 5.2, 8), trunkMat, treeCoords.length);
  const crownInst = [
    new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), leafMats[0], treeCoords.length),
    new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), leafMats[1], treeCoords.length),
    new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), leafMats[2], treeCoords.length)
  ];
  trunkInst.castShadow = trunkInst.receiveShadow = true;
  crownInst.forEach((mesh) => { mesh.castShadow = mesh.receiveShadow = true; });

  const dummy = new THREE.Object3D();
  treeCoords.forEach(([x, z], i) => {
    const sc = 0.85 + (i % 4) * 0.12;
    dummy.position.set(x, 2.6 * sc, z);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.y = i * 1.1;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 5.0 * sc, z);
    dummy.scale.set(sc * 2.2, sc * 1.8, sc * 2.1);
    dummy.updateMatrix();
    crownInst[0].setMatrixAt(i, dummy.matrix);
    dummy.position.set(x - 1.05 * sc, 6.15 * sc, z + 0.25 * sc);
    dummy.scale.set(sc * 1.45, sc * 1.48, sc * 1.5);
    dummy.updateMatrix(); crownInst[1].setMatrixAt(i, dummy.matrix);
    dummy.position.set(x + 1.0 * sc, 4.65 * sc, z - 0.30 * sc);
    dummy.scale.set(sc * 1.5, sc * 1.38, sc * 1.45);
    dummy.updateMatrix(); crownInst[2].setMatrixAt(i, dummy.matrix);

    addAO(x, z, 3.6, 3.6);
    solids.push([x - 0.35, 0, z - 0.35, x + 0.35, 5.2 * sc, z + 0.35]);
  });
  mapGroup.add(trunkInst, ...crownInst);

  // GPU-Instanced Streetlamps with additive glow sprites
  const lampCoords = [[-6, -24], [6, -24], [-6, 24], [6, 24], [-24, -6], [-24, 6], [24, -6], [24, 6]];
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 8), darkMat, lampCoords.length);
  lampCoords.forEach(([x, z], i) => {
    dummy.position.set(x, 3.1, z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: assets.glowTex, color: 0xffd27d, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    glow.position.set(x, 6.2, z);
    glow.scale.set(1.9, 1.9, 1);
    mapGroup.add(glow);
  });
  mapGroup.add(poleInst);

  // GPU-Instanced Grass/Shrub Tufts
  const tuftCount = quality === 'ultra' ? 750 : quality === 'high' ? 420 : 180;
  const tuftInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.28, 0.55, 5), leafMats[0], tuftCount);
  for (let i = 0; i < tuftCount; i++) {
    let x, z;
    do {
      x = (Math.random() - 0.5) * 86;
      z = (Math.random() - 0.5) * 86;
    } while (Math.abs(x) < 6 || Math.abs(z) < 6);
    const k = 0.6 + Math.random() * 0.9;
    dummy.position.set(x, 0.25 * k, z);
    dummy.scale.set(k, k, k);
    dummy.rotation.y = Math.random() * 6.28;
    dummy.updateMatrix();
    tuftInst.setMatrixAt(i, dummy.matrix);
  }
  mapGroup.add(tuftInst);

  // Medkit pickups
  packs.push([-20, -14, 0], [22, 8, 0], [0, 25, 0]);
  const pickups = packs.map(([x, z, y]) => {
    const m = makeMedkitMesh();
    m.position.set(x, y + 0.42, z);
    mapGroup.add(m);
    return { m, y, t: 0, loot: true, kind: 'medkit' };
  });

  return { cfg, mapGroup, solids, spawns, pickups, doors: [] };
}

async function buildPlannedBattleRoyale(mapKey, scene, assets, quality, cfg) {
  const plan = getCityPlan(mapKey);
  const hydro = getWaterFeatures(mapKey);
  const osm = await loadOsmMajorRoads();
  const mapGroup = new THREE.Group();
  mapGroup.name = `open-world:${mapKey}:8km`;
  scene.add(mapGroup);
  // Foliage LOD controller is called by the gameplay frame loop with its
  // active camera. The origin-centered distance is a broad forest scale
  // approximation; a per-cell LOD grid is still a higher fidelity follow-up.
  mapGroup.userData.updateFoliageLOD = (camera) => {
    if (!camera) return;
    const distance = camera.position.distanceTo(mapGroup.userData.foliageLODOrigin || new THREE.Vector3(0, 0, 0));
    const updateGroups = (groups, bands, key) => {
      if (!groups || !bands) return;
      const active = distance < bands[0].distance ? 0 : distance < bands[1].distance ? 1 : 2;
      groups.forEach((set, index) => set.forEach((mesh) => { mesh.visible = index === active; }));
      mapGroup.userData[key] = bands[active].representation;
    };
    updateGroups(mapGroup.userData.foliageLodGroups, mapGroup.userData.foliageLodBands, 'activeFoliageLOD');
    updateGroups(mapGroup.userData.rockLodGroups, mapGroup.userData.rockLodBands, 'activeRockLOD');
  };
  const solids = [], doors = [], pickups = [], vehicles = [];
  const [minX, maxX, minZ, maxZ] = [WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ];
  const oceanMaterial = new THREE.MeshPhysicalMaterial({ color: 0x347f91, roughness: 0.28, metalness: 0.08, clearcoat: 0.72, clearcoatRoughness: 0.22, side: THREE.DoubleSide });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(24000, 24000), oceanMaterial);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -18.15;
  ocean.receiveShadow = true;
  ocean.name = `${mapKey}:surrounding-ocean`;
  mapGroup.add(ocean);
  const groundMaterials = await getBattleRoyaleGroundMaterial(assets);
  const land = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_BOUNDS.width, WORLD_BOUNDS.depth, 320, 320), groundMaterials);
  land.rotation.x = -Math.PI / 2; land.receiveShadow = true; land.name = `${mapKey}:8km-terrain`;
  const pos = land.geometry.attributes.position;
  const colorByRegion = {
    'granite-ridge': 0xffe7bd,
    'scrub-thicket': 0xc3e6a2,
    'cultivated-plain': 0xe4e294,
    'lake-margin': 0xb5dfbd,
    'river-basin': 0xe4cfa2,
    urban: 0xe9dac0,
    'old-city': 0xecc9a8,
    industrial: 0xd5cbb9,
    'rocky-plateau': 0xead9b1
  };
  const terrainColors = new Float32Array(pos.count * 3);
  const vertexColor = new THREE.Color();
  const shoreColor = new THREE.Color(0xd1b889);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = -pos.getY(i);
    pos.setZ(i, terrainHeight(x, z, true, mapKey));
    const region = terrainRegionAt(x, z, mapKey);
    const tint = colorByRegion[region] ?? colorByRegion['rocky-plateau'];
    vertexColor.setHex(tint, THREE.SRGBColorSpace);
    const patina = 0.97 + Math.sin(x * 0.0021 + z * 0.0014) * 0.035 + Math.sin(x * 0.0008 - z * 0.0011) * 0.025;
    const edgeDistance = Math.min(maxX - x, x - minX, maxZ - z, z - minZ);
    vertexColor.lerp(shoreColor, 1 - THREE.MathUtils.smoothstep(edgeDistance, 80, 680));
    terrainColors[i * 3] = vertexColor.r * patina;
    terrainColors[i * 3 + 1] = vertexColor.g * patina;
    terrainColors[i * 3 + 2] = vertexColor.b * patina;
    if (i > 0 && i % 16384 === 0) await yieldMapFrame();
  }
  const terrainMaterialGroups = assignTerrainMaterialGroups(land.geometry, mapKey);
  land.geometry.setAttribute('color', new THREE.BufferAttribute(terrainColors, 3));
  land.geometry.computeVertexNormals();
  land.userData.terrainVisualLayers = {
    macro: 'city terrain height field + authored ridge/hydrology shaping',
    meso: 'city-specific terrainRegionAt vertex palette and deterministic low-frequency breakup',
    micro: 'five region-assigned CC0 PBR texture sets: dry ground, rock, aerial dirt, shoreline sand, asphalt',
    authoredBiomeTextureBlend: true,
    materialGroups: terrainMaterialGroups,
    visualQuality: 'region-assigned photogrammetric PBR ground materials; in-engine review still required'
  };
  mapGroup.add(land);

  const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x367d91, roughness: 0.2, metalness: 0.08, clearcoat: 0.9, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
  const shoreMat = new THREE.MeshStandardMaterial({ color: 0x988a68, roughness: 0.97 });
  for (const lake of hydro.lakes) {
    const points = 72, inner = [], outer = [];
    const waterShape = new THREE.Shape();
    for (let i = 0; i < points; i++) {
      const a = i / points * Math.PI * 2;
      const irregular = 1 + lake.irregularity * (Math.sin(a * 3 + lake.x) * 0.45 + Math.sin(a * 5 + lake.z) * 0.35 + Math.sin(a * 7) * 0.2);
      const localX = Math.cos(a) * lake.radius * irregular;
      const localZ = Math.sin(a) * lake.radius * irregular;
      inner.push([lake.x + localX, lake.z + localZ]);
      outer.push([lake.x + Math.cos(a) * lake.radius * 1.28 * irregular, lake.z + Math.sin(a) * lake.radius * 1.28 * irregular]);
      if (i === 0) waterShape.moveTo(localX, localZ); else waterShape.lineTo(localX, localZ);
    }
    waterShape.closePath();
    const shoreVertices = [], indices = [];
    for (let i = 0; i < points; i++) {
      const n = (i + 1) % points, a = inner[i], b = inner[n], c = outer[i], d = outer[n];
      shoreVertices.push(c[0], lake.level - 0.16, c[1], d[0], lake.level - 0.16, d[1], a[0], lake.level - 0.16, a[1], b[0], lake.level - 0.16, b[1]);
      const k = i * 4; indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(shoreVertices, 3)); sg.setIndex(indices); sg.computeVertexNormals();
    const shore = new THREE.Mesh(sg, shoreMat); shore.receiveShadow = true; mapGroup.add(shore);
    const water = new THREE.Mesh(new THREE.ShapeGeometry(waterShape, 1), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(lake.x, lake.level + 0.12, lake.z);
    water.receiveShadow = true;
    water.name = `water:${lake.id}`;
    mapGroup.add(water);
  }
  if (hydro.river?.points?.length > 1) {
    const verts = [], half = hydro.river.channelWidth;
    for (let i = 0; i < hydro.river.points.length; i++) {
      const p = hydro.river.points[i], before = hydro.river.points[Math.max(0, i - 1)], after = hydro.river.points[Math.min(hydro.river.points.length - 1, i + 1)];
      const dx = after[0] - before[0], dz = after[1] - before[1], n = Math.hypot(dx, dz) || 1;
      const nx = -dz / n * half, nz = dx / n * half;
      const y = hydro.river.levelAtX ? hydro.river.levelAtX(p[0]) : 0;
      verts.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz);
    }
    const indices = [];
    for (let i = 0; i < hydro.river.points.length - 1; i++) { const k = i * 2; indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); geometry.setIndex(indices); geometry.computeVertexNormals();
    const river = new THREE.Mesh(geometry, waterMat); river.name = hydro.river.name; river.receiveShadow = true; mapGroup.add(river);
  }

  // District routes follow the city plan, with sampled elevation at each segment.
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x383b3b, roughness: 0.9 });
  const laneMat = new THREE.MeshStandardMaterial({ color: 0xc7b68c, roughness: 0.88 });
  const makeRoadRibbon = (points, width, material, offsetY = 0.24, step = 38, heightAt = null) => {
    const vertices = [], indices = [];
    let vertexOffset = 0;
    for (let segment = 0; segment < points.length - 1; segment++) {
      const a = points[segment], b = points[segment + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      const samples = Math.max(1, Math.ceil(length / step));
      for (let j = 0; j <= samples; j++) {
        if (segment > 0 && j === 0) continue;
        const t = j / samples, x = a[0] + dx * t, z = a[1] + dz * t;
        const before = points[Math.max(0, segment - 1)], after = points[Math.min(points.length - 1, segment + 2)];
        const tangentX = j === samples && segment < points.length - 2 ? after[0] - a[0] : dx;
        const tangentZ = j === samples && segment < points.length - 2 ? after[1] - a[1] : dz;
        const tangentLength = Math.hypot(tangentX, tangentZ) || 1;
        const halfX = -tangentZ / tangentLength * width * 0.5, halfZ = tangentX / tangentLength * width * 0.5;
        const y = heightAt ? heightAt(x, z) : terrainHeight(x, z, true, mapKey) + offsetY;
        vertices.push(x + halfX, y, z + halfZ, x - halfX, y, z - halfZ);
        if (vertexOffset > 0 && !(segment > 0 && j === 1)) {
          const prev = vertexOffset - 2, current = vertexOffset;
          indices.push(prev, prev + 1, current, prev + 1, current + 1, current);
        }
        vertexOffset += 2;
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const road = new THREE.Mesh(geometry, material); road.receiveShadow = true;
    return road;
  };
  for (const route of plan.routes) for (let i = 0; i < route.points.length - 1; i++) {
    const a = route.points[i], b = route.points[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (length < 1) continue;
    const width = route.kind === 'highway' ? 18 : 11;
    const road = makeRoadRibbon([a, b], width, roadMat, 0.26, 30);
    road.name = `route:${route.id}`; mapGroup.add(road);
    if (route.kind === 'highway') {
      const stripe = makeRoadRibbon([a, b], 0.22, laneMat, 0.29, 30);
      stripe.name = `lane:${route.id}`; mapGroup.add(stripe);
    }
  }
  const osmGeometryByKind = new Map();
  for (const route of osm?.cities?.[mapKey] || []) {
    const width = route.kind === 'motorway' ? 15 : route.kind === 'trunk' ? 12 : 9;
    const road = makeRoadRibbon(route.points, width, roadMat, 0.31, 45);
    const geometries = osmGeometryByKind.get(route.kind) || [];
    geometries.push(road.geometry);
    osmGeometryByKind.set(route.kind, geometries);
  }
  for (const [kind, geometries] of osmGeometryByKind) {
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((geometry) => geometry.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, roadMat);
    mesh.name = `osm-major-roads:${mapKey}:${kind}`;
    mesh.receiveShadow = true;
    mapGroup.add(mesh);
  }
  const osmWaterMaterial = new THREE.MeshPhysicalMaterial({ color: 0x377f91, roughness: 0.22, metalness: 0.06, clearcoat: 0.82, clearcoatRoughness: 0.16, side: THREE.DoubleSide });
  const waterBodyGeometries = [];
  for (const body of osm?.waterbodies || []) {
    if (body.city !== mapKey || body.points.length < 4) continue;
    const shape = new THREE.Shape();
    shape.moveTo(body.points[0][0], -body.points[0][1]);
    for (let i = 1; i < body.points.length; i++) shape.lineTo(body.points[i][0], -body.points[i][1]);
    shape.closePath();
    const geometry = new THREE.ShapeGeometry(shape);
    geometry.rotateX(-Math.PI / 2);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i);
      position.setY(i, waterAt(x, z, mapKey)?.level ?? terrainHeight(x, z, true, mapKey) + 0.06);
    }
    geometry.computeVertexNormals();
    waterBodyGeometries.push(geometry);
  }
  if (waterBodyGeometries.length) {
    const geometry = mergeGeometries(waterBodyGeometries, false);
    waterBodyGeometries.forEach((item) => item.dispose());
    if (geometry) {
      const water = new THREE.Mesh(geometry, osmWaterMaterial);
      water.name = `osm-waterbodies:${mapKey}`;
      water.receiveShadow = true;
      mapGroup.add(water);
    }
  }
  const osmWaterGeometries = [];
  for (const channel of osm?.waterways || []) {
    if (channel.city !== mapKey || channel.points.length < 2) continue;
    const ribbon = makeRoadRibbon(channel.points, channel.width, osmWaterMaterial, 0.06, 38,
      (x, z) => waterAt(x, z, mapKey)?.level ?? terrainHeight(x, z, true, mapKey) + 0.06);
    osmWaterGeometries.push(ribbon.geometry);
  }
  if (osmWaterGeometries.length) {
    const geometry = mergeGeometries(osmWaterGeometries, false);
    osmWaterGeometries.forEach((item) => item.dispose());
    if (geometry) {
      const water = new THREE.Mesh(geometry, osmWaterMaterial);
      water.name = `osm-waterways:${mapKey}`;
      water.receiveShadow = true;
      mapGroup.add(water);
    }
  }
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x766d5c, roughness: 0.86 });
  const bridgeRailMat = new THREE.MeshStandardMaterial({ color: 0x494f50, metalness: 0.46, roughness: 0.55 });
  for (const bridge of plan.bridges) {
    const [x, z] = bridge.center, deck = new THREE.Mesh(new THREE.BoxGeometry(bridge.width, 1.2, bridge.length), bridgeMat);
    const crossingWater = waterAt(x, z, mapKey);
    const riverLevel = crossingWater?.level ?? terrainHeight(x, z, true, mapKey);
    deck.position.set(x, Math.max(terrainHeight(x, z, true, mapKey) + 2.3, riverLevel + 2.4), z);
    deck.rotation.y = bridge.yaw; deck.castShadow = deck.receiveShadow = true; mapGroup.add(deck);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.05, bridge.length), bridgeRailMat);
      rail.position.set(side * (bridge.width / 2 - 0.22), deck.position.y + 1.12, 0); rail.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), bridge.yaw); rail.position.x += x; rail.position.z += z; rail.rotation.y = bridge.yaw; rail.castShadow = true; mapGroup.add(rail);
    }
    solids.push([x - bridge.width / 2, deck.position.y - 1, z - bridge.length / 2, x + bridge.width / 2, deck.position.y + 0.6, z + bridge.length / 2]);
  }

  const models = await loadBuildingAssetLibrary(assets);
  const typeKeys = Object.keys(BUILDING_CATALOG);
  const buildingProfiles = {
    'golconda-ridge': { count: 5, types: ['deccan_farmhouse', 'cantonment_bungalow'] },
    'hitec-city': { count: 13, types: ['apartment_walkup', 'apartment_walkup', 'market_warehouse'] },
    gandipet: { count: 4, types: ['deccan_farmhouse', 'cantonment_bungalow'] },
    'old-city': { count: 15, types: ['bazaar_shop', 'bazaar_shop', 'oldcity_haveli'] },
    'hussain-sagar': { count: 5, types: ['cantonment_bungalow', 'bazaar_shop'] },
    begumpet: { count: 8, types: ['cantonment_bungalow', 'apartment_walkup', 'market_warehouse'] },
    'secunderabad-cantonment': { count: 11, types: ['cantonment_bungalow', 'civic_hall', 'market_warehouse'] },
    'musi-corridor': { count: 7, types: ['market_warehouse', 'bazaar_shop', 'cantonment_bungalow'] },
    shamirpet: { count: 4, types: ['deccan_farmhouse', 'cantonment_bungalow'] },
    'keesara-hills': { count: 5, types: ['deccan_farmhouse', 'cantonment_bungalow'] },
    shamshabad: { count: 9, types: ['market_warehouse', 'civic_hall', 'cantonment_bungalow'] },
    'shankarpally-farms': { count: 9, types: ['deccan_farmhouse', 'deccan_farmhouse', 'cantonment_bungalow'] }
  };
  const genericProfile = (area) => {
    if (area.terrain === 'old-city') return { count: 13, types: ['bazaar_shop', 'oldcity_haveli', 'cantonment_bungalow'] };
    if (area.terrain === 'industrial') return { count: 9, types: ['market_warehouse', 'apartment_walkup', 'civic_hall'] };
    if (area.terrain === 'urban') return { count: 11, types: ['apartment_walkup', 'cantonment_bungalow', 'market_warehouse'] };
    if (area.terrain === 'lake-margin' || area.terrain === 'river-basin') return { count: 5, types: ['cantonment_bungalow', 'deccan_farmhouse'] };
    if (area.terrain === 'granite-ridge') return { count: 5, types: ['deccan_farmhouse', 'cantonment_bungalow'] };
    return { count: 8, types: ['deccan_farmhouse', 'cantonment_bungalow', 'bazaar_shop'] };
  };
  const terrainSlope = (x, z, span = 8) => Math.max(
    Math.abs(terrainHeight(x + span, z, true, mapKey) - terrainHeight(x - span, z, true, mapKey)),
    Math.abs(terrainHeight(x, z + span, true, mapKey) - terrainHeight(x, z - span, true, mapKey))
  );
  const safeLandNear = (originX, originZ, maxRadius = 180, maxSlope = 3.5) => {
    for (let ring = 0; ring <= maxRadius; ring += 16) {
      const samples = ring === 0 ? 1 : 12;
      for (let i = 0; i < samples; i++) {
        const angle = i * 2.399963 + (originX + originZ) * 0.001;
        const x = THREE.MathUtils.clamp(originX + Math.cos(angle) * ring, minX + 30, maxX - 30);
        const z = THREE.MathUtils.clamp(originZ + Math.sin(angle) * ring, minZ + 30, maxZ - 30);
        if (!waterAt(x, z, mapKey) && terrainSlope(x, z, 6) < maxSlope) return [x, z];
      }
    }
    return null;
  };
  const placements = [];
  plan.districts.forEach((area, districtIndex) => {
    const profile = buildingProfiles[area.id] || genericProfile(area);
    const denseSettlement = profile.count >= 12;
    const hubOffsets = denseSettlement
      ? [[-88, -34], [0, 54], [88, -30]]
      : profile.count >= 8
        ? [[-42, 0], [48, 18]]
        : [[0, 0]];
    const isolatedCount = profile.count >= 12 ? 1 : area.terrain === 'granite-ridge' || area.terrain === 'cultivated-plain' || area.terrain === 'lake-margin' ? Math.min(2, Math.floor(profile.count * 0.24)) : 0;
    const clusteredCount = profile.count - isolatedCount;
    const perHub = Math.ceil(clusteredCount / hubOffsets.length);
    for (let i = 0; i < profile.count; i++) {
      const type = profile.types[i % profile.types.length] || typeKeys[0];
      const spec = BUILDING_CATALOG[type];
      const footprint = Math.hypot(spec.width, spec.depth) * 0.44;
      const isolated = i >= clusteredCount;
      const hubIndex = i % hubOffsets.length;
      const hubSlot = Math.floor(i / hubOffsets.length);
      const hub = hubOffsets[hubIndex];
      const rowWidth = 3;
      const columns = Math.min(rowWidth, perHub);
      const rows = Math.ceil(perHub / rowWidth);
      const col = hubSlot % rowWidth;
      const row = Math.floor(hubSlot / rowWidth);
      const blockSpacing = Math.max(24, Math.min(34, footprint * 2 + 5));
      const angle = (districtIndex * 0.41 + hubIndex * 0.7) % (Math.PI * 2);
      const gridX = (col - (Math.min(columns, rowWidth) - 1) / 2) * blockSpacing;
      const gridZ = (row - (rows - 1) / 2) * blockSpacing;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const blockOffset = [hub[0] + gridX * cos - gridZ * sin, hub[1] + gridX * sin + gridZ * cos];
      let accepted = null;
      for (let attempt = 0; attempt < 36 && !accepted; attempt++) {
        const offsetAngle = attempt * 2.399963 + districtIndex * 1.17;
        const perturb = attempt === 0 ? 0 : Math.min(18, 3 + attempt * 0.55);
        const isolatedAngle = i * 2.399963 + districtIndex * 1.17 + attempt * 0.12;
        const isolatedRadius = 125 + ((i + attempt) % 4) * 24;
        const x = THREE.MathUtils.clamp(area.center[0] + (isolated ? Math.cos(isolatedAngle) * isolatedRadius : blockOffset[0] + Math.cos(offsetAngle) * perturb), minX + 28, maxX - 28);
        const z = THREE.MathUtils.clamp(area.center[1] + (isolated ? Math.sin(isolatedAngle) * isolatedRadius : blockOffset[1] + Math.sin(offsetAngle) * perturb), minZ + 28, maxZ - 28);
        if (mapKey === 'hyderabad' && area.id === 'old-city' && Math.hypot(x - area.center[0], z - area.center[1]) < 44) continue;
        const y = terrainHeight(x, z, true, mapKey);
        if (waterAt(x, z, mapKey) || terrainSlope(x, z, Math.max(6, footprint * 0.5)) > 4.2) continue;
        if (waterAt(x + footprint, z, mapKey) || waterAt(x - footprint, z, mapKey) || waterAt(x, z + footprint, mapKey) || waterAt(x, z - footprint, mapKey)) continue;
        if (placements.some((other) => Math.hypot(x - other.position.x, z - other.position.z) < footprint + other.footprint + 3)) continue;
        accepted = { x, z, y, footprint, yaw: isolated ? isolatedAngle + Math.PI / 2 : angle + Math.PI / 2 };
      }
      if (!accepted) continue;
      const { x, z, y } = accepted;
      placements.push({ type, position: { x, y, z }, yaw: accepted.yaw, seed: districtIndex * 100 + i, district: area, footprint: accepted.footprint, settlementHub: !isolated, outlier: isolated });
    }
  });
  const buildings = createBuildingSet({ assets, models, placements });
  for (const building of buildings) {
    mapGroup.add(building.group); solids.push(...building.solids); doors.push(...building.doors);
    for (const loot of building.lootAnchors) {
      const weapon = Math.floor(Math.random() * 6), m = makeGroundWeapon(weapon, assets);
      m.position.set(loot.x, loot.y + 0.18, loot.z); mapGroup.add(m); pickups.push({ m, y: loot.y, t: 0, loot: true, weapon, district: building.districtTags[0] });
    }
  }

  if (mapKey === 'hyderabad') {
    const oldCity = plan.districts.find((area) => area.id === 'old-city');
    if (oldCity) {
      const landmark = makeCharminarLandmark();
      const [x, z] = oldCity.center;
      const y = terrainHeight(x, z, true, mapKey);
      landmark.position.set(x, y, z);
      mapGroup.add(landmark);
      // Four tower envelopes and the upper pavilion are collidable while the
      // open archways remain traversable at ground level.
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        solids.push([x + sx * 11.6 - 1.4, y, z + sz * 11.6 - 1.4, x + sx * 11.6 + 1.4, y + 39, z + sz * 11.6 + 1.4]);
      }
      for (const side of [-1, 1]) for (const across of [-1, 1]) {
        solids.push([x + across * 4.2 - 0.85, y, z + side * 11.45 - 0.85, x + across * 4.2 + 0.85, y + 14.1, z + side * 11.45 + 0.85]);
        solids.push([x + side * 11.45 - 0.85, y, z + across * 4.2 - 0.85, x + side * 11.45 + 0.85, y + 14.1, z + across * 4.2 + 0.85]);
      }
      solids.push([x - 9, y + 14.5, z - 9, x + 9, y + 19.3, z + 9]);
    }
  }

  // Region-weighted vegetation and basalt outcrops add local silhouettes across the full map.
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x59422d, roughness: 0.97 });
  const canopyMats = [0x335d39, 0x456e3b, 0x617840, 0x6d7450].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.96 }));
  const treeCount = quality === 'ultra' ? 3000 : quality === 'high' ? 2100 : 1100;
  const dummy = new THREE.Object3D();
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 4.8, 9), trunkMat, treeCount);
  const crowns = canopyMats.map((mat) => new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), mat, treeCount * 2));
  const counts = [0, 0, 0, 0];
  let planted = 0;
  for (let attempt = 0; attempt < treeCount * 4 && planted < treeCount; attempt++) {
    const x = minX + Math.random() * WORLD_BOUNDS.width, z = minZ + Math.random() * WORLD_BOUNDS.depth;
    const area = findDistrictAt(x, z, mapKey), region = terrainRegionAt(x, z, mapKey);
    if (waterAt(x, z, mapKey) || (area && Math.hypot(x - area.center[0], z - area.center[1]) < area.radius * 0.24)) continue;
    const density = {
      'granite-ridge': 0.42, 'scrub-thicket': 0.86, 'cultivated-plain': 0.28,
      'lake-margin': 0.76, 'river-basin': 0.88, 'rocky-plateau': 0.24,
      urban: 0.12, 'old-city': 0.04, industrial: 0.1
    }[region] ?? 0.2;
    if (Math.random() > density) continue;
    const y = terrainHeight(x, z, true, mapKey), scale = 0.72 + Math.random() * 1.42, variant = (Math.random() * canopyMats.length) | 0;
    dummy.position.set(x, y + 2.3 * scale, z); dummy.scale.set(scale * (0.21 + Math.random() * 0.1), scale, scale * (0.22 + Math.random() * 0.1)); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); trunks.setMatrixAt(planted, dummy.matrix);
    for (let c = 0; c < 2; c++) {
      const crown = crowns[variant], index = counts[variant]++;
      dummy.position.set(x + (c ? 0.5 : -0.45) * scale, y + (5.5 + c * 1.05) * scale, z + (c ? -0.25 : 0.28) * scale);
      const crownScale = (1.75 + Math.random() * 0.7) * scale;
      dummy.scale.set(crownScale, crownScale * (0.72 + Math.random() * 0.32), crownScale * (0.78 + Math.random() * 0.32)); dummy.updateMatrix(); crown.setMatrixAt(index, dummy.matrix);
    }
    planted++;
    if (attempt > 0 && attempt % 900 === 0) await yieldMapFrame();
  }
  trunks.count = planted; trunks.castShadow = false; trunks.receiveShadow = true; mapGroup.add(trunks);
  crowns.forEach((mesh, i) => { mesh.count = counts[i]; mesh.castShadow = false; mesh.receiveShadow = true; mapGroup.add(mesh); });

  const boulderBudget = quality === 'ultra' ? 1200 : quality === 'high' ? 700 : 360;
  const boulderMaterial = new THREE.MeshStandardMaterial({ color: 0x77766f, roughness: 0.98, vertexColors: true });
  const boulders = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), boulderMaterial, boulderBudget);
  const boulderColor = new THREE.Color();
  let boulderCount = 0;
  for (let attempt = 0; attempt < boulderBudget * 5 && boulderCount < boulderBudget; attempt++) {
    const x = minX + Math.random() * WORLD_BOUNDS.width, z = minZ + Math.random() * WORLD_BOUNDS.depth;
    const region = terrainRegionAt(x, z, mapKey);
    if (!['granite-ridge', 'rocky-plateau', 'scrub-thicket'].includes(region) || waterAt(x, z, mapKey)) continue;
    if (region === 'scrub-thicket' && Math.random() > 0.24) continue;
    const y = terrainHeight(x, z, true, mapKey), size = 1.2 + Math.random() * (region === 'granite-ridge' ? 8.2 : 4.4);
    dummy.position.set(x, y + size * 0.24, z);
    dummy.scale.set(size * (0.82 + Math.random() * 0.65), size * (0.3 + Math.random() * 0.35), size * (0.7 + Math.random() * 0.7));
    dummy.rotation.set(Math.random() * 0.2, Math.random() * Math.PI, Math.random() * 0.25);
    dummy.updateMatrix(); boulders.setMatrixAt(boulderCount, dummy.matrix);
    const tone = 0.76 + Math.random() * 0.5;
    boulderColor.setRGB(tone, tone * (0.98 + Math.random() * 0.035), tone * (0.9 + Math.random() * 0.12));
    boulders.setColorAt(boulderCount, boulderColor);
    boulderCount++;
    if (attempt > 0 && attempt % 1200 === 0) await yieldMapFrame();
  }
  boulders.count = boulderCount; boulders.receiveShadow = true; boulders.castShadow = false; mapGroup.add(boulders);

  // Add varied ground cover only to ecological regions that support it. The
  // shared instanced meshes keep the 8 km landscape non-uniform without a
  // per-instance draw call explosion.
  const grassColors = [0x577d3e, 0x769047, 0x9a975c].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  const grassCapacity = quality === 'ultra' ? 9000 : quality === 'high' ? 5200 : 2800;
  const grassMeshes = grassColors.map((material) => new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.72, 4), material, grassCapacity));
  const grassCounts = [0, 0, 0];
  for (let attempt = 0; attempt < grassCapacity * 2; attempt++) {
    const x = minX + Math.random() * WORLD_BOUNDS.width;
    const z = minZ + Math.random() * WORLD_BOUNDS.depth;
    const region = terrainRegionAt(x, z, mapKey);
    if (region !== 'scrub-thicket' && region !== 'cultivated-plain') continue;
    if (Math.random() > (region === 'scrub-thicket' ? 0.78 : 0.52)) continue;
    const variant = (Math.random() * grassMeshes.length) | 0;
    const index = grassCounts[variant];
    if (index >= grassCapacity) continue;
    const groundY = terrainHeight(x, z, true, mapKey);
    const scale = 0.45 + Math.random() * (region === 'scrub-thicket' ? 0.9 : 0.55);
    dummy.position.set(x, groundY + 0.28 * scale, z);
    dummy.scale.set(scale, scale, scale);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.updateMatrix();
    grassMeshes[variant].setMatrixAt(index, dummy.matrix);
    grassCounts[variant]++;
    if (attempt > 0 && attempt % 1200 === 0) await yieldMapFrame();
  }
  grassMeshes.forEach((mesh, index) => {
    mesh.count = grassCounts[index];
    mesh.receiveShadow = true;
    mapGroup.add(mesh);
  });

  // Named city landmarks and clustered district callouts.
  const labelCanvas = document.createElement('canvas'); labelCanvas.width = 1024; labelCanvas.height = 192;
  const labelCtx = labelCanvas.getContext('2d');
  const labels = new THREE.Group(); labels.name = 'district-signage'; mapGroup.add(labels);
  for (const area of plan.districts) {
    const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 128;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = 'rgba(15,23,30,.82)'; ctx.fillRect(0, 0, 640, 128);
    ctx.strokeStyle = '#e18a35'; ctx.lineWidth = 5; ctx.strokeRect(5, 5, 630, 118);
    ctx.fillStyle = '#f1e4c8'; ctx.font = '700 46px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(area.label, 320, 61, 600);
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sign.position.set(area.center[0], terrainHeight(area.center[0], area.center[1], true, mapKey) + 14, area.center[1]); sign.scale.set(32, 6.4, 1); labels.add(sign);
  }
  for (const site of plan.vehicles) {
    const prefab = await createVehiclePrefab(site.type, assets);
    const safe = safeLandNear(site.x, site.z, 640, 7.5) || (!waterAt(site.x, site.z, mapKey) ? [site.x, site.z] : null);
    if (!safe) continue;
    const [vehicleX, vehicleZ] = safe;
    const y = terrainHeight(vehicleX, vehicleZ, true, mapKey), mesh = prefab.mesh;
    mesh.position.set(vehicleX, y, vehicleZ); mesh.rotation.y = site.yaw; mapGroup.add(mesh);
    const beaconMaterial = new THREE.SpriteMaterial({ map: assets.glowTex, color: 0x49f0d1, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const beacon = new THREE.Sprite(beaconMaterial);
    beacon.position.set(vehicleX, y + 72, vehicleZ);
    beacon.scale.set(5.4, 27, 1);
    beacon.renderOrder = 20;
    mapGroup.add(beacon);
    const markerRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.12, 6, 32), new THREE.MeshStandardMaterial({ color: 0x49f0d1, emissive: 0x0b5146, roughness: 0.45, metalness: 0.15 }));
    markerRing.rotation.x = -Math.PI / 2;
    markerRing.position.set(vehicleX, y + 0.18, vehicleZ);
    mapGroup.add(markerRing);
    const halfW = prefab.footprint.width / 2, halfL = prefab.footprint.length / 2;
    const solid = [vehicleX - halfW, y, vehicleZ - halfL, vehicleX + halfW, y + prefab.footprint.height, vehicleZ + halfL];
    solids.push(solid); vehicles.push({ ...prefab, mesh, beacon, markerRing, x: vehicleX, z: vehicleZ, yaw: site.yaw, speed: 0, solid, occupied: false, cityKey: mapKey, district: site.at });
  }

  const spawns = [];
  for (const area of plan.districts) for (let i = 0; i < 5; i++) {
    const angle = i * 2.399963 + area.center[0] * 0.0003, r = area.radius * (0.46 + (i % 2) * 0.18);
    const candidate = safeLandNear(area.center[0] + Math.cos(angle) * r, area.center[1] + Math.sin(angle) * r, 240);
    if (candidate) spawns.push(candidate);
  }
  for (const area of plan.districts) for (let i = 0; i < 4; i++) {
    const safe = safeLandNear(area.center[0] + (i - 1.5) * 38, area.center[1] + (i % 2 ? 32 : -28), 240);
    if (!safe) continue;
    const [x, z] = safe, y = terrainHeight(x, z, true, mapKey);
    const weapon = (Math.random() * 6) | 0, m = makeGroundWeapon(weapon, assets); m.position.set(x, y + 0.22, z); mapGroup.add(m);
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.16), new THREE.MeshStandardMaterial({ color: [0x4d8cff, 0xffaa48, 0xc7e5ff, 0x60d6be, 0xff5d32, 0x75d7ed][weapon], emissive: [0x173166, 0x5a3310, 0x31506e, 0x0c4538, 0x541a0c, 0x104350][weapon] }));
    marker.position.set(x, y + 1.2, z); mapGroup.add(marker); pickups.push({ m, marker, y, t: 0, loot: true, weapon, district: area.id });
  }
  const medkitAreas = plan.districts.filter((_, i) => i % 2 === 0);
  for (const area of medkitAreas) {
    const safe = safeLandNear(area.center[0] + 7, area.center[1] - 12, 240);
    if (!safe) continue;
    const [x, z] = safe, y = terrainHeight(x, z, true, mapKey), m = makeMedkitMesh();
    m.position.set(x, y + 0.42, z); mapGroup.add(m); pickups.push({ m, y, t: 0, loot: true, kind: 'medkit' });
  }

  // Textured, full-scale cargo airframe replaces the silhouette-only placeholder.
  const aircraftAsset = await assets.tryLoadGLB('/models/vehicles/cargo-transport-plane.glb', { scale: 1 });
  const aircraft = aircraftAsset?.model || makeFallbackAircraft();
  aircraft.name = 'Pushpak drop aircraft';
  const aircraftBounds = new THREE.Box3().setFromObject(aircraft);
  const aircraftSize = aircraftBounds.getSize(new THREE.Vector3());
  const aircraftScale = aircraftSize.x > 0 ? 52 / aircraftSize.x : 1;
  aircraft.scale.setScalar(aircraftScale);
  aircraft.userData.boardingHeight = aircraftSize.y * aircraftScale * 0.5 + 0.2;
  aircraft.position.set(minX + 120, 210, 0);
  // The authored cargo-plane GLB points its nose along local +Z. Rotate the
  // visual airframe to the same +X heading used by the BR flight path; leaving
  // rotation at zero makes the aircraft appear to crab/fly sideways.
  aircraft.userData.flightHeading = Math.PI / 2;
  aircraft.rotation.y = aircraft.userData.flightHeading;
  aircraft.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); mapGroup.add(aircraft);
  const border = new THREE.Mesh(new THREE.CylinderGeometry(5650, 5650, 260, 128, 1, true), new THREE.MeshBasicMaterial({ color: 0x2db8ff, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false }));
  border.position.y = 42; mapGroup.add(border);
  return { cfg, mapGroup, solids, spawns, pickups, battleRoyale: true, border, aircraft, doors, vehicles, cityKey: mapKey, plan, findDistrictAt: (x, z) => findDistrictAt(x, z, mapKey), buildings, routes: plan.routes, bridges: plan.bridges };
}
