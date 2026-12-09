import * as THREE from 'three';

/** Analytic, length-preserving two-link solve. Targets outside the anatomical
 * reach are clamped; a degenerate pole chooses a deterministic perpendicular. */
export function solveTwoBone(origin: THREE.Vector3, target: THREE.Vector3, pole: THREE.Vector3, upper: number, lower: number) {
  if (![...origin.toArray(), ...target.toArray(), ...pole.toArray(), upper, lower].every(Number.isFinite) || upper <= 0 || lower <= 0) throw new Error('Invalid limb solve.');
  const direction = target.clone().sub(origin), requested = direction.length();
  if (requested < 1e-8) direction.set(0, -1, 0); else direction.divideScalar(requested);
  const distance = THREE.MathUtils.clamp(requested, Math.abs(upper - lower) + 1e-5, upper + lower - 1e-5);
  const along = (upper * upper + distance * distance - lower * lower) / (2 * distance);
  const height = Math.sqrt(Math.max(0, upper * upper - along * along));
  const bend = pole.clone().sub(origin).addScaledVector(direction, -pole.clone().sub(origin).dot(direction));
  if (bend.lengthSq() < 1e-10) bend.copy(Math.abs(direction.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1)).addScaledVector(direction, -bend.dot(direction));
  bend.normalize();
  return { joint: origin.clone().addScaledVector(direction, along).addScaledVector(bend, height), end: origin.clone().addScaledVector(direction, distance), clamped: Math.abs(requested - distance) > 1e-7 };
}

/** Flat gameplay-ground contact only. It intentionally does not raycast the toy
 * or debris. Reset after teleports; limit planted reach to avoid dragging feet. */
export class FootContact {
  private planted: THREE.Vector3 | null = null;
  sample(ankleWorld: THREE.Vector3, stance: boolean, groundY: number, reset = false) {
    if (reset || !stance) this.planted = null;
    if (stance) {
      if (!this.planted || this.planted.distanceTo(ankleWorld) > .65) this.planted = ankleWorld.clone().setY(groundY + .085);
      return this.planted.clone();
    }
    return ankleWorld.clone().setY(Math.max(groundY + .085, ankleWorld.y));
  }
  clear() { this.planted = null; }
}

/** Rotate a joint toward a world-space child target without changing bind lengths. */
export function aimBone(bone: THREE.Bone, child: THREE.Bone, targetWorld: THREE.Vector3) {
  bone.parent?.updateWorldMatrix(true, false);
  const localTarget = targetWorld.clone(); bone.parent?.worldToLocal(localTarget);
  const direction = localTarget.sub(bone.position);
  if (direction.lengthSq() > 1e-12 && child.position.lengthSq() > 1e-12) bone.quaternion.setFromUnitVectors(child.position.clone().normalize(), direction.normalize());
  bone.updateWorldMatrix(false, true);
}
