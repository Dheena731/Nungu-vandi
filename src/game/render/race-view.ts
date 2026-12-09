import * as THREE from 'three';
import { createPalm, groundTexture, house } from './environment';
import { createRunner } from './runner';
import { beam, createVandi } from '../vehicle/model';
import { interpolateState } from '../core/simulation';
import { sampleTrack, sprinklerPhase, wetZone } from '../race/tracks';
import type { Track } from '../race/tracks';
import type { RaceSession } from '../race/session';
import { batchStaticMeshes } from './static-batch.ts';

function ribbon(track: Track, left: number, right: number, height: number, colors?: [string, string]) {
  const positions: number[] = [], indices: number[] = [], vertexColors: number[] = [], uvs: number[] = [];
  const count = track.points.length;
  for (let i = 0; i <= count; i++) {
    const index = i % count, p = track.points[index], before = track.points[(index + count - 1) % count], after = track.points[(index + 1) % count];
    const dx = after.x - before.x, dz = after.z - before.z, length = Math.hypot(dx, dz);
    const color = new THREE.Color(colors?.[Math.floor(i / 3) % 2] ?? '#ffffff');
    for (const offset of [left, right]) {
      positions.push(p.x - dz / length * offset, height, p.z + dx / length * offset);
      vertexColors.push(color.r, color.g, color.b); uvs.push(i / count * 18, offset === left ? 0 : 1);
    }
    if (i < count) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(vertexColors, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}
function label(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas'); canvas.width = 384; canvas.height = 80;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#273022'; context.fillRect(0, 0, 384, 80); context.fillStyle = '#edd5a6';
  context.font = '500 32px Segoe UI, sans-serif'; context.textAlign = 'center'; context.fillText(text, 192, 51);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: true })); sprite.scale.set(1.8, 0.375, 1); return sprite;
}
export function disposeGroup(group: THREE.Group) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>(), skeletons = new Set<THREE.Skeleton>();
  group.traverse(object => {
    const drawable = object as THREE.Mesh;
    if (drawable.geometry) geometries.add(drawable.geometry);
    if (drawable.material) for (const material of Array.isArray(drawable.material) ? drawable.material : [drawable.material]) {
      materials.add(material);
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
    }
    if (object instanceof THREE.InstancedMesh) object.dispose();
    if (object instanceof THREE.SkinnedMesh) skeletons.add(object.skeleton);
  });
  geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose()); skeletons.forEach(skeleton => skeleton.dispose()); group.removeFromParent();
}

