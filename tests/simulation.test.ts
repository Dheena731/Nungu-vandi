import test from 'node:test';
import assert from 'node:assert/strict';
import { FixedClock, initialState, interpolateState } from '../src/game/core/simulation.ts';
import { GRIP, JOINT, PARTS } from '../src/game/vehicle/parts.ts';

test('long frame stalls run at most six simulation ticks', () => {
  let ticks = 0;
  const clock = new FixedClock();
  const alpha = clock.advance(20, () => ticks++);
  assert.equal(ticks, 6);
  assert.ok(alpha >= 0 && alpha < 1);
  clock.clear(); assert.equal(clock.accumulator, 0);
});
test('camera interpolation crosses the yaw seam along the short path', () => {
  const a = { ...initialState(), heading: Math.PI - 0.01 };
  const b = { ...initialState(), heading: -Math.PI + 0.01 };
  assert.ok(Math.abs(interpolateState(a, b, 0.5).heading - Math.PI) < 1e-9);
});
test('component contract has unique mounts, a common axle and a plausible guide reach', () => {
  assert.equal(new Set(PARTS.map(p => p.id)).size, PARTS.length);
  const left = PARTS.find(p => p.id === 'left-shell')!, right = PARTS.find(p => p.id === 'right-shell')!;
  assert.equal(left.position[1], right.position[1]); assert.equal(left.position[2], right.position[2]);
  assert.equal(left.position[0], -right.position[0]);
  const rodLength = Math.hypot(...GRIP.map((v, i) => v - JOINT[i]));
  assert.ok(rodLength > 1.3 && rodLength < 1.8);
});
