import * as THREE from 'three';
import type { VehicleState } from '../core/simulation.ts';

/** Small fixed pool, driven by actual wheel travel. No simulated traction or
 * gameplay decisions live here; reduced motion disables the presentation. */
export function createSurfaceFeedback(scene: THREE.Scene) {
  const count = 24, geometry = new THREE.IcosahedronGeometry(1, 0);
  const material = new THREE.MeshBasicMaterial({ transparent: true, opacity: .35, depthWrite: false });
  const mesh = new THREE.InstancedMesh(geometry, material, count); mesh.frustumCulled = false; mesh.name = 'wheel-surface-feedback'; scene.add(mesh);
  const particles = Array.from({ length: count }, () => ({ position: new THREE.Vector3(), velocity: new THREE.Vector3(), life: 0, wet: false }));
  const dummy = new THREE.Object3D(); let index = 0, lastDistance = NaN, remainder = 0, lastMode = '';
  return {
    update(state: VehicleState, dt: number, enabled: boolean, mode: string) {
      const delta = state.distance - lastDistance, reset = lastMode !== mode || !Number.isFinite(delta) || delta < 0 || delta > 1;
      lastDistance = state.distance; lastMode = mode;
      if (!enabled || reset) { for (const p of particles) p.life = 0; remainder = 0; }
      if (enabled && !reset && state.grounded && state.speed > .6) {
        remainder += delta;
        if (remainder >= .22) {
          remainder %= .22;
          const p = particles[index], side = index % 2 ? 1 : -1; index = (index + 1) % count;
          const offset = new THREE.Vector3(side * .255, .06, .05).applyAxisAngle(new THREE.Vector3(0, 1, 0), state.heading);
          p.position.set(state.x, 0, state.z).add(offset); p.wet = state.surface === 'wet'; p.life = p.wet ? .4 : .65;
          p.velocity.set(side * .13, p.wet ? .7 : .22, .15).applyAxisAngle(new THREE.Vector3(0, 1, 0), state.heading);
        }
      }
      const elapsed = THREE.MathUtils.clamp(dt, 0, .1);
      particles.forEach((p, i) => {
        if (p.life > 0) { p.life = Math.max(0, p.life - elapsed); p.position.addScaledVector(p.velocity, elapsed); p.velocity.y -= elapsed * (p.wet ? 2.5 : .12); p.position.y = Math.max(.015, p.position.y); }
        dummy.position.copy(p.position); dummy.scale.setScalar(p.life > 0 ? (p.wet ? .018 : .045) * Math.min(1, p.life * 5) : 0);
        dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, new THREE.Color(p.wet ? '#a5bbb5' : '#c3a17f'));
      });
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    dispose() { mesh.removeFromParent(); mesh.dispose(); geometry.dispose(); material.dispose(); },
  };
}
