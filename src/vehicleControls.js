/** Screen-control convention: A/stick-left turns left; D/stick-right turns right. */
export function getVehicleSteerInput(keys = {}, stick = [0, 0]) {
  return (keys.KeyA | 0) - (keys.KeyD | 0) - (stick[0] || 0);
}
export function getVehicleYawDelta(steer, speed, dt) {
  if (Math.abs(speed) <= 0.2) return 0;
  return steer * Math.sign(speed) * (0.35 + Math.abs(speed) * 0.045) * dt;
}
