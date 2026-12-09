import * as THREE from 'three';
import { GRIP } from '../vehicle/parts.ts';
import { createAdultRig } from './adult-rig.ts';
import { aimBone, FootContact, solveTwoBone } from './contact.ts';
import { sampleRunnerMotion } from './runner-motion.ts';
import type { RunnerMotionContext } from './runner-motion.ts';

/** Original skeletal adult candidate. Physics owns placement; poses are in-place.
 * The authored source remains a visual-review candidate, not final human art. */
export function createRunner(shirtColor = '#ddd0b6') {
  const root = new THREE.Group(); root.name = 'adult-runner-candidate';
  const rig = createAdultRig(shirtColor); root.add(rig.root); rig.root.position.z = 1.7;
  const contacts = [new FootContact(), new FootContact()];
  let phase = 0, lastDistance = NaN, lastHeading = NaN, lastTime = NaN;
  let turnRate = 0;
  const lastPosition = new THREE.Vector3(Infinity, 0, 0);
  const world = (point: THREE.Vector3) => root.localToWorld(point);
  const solve = (upper: THREE.Bone, lower: THREE.Bone, end: THREE.Bone, target: THREE.Vector3, pole: THREE.Vector3) => {
    const result = solveTwoBone(upper.getWorldPosition(new THREE.Vector3()), target, pole, lower.position.length(), end.position.length());
    aimBone(upper, lower, result.joint); aimBone(lower, end, result.end); return result;
  };
  return {
    root, rig,
    update(distance: number, speed: number, time: number, context: RunnerMotionContext = {}) {
      const motion = sampleRunnerMotion(distance, speed, context), moving = motion.stride > .025;
      root.updateWorldMatrix(true, true);
      const position = root.getWorldPosition(new THREE.Vector3()), rotation = root.getWorldQuaternion(new THREE.Quaternion());
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(rotation), heading = Math.atan2(-forward.x, -forward.z);
      const delta = distance - lastDistance, reset = !Number.isFinite(delta) || delta < 0 || delta > .8 || position.distanceTo(lastPosition) > .8;
      const dt = Number.isFinite(time - lastTime) ? THREE.MathUtils.clamp(time - lastTime, 1 / 240, .1) : 1 / 60;
      const headingDelta = Number.isFinite(lastHeading) ? Math.atan2(Math.sin(heading - lastHeading), Math.cos(heading - lastHeading)) : 0;
      const spatialChange = Math.abs(delta) > 1e-10 || position.distanceToSquared(lastPosition) > 1e-12 || Math.abs(headingDelta) > 1e-10;
      // Pause can freeze session time or leave wall time running. Identical spatial
      // samples retain the current turn pose rather than snapping the chest neutral.
      if (reset || !moving) turnRate = 0;
      else if (spatialChange) turnRate = headingDelta / dt;
      const yaw = turnRate;
      const cycle = .62 + .22 * motion.stride;
      if (reset || !moving) { contacts.forEach(contact => contact.clear()); if (reset) phase = 0; }
      else phase = (phase + Math.max(0, delta) / cycle) % 1;
      rig.resetPose();
      const guard = context.action === 'guard', charge = context.action === 'charge';
      rig.bones.hips.position.y -= .035 + motion.stride * .025 + (guard ? .055 : 0);
      rig.bones.hips.position.z -= .055;
      rig.bones.hips.position.y += moving ? Math.abs(Math.sin(phase * Math.PI * 2)) * .012 : 0;
      rig.bones.spine.rotation.x = -.11 - motion.stride * .08 - (charge ? .13 : 0) + (guard ? .06 : 0);
      rig.bones.chest.rotation.y = THREE.MathUtils.clamp(yaw * .045, -.16, .16);
      root.updateWorldMatrix(true, true);
      const footPositions: THREE.Vector3[] = [];
      const legTargets: { prefix: 'left' | 'right'; side: -1 | 1; target: THREE.Vector3 }[] = [];
      let stanceDrop = 0;
      for (const [index, side] of ([-1, 1] as const).entries()) {
        const prefix = side === -1 ? 'left' : 'right';
        const p = (phase + (index ? .5 : 0)) % 1, stance = p < .6;
        const span = cycle * .6, travel = stance ? -span / 2 + span * p / .6 : span / 2 - span * (p - .6) / .4;
        const lift = stance || !moving ? 0 : Math.sin((p - .6) / .4 * Math.PI) * (.045 + .085 * motion.stride);
        // Centre the moving ankle arc beneath the forward-shifted hips. The small
        // stance crouch above keeps the planted arc inside the fixed leg lengths.
        const ankle = world(new THREE.Vector3(side * (guard ? .16 : .105), .085 + lift, (moving ? 1.645 : 1.685) + (moving ? travel * motion.direction : 0)));
        const groundY = Number.isFinite(context.groundHeight) ? context.groundHeight! : 0;
        const planting = moving && stance && context.grounded !== false;
        const target = contacts[index].sample(ankle, planting, groundY, reset);
        legTargets.push({ prefix, side, target });
        if (planting) {
          const hip = rig.bones[`${prefix}UpperLeg`].getWorldPosition(new THREE.Vector3());
          const reach = rig.bones[`${prefix}LowerLeg`].position.length() + rig.bones[`${prefix}Foot`].position.length() - 1e-5;
          const horizontal = Math.hypot(hip.x - target.x, hip.z - target.z);
          const vertical = Math.sqrt(Math.max(0, reach * reach - horizontal * horizontal));
          stanceDrop = Math.max(stanceDrop, hip.y - target.y - vertical);
        }
      }
      // A small pelvis correction lets a planted foot stay fixed through normal
      // turns instead of dragging at the solver's reach clamp. Extreme reaches
      // still clamp safely; this flat-ground candidate does not stretch limbs.
      if (stanceDrop > 0) {
        const hips = rig.bones.hips, adjusted = hips.getWorldPosition(new THREE.Vector3());
        adjusted.y -= Math.min(stanceDrop, .045);
        hips.position.copy(hips.parent!.worldToLocal(adjusted)); root.updateWorldMatrix(true, true);
      }
      for (const { prefix, side, target } of legTargets) {
        const result = solve(rig.bones[`${prefix}UpperLeg`], rig.bones[`${prefix}LowerLeg`], rig.bones[`${prefix}Foot`], target,
          world(new THREE.Vector3(side * .11, .5, 1.1)));
        const foot = rig.bones[`${prefix}Foot`];
        foot.quaternion.copy(foot.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rotation));
        footPositions.push(result.end); root.updateWorldMatrix(true, true);
      }
      const swing = moving ? Math.sin(phase * Math.PI * 2) * .19 * motion.stride * motion.direction : 0;
      const grip = context.gripWorld ? new THREE.Vector3(context.gripWorld.x, context.gripWorld.y, context.gripWorld.z) : world(new THREE.Vector3(...GRIP));
      const rightTarget = motion.guideAttached ? grip : world(new THREE.Vector3(.22, .91, 1.7 - swing));
      const right = solve(rig.bones.rightUpperArm, rig.bones.rightForearm, rig.bones.rightHand, rightTarget, world(new THREE.Vector3(.5, 1.03, 1.8)));
      const leftTarget = world(new THREE.Vector3(guard ? -.27 : -.22, guard ? 1.18 : charge ? 1.03 : .91, guard ? 1.3 : charge ? 1.95 : 1.7 + swing));
      solve(rig.bones.leftUpperArm, rig.bones.leftForearm, rig.bones.leftHand, leftTarget, world(new THREE.Vector3(-.5, 1.1, 1.7)));
      root.updateWorldMatrix(true, true); rig.skeleton.update();
      root.userData.contact = { guideAttached: motion.guideAttached, handError: motion.guideAttached ? right.end.distanceTo(grip) : 0, phase,
        feet: footPositions.map(point => point.toArray()), action: context.action ?? 'idle' };
      lastDistance = Number.isFinite(distance) ? distance : 0; lastHeading = heading; lastTime = time; lastPosition.copy(position);
    },
    dispose() { contacts.forEach(contact => contact.clear()); rig.dispose(); root.removeFromParent(); },
  };
}
