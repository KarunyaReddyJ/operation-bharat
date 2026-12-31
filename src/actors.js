import * as THREE from 'three/webgpu';
import { clone as cloneSkinnedModel, retargetClip } from 'three/addons/utils/SkeletonUtils.js';
import { WEAPONS, buildWeaponMesh } from './weapons.js';

const retargetedClips = new WeakMap();
const retargetWarnings = new Set();
let actorSerial = 0;
const ONE_SHOT_CLIPS = new Set(['Jump_Start', 'Jump_Land', 'Pistol_Shoot', 'Pistol_Reload', 'Hit_Chest', 'Death01']);
const RETARGET_CLIPS = new Set([
  'Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Crouch_Fwd_Loop',
  'Crouch_Idle_Loop', 'Pistol_Aim_Neutral', 'Pistol_Shoot', 'Pistol_Reload',
  'Jump_Start', 'Jump_Loop', 'Jump_Land', 'Hit_Chest', 'Death01', 'Driving_Loop',
  'Pistol_Idle_Loop'
]);
const ANIMATION_STATE_CLIPS = {
  idle: ['Idle_Loop', 'Pistol_Idle_Loop', 'Crouch_Idle_Loop', 'Walk_Loop'],
  walk: ['Walk_Loop', 'Jog_Fwd_Loop', 'Idle_Loop'],
  run: ['Jog_Fwd_Loop', 'Walk_Loop', 'Sprint_Loop', 'Idle_Loop'],
  sprint: ['Sprint_Loop', 'Jog_Fwd_Loop', 'Walk_Loop', 'Idle_Loop'],
  crouchMove: ['Crouch_Fwd_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Idle_Loop'],
  crouch: ['Crouch_Idle_Loop', 'Idle_Loop', 'Pistol_Idle_Loop', 'Walk_Loop'],
  aim: ['Pistol_Aim_Neutral', 'Pistol_Idle_Loop', 'Idle_Loop'],
  aimMove: ['Jog_Fwd_Loop', 'Walk_Loop', 'Pistol_Aim_Neutral', 'Idle_Loop'],
  fire: ['Pistol_Shoot', 'Pistol_Aim_Neutral', 'Pistol_Idle_Loop', 'Idle_Loop'],
  reload: ['Pistol_Reload', 'Pistol_Idle_Loop', 'Pistol_Aim_Neutral', 'Idle_Loop'],
  jump: ['Jump_Start', 'Jump_Loop', 'Walk_Loop', 'Idle_Loop'],
  fall: ['Jump_Loop', 'Jump_Start', 'Idle_Loop'],
  land: ['Jump_Land', 'Idle_Loop', 'Walk_Loop'],
  hit: ['Hit_Chest', 'Pistol_Aim_Neutral', 'Idle_Loop'],
  death: ['Death01', 'Crouch_Idle_Loop', 'Idle_Loop'],
  vehicle: ['Driving_Loop', 'Idle_Loop', 'Walk_Loop'],
  jet: ['Jump_Loop', 'Jump_Start', 'Jog_Fwd_Loop', 'Walk_Loop'],
  swim: ['Jog_Fwd_Loop', 'Walk_Loop', 'Idle_Loop'],
  prone: ['Crouch_Idle_Loop', 'Idle_Loop', 'Pistol_Idle_Loop'],
  crawl: ['Crouch_Fwd_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Idle_Loop'],
  swap: ['Pistol_Idle_Loop', 'Pistol_Aim_Neutral', 'Idle_Loop']
};

