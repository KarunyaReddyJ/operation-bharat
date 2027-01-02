import * as THREE from 'three/webgpu';

export const VEHICLE_CATALOG = Object.freeze({
  utility: {
    id: 'utility', name: 'Military Utility 4×4',
    visual: 'https://res.cloudinary.com/dn9zudir8/raw/upload/v1798879135/operation-bharat/vehicles/military-utility-vehicle-lod0.glb',
    lods: [
      'https://res.cloudinary.com/dn9zudir8/raw/upload/v1798879135/operation-bharat/vehicles/military-utility-vehicle-lod0.glb',
      'https://res.cloudinary.com/dn9zudir8/raw/upload/v1798879139/operation-bharat/vehicles/military-utility-vehicle-lod1.glb',
      'https://res.cloudinary.com/dn9zudir8/raw/upload/v1798879144/operation-bharat/vehicles/military-utility-vehicle-lod2.glb'
    ],
    fallbackVisual: '/models/vehicles/military-utility-4x4.glb',
    footprint: { length: 4.8, width: 2.2, height: 2.3 }, maxSpeed: 26, driveType: '4x4',
    source: 'Tevy Military Utility Vehicle v1, CC0 1.0; Cloudinary-hosted LOD0/1/2.'
  },
  rover: {
    id: 'rover', name: 'Vajra Six-Wheel Rover', visual: '/models/vehicles/planetary-rover-lod0.glb',
    footprint: { length: 4.4, width: 3.4, height: 3.8 }, maxSpeed: 28, driveType: 'rocker-bogie',
    source: 'Tevy, Six-Wheel Planetary Rover, CC0 1.0.'
  }
});

const pbr = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

