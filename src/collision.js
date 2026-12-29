const localXZ = (x, z, centerX, centerZ, yaw) => {
  const dx = x - centerX, dz = z - centerZ;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [dx * c - dz * s, dx * s + dz * c];
};

/** Player capsule approximation against an oriented building box or AABB. */
export function actorIntersectsSolid(x, y, z, height, radius, solid) {
  if (solid.center && solid.half && Number.isFinite(solid.yaw)) {
    const [lx, lz] = localXZ(x, z, solid.center[0], solid.center[2], solid.yaw);
    return Math.abs(lx) < solid.half[0] + radius
      && y + height > solid.center[1] - solid.half[1]
      && y < solid.center[1] + solid.half[1]
      && Math.abs(lz) < solid.half[2] + radius;
  }
  return x + radius > solid[0] && x - radius < solid[3]
    && y + height > solid[1] && y < solid[4]
    && z + radius > solid[2] && z - radius < solid[5];
}

/** Closest ray hit against an oriented building box or ordinary AABB. */
export function raySolidDistance(origin, direction, solid, maxDistance) {
  let o = origin, d = direction, bounds = solid;
  if (solid.center && solid.half && Number.isFinite(solid.yaw)) {
    const [ox, oz] = localXZ(origin.x, origin.z, solid.center[0], solid.center[2], solid.yaw);
    const c = Math.cos(solid.yaw), s = Math.sin(solid.yaw);
    o = { x: ox, y: origin.y - solid.center[1], z: oz };
    d = { x: direction.x * c - direction.z * s, y: direction.y, z: direction.x * s + direction.z * c };
    bounds = [-solid.half[0], -solid.half[1], -solid.half[2], solid.half[0], solid.half[1], solid.half[2]];
  }
  let min = 0, max = maxDistance;
  const p = [o.x, o.y, o.z], v = [d.x, d.y, d.z];
  for (let axis = 0; axis < 3; axis++) {
    if (Math.abs(v[axis]) < 1e-9) {
      if (p[axis] < bounds[axis] || p[axis] > bounds[axis + 3]) return maxDistance;
      continue;
    }
    let a = (bounds[axis] - p[axis]) / v[axis];
    let b = (bounds[axis + 3] - p[axis]) / v[axis];
    if (a > b) [a, b] = [b, a];
    min = Math.max(min, a);
    max = Math.min(max, b);
    if (min > max) return maxDistance;
  }
  return min >= 0 && min <= maxDistance ? min : maxDistance;
}
