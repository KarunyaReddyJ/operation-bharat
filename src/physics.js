let RAPIER;
let initialized;

/** Static world ray queries used for hitscan occlusion and bot line-of-sight. */
export class PhysicsQueries {
  static async create(solids = []) {
    initialized ||= import('@dimforge/rapier3d-compat').then(async (module) => {
      RAPIER = module.default;
      await RAPIER.init();
    });
    await initialized;
    return new PhysicsQueries(solids);
  }

  constructor(solids) {
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = 1 / 60;
    this.staticSolids = solids;
    this.colliders = [];
    this.projectiles = new Map();
    this.nextProjectileId = 1;
    this.rebuild(solids);
  }

  rebuild(solids) {
    for (const collider of this.colliders) this.world.removeCollider(collider, true);
    this.colliders.length = 0;
    this.staticSolids = solids;
    for (const bounds of solids) {
      const sx = bounds.half ? bounds.half[0] * 2 : bounds[3] - bounds[0];
      const sy = bounds.half ? bounds.half[1] * 2 : bounds[4] - bounds[1];
      const sz = bounds.half ? bounds.half[2] * 2 : bounds[5] - bounds[2];
      if (!(sx > 0 && sy > 0 && sz > 0)) continue;
      const center = bounds.center || [(bounds[0] + bounds[3]) * 0.5, (bounds[1] + bounds[4]) * 0.5, (bounds[2] + bounds[5]) * 0.5];
      const desc = RAPIER.ColliderDesc.cuboid(sx * 0.5, sy * 0.5, sz * 0.5)
        .setTranslation(center[0], center[1], center[2])
        .setRotation({ x: 0, y: Math.sin((bounds.yaw || 0) * 0.5), z: 0, w: Math.cos((bounds.yaw || 0) * 0.5) })
        .setFriction(0.82);
      this.colliders.push(this.world.createCollider(desc));
    }
    // Rapier refreshes its broadphase/query pipeline on a simulation step.
    this.world.step();
  }

  castRay(origin, direction, maxDistance) {
    const ray = new RAPIER.Ray(
      { x: origin.x, y: origin.y, z: origin.z },
      { x: direction.x, y: direction.y, z: direction.z }
    );
    const hit = this.world.castRay(ray, maxDistance, true, undefined, 0x00010001);
    return hit?.timeOfImpact ?? maxDistance;
  }

  spawnProjectile(position, velocity) {
    const id = this.nextProjectileId++;
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(position.x, position.y, position.z)
      .setLinvel(velocity.x, velocity.y, velocity.z)
      .setGravityScale(1)
      .setCcdEnabled(true)
      .setCanSleep(false));
    this.world.createCollider(RAPIER.ColliderDesc.ball(0.06).setCollisionGroups(0x00020002), body);
    this.projectiles.set(id, body);
    return id;
  }

  step(dt) {
    this.world.timestep = Math.max(1 / 120, Math.min(1 / 30, dt));
    this.world.step();
  }

  projectilePosition(id, target) {
    const body = this.projectiles.get(id);
    if (!body) return null;
    const position = body.translation();
    return target.set(position.x, position.y, position.z);
  }

  removeProjectile(id) {
    const body = this.projectiles.get(id);
    if (!body) return;
    this.world.removeRigidBody(body);
    this.projectiles.delete(id);
  }

  dispose() {
    for (const id of [...this.projectiles.keys()]) this.removeProjectile(id);
    this.world.free();
    this.colliders.length = 0;
  }
}
