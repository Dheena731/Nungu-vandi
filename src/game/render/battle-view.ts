import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { createPalm, groundTexture } from './environment';
import { createVandi } from '../vehicle/model';
import { createRunner } from './runner';
import { disposeGroup } from './race-view';
import { interpolateState } from '../core/simulation';
import type { BattleSession } from '../battle/session';
import type { PartId } from '../vehicle/parts';
import { ARENA_RADIUS } from '../battle/rules';
import { batchStaticMeshes } from './static-batch.ts';
import { createDamagePresentation } from './damage.ts';

/** Provisional arena and proxies. Production art follows mechanical validation. */
export function createBattleView(scene: THREE.Scene, battle: BattleSession) {
  const group = new THREE.Group(); group.name = 'playground-battle'; scene.add(group);
  const decorations = new THREE.Group(); decorations.name = 'battle-static-decorations'; group.add(decorations);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: groundTexture(), color: '#d2b78c', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);
  const court = new THREE.Mesh(new THREE.CircleGeometry(ARENA_RADIUS, 96), new THREE.MeshStandardMaterial({ color: '#b28a5a', roughness: 1 }));
  court.rotation.x = -Math.PI / 2; court.position.y = 0.008; court.receiveShadow = true; group.add(court);
  for (const radius of [ARENA_RADIUS, 0.55]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.035, radius + 0.035, 128), new THREE.MeshStandardMaterial({ color: '#ece0bd', roughness: 1, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; group.add(ring);
  }
  const markGeometry = new THREE.BoxGeometry(0.06, 0.015, 0.35), markMaterial = new THREE.MeshStandardMaterial({ color: '#e7d8af' });
  for (let i = 0; i < 12; i++) {
    const angle = i / 12 * Math.PI * 2, mark = new THREE.Mesh(markGeometry, markMaterial);
    mark.position.set(Math.sin(angle) * (ARENA_RADIUS - 0.3), 0.02, Math.cos(angle) * (ARENA_RADIUS - 0.3)); mark.rotation.y = angle; decorations.add(mark);
  }
  for (let i = 0; i < 6; i++) { const palm = createPalm(5.5 + i % 2, 0.35); const angle = i * Math.PI / 3; palm.position.set(Math.sin(angle) * 17, 0, Math.cos(angle) * 17); decorations.add(palm); }
  // Playground cues stay outside the legal ring; no invisible ring wall.
  const timber = new THREE.MeshStandardMaterial({ color: '#75664d', roughness: 1 });
  for (const x of [-2, 2]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.5, 8), timber); post.position.set(x, 1.25, 13); decorations.add(post); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.3, 8), timber); bar.rotation.z = Math.PI / 2; bar.position.set(0, 2.5, 13); decorations.add(bar);
  for (const x of [-0.35, 0.35]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.85, 5), timber); rope.position.set(x, 1.55, 13); decorations.add(rope); }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.3), timber); seat.position.set(0, 0.6, 13); decorations.add(seat);
  batchStaticMeshes(decorations);
  const actors = battle.fighters.map((f, i) => {
    const actor = new THREE.Group(), model = createVandi(f.build), runner = createRunner(i ? '#708e91' : '#bf9259'), damage = createDamagePresentation(model);
    actor.add(model.root, runner.root); group.add(actor);
    const marker = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.51, 48), new THREE.MeshBasicMaterial({ color: i ? '#8bc4d5' : '#f6d28a', transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
    marker.rotation.x = -Math.PI / 2; marker.position.y = 0.018; actor.add(marker);
    return { actor, model, runner, marker, damage };
  });
  let detachmentIndex = 0;
  const debris: { body: RAPIER.RigidBody; mesh: THREE.Object3D }[] = [];
  function detach(fighter: number, id: PartId) {
    const part = actors[fighter].model.parts.get(id);
    if (!part || part.userData.detached) return;
    part.visible = true; part.userData.detached = true;
    const position = part.getWorldPosition(new THREE.Vector3()), rotation = part.getWorldQuaternion(new THREE.Quaternion());
    const v = battle.fighters[fighter].physics.velocity();
    const body = battle.spawnDebris({ part: id, position, rotation,
      velocity: { x: v.x + (fighter ? -0.6 : 0.6), y: 1.2, z: v.z + 0.4 }, angularVelocity: { x: 3, y: 2, z: 1 } });
    const mesh = new THREE.Group(); group.add(mesh); mesh.position.copy(position); mesh.quaternion.copy(rotation); mesh.attach(part); debris.push({ body, mesh });
    if (id === 'guide-rod') detach(fighter, 'grip');
  }
  return {
    update(alpha: number, pov: boolean, camera: THREE.Camera) {
      actors.forEach(({ actor, model, runner, marker, damage }, i) => {
        const f = battle.fighters[i], state = interpolateState(f.previous, f.physics.state, alpha);
        actor.position.set(state.x, state.y, state.z); actor.rotation.y = state.heading;
        model.update(state.wheelAngle, 0, null); damage.update(f.parts); actor.updateMatrixWorld(true);
        const head = actor.localToWorld(new THREE.Vector3(0, 1.6, 1.5));
        runner.root.visible = !(i === 0 && pov) && head.distanceTo(camera.position) > 1.25;
        const velocity = f.physics.velocity();
        runner.update(state.distance, state.speed, battle.elapsed, {
          signedSpeed: velocity.x * -Math.sin(state.heading) + velocity.z * -Math.cos(state.heading),
          guideAttached: (f.parts['guide-rod']?.current ?? 0) > 0 && (f.parts.joint?.current ?? 0) > 0,
          gripWorld: model.gripSocket.getWorldPosition(new THREE.Vector3()), grounded: state.grounded,
          action: battle.state === 'finished' ? 'idle' : f.guarding ? 'guard' : f.burst > 0 ? 'charge' : 'idle',
        });
        marker.material.opacity = f.guarding ? 1 : 0.5; marker.scale.setScalar(f.burst > 0 ? 1.3 : 1);
        for (const [id, part] of model.parts) {
          if (!part.userData.detached) part.visible = !(pov && i === 0 && (id === 'guide-rod' || id === 'grip'));
        }
      });
      while (detachmentIndex < battle.detached.length) { const d = battle.detached[detachmentIndex++]; detach(d.fighter, d.part); }
      for (const piece of debris) { piece.mesh.position.copy(piece.body.translation()); piece.mesh.quaternion.copy(piece.body.rotation()); }
    },
    dispose() { for (const piece of debris) battle.removeDebris(piece.body); actors.forEach(({ damage }) => damage.dispose()); disposeGroup(group); },
  };
}
