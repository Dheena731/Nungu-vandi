import test from 'node:test';
import assert from 'node:assert/strict';
import { renderProfile } from '../src/game/render/quality.ts';
import { GameSettingsStore, SETTINGS_KEY, defaultSettings, validSettings } from '../src/game/audio/settings.ts';

test('graphics modes lower raster/shadow cost without increasing a low-DPR device resolution', () => {
  assert.deepEqual(renderProfile('low', 2), { pixelRatio: .85, shadows: false });
  assert.deepEqual(renderProfile('balanced', 2), { pixelRatio: 1.25, shadows: true });
  assert.deepEqual(renderProfile(undefined, 2), { pixelRatio: 1.75, shadows: true });
  assert.equal(renderProfile('high', 1).pixelRatio, 1); assert.equal(renderProfile('high', NaN).pixelRatio, 1);
});
test('legacy preferences load without writes, and graphics survives stale sound/motion updates', () => {
  let raw = JSON.stringify(defaultSettings()), writes = 0;
  const storage = { getItem(key: string) { assert.equal(key, SETTINGS_KEY); return raw; }, setItem(_key: string, value: string) { writes++; raw = value; } };
  const first = new GameSettingsStore(storage), stale = new GameSettingsStore(storage);
  assert.equal(first.settings.renderQuality, undefined); assert.equal(writes, 0);
  first.update({ renderQuality: 'low' }); stale.update({ volume: .2 });
  assert.equal(stale.settings.renderQuality, 'low'); assert.equal(stale.settings.volume, .2);
  assert.equal(new GameSettingsStore(storage).settings.renderQuality, 'low');
  const before = raw; assert.throws(() => first.update({ renderQuality: 'broken' as never })); assert.equal(raw, before);
  assert.equal(validSettings({ ...defaultSettings(), renderQuality: 'broken' }), false);
});