const ROCKETBOX_BONE_PAIRS = {
  'Bip01 Pelvis': 'DEF-hips',
  'Bip01 Spine': 'DEF-spine.001',
  'Bip01 Spine1': 'DEF-spine.002',
  'Bip01 Spine2': 'DEF-spine.003',
  'Bip01 Neck': 'DEF-neck',
  'Bip01 Head': 'DEF-head',
  'Bip01 L Clavicle': 'DEF-shoulder.L',
  'Bip01 L UpperArm': 'DEF-upper_arm.L',
  'Bip01 L Forearm': 'DEF-forearm.L',
  'Bip01 L Hand': 'DEF-hand.L',
  'Bip01 R Clavicle': 'DEF-shoulder.R',
  'Bip01 R UpperArm': 'DEF-upper_arm.R',
  'Bip01 R Forearm': 'DEF-forearm.R',
  'Bip01 R Hand': 'DEF-hand.R',
  'Bip01 L Thigh': 'DEF-thigh.L',
  'Bip01 L Calf': 'DEF-shin.L',
  'Bip01 L Foot': 'DEF-foot.L',
  'Bip01 L Toe0': 'DEF-toe.L',
  'Bip01 R Thigh': 'DEF-thigh.R',
  'Bip01 R Calf': 'DEF-shin.R',
  'Bip01 R Foot': 'DEF-foot.R',
  'Bip01 R Toe0': 'DEF-toe.R'
};
// GLTFLoader sanitizes spaces in joint names to underscores in the runtime
// Skeleton. Keep both the authored names (used by the asset validator) and the
// runtime names (used by SkeletonUtils and hand sockets) addressable.
export const UAL_TO_ROCKETBOX_BONES = Object.freeze({
  ...Object.fromEntries(Object.entries(ROCKETBOX_BONE_PAIRS).flatMap(([target, source]) => {
    const runtimeSource = source.replace(/[\[\].:/]/g, '');
    return [[target, runtimeSource], [target.replaceAll(' ', '_'), runtimeSource]];
  }))
});
export const PROCEDURAL_BONE_ALIASES = Object.freeze({
  'UpperLeg.L': ['DEF-thighL', 'DEF-thigh.L', 'Bip01_L_Thigh', 'Bip01 L Thigh'],
  'UpperLeg.R': ['DEF-thighR', 'DEF-thigh.R', 'Bip01_R_Thigh', 'Bip01 R Thigh'],
  'LowerLeg.L': ['DEF-shinL', 'DEF-shin.L', 'Bip01_L_Calf', 'Bip01 L Calf'],
  'LowerLeg.R': ['DEF-shinR', 'DEF-shin.R', 'Bip01_R_Calf', 'Bip01 R Calf'],
  'Foot.L': ['DEF-footL', 'DEF-foot.L', 'Bip01_L_Foot', 'Bip01 L Foot'],
  'Foot.R': ['DEF-footR', 'DEF-foot.R', 'Bip01_R_Foot', 'Bip01 R Foot'],
  'UpperArm.L': ['DEF-upper_armL', 'DEF-upper_arm.L', 'Bip01_L_UpperArm', 'Bip01 L UpperArm'],
  'UpperArm.R': ['DEF-upper_armR', 'DEF-upper_arm.R', 'Bip01_R_UpperArm', 'Bip01 R UpperArm'],
  'LowerArm.L': ['DEF-forearmL', 'DEF-forearm.L', 'Bip01_L_Forearm', 'Bip01 L Forearm'],
  'LowerArm.R': ['DEF-forearmR', 'DEF-forearm.R', 'Bip01_R_Forearm', 'Bip01 R Forearm'],
  'Hand.L': ['DEF-handL', 'DEF-hand.L', 'Bip01_L_Hand', 'Bip01 L Hand'],
  'Hand.R': ['DEF-handR', 'DEF-hand.R', 'Bip01_R_Hand', 'Bip01 R Hand'],
  Hips: ['DEF-hips', 'Bip01 Pelvis']
});

function findSkinnedMesh(object) {
  let result = null;
  object.traverse((child) => { if (!result && child.isSkinnedMesh) result = child; });
  return result;
}

function prepareRetargetedClips(targetModel, sourceModel, sourceAnimations, rigVariant) {
  const targetSkin = findSkinnedMesh(targetModel);
  const sourceSkin = findSkinnedMesh(sourceModel);
  if (!targetSkin?.skeleton?.bones?.length || !sourceSkin?.skeleton?.bones?.length || !Array.isArray(sourceAnimations)) return null;

  const targetBoneNames = targetSkin.skeleton.bones.map((bone) => bone?.name || '<missing>');
  const sourceBoneNames = sourceSkin.skeleton.bones.map((bone) => bone?.name || '<missing>');
  const rigKey = `${rigVariant}:${targetBoneNames.join('|')}=>${sourceBoneNames.join('|')}`;
  let clipsByRig = retargetedClips.get(sourceAnimations);
  if (!clipsByRig) {
    clipsByRig = new Map();
    retargetedClips.set(sourceAnimations, clipsByRig);
  }
  let clips = clipsByRig.get(rigKey);
  if (clips) {
    targetSkin.skeleton.pose();
    return clips;
  }

  clips = new Map();
  const failures = [];
  targetModel.updateMatrixWorld(true);
  sourceModel.updateMatrixWorld(true);
  for (const clip of sourceAnimations || []) {
    if (!RETARGET_CLIPS.has(clip.name)) continue;
    try {
      // The target must expose .skeleton. Passing the source Skeleton directly
      // lets SkeletonUtils create a helper rooted at its animated bones, so
      // AnimationMixer can resolve bone tracks even when they are not children
      // of the source SkinnedMesh.
      clips.set(clip.name, retargetClip(targetSkin, sourceSkin.skeleton, clip, {
        names: UAL_TO_ROCKETBOX_BONES,
        hip: 'DEF-hips',
        fps: 30,
        preserveBonePositions: true,
        useFirstFramePosition: true
      }));
    } catch (error) {
      failures.push(`${clip.name}: ${error?.message || error}`);
    }
  }
  targetSkin.skeleton.pose();
  clipsByRig.set(rigKey, clips);
  if (failures.length) {
    const warningKey = `${rigKey}:partial`;
    if (!retargetWarnings.has(warningKey)) {
      retargetWarnings.add(warningKey);
      console.warn(`Some UAL clips could not be retargeted for this character; available authored clips will still play. ${failures.join('; ')}`);
    }
  }
  return clips;
}

function warnRetargetFailureOnce(key, error) {
  if (retargetWarnings.has(key)) return;
  retargetWarnings.add(key);
  console.warn('Character animation retarget failed; keeping the GLB character visible with procedural bone animation.', error);
}

