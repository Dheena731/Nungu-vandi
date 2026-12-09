import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createRunner } from '../src/game/render/runner.ts';

test('adult hand follows the real socket while moving and turning without scaling limb bones', () => {
  const actor = new THREE.Group(), runner = createRunner(); actor.add(runner.root);
  for (let frame = 0; frame < 90; frame++) {
    actor.position.set(frame * .005, 0, -frame * .025); actor.rotation.y = frame * .003;
    actor.updateMatrixWorld(true); const grip = actor.localToWorld(new THREE.Vector3(0, .98, 1.24));
    runner.update(frame * .026, 1.56, frame / 60, { signedSpeed: 1.56, gripWorld: grip, grounded: true });
    assert.ok(runner.root.userData.contact.handError < .01, `hand error ${runner.root.userData.contact.handError}`);
    assert.ok(runner.rig.bones.rightHand.getWorldPosition(new THREE.Vector3()).distanceTo(grip) < .01);
    for (const bone of runner.rig.skeleton.bones) assert.deepEqual(bone.scale.toArray(), [1, 1, 1]);
  }
  runner.dispose();
});
test('reverse, pause, stopping, guide release and teleport preserve finite in-place poses', () => {
  const actor = new THREE.Group(), runner = createRunner(); actor.add(runner.root);
  for (let frame = 0; frame < 30; frame++) {
    actor.position.z = frame * .02; runner.update(frame * .02, 1.2, frame / 60, { signedSpeed: -1.2 });
  }
  const before = runner.rig.bones.leftFoot.getWorldPosition(new THREE.Vector3());
  runner.update(.58, 1.2, 29 / 60, { signedSpeed: -1.2 });
  assert.ok(before.distanceTo(runner.rig.bones.leftFoot.getWorldPosition(new THREE.Vector3())) < 1e-8);
  runner.update(.58, 0, 1, { signedSpeed: 0, guideAttached: false });
  assert.equal(runner.root.userData.contact.guideAttached, false);
  assert.ok(runner.rig.bones.rightHand.getWorldPosition(new THREE.Vector3()).distanceTo(actor.localToWorld(new THREE.Vector3(0, .98, 1.24))) > .15);
  actor.position.set(20, 0, -30); runner.update(0, 0, 2);
  for (const bone of runner.rig.skeleton.bones) assert.ok(bone.matrixWorld.elements.every(Number.isFinite));
  assert.deepEqual(runner.root.position.toArray(), [0, 0, 0]); runner.dispose();
});
test('guard and charge are distinct session-driven poses and stationary finish settles to idle', () => {
  const runner = createRunner();
  runner.update(0, 0, 0, { action: 'guard' }); const guard = runner.rig.bones.leftHand.getWorldPosition(new THREE.Vector3());
  runner.update(0, 0, 0, { action: 'charge' }); const charge = runner.rig.bones.leftHand.getWorldPosition(new THREE.Vector3());
  assert.ok(guard.distanceTo(charge) > .2);
  runner.update(0, 0, 0, { action: 'idle' }); assert.equal(runner.root.userData.contact.action, 'idle'); runner.dispose();
});

test('a paused turn freezes every local bone pose with frozen session time or advancing wall time', () => {
  const actor = new THREE.Group(), runner = createRunner(); actor.add(runner.root);
  try {
    for (let frame = 0; frame < 45; frame++) {
      actor.position.set(3 + frame * .01, .2, -2 - frame * .03); actor.rotation.y = .7 + frame * .01;
      runner.update(frame * .032, 1.92, frame / 60, { signedSpeed: 1.92, groundHeight: .2 });
    }
    const pose = runner.rig.skeleton.bones.map(bone => [...bone.position.toArray(), ...bone.quaternion.toArray(), ...bone.scale.toArray()]);
    for (const time of [44 / 60, 1.5, 8]) {
      runner.update(44 * .032, 1.92, time, { signedSpeed: 1.92, groundHeight: .2 });
      runner.rig.skeleton.bones.forEach((bone, index) => {
        const values = [...bone.position.toArray(), ...bone.quaternion.toArray(), ...bone.scale.toArray()];
        values.forEach((value, i) => assert.ok(Math.abs(value - pose[index][i]) < 1e-8, `${bone.name} changed while paused`));
      });
    }
    // Frozen travel must not prevent a real state change from taking effect.
    runner.update(44 * .032, 0, 8, { signedSpeed: 0, guideAttached: false, groundHeight: .2, action: 'guard' });
    assert.equal(runner.root.userData.contact.action, 'guard'); assert.equal(runner.root.userData.contact.guideAttached, false);
    assert.ok(Math.abs(runner.rig.bones.chest.rotation.y) < 1e-8);
    assert.ok(runner.rig.skeleton.bones.some((bone, index) => bone.quaternion.toArray().some((value, i) => Math.abs(value - pose[index][i + 3]) > .01)));
  } finally { runner.dispose(); }
});

