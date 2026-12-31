[stdout cut: the last 4000 of 73986 bytes]
| [],
        dropActive,
        meDropped,
        firstPerson,
        player: me ? {
          position: me.p.toArray(), rootPosition: me.root.position.toArray(), velocity: me.v.toArray(), visible: me.root.visible, yaw: me.yaw,
          grounded: Boolean(me.grounded), waterDepth: me.waterDepth || 0, hp: me.hp, fuel: me.fuel, ammo: [...me.ammo], ownedWeapons: [...me.ownedWeapons], medkits, weaponIndex: me.w, reloadTimer: me.rel, pose: me.pose, aiming: Boolean(adsActive), firing: Boolean(firing), sprinting: Boolean(sprinting), jumpRequested: Boolean(jumpRequested), rig: rigDiagnostics, vehicle: me.vehicle ? { type: me.vehicle.type || me.vehicle.name || 'occupied', position: me.vehicle.position?.toArray?.() || null } : null,
          animationMode: me.animationMode,
          actorQuality: me.modelDiagnostics?.qualityStatus || 'UNVERIFIED',
          weaponSocketQuality: me.weaponMount?.userData?.socketQuality || 'UNVERIFIED',
          offhandGripVerified: me.weaponMount?.userData?.offhandGripVerified ?? false,
          animationState: me.animationState || 'idle',
          activeClipName: me.activeClipName,
          animationClock: me.animationClock,
          legTrackNames: me.legTrackNames,
          activeTrackNames: me.activeTrackNames,
          legPose: me.rig ? ['UpperLeg.L', 'UpperLeg.R', 'LowerLeg.L', 'LowerLeg.R'].map((key) => me.rig.bones[key]?.bone.quaternion.toArray() || null) : null,
          animationFailure: me.animationFailure,
          modelDiagnostics: me.modelDiagnostics,
          weaponAssetDiagnostics: me.weaponMeshes.map((mesh) => ({ ...mesh.userData.assetDiagnostics })),
          rigControls: me.rig ? Object.keys(me.rig.bones).filter((key) => key.includes('.')) : [],
          weaponSocketName: me.weaponSocketName,
          weaponMountIsHandChild: Boolean(me.rig?.bones['Hand.R']?.bone && me.weaponMount?.parent === me.rig.bones['Hand.R'].bone),
          handMountDistance
        } : null,
        camera: camera.position.toArray(),
        aircraftBounds: aircraftBox ? { min: aircraftBox.min.toArray(), max: aircraftBox.max.toArray() } : null,
        aircraftPosition: world.aircraft ? world.aircraft.getWorldPosition(new THREE.Vector3()).toArray() : null,
        aircraftRotationY: world.aircraft?.rotation.y ?? null,
        aircraftForward: world.aircraft ? world.aircraft.getWorldDirection(new THREE.Vector3()).toArray() : null,
        aircraftFlightHeading: world.aircraft?.userData?.flightHeading ?? null,
        worldSolids: world.solids.map((solid) => ({ aabb: [...solid], center: solid.center || null, half: solid.half || null, yaw: solid.yaw ?? null })),
        vehicles: (world.vehicles || []).map((vehicle) => ({ x: vehicle.x, z: vehicle.z, yaw: vehicle.yaw, speed: vehicle.speed, occupied: vehicle.occupied, type: vehicle.type || vehicle.name || 'vehicle' })),
        pickups: (world.pickups || []).map((pickup) => ({ x: pickup.m?.position.x ?? pickup.x, y: pickup.m?.position.y ?? pickup.y, z: pickup.m?.position.z ?? pickup.z, t: pickup.t, kind: pickup.kind || (pickup.loot ? 'weapon' : 'medkit'), weapon: pickup.weapon ?? null })),
        buildings: (world.buildings || []).map((building) => ({
          type: building.type,
          position: building.group.position.toArray(),
          yaw: building.group.rotation.y,
          footprint: building.footprint,
          solids: building.solids.map((solid) => ({ aabb: [...solid], center: solid.center || null, half: solid.half || null, yaw: solid.yaw ?? null })),
          doors: building.doors.map((door) => ({ open: door.open, solidIndex: building.solids.indexOf(door.solid), x: door.x, z: door.z })),
          lootAnchors: building.lootAnchors
        }))
      };
    },
    returnToMenu() {
      running = false;
      dropActive = false;
      firing = false;
      document.exitPointerLock?.();
      $('menu').classList.remove('hidden');
      $('hud').classList.add('hidden');
      $('touch-controls').classList.add('hidden');
    }
  };
}