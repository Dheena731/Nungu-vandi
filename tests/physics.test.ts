import test from 'node:test';
import assert from 'node:assert/strict';
import { createPhysics } from '../src/game/core/physics.ts';
import { DEFAULT_BUILD } from '../src/game/vehicle/catalog.ts';
import { FIXED_DT, FixedClock, NEUTRAL } from '../src/game/core/simulation.ts';

test('physical ground contact stays stable at rest for ten seconds', async () => {
  const p = await createPhysics();
  try {
    for (let i = 0; i < 600; i++) p.step(NEUTRAL);
    assert.ok(p.state.grounded);
    assert.ok(Math.abs(p.state.y) < 0.015);
    assert.ok(p.state.speed < 0.01);
    assert.ok(p.state.distance < 0.01);
  } finally { p.dispose(); }
});

test('collisions stop a charge against a solid timber obstacle', async () => {
  const p = await createPhysics();
  try {
    let maxImpact = 0;
    for (let i = 0; i < 780; i++) { p.step({ push: true, brake: false, steer: 0 }); maxImpact = Math.max(maxImpact, p.state.impact); }
    assert.ok(p.state.z > -21.65 && p.state.z < -20, `blocked z=${p.state.z}`);
    assert.ok(maxImpact > 1, `impact=${maxImpact}`);
    assert.ok(p.state.speed < 0.1);
  } finally { p.dispose(); }
});

test('solid yard boundaries prevent tunnelling at running speed', async () => {
  const p = await createPhysics();
  try {
    p.reset({ heading: -Math.PI / 2 });
    for (let i = 0; i < 360; i++) p.step({ push: true, brake: false, steer: 0 });
    assert.ok(p.state.x > 11 && p.state.x < 12);
    assert.ok(p.state.boundaryContact);
  } finally { p.dispose(); }
});

test('wet ground produces more lateral slip during the same turn', async () => {
  const sample = async (z: number) => {
    const p = await createPhysics();
    try {
      p.reset({ z });
      for (let i = 0; i < 60; i++) p.step({ push: true, brake: false, steer: 0 });
      for (let i = 0; i < 30; i++) p.step({ push: true, brake: false, steer: 0.8 });
      return { ...p.state };
    } finally { p.dispose(); }
  };
  const dry = await sample(5), wet = await sample(-4.8);
  assert.equal(dry.surface, 'dry'); assert.equal(wet.surface, 'wet');
  assert.ok(wet.lateralSlip > dry.lateralSlip + 0.15, `dry=${dry.lateralSlip} wet=${wet.lateralSlip}`);
});

test('heavier four-wheel build has measurably slower acceleration', async () => {
  const a = await createPhysics(), b = await createPhysics({ ...DEFAULT_BUILD, frame: 'frame-four', axle: 'axle-wide', wheels: 'shell-wrapped' });
  try {
    for (let i = 0; i < 100; i++) { a.step({ push: true, brake: false, steer: 0 }); b.step({ push: true, brake: false, steer: 0 }); }
    assert.ok(a.state.speed > b.state.speed + 0.5);
    assert.ok(a.state.distance > b.state.distance);
    assert.ok(b.state.grounded);
  } finally { a.dispose(); b.dispose(); }
});

test('physical motion remains consistent at different render frame rates', async () => {
  const results = [];
  for (const fps of [30, 60, 144]) {
    const p = await createPhysics(), clock = new FixedClock();
    try {
      for (let frame = 0; frame < fps * 2; frame++) clock.advance(1 / fps, () => p.step({ push: true, brake: false, steer: 0.2 }));
      results.push({ ...p.state });
    } finally { p.dispose(); }
  }
  assert.deepEqual(results[0], results[1]); assert.deepEqual(results[1], results[2]);
  assert.equal(FIXED_DT, 1 / 60);
});

test('wheel roll agrees with actual straight-line travel and braking stops motion', async () => {
  const p = await createPhysics();
  try {
    for (let i = 0; i < 120; i++) p.step({ push: true, brake: false, steer: 0 });
    assert.ok(Math.abs(p.state.wheelAngle + p.state.distance / p.stats.wheelRadius) < 1e-3);
    for (let i = 0; i < 90; i++) p.step({ push: false, brake: true, steer: 0 });
    assert.ok(p.state.speed < 0.02);
    assert.ok(Object.values(p.state).every(value => typeof value !== 'number' || Number.isFinite(value)));
  } finally { p.dispose(); }
});