function addMesh(parent, geometry, material, position, name, rotation = null) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeRatha() {
  const root = new THREE.Group();
  root.name = 'DeccanRath';
  const teak = pbr(0x57351d, 0.48, 0.04);
  const carved = pbr(0x8d5424, 0.38, 0.16);
  const bronze = pbr(0xa77630, 0.3, 0.68);
  const iron = pbr(0x20252a, 0.34, 0.78);
  const redCloth = new THREE.MeshStandardMaterial({ color: 0x842a25, roughness: 0.86, side: THREE.DoubleSide });
  const saffronCloth = new THREE.MeshStandardMaterial({ color: 0xc67a2a, roughness: 0.88, side: THREE.DoubleSide });
  const creamCloth = new THREE.MeshStandardMaterial({ color: 0xe0cda0, roughness: 0.9, side: THREE.DoubleSide });
  const darkGlass = new THREE.MeshPhysicalMaterial({ color: 0x18272a, roughness: 0.18, metalness: 0.22, transmission: 0.12, clearcoat: 1 });

  // Forged undercarriage, deck and layered carved fascia.
  addMesh(root, new THREE.BoxGeometry(2.25, 0.35, 3.45), teak, [0, 1.12, -0.15], 'ratha_deck');
  addMesh(root, new THREE.BoxGeometry(2.5, 0.22, 3.65), carved, [0, 0.91, -0.15], 'ratha_lower_fascia');
  addMesh(root, new THREE.BoxGeometry(2.38, 0.14, 3.54), bronze, [0, 1.34, -0.15], 'ratha_gilt_deck_lip');
  addMesh(root, new THREE.CylinderGeometry(0.13, 0.13, 3.15, 16), iron, [0, 0.86, -0.42], 'ratha_axle', [0, 0, Math.PI / 2]);
  addMesh(root, new THREE.BoxGeometry(2.18, 0.18, 0.48), teak, [0, 1.48, 1.05], 'front_yoke');
  for (const side of [-1, 1]) {
    const x = side * 0.86;
    addMesh(root, new THREE.BoxGeometry(0.16, 0.13, 2.82), carved, [x, 1.55, -0.22], `side_rail_${side}`);
    for (let z = -1.24; z <= 0.88; z += 0.42) {
      addMesh(root, new THREE.BoxGeometry(0.23, 0.38, 0.10), bronze, [side * 1.12, 1.54, z], `side_baluster_${side}_${z.toFixed(2)}`);
    }
    addMesh(root, new THREE.BoxGeometry(0.10, 0.68, 0.10), teak, [side * 0.83, 2.12, -1.05], `canopy_post_${side}`);
    addMesh(root, new THREE.BoxGeometry(0.08, 0.08, 2.88), bronze, [side * 0.84, 1.78, -0.18], `rail_inlay_${side}`);

    const wheelPivot = new THREE.Group();
    wheelPivot.name = `wheel_pivot_${side}`;
    wheelPivot.position.set(side * 1.37, 0.88, -0.34);
    root.add(wheelPivot);
    const rim = addMesh(wheelPivot, new THREE.TorusGeometry(0.88, 0.105, 10, 40), teak, [0, 0, 0], `spoked_wheel_rim_${side}`, [0, Math.PI / 2, 0]);
    rim.add(addMesh(rim, new THREE.TorusGeometry(0.88, 0.036, 6, 40), bronze, [0, 0, 0], `wheel_iron_tyre_${side}`));
    addMesh(wheelPivot, new THREE.CylinderGeometry(0.19, 0.19, 0.28, 16), bronze, [0, 0, 0], `wheel_hub_${side}`, [0, 0, Math.PI / 2]);
    for (let spoke = 0; spoke < 14; spoke++) {
      const angle = (spoke / 14) * Math.PI * 2;
      const endpoint = new THREE.Vector3(0, Math.sin(angle) * 0.77, Math.cos(angle) * 0.77);
      const center = endpoint.clone().multiplyScalar(0.5);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.05, 0.77, 8), teak);
      bar.name = `wheel_spoke_${side}_${spoke}`;
      bar.position.copy(center);
      bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endpoint.clone().normalize());
      bar.castShadow = bar.receiveShadow = true;
      wheelPivot.add(bar);
    }
    for (let bolt = 0; bolt < 8; bolt++) {
      const angle = bolt / 8 * Math.PI * 2;
      addMesh(wheelPivot, new THREE.SphereGeometry(0.045, 8, 6), bronze,
        [0.16 * side, Math.sin(angle) * 0.18, Math.cos(angle) * 0.18], `hub_bolt_${side}_${bolt}`);
    }
    wheelPivot.userData.radius = 0.88;
    root.userData.wheels = [...(root.userData.wheels || []), wheelPivot];
  }

  // Raised shrine panel with carved rosettes, corner posts, layered canopy and
  // hanging fringe. The cloth is intentionally separate, so team tint can be
  // changed without flattening the wood/bronze materials.
  addMesh(root, new THREE.BoxGeometry(1.42, 0.72, 0.19), teak, [0, 1.88, -1.5], 'shrine_back');
  addMesh(root, new THREE.BoxGeometry(1.16, 0.46, 0.06), bronze, [0, 1.9, -1.38], 'shrine_carved_panel');
  for (let i = 0; i < 5; i++) {
    const angle = i / 5 * Math.PI * 2;
    addMesh(root, new THREE.TorusGeometry(0.13, 0.025, 6, 14), bronze,
      [Math.cos(angle) * 0.36, 1.9 + Math.sin(angle) * 0.11, -1.335], `shrine_rosette_${i}`, [0, 0, angle]);
  }
  const canopyTiers = [
    { y: 2.28, radius: 1.45, height: 0.42, material: redCloth },
    { y: 2.70, radius: 1.26, height: 0.40, material: creamCloth },
    { y: 3.08, radius: 1.08, height: 0.37, material: saffronCloth },
    { y: 3.43, radius: 0.87, height: 0.34, material: redCloth },
    { y: 3.75, radius: 0.66, height: 0.30, material: creamCloth }
  ];
  canopyTiers.forEach((tier, index) => {
    const canopy = addMesh(root, new THREE.CylinderGeometry(tier.radius * 0.68, tier.radius, tier.height, 24, 1, true),
      tier.material, [0, tier.y, -0.2], `tiered_cloth_canopy_${index}`);
    addMesh(root, new THREE.TorusGeometry(tier.radius, 0.045, 8, 24), bronze,
      [0, tier.y - tier.height * 0.42, -0.2], `canopy_gilt_edge_${index}`, [Math.PI / 2, 0, 0]);
    for (let panel = 0; panel < 16; panel++) {
      const angle = panel / 16 * Math.PI * 2;
      const fringe = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.19, 6), bronze);
      fringe.position.set(Math.cos(angle) * tier.radius * 0.94, tier.y - tier.height * 0.48 - 0.08, -0.2 + Math.sin(angle) * tier.radius * 0.94);
      fringe.name = `canopy_fringe_${index}_${panel}`;
      fringe.castShadow = true;
      root.add(fringe);
    }
    canopy.userData.tier = index;
  });
  addMesh(root, new THREE.ConeGeometry(0.43, 0.42, 12), bronze, [0, 4.04, -0.2], 'canopy_crown');
  addMesh(root, new THREE.SphereGeometry(0.13, 12, 8), bronze, [0, 4.34, -0.2], 'kalasha_finial');
  addMesh(root, new THREE.BoxGeometry(0.04, 0.55, 0.04), bronze, [0, 4.63, -0.2], 'flag_staff');
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.34), saffronCloth);
  flag.position.set(0.31, 4.71, -0.2); flag.name = 'ratha_flag'; flag.castShadow = true; root.add(flag);

  // Practical controls, grab rails, lanterns and a non-weapon storage socket.
  const lanternGlass = new THREE.MeshStandardMaterial({ color: 0xffc66b, emissive: 0x5a2805, roughness: 0.35 });
  for (const side of [-1, 1]) {
    addMesh(root, new THREE.BoxGeometry(0.27, 0.28, 0.24), iron, [side * 0.98, 1.9, 0.96], `front_lantern_${side}`);
    addMesh(root, new THREE.SphereGeometry(0.09, 12, 8), lanternGlass, [side * 0.98, 1.9, 1.095], `lantern_lens_${side}`);
    addMesh(root, new THREE.BoxGeometry(0.12, 0.08, 0.35), bronze, [side * 0.62, 1.47, 0.78], `driver_hand_grip_${side}`);
  }
  const seat = new THREE.Group();
  seat.name = 'driver_seat_socket'; seat.position.set(0, 1.48, -0.12); root.add(seat);
  const weaponHolster = new THREE.Group();
  weaponHolster.name = 'weapon_stow_socket'; weaponHolster.position.set(0.73, 1.5, -0.48); weaponHolster.rotation.y = -Math.PI / 2; root.add(weaponHolster);
  const glass = addMesh(root, new THREE.BoxGeometry(0.62, 0.33, 0.05), darkGlass, [0, 1.9, 0.86], 'control_display');
  glass.rotation.x = -0.22;
  return { mesh: root, seat, weaponHolster, wheels: root.userData.wheels, steering: [], scale: 1 };
}

