import test from 'node:test';
import assert from 'node:assert/strict';
import { getVehicleSteerInput, getVehicleYawDelta } from '../../src/vehicleControls.js';

test('keyboard D/right produces negative steering input and A/left positive', () => {
  assert.ok(getVehicleSteerInput({ KeyD: 1 }) < 0);
  assert.ok(getVehicleSteerInput({ KeyA: 1 }) > 0);
  assert.equal(getVehicleSteerInput({ KeyA: 1, KeyD: 1 }), 0);
});
test('touch stick follows keyboard screen-direction convention', () => {
  assert.ok(getVehicleSteerInput({}, [1, 0]) < 0, 'stick right turns right');
  assert.ok(getVehicleSteerInput({}, [-1, 0]) > 0, 'stick left turns left');
});
test('steering yaw is zero at rest and changes sign for left/right', () => {
  assert.equal(getVehicleYawDelta(-1, 0.1, 1), 0);
  assert.ok(getVehicleYawDelta(-1, 10, 0.1) < 0, 'right input yields negative yaw forward');
  assert.ok(getVehicleYawDelta(1, 10, 0.1) > 0, 'left input yields positive yaw forward');
  assert.ok(getVehicleYawDelta(-1, -10, 0.1) > 0, 'right input reverses yaw while reversing');
});
