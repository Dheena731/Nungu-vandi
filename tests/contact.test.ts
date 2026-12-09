import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FootContact, solveTwoBone, aimBone } from '../src/game/render/contact.ts';

test('two-bone contact preserves both link lengths and reaches an attainable grip', () => {
  const origin = new THREE.Vector3(.18, 1.4, 1.57), target = new THREE.Vector3(0, .98, 1.24);
  const result = solveTwoBone(origin, target, new THREE.Vector3(.5, 1.05, 1.8), .3, .29);
  assert.ok(result.end.distanceTo(target) < 1e-8); assert.equal(result.clamped, false);
  assert.ok(Math.abs(origin.distanceTo(result.joint) - .3) < 1e-8);
  assert.ok(Math.abs(result.joint.distanceTo(result.end) - .29) < 1e-8);
});
test('impossible and coincident targets remain finite without stretching the arm', () => {
  for (const target of [new THREE.Vector3(0, 20, 0), new THREE.Vector3(), new THREE.Vector3(0, -.01, 0)]) {
    const result = solveTwoBone(new THREE.Vector3(), target, new THREE.Vector3(0, 1, 0), .3, .29);
    assert.ok([...result.joint.toArray(), ...result.end.toArray()].every(Number.isFinite));
    assert.ok(Math.abs(result.joint.length() - .3) < 1e-7);
    assert.ok(Math.abs(result.end.distanceTo(result.joint) - .29) < 1e-7);
    assert.equal(result.clamped, true);
  }
  assert.throws(() => solveTwoBone(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), 0, .2));
});
test('stance locks to world ground across movement and releases on swing, reset and large recovery', () => {
  const contact = new FootContact();
  const start = contact.sample(new THREE.Vector3(1, .1, 2), true, 0);
  const moved = contact.sample(new THREE.Vector3(1.2, .2, 2.1), true, 0);
  assert.deepEqual(start, moved); assert.equal(moved.y, .085);
  const swing = contact.sample(new THREE.Vector3(1.3, .3, 2.2), false, 0); assert.equal(swing.y, .3);
  const replanted = contact.sample(new THREE.Vector3(1.4, .1, 2.3), true, 0); assert.equal(replanted.x, 1.4);
  assert.equal(contact.sample(new THREE.Vector3(8, .1, 2), true, 0).x, 8);
  assert.equal(contact.sample(new THREE.Vector3(8.1, .1, 2), true, 0, true).x, 8.1);
});
test('aimed bones reach a world-space target under a rotated actor without changing bind lengths', () => {
  const actor = new THREE.Group(); actor.position.set(3, 0, 4); actor.rotation.y = 1.2;
  const upper = new THREE.Bone(), lower = new THREE.Bone(), hand = new THREE.Bone();
  upper.position.set(.2, 1.4, 0); lower.position.set(0, -.3, 0); hand.position.set(0, -.29, 0);
  actor.add(upper); upper.add(lower); lower.add(hand); actor.updateMatrixWorld(true);
  const target = actor.localToWorld(new THREE.Vector3(.1, 1.05, -.35));
  const result = solveTwoBone(upper.getWorldPosition(new THREE.Vector3()), target, actor.localToWorld(new THREE.Vector3(.5, 1.2, .2)), .3, .29);
  aimBone(upper, lower, result.joint); aimBone(lower, hand, result.end);
  assert.ok(hand.getWorldPosition(new THREE.Vector3()).distanceTo(target) < 1e-8);
  assert.ok(Math.abs(lower.position.length() - .3) < 1e-8); assert.ok(Math.abs(hand.position.length() - .29) < 1e-8);
});