async function makeUtility(assets) {
  const spec = VEHICLE_CATALOG.utility;
  const loadedLods = await Promise.all(spec.lods.map((path) => assets.tryLoadGLB(path)));
  const lod0 = loadedLods[0];

  if (!lod0) {
    console.warn('[Operation Bharat] Cloudinary military utility LOD0 unavailable; trying the legacy local 4×4 fallback.');
    const fallback = await assets.tryLoadGLB(spec.fallbackVisual);
    if (!fallback) return null;
    const root = new THREE.Group();
    root.name = 'MilitaryUtility4x4Fallback';
    const model = fallback.model;
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const scale = size.length() > 0 ? spec.footprint.length / Math.max(size.x, size.z) : 1;
    model.scale.setScalar(scale);
    model.position.set(
      -(bounds.min.x + bounds.max.x) * 0.5 * scale,
      -bounds.min.y * scale,
      -(bounds.min.z + bounds.max.z) * 0.5 * scale
    );
    root.add(model);
    const seat = new THREE.Group();
    seat.name = 'driver_seat_socket';
    seat.position.set(0.05, 1.03, 1.18);
    root.add(seat);
    const weaponHolster = new THREE.Group();
    weaponHolster.name = 'weapon_stow_socket';
    weaponHolster.position.set(0.62, 0.88, 0.05);
    root.add(weaponHolster);
    return { mesh: root, seat, weaponHolster, wheels: [], steering: [], doors: [], scale, lodCount: 1, assetSource: 'legacy-local-fallback' };
  }

  const root = new THREE.LOD();
  root.name = 'MilitaryUtility4x4';
  const source = loadedLods.map((item, index) => ({ item, index })).filter(({ item }) => Boolean(item));
  lod0.model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(lod0.model);
  const size = bounds.getSize(new THREE.Vector3());
  const length = Math.max(size.x, size.z);
  const scale = length > 0 ? spec.footprint.length / length : 1;
  const center = bounds.getCenter(new THREE.Vector3());
  const distances = [0, 115, 270];

  source.forEach(({ item, index }) => {
    const model = item.model;
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    model.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
        object.frustumCulled = true;
      }
    });
    root.addLevel(model, distances[index] ?? index * 150);
  });

  root.updateMatrixWorld(true);
  const modelForNodes = lod0.model;
  const wheels = ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR']
    .map((name) => modelForNodes.getObjectByName(name)).filter(Boolean);
  const steering = ['steer_FL', 'steer_FR']
    .map((name) => modelForNodes.getObjectByName(name)).filter(Boolean);
  const doors = ['door_FL', 'door_FR', 'door_RL', 'door_RR']
    .map((name) => modelForNodes.getObjectByName(name)).filter(Boolean);

  const seat = new THREE.Group();
  seat.name = 'driver_seat_socket';
  seat.position.set(0.05, Math.min(1.25, size.y * scale * 0.42), size.z * scale * 0.16);
  root.add(seat);
  const weaponHolster = new THREE.Group();
  weaponHolster.name = 'weapon_stow_socket';
  weaponHolster.position.set(0.62, Math.min(1.05, size.y * scale * 0.32), 0.05);
  root.add(weaponHolster);

  if (wheels.length !== 4) {
    console.warn('[Operation Bharat] Utility vehicle loaded with ' + wheels.length + '/4 wheel pivots.');
  }
  if (steering.length !== 2) {
    console.warn('[Operation Bharat] Utility vehicle loaded with ' + steering.length + '/2 front steering pivots.');
  }

  return {
    mesh: root, seat, weaponHolster, wheels, steering, doors, scale,
    lodCount: source.length, assetSource: 'cloudinary-tevy-cc0', assetLodDistances: source.map(({ index }) => distances[index])
  };
}

