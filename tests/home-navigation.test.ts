import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldConfirmHome } from '../src/app/home-navigation.ts';

test('home navigation protects every unfinished locked session and permits completed sessions', () => {
  assert.equal(shouldConfirmHome(null, null), false);
  for (const state of ['countdown', 'racing'] as const) assert.equal(shouldConfirmHome({ state }, null), true);
  for (const state of ['reveal', 'countdown', 'fighting'] as const) assert.equal(shouldConfirmHome(null, { state }), true);
  assert.equal(shouldConfirmHome({ state: 'finished' }, null), false);
  assert.equal(shouldConfirmHome(null, { state: 'finished' }), false);
  assert.equal(shouldConfirmHome({ state: 'finished' }, { state: 'fighting' }), true);
});
