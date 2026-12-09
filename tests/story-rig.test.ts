import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ADULT_BONE_NAMES } from '../src/game/render/adult-rig.ts';
import { createStoryRig } from '../src/game/render/story-rig.ts';
import type { StoryRig } from '../src/game/render/story-rig.ts';

function headFraction(rig: StoryRig): number {
  const position = rig.skin.geometry.getAttribute('position'), indices = rig.skin.geometry.getAttribute('skinIndex');
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < position.count; i++) if (indices.getX(i) === ADULT_BONE_NAMES.indexOf('head')) {
    min = Math.min(min, position.getY(i)); max = Math.max(max, position.getY(i));
  }
  return (max - min) / rig.skin.geometry.boundingBox!.max.y;
}

test('story characters retain sole origin, semantic API and distinct child anatomy', () => {
  const worker = createStoryRig('worker'), child = createStoryRig('child');
  try {
    for (const rig of [worker, child]) {
      assert.equal(rig.skeleton.bones.length, 21);
      assert.deepEqual(rig.root.scale.toArray(), [1, 1, 1]);
      assert.ok(Math.abs(rig.skin.geometry.boundingBox!.min.y) < 1e-6);
      assert.ok(Math.abs(rig.skin.geometry.boundingBox!.max.y - rig.nominalHeight) < .003);
      assert.equal(rig.root.userData.productionApproved, false);
      assert.equal(rig.root.userData.authoredAnimationClips, 0);
      assert.equal(rig.root.userData.storyKind, rig.storyKind);
      for (const name of ADULT_BONE_NAMES) assert.equal(rig.bones[name].name, name);
    }
    assert.equal(worker.nominalHeight, 1.72); assert.equal(child.nominalHeight, 1.05);
    assert.ok(headFraction(child) > headFraction(worker) * 1.2, 'child head/body ratio must differ from adult');
    const statureRatio = child.nominalHeight / worker.nominalHeight;
    const legRatio = child.bones.leftFoot.position.length() / worker.bones.leftFoot.position.length();
    assert.ok(Math.abs(legRatio - statureRatio) > .05, 'child limb lengths must not be uniform adult scaling');
    worker.root.updateMatrixWorld(true); child.root.updateMatrixWorld(true);
    const childAnkle = new THREE.Vector3().setFromMatrixPosition(child.bones.leftFoot.matrixWorld);
    assert.ok(Math.abs(childAnkle.y - .055) < 1e-6);
  } finally { worker.dispose(); child.dispose(); }
});

test('child skin has finite unit normals, valid weights and an undisturbed rest bind', () => {
  const rig = createStoryRig('child');
  try {
    const geometry = rig.skin.geometry, position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal');
    const indices = geometry.getAttribute('skinIndex'), weights = geometry.getAttribute('skinWeight');
    const p = new THREE.Vector3(), skinned = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i); n.fromBufferAttribute(normal, i);
      assert.ok(p.toArray().every(Number.isFinite)); assert.ok(Math.abs(n.length() - 1) < 1e-5);
      assert.ok(rig.skin.applyBoneTransform(i, skinned.copy(p)).distanceTo(p) < 2e-6);
      assert.ok(Math.abs(weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i) - 1) < 1e-6);
      for (const joint of [indices.getX(i), indices.getY(i), indices.getZ(i), indices.getW(i)]) assert.ok(joint >= 0 && joint < 21 && Number.isInteger(joint));
    }
    const handIndex = ADULT_BONE_NAMES.indexOf('leftHand');
    let vertex = -1;
    for (let i = 0; i < position.count; i++) if (indices.getX(i) === handIndex) { vertex = i; break; }
    assert.ok(vertex >= 0); p.fromBufferAttribute(position, vertex);
    rig.bones.leftUpperArm.rotation.z = .7; rig.root.updateMatrixWorld(true); rig.skeleton.update();
    assert.ok(rig.skin.applyBoneTransform(vertex, skinned.copy(p)).distanceTo(p) > .1, 'child limb must deform its real weighted skin');
    rig.resetPose();
    assert.ok(rig.skin.applyBoneTransform(vertex, skinned.copy(p)).distanceTo(p) < 2e-6);
  } finally { rig.dispose(); }
});

test('story instances own independent resources and can reset and dispose separately', () => {
  const worker = createStoryRig('worker'), child = createStoryRig('child');
  let geometryDisposals = 0, materialDisposals = 0;
  try {
    assert.notEqual(worker.skin.geometry, child.skin.geometry); assert.notEqual(worker.skeleton, child.skeleton);
    worker.skin.material.forEach((material, i) => assert.notEqual(material, child.skin.material[i]));
    child.root.position.set(3, 0, -2); child.root.rotation.y = .8;
    child.bones.chest.rotation.x = -.2; child.bones.leftFoot.scale.setScalar(2); child.resetPose();
    assert.deepEqual(child.root.position.toArray(), [3, 0, -2]); assert.equal(child.root.rotation.y, .8);
    assert.deepEqual(child.bones.leftFoot.scale.toArray(), [1, 1, 1]);
    child.skin.geometry.addEventListener('dispose', () => geometryDisposals++);
    child.skin.material.forEach(material => material.addEventListener('dispose', () => materialDisposals++));
    child.dispose(); child.dispose(); assert.equal(geometryDisposals, 1); assert.equal(materialDisposals, 6);
    assert.equal(child.root.children.length, 0); assert.equal(worker.root.children.length, 1);
    assert.ok(worker.skin.geometry.getAttribute('position').count > 1000);
  } finally { worker.dispose(); child.dispose(); }
});
