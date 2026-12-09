import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createSurfaceFeedback } from '../src/game/render/surface-feedback.ts';
import { initialState } from '../src/game/core/simulation.ts';

test('surface feedback follows actual travel and clears for pause, reduced motion and mode changes', () => {
  const scene = new THREE.Scene(), effect = createSurfaceFeedback(scene), state = { ...initialState(), grounded: true, speed: 2 };
  const mesh = scene.getObjectByName('wheel-surface-feedback') as THREE.InstancedMesh;
  const alive = () => { const matrix = new THREE.Matrix4(); let count = 0; for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, matrix); if (matrix.elements[0] > 0) count++; } return count; };
  effect.update(state, 1 / 60, true, 'yard');
  for (let i = 0; i < 40; i++) effect.update(state, 1 / 60, true, 'yard');
  assert.equal(alive(), 0, 'a stationary speed reading alone cannot make dust');
  effect.update({ ...state, distance: .3 }, 1 / 60, true, 'yard'); assert.equal(alive(), 1);
  effect.update({ ...state, distance: .32 }, 1 / 60, false, 'yard'); assert.equal(alive(), 0);
  effect.update({ ...state, distance: .6, surface: 'wet' }, 1 / 60, true, 'yard'); assert.equal(alive(), 1);
  effect.update({ ...state, distance: .9 }, 1 / 60, true, 'battle-new'); assert.equal(alive(), 0);
  effect.dispose(); assert.equal(scene.children.length, 0);
});
