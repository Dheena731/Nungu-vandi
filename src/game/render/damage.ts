import * as THREE from 'three';
import type { VandiModel } from '../vehicle/model.ts';

/** Original shell-surface crack strokes. These are presentation children of the
 * rigid shell, so wheel rotation and detachment carry them without new bodies. */
function shellCracks(side: number) {
  const points: THREE.Vector3[] = [];
  for (let branch = 0; branch < 3; branch++) {
    const base = .65 + branch * 2.05;
    const path = [[.109,.119,0],[.076,.146,.05],[.026,.159,-.025],[-.035,.150,.04]];
    const positions = path.map(([x,r,jitter]) => new THREE.Vector3(side * x, Math.cos(base + jitter) * r, Math.sin(base + jitter) * r));
    for (let i = 1; i < positions.length; i++) points.push(positions[i - 1], positions[i]);
    const fork = positions[1].clone(); fork.x -= side * .035; fork.applyAxisAngle(new THREE.Vector3(1, 0, 0), .13);
    points.push(positions[1], fork);
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color: '#d2b68b', transparent: true, opacity: .9, depthWrite: false });
  const lines = new THREE.LineSegments(geometry, material); lines.name = 'shell-fracture-detail'; lines.visible = false;
  lines.userData.staticBatchExclude = true; return lines;
}

/** A visual adapter, never a damage authority. Each fighter owns its materials;
 * per-material baselines make healing/reset safe without tinting other toys. */
export function createDamagePresentation(model: VandiModel) {
  const entries = [...model.parts].map(([id, part]) => {
    const materials = new Set<THREE.MeshStandardMaterial>();
    part.traverse(object => { if (object instanceof THREE.Mesh) for (const mat of Array.isArray(object.material) ? object.material : [object.material]) if (mat instanceof THREE.MeshStandardMaterial) materials.add(mat); });
    const crack = id.endsWith('shell') ? shellCracks(id.startsWith('left') ? -1 : 1) : null;
    if (crack) part.add(crack);
    return { id, crack, surfaces: [...materials].map(material => ({ material, color: material.color.clone(), roughness: material.roughness })) };
  });
  const worn = new THREE.Color('#776754');
  return {
    update(health: Readonly<Record<string, { current: number; max: number } | undefined>>) {
      for (const entry of entries) {
        const value = health[entry.id], ratio = value && value.max > 0 && Number.isFinite(value.current) ? THREE.MathUtils.clamp(value.current / value.max, 0, 1) : 1;
        const damage = 1 - ratio;
        for (const { material, color, roughness } of entry.surfaces) {
          material.color.copy(color).lerp(worn, damage * .18); material.roughness = Math.min(1, roughness + damage * .12);
          material.emissive.set('#803722'); material.emissiveIntensity = damage * .18;
        }
        if (entry.crack) { entry.crack.visible = damage > .25; entry.crack.geometry.setDrawRange(0, Math.floor(damage * 12) * 2); }
      }
    },
    dispose() { for (const entry of entries) if (entry.crack) { entry.crack.removeFromParent(); entry.crack.geometry.dispose(); entry.crack.material.dispose(); } },
  };
}
