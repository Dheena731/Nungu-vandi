import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_BUILD } from '../src/game/vehicle/catalog.ts';
import { ARENA_RADIUS, battleReward, componentHealth, damagePart, drawObjective, durability, functional, resolveBattle, ringOutTime } from '../src/game/battle/rules.ts';
import { createBattle } from '../src/game/battle/session.ts';
import { NEUTRAL } from '../src/game/core/simulation.ts';
import { GarageProfile, SAVE_KEY, freshProfile } from '../src/game/core/profile.ts';

test('objective draw has equal intervals and rejects invalid randomness', () => {
  assert.equal(drawObjective(() => 0), 'break-it'); assert.equal(drawObjective(() => 0.49999), 'break-it');
  assert.equal(drawObjective(() => 0.5), 'push-out'); assert.equal(drawObjective(() => 0.99999), 'push-out');
  for (const value of [-1, 1, NaN]) assert.throws(() => drawObjective(() => value));
});
test('component failure follows load-bearing connections and cannot detach twice', () => {
  const parts = componentHealth(DEFAULT_BUILD);
  assert.equal(functional(parts), true);
  damagePart(parts, 'left-shell', 10); assert.ok(durability(parts) < 1); assert.equal(functional(parts), true);
  const detached = damagePart(parts, 'axle', 1000);
  assert.ok(detached.includes('left-shell') && detached.includes('right-shell') && detached.includes('guide-rod'));
  assert.equal(functional(parts), false); assert.deepEqual(damagePart(parts, 'axle', 1000), []);
  assert.deepEqual(damagePart(parts, 'joint', Infinity), []);
});
test('four-wheel builds can run on three wheels and lose rear frame without front axle failure', () => {
  const parts = componentHealth({ ...DEFAULT_BUILD, frame: 'frame-four', axle: 'axle-wide' });
  damagePart(parts, 'left-rear-shell', 1000); assert.equal(functional(parts), true);
  const detached = damagePart(parts, 'frame', 1000);
  assert.ok(!detached.includes('left-rear-shell')); assert.ok(detached.includes('right-rear-shell'));
  assert.equal(functional(parts), true); assert.equal(parts.axle!.current, parts.axle!.max);
});
test('reinforced shells withstand more damage; bamboo trades durability for mass', () => {
  const original = componentHealth(DEFAULT_BUILD), reinforced = componentHealth({ ...DEFAULT_BUILD, wheels: 'shell-wrapped', rod: 'rod-bamboo' });
  assert.ok(reinforced['left-shell']!.max > original['left-shell']!.max);
  assert.ok(reinforced['guide-rod']!.max < original['guide-rod']!.max);
});
test('ring-out uses the axle centre, a grace period and re-entry reset', () => {
  assert.equal(ringOutTime(0.4, ARENA_RADIUS + 0.34, 0, 1 / 60), 0);
  assert.ok(ringOutTime(0.4, ARENA_RADIUS + 0.36, 0, 1 / 60) > 0.4);
  assert.equal(ringOutTime(0.44, 0, 0, 1 / 60), 0);
  const a = { parts: componentHealth(DEFAULT_BUILD), outside: 0.46, x: 8, z: 0 }, b = { ...a, outside: 0, x: 0 };
  assert.equal(resolveBattle('push-out', a, b, false)?.winner, 1);
  assert.equal(resolveBattle('push-out', a, { ...b, outside: 0.46 }, false)?.winner, null);
});
test('destruction, simultaneous failure and timeout resolve with defined ties', () => {
  const a = { parts: componentHealth(DEFAULT_BUILD), outside: 0, x: 0, z: 0 }, b = { ...a, parts: componentHealth(DEFAULT_BUILD), x: 3 };
  assert.equal(resolveBattle('break-it', a, b, false), null);
  assert.equal(resolveBattle('break-it', a, b, true)?.winner, null);
  assert.equal(resolveBattle('push-out', a, b, true)?.winner, 0);
  damagePart(b.parts, 'guide-rod', 1000); assert.equal(resolveBattle('break-it', a, b, false)?.winner, 0);
  damagePart(a.parts, 'joint', 1000); assert.equal(resolveBattle('break-it', a, b, false)?.winner, null);
});
test('P3 inventory, race receipts and best times migrate without rewriting before a transaction', () => {
  const legacy = { ...freshProfile(), schemaVersion: 2, coins: 321, rewardedRaces: ['race-existing-123'], bestTimes: { village: 78.5 } } as Record<string, unknown>;
  delete legacy.rewardedBattles;
  let raw = JSON.stringify(legacy);
  const profile = new GarageProfile({ getItem: () => raw, setItem: (_, value) => { raw = value; } });
  assert.equal(profile.status, 'ready'); assert.equal(profile.profile.coins, 321); assert.equal(profile.profile.schemaVersion, 3);
  assert.equal(JSON.parse(raw).schemaVersion, 2); assert.deepEqual(profile.profile.rewardedBattles, []);
  profile.awardBattle('battle-first-123', 'win');
  assert.equal(profile.profile.bestTimes.village, 78.5); assert.deepEqual(profile.profile.rewardedRaces, ['race-existing-123']);
});
test('battle rewards write atomically and remain idempotent across retries and reloads', () => {
  let raw: string | null = null, blocked = true;
  const storage = { getItem: (key: string) => key === SAVE_KEY ? raw : null, setItem: (_: string, value: string) => { if (blocked) throw new Error('quota'); raw = value; } };
  const profile = new GarageProfile(storage);
  assert.throws(() => profile.awardBattle('battle-save-123', 'win')); assert.equal(profile.profile.coins, 1500);
  blocked = false; assert.equal(profile.awardBattle('battle-save-123', 'win'), true); assert.equal(profile.profile.coins, 1660);
  assert.equal(new GarageProfile(storage).awardBattle('battle-save-123', 'win'), false);
  assert.equal(new GarageProfile(storage).profile.coins, 1660);
  assert.equal(battleReward('loss'), 50); assert.equal(battleReward('draw'), 90);
  assert.throws(() => profile.awardBattle('battle-invalid-123', 'invalid' as never));
});
test('battle builds are immutable snapshots and countdown prevents player attacks', async () => {
  const build = { ...DEFAULT_BUILD }, battle = await createBattle(build, 'battle-lock-123', 'break-it');
  try {
    build.rod = 'rod-bamboo'; assert.equal(battle.fighters[0].build.rod, 'rod-wood');
    assert.equal(Object.isFrozen(battle.fighters[0].build), true);
    for (let i = 0; i < 240; i++) battle.tick({ push: true, brake: false, steer: 1, charge: true });
    assert.equal(battle.state, 'countdown'); assert.equal(battle.impactCount, 0);
    assert.equal(durability(battle.fighters[0].parts), 1); assert.ok(battle.fighters[0].physics.state.speed < 0.05);
  } finally { battle.dispose(); }
});
test('physical AI battle trials remain finite and resolve within the time limit', async () => {
  for (const objective of ['break-it', 'push-out'] as const) {
    const battle = await createBattle({ ...DEFAULT_BUILD }, `battle-ai-${objective}`, objective);
    try {
      for (let i = 0; i < 5000 && battle.state !== 'finished'; i++) {
        battle.tick(NEUTRAL, true);
        for (const f of battle.fighters) assert.ok(Number.isFinite(f.physics.state.x) && Number.isFinite(f.physics.state.speed));
      }
      assert.equal(battle.state, 'finished'); assert.ok(battle.elapsed <= 75.1);
      assert.ok(battle.impactCount > 0, 'AI must make real toy contact');
      if (objective === 'push-out') assert.equal(durability(battle.fighters[0].parts), 1);
      else assert.ok(battle.fighters.some(f => durability(f.parts) < 1), 'Break It must cause real component damage');
      const elapsed = battle.elapsed, impacts = battle.impactCount; battle.tick({ push: true, brake: false, steer: 1, charge: true });
      assert.equal(battle.elapsed, elapsed); assert.equal(battle.impactCount, impacts);
    } finally { battle.dispose(); }
  }
});
test('Push Out resolves from movement beyond the line, not only a timeout', async () => {
  const battle = await createBattle({ ...DEFAULT_BUILD }, 'battle-ring-123', 'push-out');
  try {
    for (let i = 0; i < 361; i++) battle.tick(NEUTRAL);
    battle.fighters[0].physics.reset({ x: ARENA_RADIUS + 0.25, z: 0, heading: -Math.PI / 2 });
    for (let i = 0; i < 180 && battle.state !== 'finished'; i++) battle.tick({ push: true, brake: false, steer: 0 });
    assert.equal(battle.state, 'finished'); assert.equal(battle.winner, 1);
    assert.match(battle.reason, /outside the ring/); assert.ok(battle.elapsed < 5);
  } finally { battle.dispose(); }
});
test('charge is edge-triggered, has a cooldown, and guard blocks charging', async () => {
  const battle = await createBattle({ ...DEFAULT_BUILD }, 'battle-actions-123', 'push-out');
  try {
    for (let i = 0; i < 361; i++) battle.tick(NEUTRAL);
    battle.tick({ ...NEUTRAL, charge: true, guard: true }); assert.equal(battle.fighters[0].cooldown, 0);
    battle.tick(NEUTRAL); battle.tick({ ...NEUTRAL, charge: true });
    assert.equal(battle.fighters[0].cooldown, 2.8); assert.ok(battle.fighters[0].burst > 0);
    for (let i = 0; i < 12; i++) battle.tick({ ...NEUTRAL, charge: true });
    const cooldown = battle.fighters[0].cooldown; assert.ok(cooldown < 2.8 && cooldown > 2.5);
    battle.tick(NEUTRAL); battle.tick({ ...NEUTRAL, charge: true }); assert.ok(battle.fighters[0].cooldown < cooldown);
  } finally { battle.dispose(); }
});
