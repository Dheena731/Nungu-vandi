import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, GameSettingsStore, SETTINGS_KEY, validSettings } from '../src/game/audio/settings.ts';

function memorySettings(raw: string | null = null) {
  const values = new Map<string, string>(); if (raw !== null) values.set(SETTINGS_KEY, raw);
  const touched: string[] = [];
  return { values, touched, getItem: (key: string) => { touched.push(key); return values.get(key) ?? null; }, setItem: (key: string, value: string) => { touched.push(key); values.set(key, value); } };
}
test('audio starts muted with volume .45 and an injected system motion preference', () => {
  assert.deepEqual(defaultSettings(), { schemaVersion: 1, muted: true, volume: 0.45, reducedMotion: false });
  assert.equal(new GameSettingsStore(null, true).settings.reducedMotion, true);
  assert.equal(new GameSettingsStore(null, false).settings.muted, true);
});
test('settings reject invalid versions, types and unsafe volume values', () => {
  for (const patch of [{ schemaVersion: 2 }, { muted: 1 }, { reducedMotion: 'true' }, { volume: -0.01 }, { volume: 1.01 }, { volume: NaN }, { volume: Infinity }]) assert.equal(validSettings({ ...defaultSettings(), ...patch }), false);
  assert.equal(validSettings({ ...defaultSettings(), volume: 0 }), true); assert.equal(validSettings({ ...defaultSettings(), volume: 1 }), true);
  assert.equal(validSettings(null), false); assert.equal(validSettings([]), false);
});
test('settings persist independently and an explicit motion preference overrides the system fallback', () => {
  const storage = memorySettings(); storage.values.set('nungu-vandi:profile', 'untouched profile');
  const store = new GameSettingsStore(storage, true);
  store.update({ muted: false, volume: 0.2, reducedMotion: false });
  const reloaded = new GameSettingsStore(storage, true);
  assert.deepEqual(reloaded.settings, { schemaVersion: 1, muted: false, volume: 0.2, reducedMotion: false });
  assert.equal(storage.values.get('nungu-vandi:profile'), 'untouched profile'); assert.ok(storage.touched.every(key => key === SETTINGS_KEY));
});
test('a stale preference control preserves newer changes to other settings', () => {
  const storage = memorySettings(), first = new GameSettingsStore(storage), second = new GameSettingsStore(storage);
  first.update({ volume: 0.8, reducedMotion: true }); second.update({ muted: false });
  assert.deepEqual(second.settings, { schemaVersion: 1, muted: false, volume: 0.8, reducedMotion: true });
});
test('failed writes and invalid updates do not mutate the active settings', () => {
  const store = new GameSettingsStore({ getItem: () => null, setItem: () => { throw new Error('quota'); } });
  const original = store.settings;
  assert.throws(() => store.update({ volume: 0.9 }), /Could not save/); assert.deepEqual(store.settings, original);
  assert.throws(() => store.update({ volume: NaN }), /Invalid/); assert.deepEqual(store.settings, original);
  assert.throws(() => store.update({ schemaVersion: 99 } as never), /Invalid/);
  const returned = store.settings; returned.muted = false; assert.equal(store.settings.muted, true);
});
test('corrupt/future preferences and a save changed after loading remain preserved', () => {
  for (const raw of ['{broken', JSON.stringify({ ...defaultSettings(), schemaVersion: 99 })]) {
    const storage = memorySettings(raw), store = new GameSettingsStore(storage, true);
    assert.notEqual(store.status, 'ready'); assert.equal(store.settings.reducedMotion, true);
    assert.throws(() => store.update({ muted: false })); assert.equal(storage.values.get(SETTINGS_KEY), raw);
  }
  const storage = memorySettings(), store = new GameSettingsStore(storage);
  storage.values.set(SETTINGS_KEY, '{broken'); assert.throws(() => store.update({ muted: false }), /preserved/);
  assert.equal(storage.values.get(SETTINGS_KEY), '{broken'); assert.equal(store.settings.muted, true);
});
test('unavailable storage permits explicit session preferences without touching the profile', () => {
  let writes = 0;
  const store = new GameSettingsStore({ getItem: () => { throw new Error('blocked'); }, setItem: () => { writes++; } }, true);
  assert.equal(store.status, 'unavailable'); store.update({ muted: false });
  assert.equal(store.settings.muted, false); assert.equal(store.settings.reducedMotion, true); assert.equal(writes, 0);
});
