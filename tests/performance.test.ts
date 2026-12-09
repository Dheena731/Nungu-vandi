import test from 'node:test';
import assert from 'node:assert/strict';
import { FrameMeter } from '../src/game/render/performance.ts';

test('frame measurements use real intervals and keep p95 separate from CPU work', () => {
  const meter = new FrameMeter(); meter.sample(0, 2);
  for (let i = 1; i <= 100; i++) meter.sample(i * 20, 3);
  assert.equal(meter.report.samples, 100); assert.equal(meter.report.fps, 50);
  assert.equal(meter.report.frameP95, 20); assert.equal(meter.report.cpuWork, 3);
});
test('long hidden gaps reset the window and retained samples stay bounded', () => {
  const meter = new FrameMeter();
  for (let i = 0; i < 1000; i++) meter.sample(i * 16, 1);
  assert.equal(meter.report.samples, 180); meter.sample(100000, 1); assert.equal(meter.report.samples, 0);
  meter.sample(100020, 2); assert.equal(meter.report.fps, 50);
});