async function makeRover(assets) {
  const [lod0, lod1, lod2] = await Promise.all([
    assets.tryLoadGLB('/models/vehicles/planetary-rover-lod0.glb', { scale: 1 }),
    assets.tryLoadGLB('/models/vehicles/planetary-rover-lod1.glb', { scale: 1 }),
    assets.tryLoadGLB('/models/vehicles/planetary-rover-lod2.glb', { scale: 1 })
  ]);
  if (!lod0) return null;
  const root = new THREE.LOD();
  root.name = 'VajraSixWheelRover';
  const source = [lod0, lod1, lod2].filter(Boolean);
  const factor = 4.4 / 2.88;
  source.forEach((item, index) => {
    const model = item.model;
    model.scale.setScalar(factor);
    model.traverse((object) => {
      if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; }
    });
    root.addLevel(model, [0, 125, 300][index] ?? index * 150);
  });
  root.updateMatrixWorld(true);
  const seat = new THREE.Group(); seat.name = 'driver_socket'; seat.position.set(0, 1.15, -0.1); root.add(seat);
  const weaponHolster = new THREE.Group(); weaponHolster.name = 'weapon_stow_socket'; weaponHolster.position.set(0.72, 0.9, -0.55); root.add(weaponHolster);
  const modelForNodes = source[0].model;
  const wheels = ['wheel_FL', 'wheel_FR', 'wheel_ML', 'wheel_MR', 'wheel_RL', 'wheel_RR']
    .map((name) => modelForNodes.getObjectByName(name)).filter(Boolean);
  const steering = ['steer_FL', 'steer_FR', 'steer_RL', 'steer_RR']
    .map((name) => modelForNodes.getObjectByName(name)).filter(Boolean);
  return { mesh: root, seat, weaponHolster, wheels, steering, scale: factor };
}

export async function createVehiclePrefab(type, assets) {
  const spec = VEHICLE_CATALOG[type];
  if (!spec) throw new Error(`Unknown vehicle type: ${type}`);
  const made = type === 'utility' ? await makeUtility(assets) : await makeRover(assets);
  if (!made) throw new Error(`Could not load required ${type} model`);
  made.mesh.traverse((object) => {
    if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; }
  });
  made.mesh.userData.vehicleType = type;
  made.mesh.userData.displayName = spec.name;
  return {
    ...made,
    id: spec.id,
    name: spec.name,
    maxSpeed: spec.maxSpeed,
    footprint: spec.footprint,
    driveType: spec.driveType,
    collision: { halfWidth: spec.footprint.width * 0.5, halfLength: spec.footprint.length * 0.5, height: spec.footprint.height },
    update(dt, speed, steer = 0) {
      for (const wheel of this.wheels) wheel.rotation.x += speed * dt / Math.max(0.25, wheel.userData.radius || 0.48);
      for (const pivot of this.steering) pivot.rotation.y = steer * 0.26;
    }
  };
}