export function createRaceView(scene: THREE.Scene, race: RaceSession) {
  const track = race.track, group = new THREE.Group(); group.name = `race-${track.id}`; scene.add(group);
  const decorations = new THREE.Group(); decorations.name = 'race-static-decorations'; group.add(decorations);
  const earthMap = groundTexture();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: earthMap, color: track.id === 'village' ? '#d2bd92' : '#9ca080', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);
  const roadMaterial = new THREE.MeshStandardMaterial({ color: track.id === 'village' ? '#aa8254' : '#42494a', roughness: track.id === 'village' ? 0.98 : 0.87, side: THREE.DoubleSide });
  const road = new THREE.Mesh(ribbon(track, -track.width / 2, track.width / 2, 0.008), roadMaterial); road.receiveShadow = true; group.add(road);
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(ribbon(track, side * track.width / 2, side * (track.width / 2 + (track.id === 'tarmac' ? 0.45 : 0.07)), 0.012, track.id === 'tarmac' ? ['#e8e1d0', '#974d3c'] : ['#d0bd91', '#d0bd91']), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
    edge.receiveShadow = true; group.add(edge);
  }
  const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: track.id === 'village' ? '#978251' : '#a9aaa0', roughness: 0.9 }), track.points.length * 4);
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.6, 0.07), rails.material, track.points.length / 2);
  const transform = new THREE.Object3D(); let railIndex = 0, postIndex = 0;
  for (let i = 0; i < track.points.length; i++) {
    const a = track.points[i], b = track.points[(i + 1) % track.points.length], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    for (const side of [-1, 1]) {
      const offset = side * (track.width / 2 + 1.2), x = (a.x + b.x) / 2 - dz / length * offset, z = (a.z + b.z) / 2 + dx / length * offset;
      for (const y of [0.16, 0.43]) { transform.position.set(x, y, z); transform.rotation.set(0, Math.atan2(dx, dz), 0); transform.scale.set(0.055, 0.055, length + 0.05); transform.updateMatrix(); rails.setMatrixAt(railIndex++, transform.matrix); }
      if (i % 4 === 0) { transform.position.set(x, 0.3, z); transform.rotation.set(0, 0, 0); transform.scale.set(1, 1, 1); transform.updateMatrix(); posts.setMatrixAt(postIndex++, transform.matrix); }
    }
  }
  rails.receiveShadow = true; posts.castShadow = true; group.add(rails, posts);
  const gateMaterials: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < track.gates.length; i++) {
    const gate = track.gates[i], marker = new THREE.Group(); marker.position.set(gate.x, 0, gate.z); marker.rotation.y = Math.atan2(-gate.tx, -gate.tz);
    const wood = new THREE.MeshStandardMaterial({ color: '#8b7652', roughness: 1 });
    const flag = new THREE.MeshStandardMaterial({ color: '#d1b17a', roughness: 1, side: THREE.DoubleSide }); gateMaterials.push(flag);
    for (const side of [-1, 1]) {
      const x = side * (track.width / 2 + 0.5); marker.add(beam(new THREE.Vector3(x, 0, 0), new THREE.Vector3(x, 2.35, 0), 0.035, wood));
      const fabric = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.6), flag); fabric.position.set(x - side * 0.23, 1.98, 0); marker.add(fabric);
    }
    const text = label(i === 0 ? 'START / FINISH' : `CHECKPOINT ${i}`); text.position.y = 2.55; marker.add(text); group.add(marker);
  }
  // Ground arrows communicate the forward direction around the prototype circuit.
  for (let i = 0; i < 16; i++) {
    const p = sampleTrack(track, track.length * i / 16 + 3);
    const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.26, 0.022, 0.34), new THREE.Vector3(0.26, 0.022, 0.34), new THREE.Vector3(0, 0.022, -0.35)]); geometry.computeVertexNormals();
    const arrow = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: track.id === 'village' ? '#ddc392' : '#dddccc', side: THREE.DoubleSide, transparent: true, opacity: 0.65 })); arrow.position.set(p.x, 0, p.z); arrow.rotation.y = p.heading; group.add(arrow);
  }
  const start = sampleTrack(track, 0), stripeCanvas = document.createElement('canvas'); stripeCanvas.width = 128; stripeCanvas.height = 16;
  const stripeContext = stripeCanvas.getContext('2d')!;
  for (let i = 0; i < 16; i++) { stripeContext.fillStyle = i % 2 ? '#e4d4af' : '#343b30'; stripeContext.fillRect(i * 8, 0, 8, 16); }
  const stripeTexture = new THREE.CanvasTexture(stripeCanvas); stripeTexture.colorSpace = THREE.SRGBColorSpace;
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(track.width, 0.4), new THREE.MeshBasicMaterial({ map: stripeTexture, side: THREE.DoubleSide })); stripe.rotation.set(-Math.PI / 2, 0, -start.heading); stripe.position.set(start.x, 0.025, start.z); group.add(stripe);

  const homes = track.id === 'village' ? [[-3, -8, 0], [4, -18, 0.3], [27, -9, -1.5], [-26, -12, 1.5], [0, -42, 0]] : [[0, -5, 0]];
  for (const [x, z, yaw] of homes) { const home = house(track.id === 'village' ? 5.3 : 7, '#c2b48e'); home.position.set(x, 0, z); home.rotation.y = yaw; decorations.add(home); }
  for (const [x, z, height] of [[-4, -20, 8], [4, -7, 8.4], [-28, 5, 9], [29, -25, 8.5], [6, -43, 9], [-25, -38, 8]]) {
    const palm = createPalm(height, 0.2); palm.position.set(x, 0, z); decorations.add(palm);
  }
  batchStaticMeshes(decorations);
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(2.7, 48), new THREE.MeshStandardMaterial({ color: '#5f6753', roughness: 0.15, metalness: 0.12, transparent: true, opacity: 0, depthWrite: false }));
  const wet = wetZone(track); puddle.rotation.x = -Math.PI / 2; puddle.position.set(wet.x, 0.018, wet.z); puddle.visible = track.id === 'village'; group.add(puddle);
  const npc = new THREE.Group(); npc.visible = track.id === 'village';
  const outside = sampleTrack(track, track.length * 0.21, -track.width / 2 - 2);
  npc.position.set(outside.x, 0, outside.z); npc.rotation.y = Math.atan2(-(wet.x - outside.x), -(wet.z - outside.z));
  const skin = new THREE.MeshStandardMaterial({ color: '#916343', roughness: 1 }), cloth = new THREE.MeshStandardMaterial({ color: '#7e5350', roughness: 1 });
  const dress = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 10), cloth); dress.position.y = 0.65; npc.add(dress);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), skin); head.position.y = 1.4; npc.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 8), new THREE.MeshStandardMaterial({ color: '#77796b', roughness: 1 })); hair.scale.y = 0.6; hair.position.set(0, 1.46, 0.025); npc.add(hair);
  const arm = new THREE.Group(); arm.position.set(0.13, 1.13, 0); arm.add(beam(new THREE.Vector3(), new THREE.Vector3(0, -0.17, -0.42), 0.035, skin));
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.065, 0.12, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#aaa58e', metalness: 0.55, roughness: 0.4, side: THREE.DoubleSide })); bowl.position.set(0, -0.17, -0.44); arm.add(bowl); npc.add(arm);
  const stream = beam(new THREE.Vector3(0.1, 0.98, -0.5), new THREE.Vector3(0.1, 0.04, -1.25), 0.007, new THREE.MeshBasicMaterial({ color: '#d2e3d4', transparent: true, opacity: 0.5 })); npc.add(stream); group.add(npc);

  const colors = ['#ddd0b6', '#a3684b', '#6e817d', '#8d805e'];
  const actors = race.racers.map((r, i) => {
    const actor = new THREE.Group(), vandi = createVandi(r.build), runner = createRunner(colors[i]); actor.add(vandi.root, runner.root); group.add(actor);
    const name = label(r.name); name.scale.set(0.65, 0.135, 1); name.position.set(0, 1.95, 1.65); actor.add(name);
    return { actor, vandi, runner, name };
  });
  return {
    group,
    update(alpha: number, pov: boolean, camera: THREE.Camera) {
      race.racers.forEach((r, i) => {
        const state = interpolateState(r.previous, r.physics.state, alpha), visual = actors[i];
        visual.actor.position.set(state.x, state.y, state.z); visual.actor.rotation.y = state.heading;
        visual.vandi.update(state.wheelAngle, 0, null);
        const velocity = r.physics.velocity();
        visual.runner.update(state.distance, state.speed, race.elapsed, {
          signedSpeed: velocity.x * -Math.sin(state.heading) + velocity.z * -Math.cos(state.heading),
          gripWorld: visual.vandi.gripSocket.getWorldPosition(new THREE.Vector3()), grounded: state.grounded,
        });
        const head = new THREE.Vector3(0, 1.45, 1.7); visual.actor.updateMatrixWorld(true); visual.actor.localToWorld(head);
        // Rivals behind the player can stand inside the chase camera on a compact grid.
        const obscuresCamera = i !== 0 && head.distanceTo(camera.position) < 1.35;
        visual.runner.root.visible = !(i === 0 && pov) && !obscuresCamera; visual.name.visible = i !== 0 && !obscuresCamera;
        for (const id of ['guide-rod', 'grip'] as const) visual.vandi.parts.get(id)!.visible = !(i === 0 && pov);
      });
      gateMaterials.forEach((material, i) => { const active = i === race.racers[0].progress.nextGate; material.color.set(active ? '#e4ba70' : '#95876b'); material.emissive.set(active ? '#493516' : '#000000'); });
      const phase = sprinklerPhase(race.elapsed), wetNow = phase >= 1 && phase < 18;
      (puddle.material as THREE.MeshStandardMaterial).opacity = wetNow ? 0.7 : 0;
      const pouring = race.state !== 'countdown' && phase < 3; stream.visible = pouring; arm.rotation.x = pouring ? 0.22 + Math.sin(race.elapsed * 4) * 0.035 : -0.25;
    },
    dispose() { disposeGroup(group); },
  };
}
