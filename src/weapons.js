import * as THREE from 'three/webgpu';

export const WEAPONS = [
  { id: 'ar',     name: 'INSAS / M4 RIFLE',  dmg: 15, rate: 0.11, mag: 30, reload: 1.6, spread: 0.016, pellets: 1, freq: 230, adsFov: 48, glb: '/models/rifles/assault-rifle.glb' },
  { id: 'sg',     name: 'COMBAT SHOTGUN',    dmg: 11, rate: 0.82, mag: 6,  reload: 2.1, spread: 0.072, pellets: 8, freq: 130, adsFov: 56, glb: '/models/rifles/pump-shotgun.glb' },
  { id: 'sniper', name: 'BOLT ACTION SNIPER', dmg: 75, rate: 1.25, mag: 5, reload: 2.4, spread: 0.002, pellets: 1, freq: 340, adsFov: 20, scope: true, glb: '/models/rifles/polyhaven/bolt_action_rifle_7_62.gltf' },
  { id: 'smg',    name: 'TACTICAL SMG',      dmg: 9,  rate: 0.068, mag: 40, reload: 1.35, spread: 0.036, pellets: 1, freq: 290, adsFov: 52, glb: '/models/rifles/suppressed-smg.glb' },
  { id: 'rpg',    name: 'SHOULDER ROCKET LAUNCHER', dmg: 95, rate: 1.15, mag: 3, reload: 2.7, spread: 0.004, pellets: 1, freq: 85, adsFov: 50, boom: true, glb: '/models/rifles/shoulder-rocket-launcher.glb' },
  { id: 'pistol', name: 'SERVICE PISTOL',    dmg: 24, rate: 0.24, mag: 15, reload: 1.15, spread: 0.026, pellets: 1, freq: 185, adsFov: 54, glb: '/models/rifles/service-pistol.glb' }
];

const gunMetal = new THREE.MeshPhysicalMaterial({ color: 0x262b33, roughness: 0.32, metalness: 0.85, clearcoat: 0.25 });
const gunAccent = new THREE.MeshStandardMaterial({ color: 0x4b5145, roughness: 0.65, metalness: 0.25 });
const polymer = new THREE.MeshStandardMaterial({ color: 0x242b2c, roughness: 0.86, metalness: 0.04 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x111516, roughness: 0.94 });
const wood = new THREE.MeshStandardMaterial({ color: 0x4d3a29, roughness: 0.8 });
const muzzleDark = new THREE.MeshStandardMaterial({ color: 0x090c0e, roughness: 0.55, metalness: 0.3 });
const railMat = new THREE.MeshStandardMaterial({ color: 0x353b3e, roughness: 0.52, metalness: 0.68 });
const scopeGlass = new THREE.MeshPhysicalMaterial({ color: 0x2ec4b6, roughness: 0.1, metalness: 0.9, emissive: 0x0a302d });
// Optional authored-skin sets for the procedural resilience mesh. They are
// deliberately diagnostics-only until the weapon model is genuinely authored;
// this function must never advertise a recolor as a completed skin.
export const WEAPON_SKIN_STATUS = Object.freeze({
  'indian-service': { label: 'Indian service', status: 'UNVERIFIED_MATERIAL_BLOCKOUT', materialZones: ['metal', 'polymer', 'rubber', 'optic'] },
  arid: { label: 'Arid', status: 'UNVERIFIED_MATERIAL_BLOCKOUT', materialZones: ['dust-metal', 'sand-polymer', 'rubber', 'optic'] },
  'urban-night': { label: 'Urban night', status: 'UNVERIFIED_MATERIAL_BLOCKOUT', materialZones: ['dark-metal', 'low-sheen-polymer', 'rubber', 'practical-light'] },
  ceremonial: { label: 'Ceremonial', status: 'UNVERIFIED_MATERIAL_BLOCKOUT', materialZones: ['clean-metal', 'accent-wood-or-enamel', 'rubber', 'optic'] }
});

