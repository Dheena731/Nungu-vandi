import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ADULT_BONE_NAMES, createAdultRig } from '../src/game/render/adult-rig.ts';

test('adult candidate has metre-scale height and adult head-to-body proportions', () => {
  const rig = createAdultRig();
  try {
    const bounds = rig.skin.geometry.boundingBox!;
    assert.ok(Math.abs(bounds.min.y) < 1e-6);
    assert.ok(bounds.max.y > 1.68 && bounds.max.y < 1.78);
    const position = rig.skin.geometry.getAttribute('position'), indices = rig.skin.geometry.getAttribute('skinIndex');
    const headIndex = ADULT_BONE_NAMES.indexOf('head'); let headMin = Infinity, headMax = -Infinity;
    for (let i = 0; i < position.count; i++) if (indices.getX(i) === headIndex) { headMin = Math.min(headMin, position.getY(i)); headMax = Math.max(headMax, position.getY(i)); }
    assert.ok((headMax - headMin) / bounds.max.y < 0.16, 'head must not have inflated child-like scale');
    assert.ok(Math.abs(rig.bones.rightForearm.position.length() - 0.30) < 0.01);
    assert.ok(Math.abs(rig.bones.rightHand.position.length() - 0.29) < 0.01);
    assert.ok(Math.abs(rig.bones.rightLowerLeg.position.length() - 0.43) < 0.01);
    assert.ok(Math.abs(rig.bones.rightFoot.position.length() - 0.43) < 0.01);
  } finally { rig.dispose(); }
});

test('skin contains valid finite weights and a connected semantic bone hierarchy', () => {
  const rig = createAdultRig();
  try {
    assert.ok(rig.skin.isSkinnedMesh); assert.equal(rig.skin.skeleton, rig.skeleton);
    assert.equal(rig.skeleton.bones.length, ADULT_BONE_NAMES.length);
    assert.equal(rig.bones.rightHand.parent, rig.bones.rightForearm);
    assert.equal(rig.bones.leftFoot.parent, rig.bones.leftLowerLeg);
    assert.equal(rig.bones.head.parent, rig.bones.neck);
    assert.equal(rig.bones.hips.parent, rig.skin);
    for (const attribute of Object.values(rig.skin.geometry.attributes)) for (const value of attribute.array) assert.ok(Number.isFinite(value));
    const position = rig.skin.geometry.getAttribute('position'), index = rig.skin.geometry.getAttribute('skinIndex'), weight = rig.skin.geometry.getAttribute('skinWeight');
    assert.ok(position.count > 1000); assert.equal(index.count, position.count); assert.equal(weight.count, position.count);
    let blendedVertices = 0;
    for (let i = 0; i < position.count; i++) {
      const weights = [weight.getX(i), weight.getY(i), weight.getZ(i), weight.getW(i)];
      assert.ok(Math.abs(weights.reduce((a, b) => a + b, 0) - 1) < 1e-6);
      for (const w of weights) assert.ok(w >= 0 && w <= 1);
      for (const value of [index.getX(i), index.getY(i), index.getZ(i), index.getW(i)]) assert.ok(Number.isInteger(value) && value >= 0 && value < rig.skeleton.bones.length);
      if (weight.getY(i) > 0 && weight.getY(i) < 1) blendedVertices++;
    }
    assert.ok(blendedVertices > 100, 'joint regions must have real blended skin weights');
    rig.root.updateMatrixWorld(true);
    for (const bone of rig.skeleton.bones) for (const value of bone.matrixWorld.elements) assert.ok(Number.isFinite(value));
  } finally { rig.dispose(); }
});

test('binding preserves rest vertices and an articulated arm actually deforms its skin', () => {
  const rig = createAdultRig();
  try {
    const position = rig.skin.geometry.getAttribute('position'), indices = rig.skin.geometry.getAttribute('skinIndex');
    const p = new THREE.Vector3(), transformed = new THREE.Vector3();
    let handVertex = -1, footVertex = -1;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i); rig.skin.applyBoneTransform(i, transformed.copy(p)); assert.ok(transformed.distanceTo(p) < 2e-6);
      if (indices.getX(i) === ADULT_BONE_NAMES.indexOf('rightHand')) handVertex = i;
      if (indices.getX(i) === ADULT_BONE_NAMES.indexOf('leftFoot')) footVertex = i;
    }
    assert.ok(handVertex >= 0 && footVertex >= 0);
    const handBefore = new THREE.Vector3().fromBufferAttribute(position, handVertex), footBefore = new THREE.Vector3().fromBufferAttribute(position, footVertex);
    rig.bones.rightUpperArm.rotation.z = -0.6; rig.root.updateMatrixWorld(true); rig.skeleton.update();
    assert.ok(rig.skin.applyBoneTransform(handVertex, handBefore.clone()).distanceTo(handBefore) > 0.1);
    assert.ok(rig.skin.applyBoneTransform(footVertex, footBefore.clone()).distanceTo(footBefore) < 2e-6);
  } finally { rig.dispose(); }
});

test('resetPose restores local bind transforms without moving the actor root', () => {
  const rig = createAdultRig();
  try {
    rig.root.position.set(9, 0, -3); rig.root.rotation.y = 0.8;
    rig.bones.hips.position.y += 0.1; rig.bones.chest.rotation.x = -0.2; rig.bones.rightForearm.rotation.x = -1; rig.bones.leftHand.scale.setScalar(2);
    rig.resetPose();
    assert.deepEqual(rig.root.position.toArray(), [9, 0, -3]); assert.equal(rig.root.rotation.y, 0.8);
    for (const name of ADULT_BONE_NAMES) {
      assert.deepEqual(rig.bones[name].position.toArray(), [...rig.restLocal[name]]);
      assert.ok(rig.bones[name].quaternion.angleTo(new THREE.Quaternion()) < 1e-9);
      assert.deepEqual(rig.bones[name].scale.toArray(), [1, 1, 1]);
    }
    assert.ok(Math.abs(new THREE.Vector3(...rig.restDirections.rightUpperArm!).length() - 1) < 1e-9);
  } finally { rig.dispose(); }
});

test('rig instances have independent bones, geometry, materials and disposal', () => {
  const a = createAdultRig('#b39262'), b = createAdultRig('#6c8580');
  let geometryDisposals = 0, materialDisposals = 0, textureDisposals = 0;
  try {
    assert.notEqual(a.skin.geometry, b.skin.geometry); assert.notEqual(a.skeleton, b.skeleton);
    for (const name of ADULT_BONE_NAMES) assert.notEqual(a.bones[name], b.bones[name]);
    a.bones.head.rotation.y = 0.5; assert.equal(b.bones.head.rotation.y, 0);
    a.skin.material.forEach((material, i) => { assert.notEqual(material, b.skin.material[i]); material.addEventListener('dispose', () => materialDisposals++); });
    a.skin.geometry.addEventListener('dispose', () => geometryDisposals++);
    a.skeleton.computeBoneTexture(); a.skeleton.boneTexture!.addEventListener('dispose', () => textureDisposals++);
    const scene = new THREE.Scene(); scene.add(a.root);
    a.dispose(); a.dispose();
    assert.equal(geometryDisposals, 1); assert.equal(materialDisposals, 6); assert.equal(textureDisposals, 1);
    assert.equal(a.root.parent, null); assert.equal(a.root.children.length, 0); assert.equal(a.skeleton.boneTexture, null);
    assert.equal(b.root.children.length, 1); b.root.updateMatrixWorld(true); b.skeleton.update();
    assert.ok(b.skin.geometry.getAttribute('position').count > 1000);
  } finally { a.dispose(); b.dispose(); }
});
