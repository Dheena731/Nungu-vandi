import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleRunnerMotion, sampleRunnerStep } from '../src/game/render/runner-motion.ts';

test('stopping at the same distance returns both feet, torso and free arm to idle', () => {
  const distance = 0.14, running = sampleRunnerMotion(distance, 3.2), stopped = sampleRunnerMotion(distance, 0);
  assert.equal(running.phase, stopped.phase, 'stopping must not advance a time-driven gait');
  assert.ok(running.bob > 0 && Math.abs(running.armSwing) > 0);
  assert.equal(stopped.stride, 0); assert.equal(stopped.bob, 0); assert.equal(stopped.armSwing, 0);
  for (const side of [-1, 1] as const) assert.deepEqual(sampleRunnerStep(stopped, side), { forward: 0, lift: 0 });
});

test('reverse context reverses step travel and sideways motion does not fake a forward run', () => {
  const forward = sampleRunnerMotion(0.14, 2), backward = sampleRunnerMotion(0.14, 2, { signedSpeed: -2 });
  assert.equal(backward.phase, forward.phase);
  for (const side of [-1, 1] as const) {
    const a = sampleRunnerStep(forward, side), b = sampleRunnerStep(backward, side);
    assert.equal(b.forward, -a.forward); assert.equal(b.lift, a.lift);
  }
  assert.equal(sampleRunnerMotion(0.14, 4, { signedSpeed: 0 }).stride, 0);
});

test('guide detachment is sampled even at an unchanged stationary phase', () => {
  assert.equal(sampleRunnerMotion(2, 0).guideAttached, true);
  assert.equal(sampleRunnerMotion(2, 0, { guideAttached: false }).guideAttached, false);
});

test('pose samples stay finite across reset and invalid transient inputs', () => {
  for (const sample of [sampleRunnerMotion(-5, -2), sampleRunnerMotion(NaN, Infinity, { signedSpeed: NaN }), sampleRunnerMotion(0, 100)]) {
    assert.ok(Number.isFinite(sample.phase) && Number.isFinite(sample.bob) && Number.isFinite(sample.armSwing));
    assert.ok(sample.stride >= 0 && sample.stride <= 1);
  }
});