export function createActor(name, accentHex, isBot, scene, assets) {
  const root = new THREE.Group();
  scene.add(root);

  const teamColor = new THREE.Color(accentHex);
  const clothMat = new THREE.MeshStandardMaterial({ color: teamColor, roughness: 0.78, metalness: 0.02 });
  const accentMat = new THREE.MeshStandardMaterial({ color: teamColor.clone().multiplyScalar(0.68), roughness: 0.82 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x171c20, roughness: 0.82, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x252c31, roughness: 0.9, metalness: 0.02 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xa67050, roughness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x101519, roughness: 0.58, metalness: 0.12 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x080b0e, roughness: 0.92 });
  const fabricSeamMat = new THREE.MeshStandardMaterial({ color: 0x41484a, roughness: 0.95 });
  const visorMat = new THREE.MeshPhysicalMaterial({ color: 0x162432, roughness: 0.12, metalness: 0.9, clearcoat: 1.0 });
  const skinHighlightMat = new THREE.MeshStandardMaterial({ color: 0xb78363, roughness: 0.7 });
  const skinShadowMat = new THREE.MeshStandardMaterial({ color: 0x654b3b, roughness: 0.84 });
  const faceDetailMat = new THREE.MeshStandardMaterial({ color: 0x8b624d, roughness: 0.76 });
  const helmetHardwareMat = new THREE.MeshStandardMaterial({ color: 0x343b3f, roughness: 0.48, metalness: 0.5 });
  const helmetShellMat = new THREE.MeshStandardMaterial({ color: 0x394238, roughness: 0.76, metalness: 0.04 });
  const helmetPadMat = new THREE.MeshStandardMaterial({ color: 0x171b1b, roughness: 0.94 });
  const helmetVisorSealMat = new THREE.MeshStandardMaterial({ color: 0x080d10, roughness: 0.72 });
  const plateEdgeMat = new THREE.MeshStandardMaterial({ color: 0x59604f, roughness: 0.86 });
  const clothPanelMat = new THREE.MeshStandardMaterial({ color: 0x353d36, roughness: 0.92 });
  const pouchMat = new THREE.MeshStandardMaterial({ color: 0x4b5145, roughness: 0.88 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x161b1d, roughness: 0.86, metalness: 0.03 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x252b2b, roughness: 0.94 });

  const body = new THREE.Group();
  // Keep the crude geometric fallback out of view during async GLB loading.
  // It becomes visible only if the authored operator asset is unavailable.
  body.visible = false;
  root.add(body);

  const addMesh = (geo, mat, parent, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Layered torso, plate carrier and field gear give the operator a readable silhouette.
  addMesh(new THREE.CapsuleGeometry(0.22, 0.42, 6, 12), clothMat, body, 0, 1.19, 0);
  addMesh(new THREE.BoxGeometry(0.43, 0.44, 0.28), vestMat, body, 0, 1.20, 0.035);
  // Separate plate panels, edge bindings and MOLLE webbing create a layered
  // fallback silhouette; these remain clearly procedural blockout components.
  addMesh(new THREE.BoxGeometry(0.28, 0.30, 0.045), clothPanelMat, body, 0, 1.24, 0.19);
  addMesh(new THREE.BoxGeometry(0.29, 0.25, 0.045), accentMat, body, 0, 1.25, 0.23);
  [-0.12, -0.04, 0.04, 0.12].forEach((x) => addMesh(new THREE.BoxGeometry(0.018, 0.32, 0.02), strapMat, body, x, 1.22, 0.245));
  addMesh(new THREE.BoxGeometry(0.12, 0.035, 0.025), fabricSeamMat, body, 0, 1.11, 0.22);
  // Shoulder straps and webbing
  [-1, 1].forEach((side) => {
    const strap = addMesh(new THREE.BoxGeometry(0.075, 0.39, 0.04), darkMat, body, side * 0.15, 1.22, 0.18);
    strap.rotation.z = side * -0.12;
    addMesh(new THREE.BoxGeometry(0.20, 0.13, 0.19), accentMat, body, side * 0.25, 1.39, 0.015);
  });
  addMesh(new THREE.BoxGeometry(0.50, 0.12, 0.32), darkMat, body, 0, 0.89, 0);
  addMesh(new THREE.BoxGeometry(0.13, 0.07, 0.035), fabricSeamMat, body, 0, 0.89, 0.18);
  // MOLLE pouches, radio and utility pouch
  [-0.15, 0, 0.15].forEach((x) => {
    addMesh(new THREE.BoxGeometry(0.105, 0.15, 0.085), pouchMat, body, x, 1.04, 0.19);
    addMesh(new THREE.BoxGeometry(0.075, 0.018, 0.012), fabricSeamMat, body, x, 1.09, 0.24);
    addMesh(new THREE.BoxGeometry(0.085, 0.018, 0.02), strapMat, body, x, 1.02, 0.242);
  });
  addMesh(new THREE.BoxGeometry(0.10, 0.19, 0.075), darkMat, body, -0.24, 1.08, 0.015);
  addMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), rubberMat, body, -0.24, 1.23, 0.035);

  // Twin-thruster jetpack
  const jetpack = new THREE.Group();
  body.add(jetpack);
  addMesh(new THREE.BoxGeometry(0.36, 0.42, 0.18), darkMat, jetpack, 0, 1.24, -0.24);
  [-0.14, 0.14].forEach((x) => {
    addMesh(new THREE.CylinderGeometry(0.075, 0.095, 0.36, 10), vestMat, jetpack, x, 1.16, -0.28);
    addMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 10), fabricSeamMat, jetpack, x, 0.975, -0.28);
  });

  // Additive thruster flame sprites
  const flameSprites = [-0.14, 0.14].map((x) => {
    const sm = new THREE.SpriteMaterial({
      map: assets.glowTex,
      color: 0xff9a2e,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sp = new THREE.Sprite(sm);
    sp.position.set(x, 0.84, -0.28);
    sp.scale.set(0.45, 0.85, 1);
    sp.visible = false;
    jetpack.add(sp);
    return sp;
  });

  // Head, neck and helmet with a dark face shield and visible helmet hardware.
  addMesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 10), skinMat, body, 0, 1.53, 0);
  addMesh(new THREE.SphereGeometry(0.155, 16, 12), skinMat, body, 0, 1.68, 0.015);
  // Face/neck forms are explicitly only blockout cues: skin tone, jaw shadow,
  // and neck separation. This is not facial anatomy or a final human head.
  addMesh(new THREE.SphereGeometry(0.075, 12, 8), skinShadowMat, body, 0, 1.62, 0.07);
  addMesh(new THREE.BoxGeometry(0.08, 0.035, 0.03), faceDetailMat, body, -0.045, 1.69, 0.11);
  addMesh(new THREE.BoxGeometry(0.08, 0.035, 0.03), faceDetailMat, body, 0.045, 1.69, 0.11);
  addMesh(new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), helmetShellMat, body, 0, 1.73, -0.01);
  addMesh(new THREE.BoxGeometry(0.29, 0.045, 0.13), darkMat, body, 0, 1.66, 0.12);
  addMesh(new THREE.BoxGeometry(0.25, 0.075, 0.045), visorMat, body, 0, 1.67, 0.155);
  // Separate helmet liner, visor seal and edge shell keep the blockout
  // materials visually distinct rather than one flat tinted head piece.
  addMesh(new THREE.BoxGeometry(0.26, 0.035, 0.18), helmetPadMat, body, 0, 1.70, -0.015);
  addMesh(new THREE.BoxGeometry(0.24, 0.028, 0.055), helmetVisorSealMat, body, 0, 1.665, 0.13);
  addMesh(new THREE.BoxGeometry(0.30, 0.018, 0.02), plateEdgeMat, body, 0, 1.62, 0.11);
  addMesh(new THREE.BoxGeometry(0.34, 0.035, 0.12), vestMat, body, 0, 1.60, 0.035);
  [-1, 1].forEach((side) => {
    addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.045, 10), darkMat, body, side * 0.18, 1.70, 0);
    addMesh(new THREE.BoxGeometry(0.045, 0.08, 0.055), vestMat, body, side * 0.17, 1.69, -0.045);
    addMesh(new THREE.BoxGeometry(0.045, 0.045, 0.035), helmetHardwareMat, body, side * 0.18, 1.76, -0.05);
    addMesh(new THREE.BoxGeometry(0.035, 0.11, 0.045), strapMat, body, side * 0.13, 1.59, 0.08);
  });

  // Articulated legs
  const legs = [-1, 1].map((side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.14, 0.86, 0);
    body.add(hip);
    addMesh(new THREE.CapsuleGeometry(0.105, 0.30, 5, 10), pantsMat, hip, 0, -0.21, 0);
    addMesh(new THREE.BoxGeometry(0.17, 0.17, 0.10), vestMat, hip, 0, -0.26, 0.08);
    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);
    addMesh(new THREE.CapsuleGeometry(0.088, 0.28, 5, 10), pantsMat, knee, 0, -0.19, 0);
    addMesh(new THREE.BoxGeometry(0.17, 0.15, 0.055), vestMat, knee, 0, -0.10, 0.085);
    addMesh(new THREE.BoxGeometry(0.18, 0.13, 0.32), rubberMat, knee, 0, -0.37, 0.06);
    addMesh(new THREE.BoxGeometry(0.19, 0.045, 0.30), darkMat, knee, 0, -0.43, 0.06);
    addMesh(new THREE.BoxGeometry(0.20, 0.035, 0.12), bootMat, knee, 0, -0.48, 0.12);
    for (let lace = 0; lace < 3; lace++) addMesh(new THREE.BoxGeometry(0.11, 0.012, 0.015), fabricSeamMat, knee, 0, -0.40 - lace * 0.025, 0.14);
    hip.knee = knee;
    return hip;
  });

  // Articulated two-piece arms. The shoulders and elbows can brace every weapon
  // instead of leaving the operator's hands frozen beside the chest.
  const arms = [];
  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.29, 1.36, 0.06);
    body.add(shoulder);
    addMesh(new THREE.SphereGeometry(0.115, 12, 10), accentMat, shoulder, 0, 0, 0).scale.set(1.05, 0.82, 0.95);
    addMesh(new THREE.CapsuleGeometry(0.078, 0.30, 6, 10), clothMat, shoulder, 0, -0.18, 0.08);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.34, 0.17);
    shoulder.add(elbow);
    addMesh(new THREE.BoxGeometry(0.13, 0.13, 0.12), vestMat, elbow, 0, 0.01, 0);
    addMesh(new THREE.CapsuleGeometry(0.067, 0.25, 6, 10), clothMat, elbow, 0, -0.14, 0.055);
    const glove = addMesh(new THREE.SphereGeometry(0.071, 10, 8), rubberMat, elbow, 0, -0.31, 0.10);
    glove.scale.set(0.82, 0.72, 1.05);
    arms.push({ shoulder, elbow, side });
  });

  // Weapon mount (all 5 models pre-built, toggled on weapon switch)
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0.22, 1.18, 0.42);
  body.add(weaponMount);
  const weaponMeshes = WEAPONS.map((_, i) => {
    const m = buildWeaponMesh(i, assets);
    m.visible = i === 0;
    weaponMount.add(m);
    return m;
  });

  // Quaternius' CC0 operator is rigged but ships without animation clips.
  // Keep the detailed GLB as an optional visual upgrade and drive its bones
  // from the same action state as the procedural fallback below.
  let mixer = null;
  let rig = null;
  let actionMap = null;
  let currentAction = null;
  let animationMode = 'loading';
  let animationFailure = null;
  let modelDiagnostics = { path: null, qualityTier: 'procedural-blockout', qualityStatus: 'UNVERIFIED_BLOCKOUT', skinnedMeshes: 0, joints: 0, namedJoints: [] };
  let weaponSocketName = 'procedural-body-mount';
  const weaponMountBasePosition = weaponMount.position.clone();
  const femaleRig = actorSerial++ % 2 === 1;
  const modelPath = femaleRig
    ? '/models/characters/rocketbox/Military_Female_01.low.glb'
    : '/models/characters/military-rigged-candidates/military-male-03.glb';
  const animationPath = femaleRig
    ? '/models/characters/rocketbox/ual/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb'
    : '/models/characters/rocketbox/ual/Animation%20Library%5BStandard%5D/Godot/AnimationLibrary_Godot_Standard.glb';
  Promise.all([
    assets.tryLoadGLB(modelPath, { scale: 1 }),
    assets.tryLoadGLB(animationPath, { scale: 1, castShadow: false, receiveShadow: false })
  ]).then(([loaded, animationBank]) => {
    if (!loaded) {
      body.visible = true;
      animationMode = 'procedural-fallback';
      modelDiagnostics = {
        path: modelPath,
        qualityTier: 'procedural-blockout',
        qualityStatus: 'UNVERIFIED_BLOCKOUT',
        loadStatus: 'asset-missing',
        skinnedMeshes: 0,
        joints: 0,
        namedJoints: []
      };
      console.warn(`[Operation Bharat] Operator GLB failed to load (${modelPath}); procedural blockout is visible, not final character art.`);
      return;
    }
    const model = cloneSkinnedModel(loaded.model);
    // SkinnedMesh.computeBoundingBox() can invoke skin transforms before the
    // cloned skeleton has its matrixWorld initialized. Measure static bind-pose
    // geometry bounds and transform those instead of asking Box3 to skin it.
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().makeEmpty();
    const meshBounds = new THREE.Box3();
    model.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry) return;
      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      if (obj.geometry.boundingBox) {
        meshBounds.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
        bounds.union(meshBounds);
      }
    });
    if (bounds.isEmpty()) bounds.setFromCenterAndSize(new THREE.Vector3(0, 0.89, 0), new THREE.Vector3(0.6, 1.78, 0.4));
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const uniformScale = size.y > 0 ? 1.78 / size.y : 1;
    model.scale.setScalar(uniformScale);
    model.position.set(-center.x * uniformScale, -bounds.min.y * uniformScale, -center.z * uniformScale);
    model.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const recolored = mats.map((mat) => {
          const copy = mat.clone();
          if (/(^|_)(body|helmet|equipment)(_|$)/i.test(copy.name)) copy.color.lerp(teamColor, 0.72);
          return copy;
        });
        obj.material = Array.isArray(obj.material) ? recolored : recolored[0];
      }
    });
    const bones = {};
    model.traverse((obj) => {
      if (obj.isBone) bones[obj.name] = { bone: obj, rest: obj.quaternion.clone() };
    });
    // Some GLTF rigs keep joint objects in the skin skeleton even when the
    // scene graph traversal does not expose them as descendants of the scene
    // root (notably after cloning). The skeleton is the authoritative joint
    // list for both retargeting and hand sockets.
    const skinnedMesh = findSkinnedMesh(model);
    modelDiagnostics = {
      path: modelPath,
      qualityTier: 'low-baseline-rocketbox',
      qualityStatus: 'UNVERIFIED_LOW_BASELINE',
      loadStatus: 'loaded',
      skinnedMeshes: (() => { let count = 0; model.traverse((object) => { if (object.isSkinnedMesh) count++; }); return count; })(),
      joints: skinnedMesh?.skeleton?.bones?.length || 0,
      namedJoints: (skinnedMesh?.skeleton?.bones || []).map((bone) => bone.name)
    };
    for (const bone of skinnedMesh?.skeleton?.bones || []) {
      if (bone?.name && !bones[bone.name]) bones[bone.name] = { bone, rest: bone.quaternion.clone() };
    }
    for (const [controlName, candidates] of Object.entries(PROCEDURAL_BONE_ALIASES)) {
      const match = candidates.find((boneName) => bones[boneName]);
      if (match) bones[controlName] = bones[match];
    }
    rig = { model, bones };
    root.add(model);
    body.visible = false;

    // Keep the weapon visible and attached even when the animation bank is
    // absent or unusable; the GLB remains the active character in either mode.
    const rightHand = bones['Bip01_R_Hand']?.bone || bones['Bip01 R Hand']?.bone || bones['DEF-hand.R']?.bone;
    if (rightHand) {
      // The low-baseline hand socket is not yet verified for every weapon's
      // grip and muzzle orientation. Keep the attachment stable and expose
      // that this does not establish a correctly posed off-hand foregrip.
      weaponMount.position.set(0.045, -0.015, 0.015);
      weaponMount.rotation.set(-0.12, 0, -0.10);
      rightHand.add(weaponMount);
      weaponSocketName = rightHand.name;
      weaponMountBasePosition.copy(weaponMount.position);
      weaponMount.userData.socketQuality = 'UNVERIFIED_LOW_BASELINE_HAND_ALIGNMENT';
      weaponMount.userData.offhandGripVerified = false;
    } else {
      weaponMount.position.set(0.22, 1.18, 0.42);
      root.add(weaponMount);
      weaponSocketName = 'procedural-body-mount';
      weaponMountBasePosition.copy(weaponMount.position);
      weaponMount.userData.socketQuality = 'UNVERIFIED_BLOCKOUT_BODY_MOUNT';
      weaponMount.userData.offhandGripVerified = false;
    }

    if (animationBank?.animations?.length) {
      try {
        const sourceModel = cloneSkinnedModel(animationBank.model);
        const clips = prepareRetargetedClips(model, sourceModel, animationBank.animations, modelPath);
        if (!clips) throw new Error('The selected character or animation pack has no skinned mesh.');
        const requiredLocomotion = ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop'];
        const usableLocomotion = requiredLocomotion.every((name) => clips.get(name)?.tracks.length > 0);
        if (usableLocomotion) {
          mixer = new THREE.AnimationMixer(findSkinnedMesh(model));
          actionMap = new Map([...clips].map(([name, clip]) => [name, mixer.clipAction(clip)]));
          animationMode = 'authored';
          setAuthoredState('idle', 0);
        } else {
          throw new Error(`Retargeted locomotion incomplete: ${requiredLocomotion.filter((name) => !clips.get(name)?.tracks.length).join(', ')}`);
        }
      } catch (error) {
        animationFailure = error?.message || String(error);
        mixer = null;
        actionMap = null;
        currentAction = null;
        // Retain one model, not the GLB plus an overlapping primitive double.
        // A validated bind pose is preferable to a visibly broken or doubled
        // skeleton while a rig has incomplete retarget coverage.
        body.visible = false;
        const proceduralRigReady = ['UpperLeg.L', 'UpperLeg.R', 'LowerLeg.L', 'LowerLeg.R', 'UpperArm.L', 'UpperArm.R'].every((key) => rig.bones[key]);
        animationMode = proceduralRigReady ? 'procedural-rig' : 'bind-pose';
        warnRetargetFailureOnce(`setup:${modelPath}`, error);
      }
    }
    // The bundled low character can be used with the authored animation bank,
    // or with the procedural bone driver when retargeting is unavailable. Never
    // leave a loaded actor in an ambiguous "loading" state/bind pose silently.
    if (animationMode === 'loading') {
      const proceduralRigReady = ['UpperLeg.L', 'UpperLeg.R', 'LowerLeg.L', 'LowerLeg.R', 'UpperArm.L', 'UpperArm.R'].every((key) => rig.bones[key]);
      animationMode = proceduralRigReady ? 'procedural-rig' : 'bind-pose';
    }
  });

  function setAuthoredAction(name, fade = 0.16) {
    if (!actionMap) return false;
    const next = actionMap.get(name);
    if (!next || currentAction === next) return Boolean(next);
    if (currentAction) currentAction.fadeOut(fade);
    const oneShot = ONE_SHOT_CLIPS.has(name);
    next.setLoop(oneShot ? THREE.LoopOnce : THREE.LoopRepeat, oneShot ? 1 : Infinity);
    next.clampWhenFinished = oneShot;
    next.reset().fadeIn(fade).play();
    currentAction = next;
    return true;
  }

  function setAuthoredState(state, fade = 0.16) {
    for (const name of ANIMATION_STATE_CLIPS[state] || []) {
      if (setAuthoredAction(name, fade)) return true;
    }
    return false;
  }

  const actor = {
    name,
    isBot,
    root,
    body,
    legs,
    arms,
    weaponMeshes,
    flameSprites,
    get mixer() { return mixer; },
    get rig() { return rig; },
    get animationMode() { return animationMode; },
    get animationFailure() { return animationFailure; },
    get activeClipName() { return currentAction?.getClip()?.name || null; },
    get animationClock() { return mixer?.time || 0; },
    get legTrackNames() { return currentAction?.getClip()?.tracks?.map((track) => track.name).filter((name) => /Thigh|Calf|thigh|shin/i.test(name)) || []; },
    get activeTrackNames() { return currentAction?.getClip()?.tracks?.map((track) => track.name) || []; },
    get modelDiagnostics() { return modelDiagnostics; },
    get weaponSocketName() { return weaponSocketName; },
    get weaponMount() { return weaponMount; },
    p: new THREE.Vector3(),
    v: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    hp: 100,
    fuel: 100,
    w: 0,
    ammo: WEAPONS.map((w) => w.mag),
    ownedWeapons: WEAPONS.map(() => true),
    cool: 0,
    rel: 0,
    dead: 0,
    pose: 'stand',
    kills: 0,
    deaths: 0,
    walk: 0,
    bob: 0,
    think: 0,
    seen: 0,
    vis: false,
    stuck: 0,
    strafe: 1,
    goal: new THREE.Vector3(),
    tg: null,
    last: null,
    setWeapon(idx) {
      this.w = idx;
      this.weaponMeshes.forEach((m, i) => { m.visible = i === idx; });
    },
    setPose(pose) {
      this.pose = pose;
    },
    setAnimationState(state) {
      this.requestedAnimationState = state || null;
    },
    animateAction(dt, speed, grounded, jetting, firing, aiming = false) {
      const activePose = this.requestedAnimationState === 'vehicle' ? 'sit' : this.requestedAnimationState === 'swim' ? 'swim' : this.pose;
      const swimming = activePose === 'swim';
      if (mixer) {
        const justLanded = grounded && this.previousGrounded === false;
        const justJumped = !grounded && this.previousGrounded !== false;
        this.previousGrounded = grounded;
        if (justJumped) {
          this.transitionClip = 'jump';
          this.transitionTime = 1.33;
        } else if (justLanded) {
          this.transitionClip = 'land';
          this.transitionTime = 1.27;
        }
        let state = 'idle';
        if (this.requestedAnimationState) state = this.requestedAnimationState;
        else if (this.dead) state = 'death';
        else if (this.transitionTime > 0) state = this.transitionClip;
        else if (jetting) state = 'jet';
        else if (firing) state = 'fire';
        else if ((this.rel || 0) > 0) state = 'reload';
        else if (justJumped) state = 'jump';
        else if (!grounded) state = 'fall';
        else if (activePose === 'prone') state = speed > 0.25 ? 'crawl' : 'prone';
        else if (activePose === 'crouch') state = speed > 0.25 ? 'crouchMove' : 'crouch';
        else if (aiming) state = speed > 0.25 ? 'aimMove' : 'aim';
        else if (speed > 7) state = 'sprint';
        else if (speed > 0.25) state = speed > 3.4 ? 'run' : 'walk';
        this.animationState = state;
        setAuthoredState(state);
        if (currentAction) {
          const nominalSpeed = state === 'sprint' ? 5.0 : state === 'run' || state === 'aimMove' ? 3.8 : state === 'walk' ? 2.4 : state === 'crouchMove' || state === 'crawl' ? 2.8 : 0;
          const cadence = nominalSpeed > 0 ? THREE.MathUtils.clamp(speed / nominalSpeed, 0.85, 2.3) : 1;
          currentAction.setEffectiveTimeScale(cadence);
        }
        this.transitionTime = Math.max(0, (this.transitionTime || 0) - dt);
        mixer.update(dt);
        this.recoil = Math.max(0, (this.recoil || 0) - dt * 7);
        return;
      }
      const poseEase = 1 - Math.exp(-dt * 15);
      const bodyY = activePose === 'crouch' ? -0.20 : activePose === 'sit' ? -0.18 : activePose === 'prone' ? 0.24 : 0;
      const bodyPitch = activePose === 'prone' ? Math.PI / 2 : 0;
      const bodyScale = activePose === 'prone' ? 0.56 : activePose === 'crouch' ? 0.80 : activePose === 'sit' ? 0.88 : 1;
      body.position.y += (bodyY - body.position.y) * poseEase;
      body.rotation.x += (bodyPitch - body.rotation.x) * poseEase;
      body.scale.y += (bodyScale - body.scale.y) * poseEase;
      const strideAmount = Math.min(1, speed / 5.4);
      this.walk += dt * (speed > 6.8 ? 10.8 : 7.3) * Math.min(1, speed / 1.8);
      const crouched = activePose === 'crouch';
      const seated = activePose === 'sit';
      const prone = activePose === 'prone';
      this.bob = swimming ? Math.sin(this.walk * 1.6) * 0.065 : grounded && !prone && !seated ? Math.abs(Math.sin(this.walk * 2)) * (speed > 6.8 ? 0.09 : 0.05) * strideAmount : 0;
      this.legs.forEach((leg, i) => {
        const phase = this.walk + i * Math.PI;
        let hipX, kneeX;
        if (swimming) {
          hipX = -0.24 + Math.sin(phase * 1.35) * 0.38;
          kneeX = 0.52 + Math.max(0, -Math.cos(phase * 1.35)) * 0.30;
        } else if (seated) {
          hipX = -1.05;
          kneeX = 1.65;
        } else if (prone) {
          hipX = -1.25 + Math.sin(phase) * 0.10 * strideAmount;
          kneeX = 0.35;
        } else if (crouched) {
          hipX = -0.68 + Math.sin(phase) * 0.22 * strideAmount;
          kneeX = 1.05 + Math.max(0, -Math.cos(phase)) * 0.30 * strideAmount;
        } else {
          hipX = grounded ? Math.sin(phase) * (speed > 6.8 ? 0.82 : 0.55) * strideAmount : -0.35 + i * 0.7;
          kneeX = grounded ? Math.max(0, -Math.cos(phase)) * (speed > 6.8 ? 1.2 : 0.82) * strideAmount : 0.78;
        }
        leg.rotation.x += (hipX - leg.rotation.x) * poseEase;
        leg.knee.rotation.x += (kneeX - leg.knee.rotation.x) * poseEase;
      });
      this.arms.forEach(({ shoulder, elbow, side }, i) => {
        const phase = this.walk + (i ? Math.PI : 0);
        const shoulderX = swimming ? 0.22 + Math.sin(phase * 1.2) * 0.52 : jetting && !grounded ? -0.48 : !grounded ? -0.14 : (firing || aiming) ? 0.98 : (prone ? 0.38 : 0.86) + Math.sin(phase + Math.PI) * 0.20 * strideAmount;
        const shoulderZ = side * (firing ? 0.10 : aiming ? 0.07 : 0.04);
        const elbowX = swimming ? -0.42 - Math.max(0, Math.cos(phase * 1.2)) * 0.28 : jetting && !grounded ? -0.55 : firing ? -0.78 : aiming ? -0.62 : -0.28;
        shoulder.rotation.x += (shoulderX - shoulder.rotation.x) * poseEase;
        shoulder.rotation.z += (shoulderZ - shoulder.rotation.z) * poseEase;
        elbow.rotation.x += (elbowX - elbow.rotation.x) * poseEase;
      });
      if (rig) {
        const driveBone = (name, axis, angle) => {
          const entry = rig.bones[name];
          if (!entry) return;
          const target = entry.rest.clone().multiply(new THREE.Quaternion().setFromAxisAngle(axis, angle));
          entry.bone.quaternion.slerp(target, poseEase);
        };
        const stride = grounded && !prone && !seated && !swimming ? Math.sin(this.walk) * 0.62 * strideAmount : 0;
        const swimKick = swimming ? Math.sin(this.walk * 1.35) * 0.34 : 0;
        const leftLeg = swimming ? -0.22 + swimKick : prone ? -0.8 : seated ? -0.9 : crouched ? -0.45 : stride;
        const rightLeg = swimming ? -0.22 - swimKick : prone ? -0.8 : seated ? -0.9 : crouched ? -0.45 : -stride;
        driveBone('UpperLeg.L', new THREE.Vector3(1, 0, 0), leftLeg);
        driveBone('UpperLeg.R', new THREE.Vector3(1, 0, 0), rightLeg);
        driveBone('LowerLeg.L', new THREE.Vector3(1, 0, 0), prone ? 0.3 : Math.max(0, -stride) * 0.8 + (crouched ? 0.65 : 0));
        driveBone('LowerLeg.R', new THREE.Vector3(1, 0, 0), prone ? 0.3 : Math.max(0, stride) * 0.8 + (crouched ? 0.65 : 0));
        const armRaise = swimming ? 0.18 + Math.sin(this.walk * 1.2) * 0.34 : jetting && !grounded ? -0.55 : firing || aiming ? -0.82 : -0.34;
        driveBone('UpperArm.L', new THREE.Vector3(1, 0, 0), armRaise - stride * 0.2);
        driveBone('UpperArm.R', new THREE.Vector3(1, 0, 0), armRaise + stride * 0.2);
        driveBone('LowerArm.L', new THREE.Vector3(1, 0, 0), swimming ? -0.42 : firing || aiming ? -0.7 : -0.2);
        driveBone('LowerArm.R', new THREE.Vector3(1, 0, 0), swimming ? -0.42 : firing || aiming ? -0.7 : -0.2);
        driveBone('Hips', new THREE.Vector3(1, 0, 0), swimming ? -0.24 : prone ? -1.15 : 0);
      }
      this.recoil = Math.max(0, (this.recoil || 0) - dt * 7);
      weaponMount.position.z = weaponMountBasePosition.z - this.recoil * 0.10;
    }
  };

  return actor;
}