test('planted feet stay fixed in world space during forward and reverse travel under a transformed actor', () => {
  for (const speed of [.4, 1.92, 4.9]) for (const direction of [1, -1]) {
    const actor = new THREE.Group(), runner = createRunner(), heading = .8, floor = .35;
    actor.add(runner.root); actor.rotation.y = heading;
    const origin = new THREE.Vector3(4, floor, -3), forward = new THREE.Vector3(-Math.sin(heading), 0, -Math.cos(heading));
    const previous: ({ phase: number; position: THREE.Vector3 } | null)[] = [null, null]; let lockedSamples = 0;
    try {
      for (let frame = 0; frame < 120; frame++) {
        const distance = frame * speed / 60; actor.position.copy(origin).addScaledVector(forward, distance * direction);
        const grip = actor.localToWorld(new THREE.Vector3(0, .98, 1.24));
        runner.update(distance, speed, frame / 60, { signedSpeed: speed * direction, grounded: true, groundHeight: floor, gripWorld: grip });
        for (const [index, bone] of [runner.rig.bones.leftFoot, runner.rig.bones.rightFoot].entries()) {
          const phase = (runner.root.userData.contact.phase + (index ? .5 : 0)) % 1, position = bone.getWorldPosition(new THREE.Vector3()), before = previous[index];
          if (before && phase < .6 && before.phase < .6 && phase > before.phase) {
            assert.ok(position.distanceTo(before.position) < 1e-6, `stance foot slipped at ${speed} m/s, direction ${direction}`);
            assert.ok(Math.abs(position.y - (floor + .085)) < 1e-6); lockedSamples++;
          }
          previous[index] = { phase, position };
        }
        assert.ok(runner.root.userData.contact.handError < .01);
        for (const bone of runner.rig.skeleton.bones) assert.deepEqual(bone.scale.toArray(), [1, 1, 1]);
      }
      assert.ok(lockedSamples > 60);
    } finally { runner.dispose(); }
  }
});

test('normal curved travel keeps reachable stance feet planted in both directions without leg stretching', () => {
  for (const direction of [1, -1]) {
    const actor = new THREE.Group(), runner = createRunner(); actor.add(runner.root); actor.position.set(4, 0, -3);
    const previous: ({ phase: number; position: THREE.Vector3 } | null)[] = [null, null]; let lockedSamples = 0;
    try {
      for (let frame = 0; frame < 120; frame++) {
        const heading = .8 + frame * .01; actor.rotation.y = heading;
        actor.position.add(new THREE.Vector3(-Math.sin(heading), 0, -Math.cos(heading)).multiplyScalar(.04 * direction));
        runner.update(frame * .04, 2.4, frame / 60, { signedSpeed: 2.4 * direction, grounded: true });
        for (const [index, prefix] of (['left', 'right'] as const).entries()) {
          const phase = (runner.root.userData.contact.phase + (index ? .5 : 0)) % 1, position = runner.rig.bones[`${prefix}Foot`].getWorldPosition(new THREE.Vector3()), before = previous[index];
          if (before && phase < .6 && before.phase < .6 && phase > before.phase) { assert.ok(position.distanceTo(before.position) < 1e-6); lockedSamples++; }
          const upper = runner.rig.bones[`${prefix}UpperLeg`].getWorldPosition(new THREE.Vector3()), lower = runner.rig.bones[`${prefix}LowerLeg`].getWorldPosition(new THREE.Vector3());
          assert.ok(Math.abs(upper.distanceTo(lower) - runner.rig.bones[`${prefix}LowerLeg`].position.length()) < 1e-8);
          assert.ok(Math.abs(lower.distanceTo(position) - runner.rig.bones[`${prefix}Foot`].position.length()) < 1e-8);
          previous[index] = { phase, position };
        }
      }
      assert.ok(lockedSamples > 60);
    } finally { runner.dispose(); }
  }
});
