import test from 'node:test';
import assert from 'node:assert/strict';
import { freshProfile, GarageProfile, SAVE_KEY, unlockAndEquip, validProfile } from '../src/game/core/profile.ts';
import { buildStats, DEFAULT_BUILD, validateBuild } from '../src/game/vehicle/catalog.ts';
import { mountsForBuild } from '../src/game/vehicle/parts.ts';

function memoryStorage(raw: string | null = null) {
  const values = new Map<string, string>(); if (raw !== null) values.set(SAVE_KEY, raw);
  return { values, getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
}
test('unlock and equip charges once and never mutates the input profile', () => {
  const original = freshProfile(), build = { ...DEFAULT_BUILD, rod: 'rod-bamboo' };
  const purchased = unlockAndEquip(original, build);
  assert.equal(purchased.coins, 1100); assert.equal(original.coins, 1500);
  assert.equal(unlockAndEquip(purchased, build).coins, 1100);
  assert.equal(purchased.unlocked.filter(id => id === 'rod-bamboo').length, 1);
});
test('insufficient funds, incompatible parts and unknown IDs are rejected', () => {
  assert.throws(() => unlockAndEquip({ ...freshProfile(), coins: 10 }, { ...DEFAULT_BUILD, wheels: 'shell-wrapped' }), /Not enough/);
  assert.throws(() => unlockAndEquip(freshProfile(), { ...DEFAULT_BUILD, frame: 'frame-four' }), /incompatible/);
  assert.equal(validateBuild({ ...DEFAULT_BUILD, rod: 'fake-part' }), false);
});
test('saved purchases and equipped loadouts survive reload', () => {
  const storage = memoryStorage(), garage = new GarageProfile(storage);
  garage.equip({ ...DEFAULT_BUILD, rod: 'rod-bamboo' });
  const loaded = new GarageProfile(storage);
  assert.equal(loaded.status, 'ready'); assert.deepEqual(loaded.profile, garage.profile);
});
test('failed persistence leaves balance and equipped parts unchanged', () => {
  const garage = new GarageProfile({ getItem: () => null, setItem: () => { throw new Error('quota'); } });
  const before = structuredClone(garage.profile);
  assert.throws(() => garage.equip({ ...DEFAULT_BUILD, rod: 'rod-bamboo' }), /No coins were spent/);
  assert.deepEqual(garage.profile, before);
});
test('future, corrupt, negative-balance and unowned saves are preserved without writes', () => {
  for (const raw of ['{bad json', JSON.stringify({ schemaVersion: 99 }), JSON.stringify({ ...freshProfile(), coins: -2 }), JSON.stringify({ ...freshProfile(), equipped: { ...DEFAULT_BUILD, rod: 'rod-bamboo' } })]) {
    const storage = memoryStorage(raw), garage = new GarageProfile(storage);
    assert.notEqual(garage.status, 'ready'); assert.throws(() => garage.equip({ ...DEFAULT_BUILD }));
    assert.equal(storage.getItem(SAVE_KEY), raw);
  }
  assert.equal(validProfile({ ...freshProfile(), coins: Infinity }), false);
});
test('four-wheel mounts and stats reflect additional contacts and mass', () => {
  const build = { ...DEFAULT_BUILD, axle: 'axle-wide', frame: 'frame-four' };
  const parts = mountsForBuild(build);
  assert.equal(parts.filter(part => part.id.endsWith('shell')).length, 4);
  assert.equal(new Set(parts.map(part => part.id)).size, parts.length);
  const base = buildStats({ ...DEFAULT_BUILD }), heavy = buildStats(build);
  assert.ok(heavy.mass > base.mass && heavy.acceleration < base.acceleration && heavy.steering < base.steering && heavy.grip > base.grip);
});

test('legacy P2 inventory migrates without losing purchases or balance', () => {
  const legacy = { schemaVersion: 1, coins: 150, unlocked: ['shell-natural', 'rod-wood', 'axle-narrow', 'frame-two', 'rod-bamboo'], equipped: { ...DEFAULT_BUILD, rod: 'rod-bamboo' } };
  const storage = memoryStorage(JSON.stringify(legacy)), loaded = new GarageProfile(storage);
  assert.equal(loaded.profile.schemaVersion, 3); assert.equal(loaded.profile.coins, 150);
  assert.equal(loaded.profile.equipped.rod, 'rod-bamboo'); assert.equal(loaded.status, 'ready');
  assert.deepEqual(JSON.parse(storage.getItem(SAVE_KEY)!), legacy);
});
test('race reward is paid once across retries and reloads, with best times', () => {
  const storage = memoryStorage(), garage = new GarageProfile(storage);
  assert.equal(garage.awardRace('race-result-123', 1, 'village', 70), true);
  assert.equal(garage.profile.coins, 1680);
  assert.equal(garage.awardRace('race-result-123', 1, 'village', 70), false);
  const reload = new GarageProfile(storage);
  assert.equal(reload.awardRace('race-result-123', 1, 'village', 70), false);
  assert.equal(reload.profile.coins, 1680);
  reload.awardRace('race-result-456', 2, 'village', 80);
  assert.equal(reload.profile.bestTimes.village, 70);
  assert.throws(() => reload.awardRace('race-result-789', 0, 'tarmac', 65));
});
test('failed race reward write can be retried without double credit', () => {
  const storage = memoryStorage(); let blocked = true;
  const garage = new GarageProfile({ getItem: storage.getItem, setItem: (key, value) => { if (blocked) throw new Error('quota'); storage.setItem(key, value); } });
  assert.throws(() => garage.awardRace('race-retry-123', 3, 'tarmac', 90));
  assert.equal(garage.profile.coins, 1500);
  blocked = false; assert.equal(garage.awardRace('race-retry-123', 3, 'tarmac', 90), true);
  assert.equal(garage.profile.coins, 1600);
  assert.equal(garage.awardRace('race-retry-123', 3, 'tarmac', 90), false);
});

test('a stale garage tab equips without overwriting later race and battle rewards', () => {
  const storage = memoryStorage(), active = new GarageProfile(storage), stale = new GarageProfile(storage);
  active.awardBattle('battle-other-tab-123', 'win');
  active.awardRace('race-other-tab-123', 1, 'village', 70);
  stale.equip({ ...DEFAULT_BUILD, rod: 'rod-bamboo' });
  const loaded = new GarageProfile(storage);
  assert.equal(loaded.profile.coins, 1440);
  assert.deepEqual(loaded.profile.rewardedBattles, ['battle-other-tab-123']);
  assert.deepEqual(loaded.profile.rewardedRaces, ['race-other-tab-123']);
  assert.equal(loaded.profile.bestTimes.village, 70);
  assert.deepEqual(stale.profile, loaded.profile);
});

test('a stale garage tab keeps later purchases and does not charge again for owned parts', () => {
  const storage = memoryStorage(), active = new GarageProfile(storage), stale = new GarageProfile(storage);
  active.equip({ ...DEFAULT_BUILD, rod: 'rod-bamboo', wheels: 'shell-wrapped' });
  stale.equip({ ...DEFAULT_BUILD, rod: 'rod-bamboo' });
  assert.equal(stale.profile.coins, 850);
  assert.ok(stale.profile.unlocked.includes('shell-wrapped'));
  assert.equal(stale.profile.unlocked.filter(id => id === 'rod-bamboo').length, 1);
  assert.equal(stale.profile.equipped.wheels, 'shell-natural');
  assert.deepEqual(new GarageProfile(storage).profile, stale.profile);
});

test('a failed stale-tab purchase preserves both the active snapshot and newer persisted rewards', () => {
  const storage = memoryStorage(); let blocked = true;
  const active = new GarageProfile(storage);
  const stale = new GarageProfile({ getItem: storage.getItem, setItem: (key, value) => { if (blocked) throw new Error('quota'); storage.setItem(key, value); } });
  const before = structuredClone(stale.profile);
  active.awardBattle('battle-before-equip-123', 'win');
  const saved = storage.getItem(SAVE_KEY);
  assert.throws(() => stale.equip({ ...DEFAULT_BUILD, rod: 'rod-bamboo' }), /No coins were spent/);
  assert.deepEqual(stale.profile, before); assert.equal(storage.getItem(SAVE_KEY), saved);
  blocked = false; stale.equip({ ...DEFAULT_BUILD, rod: 'rod-bamboo' });
  assert.equal(stale.profile.coins, 1260);
  assert.deepEqual(stale.profile.rewardedBattles, ['battle-before-equip-123']);
});

test('a profile changed to corrupt or future data after load is preserved by equip', () => {
  for (const raw of ['{bad json', JSON.stringify({ ...freshProfile(), schemaVersion: 99 })]) {
    const storage = memoryStorage(), garage = new GarageProfile(storage), before = structuredClone(garage.profile);
    storage.values.set(SAVE_KEY, raw);
    assert.throws(() => garage.equip({ ...DEFAULT_BUILD, rod: 'rod-bamboo' }), /could not be read safely/);
    assert.equal(storage.getItem(SAVE_KEY), raw); assert.deepEqual(garage.profile, before);
  }
});