export function buildWeaponMesh(weaponIndex, assets) {
  const g = new THREE.Group();
  const cfg = WEAPONS[weaponIndex];
  if (!cfg) throw new RangeError(`Unknown weapon catalog index: ${weaponIndex}`);
  // The primitive mesh is deliberately a resilience blockout, never final art.
  // Expose its state so QA can distinguish it from the authored GLB at runtime.
  g.userData.assetDiagnostics = {
    weaponId: cfg.id,
    expectedAsset: cfg.glb || null,
    status: 'procedural-fallback',
    fallbackActive: true,
    qualityStatus: 'UNVERIFIED_BLOCKOUT'
  };

  const addBox = (w, h, d, x, y, z, mat = gunMetal) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const addCyl = (rt, rb, h, x, y, z, mat = gunMetal, rx = Math.PI / 2) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 10), mat);
    m.position.set(x, y, z);
    m.rotation.x = rx;
    m.castShadow = true;
    g.add(m);
    return m;
  };

  if (weaponIndex === 0) {
    // Assault Rifle
    addBox(0.08, 0.12, 0.52, 0, 0, 0, gunMetal);
    addBox(0.07, 0.10, 0.26, 0, -0.02, -0.34, polymer);
    addBox(0.06, 0.12, 0.12, 0, -0.02, -0.2, rubber);
    addCyl(0.02, 0.022, 0.42, 0, 0.02, 0.42, gunMetal);
    addCyl(0.023, 0.025, 0.055, 0, 0.02, 0.62, muzzleDark);
    addBox(0.055, 0.20, 0.09, 0, -0.14, 0.06, gunAccent).rotation.x = 0.2;
    addBox(0.05, 0.06, 0.14, 0, 0.09, 0.02, gunMetal);
    addBox(0.045, 0.015, 0.35, 0, 0.075, 0.18, railMat);
    addBox(0.025, 0.07, 0.045, 0, 0.11, 0.01, gunMetal);
    addBox(0.03, 0.05, 0.035, 0, 0.1, 0.32, gunMetal);
    addBox(0.018, 0.025, 0.04, 0, 0.12, 0.33, scopeGlass);
  } else if (weaponIndex === 1) {
    // Combat Shotgun
    addBox(0.09, 0.11, 0.48, 0, 0, 0, gunMetal);
    addCyl(0.028, 0.028, 0.48, 0, 0.03, 0.42, gunMetal);
    addCyl(0.034, 0.034, 0.065, 0, 0.03, 0.65, muzzleDark);
    addCyl(0.022, 0.022, 0.36, 0, -0.025, 0.36, gunAccent);
    addBox(0.08, 0.09, 0.28, 0, -0.04, -0.34, polymer);
    addBox(0.04, 0.06, 0.22, 0, 0.075, 0.08, railMat);
    addBox(0.035, 0.04, 0.08, 0, 0.09, 0.14, gunMetal);
  } else if (weaponIndex === 2) {
    // Sniper Rifle
    addBox(0.08, 0.12, 0.58, 0, 0, 0, gunAccent);
    addBox(0.055, 0.09, 0.22, 0, -0.02, -0.28, wood);
    addCyl(0.018, 0.022, 0.68, 0, 0.03, 0.58, gunMetal);
    addCyl(0.025, 0.027, 0.06, 0, 0.03, 0.92, muzzleDark);
    addCyl(0.036, 0.032, 0.30, 0, 0.12, 0.05, gunMetal);
    addCyl(0.034, 0.034, 0.02, 0, 0.12, 0.21, scopeGlass);
    addBox(0.04, 0.025, 0.22, 0, 0.17, 0.02, railMat);
    addBox(0.07, 0.11, 0.32, 0, -0.03, -0.42, polymer);
  } else if (weaponIndex === 3) {
    // SMG
    addBox(0.075, 0.11, 0.34, 0, 0, 0, gunMetal);
    addCyl(0.018, 0.018, 0.22, 0, 0.02, 0.24, gunMetal);
    addCyl(0.024, 0.024, 0.045, 0, 0.02, 0.36, muzzleDark);
    addBox(0.045, 0.24, 0.06, 0, -0.16, 0.04, polymer);
    addBox(0.06, 0.06, 0.18, 0, -0.01, -0.24, polymer);
    addBox(0.04, 0.015, 0.20, 0, 0.07, 0.05, railMat);
    addBox(0.035, 0.05, 0.06, 0, 0.09, 0.12, gunAccent);
  } else if (weaponIndex === 4) {
    // Rocket Launcher
    addCyl(0.075, 0.075, 1.15, 0, 0.04, 0.1, gunAccent);
    addCyl(0.095, 0.075, 0.18, 0, 0.04, -0.52, gunMetal);
    addCyl(0.088, 0.075, 0.14, 0, 0.04, 0.72, gunMetal);
    addCyl(0.072, 0.072, 0.045, 0, 0.04, 0.82, muzzleDark);
    addBox(0.06, 0.14, 0.08, 0, -0.08, 0.15, polymer);
    addBox(0.04, 0.03, 0.3, 0, 0.12, 0.1, railMat);
    addBox(0.16, 0.045, 0.08, 0, -0.04, -0.22, rubber);
  } else {
    addBox(0.075, 0.12, 0.22, 0, 0, 0, gunMetal);
    addBox(0.065, 0.16, 0.09, 0, -0.13, -0.02, polymer);
    addBox(0.04, 0.045, 0.10, 0, -0.02, -0.09, rubber);
    addCyl(0.017, 0.017, 0.16, 0, 0.015, 0.18, gunMetal);
    addCyl(0.02, 0.02, 0.035, 0, 0.015, 0.27, muzzleDark);
    addBox(0.025, 0.04, 0.06, 0, 0.08, 0.015, railMat);
  }

  // Secondary detail pass improves the silhouette/material read of each
  // fallback weapon. These are still primitive blockouts, not authored final art.
  if (weaponIndex === 0) {
    // Rifle: curved magazine, handguard vent slots, charging handle and sling loops.
    addBox(0.055, 0.24, 0.12, 0, -0.17, -0.04, polymer).rotation.x = -0.18;
    for (let vent = 0; vent < 5; vent++) addBox(0.012, 0.018, 0.055, 0, 0.01, 0.18 + vent * 0.055, muzzleDark);
    addBox(0.045, 0.025, 0.08, 0.055, 0.035, -0.06, railMat);
    addCyl(0.009, 0.009, 0.08, -0.045, -0.04, -0.25, railMat);
    addCyl(0.009, 0.009, 0.08, 0.045, -0.04, -0.25, railMat);
  } else if (weaponIndex === 1) {
    // Shotgun: separate pump grip, shell carrier and receiver controls.
    addBox(0.10, 0.08, 0.23, 0, -0.02, 0.24, rubber);
    for (let shell = 0; shell < 4; shell++) addCyl(0.012, 0.012, 0.085, 0.055, 0.02, -0.16 + shell * 0.045, gunAccent);
    addBox(0.022, 0.03, 0.06, 0.05, 0.055, -0.02, railMat);
    addBox(0.025, 0.018, 0.10, -0.045, 0.045, 0.04, gunMetal);
  } else if (weaponIndex === 2) {
    // Sniper: cheek rest, bipod legs and distinct bolt/trigger housing.
    addBox(0.06, 0.075, 0.24, 0, 0.075, -0.34, rubber);
    for (const side of [-1, 1]) {
      addCyl(0.009, 0.014, 0.34, side * 0.055, -0.12, 0.46, railMat, 0.28);
      addBox(0.035, 0.02, 0.07, side * 0.055, -0.26, 0.48, rubber);
    }
    addCyl(0.012, 0.012, 0.075, 0.06, 0.04, -0.06, gunMetal);
    addBox(0.04, 0.025, 0.09, 0, -0.055, 0.02, muzzleDark);
  } else if (weaponIndex === 3) {
    // SMG: compact folded stock, larger box magazine and receiver vent pattern.
    addBox(0.055, 0.12, 0.24, 0, -0.01, -0.39, railMat);
    addBox(0.06, 0.20, 0.13, 0, -0.18, -0.02, polymer);
    for (let vent = 0; vent < 4; vent++) addBox(0.012, 0.018, 0.045, 0, 0.015, 0.04 + vent * 0.045, muzzleDark);
    addBox(0.04, 0.025, 0.07, 0.045, 0.035, -0.03, gunMetal);
  } else if (weaponIndex === 4) {
    // Launcher: shoulder pad, grip, optic and warning band material zones.
    addBox(0.18, 0.10, 0.22, 0, -0.08, -0.38, rubber);
    addBox(0.055, 0.15, 0.08, 0, -0.11, 0.08, polymer);
    addBox(0.07, 0.055, 0.14, 0, 0.13, 0.18, railMat);
    addBox(0.075, 0.035, 0.07, 0, 0.13, 0.27, scopeGlass);
    addCyl(0.078, 0.078, 0.04, 0, 0.04, 0.48, gunAccent);
  } else {
    // Sidearm: trigger guard, textured grip panels, slide serrations and sights.
    addBox(0.07, 0.025, 0.11, 0, -0.07, 0.03, railMat);
    addBox(0.012, 0.09, 0.035, -0.028, -0.14, -0.02, rubber);
    addBox(0.012, 0.09, 0.035, 0.028, -0.14, -0.02, rubber);
    for (let serration = 0; serration < 4; serration++) addBox(0.012, 0.018, 0.025, 0, 0.035, -0.04 + serration * 0.035, railMat);
    addBox(0.02, 0.035, 0.035, 0, 0.075, 0.09, gunMetal);
  }

  // The authored model replaces the blockout only after successful load.
  // Missing assets remain explicitly reported instead of silently passing as art.
  if (assets && cfg.glb) {
    g.userData.assetDiagnostics.status = 'loading-authored';
    assets.tryLoadGLB(cfg.glb, { scale: 1 }).then((loaded) => {
      if (!loaded) {
        g.userData.assetDiagnostics.status = 'procedural-fallback';
        g.userData.assetDiagnostics.fallbackActive = true;
        g.userData.assetDiagnostics.qualityStatus = 'UNVERIFIED_BLOCKOUT';
        console.warn(`[Operation Bharat] ${cfg.id}: authored weapon asset failed to load (${cfg.glb}); procedural blockout is visible.`);
        return;
      }
      g.clear();
      const box = new THREE.Box3().setFromObject(loaded.model);
      const size = box.getSize(new THREE.Vector3());
      const targetLength = weaponIndex === 5 ? 0.21 : weaponIndex === 4 ? 1.02 : weaponIndex === 2 ? 1.12 : weaponIndex === 1 ? 1.04 : weaponIndex === 3 ? 0.62 : 0.86;
      const longAxis = size.z >= size.x ? 'z' : 'x';
      const currentLength = longAxis === 'z' ? size.z : size.x;
      if (weaponIndex === 2 && longAxis === 'x') loaded.model.rotation.y = -Math.PI / 2;
      if (currentLength > 0) loaded.model.scale.multiplyScalar(targetLength / currentLength);
      loaded.model.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(loaded.model);
      loaded.model.position.x -= (fitted.min.x + fitted.max.x) * 0.5;
      loaded.model.position.y -= (fitted.min.y + fitted.max.y) * 0.5;
      loaded.model.position.z -= (fitted.min.z + fitted.max.z) * 0.5;
      g.add(loaded.model);
      g.userData.assetDiagnostics.status = 'authored-model-loaded';
      g.userData.assetDiagnostics.fallbackActive = false;
      g.userData.assetDiagnostics.qualityStatus = 'UNVERIFIED_VISUAL_REVIEW';
      let meshCount = 0, materialCount = 0, triangleCount = 0;
      loaded.model.traverse((object) => {
        if (!object.isMesh || !object.geometry) return;
        meshCount++;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materialCount += materials.filter(Boolean).length;
        const indexCount = object.geometry.index?.count || object.geometry.attributes.position?.count || 0;
        triangleCount += Math.floor(indexCount / 3);
      });
      g.userData.assetDiagnostics.meshCount = meshCount;
      g.userData.assetDiagnostics.materialCount = materialCount;
      g.userData.assetDiagnostics.triangleCount = triangleCount;
    }).catch((error) => {
      g.userData.assetDiagnostics.status = 'procedural-fallback';
      g.userData.assetDiagnostics.fallbackActive = true;
      g.userData.assetDiagnostics.qualityStatus = 'UNVERIFIED_BLOCKOUT';
      g.userData.assetDiagnostics.loadError = error?.message || String(error);
      console.warn(`[Operation Bharat] ${cfg.id}: authored weapon load errored (${cfg.glb}); procedural blockout is visible.`, error);
    });
  }

  return g;
}
