import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface StaticBatchResult { eligibleMeshes: number; mergedMeshes: number; batches: number; retiredGeometries: number }
interface Candidate { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>; transform: THREE.Matrix4 }

/** Transfer an owned static decoration subtree into fewer drawables. Actors,
 * pickable parts, transparent surfaces and animated/custom drawables stay intact.
 * No material/texture is cloned or globally shared; factories keep their ownership. */
export function batchStaticMeshes(root: THREE.Object3D): StaticBatchResult {
  const result = { eligibleMeshes: 0, mergedMeshes: 0, batches: 0, retiredGeometries: 0 };
  root.updateWorldMatrix(true, true);
  if (!Number.isFinite(root.matrixWorld.determinant()) || Math.abs(root.matrixWorld.determinant()) < 1e-12) return result;
  const inverse = root.matrixWorld.clone().invert(), buckets = new Map<string, Candidate[]>();
  function visit(object: THREE.Object3D) {
    if (!object.visible || object.userData.staticBatchExclude || object.userData.partId || object.userData.dynamic || object.animations.length > 0) return;
    if (object instanceof THREE.Group && object !== root && object.renderOrder !== 0) return;
    if (object instanceof THREE.Mesh && object.children.length === 0 && !(object instanceof THREE.SkinnedMesh) && !(object instanceof THREE.InstancedMesh) && !Array.isArray(object.material)) {
      const geometry = object.geometry, material = object.material;
      const attributes = Object.entries(geometry.attributes).sort(([a], [b]) => a.localeCompare(b));
      const ordinaryAttributes = attributes.every(([, attribute]) => attribute instanceof THREE.BufferAttribute && !(attribute instanceof THREE.InstancedBufferAttribute) && attribute.usage === THREE.StaticDrawUsage);
      const ordinaryDraw = object.onBeforeRender === THREE.Object3D.prototype.onBeforeRender && object.onAfterRender === THREE.Object3D.prototype.onAfterRender
        && material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;
      if (ordinaryAttributes && ordinaryDraw && geometry.attributes.position && !geometry.attributes.tangent
        && !Object.values(geometry.morphAttributes).some(values => !Array.isArray(values) || values.length > 0)
        && geometry.drawRange.start === 0 && geometry.drawRange.count === Infinity && !material.transparent && material.opacity === 1) {
        const transform = inverse.clone().multiply(object.matrixWorld), determinant = transform.determinant();
        if (Number.isFinite(determinant) && Math.abs(determinant) > 1e-12) {
          const signature = attributes.map(([name, attribute]) => {
            const value = attribute as THREE.BufferAttribute;
            return `${name}:${value.itemSize}:${value.normalized}:${value.array.constructor.name}:${value.gpuType}`;
          }).join('|');
          const key = [material.uuid, signature, object.castShadow, object.receiveShadow, object.layers.mask, object.renderOrder, object.frustumCulled,
            object.customDepthMaterial?.uuid ?? '', object.customDistanceMaterial?.uuid ?? ''].join(';');
          const bucket = buckets.get(key) ?? []; bucket.push({ mesh: object as Candidate['mesh'], transform }); buckets.set(key, bucket); result.eligibleMeshes++;
        }
      }
    }
    for (const child of object.children) visit(child);
  }
  visit(root);
  const retired = new Set<THREE.BufferGeometry>();
  for (const bucket of buckets.values()) {
    if (bucket.length < 2) continue;
    const geometries = bucket.map(({ mesh, transform }) => {
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      geometry.applyMatrix4(transform);
      // A reflected Object3D normally flips renderer front-face state. Once baked,
      // reverse the triangle data instead, including UV/color/normal corner values.
      if (transform.determinant() < 0) for (const attribute of Object.values(geometry.attributes)) {
        const values = (attribute as THREE.BufferAttribute).array, size = attribute.itemSize;
        for (let vertex = 0; vertex + 2 < attribute.count; vertex += 3) for (let component = 0; component < size; component++) {
          const a = (vertex + 1) * size + component, b = (vertex + 2) * size + component, value = values[a]; values[a] = values[b]; values[b] = value;
        }
        attribute.needsUpdate = true;
      }
      return geometry;
    });
    const geometry = mergeGeometries(geometries, false); geometries.forEach(value => value.dispose());
    if (!geometry) continue;
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    const first = bucket[0].mesh, batch = new THREE.Mesh(geometry, first.material);
    batch.name = `static-batch-${result.batches}`; batch.castShadow = first.castShadow; batch.receiveShadow = first.receiveShadow;
    batch.layers.mask = first.layers.mask; batch.renderOrder = first.renderOrder; batch.frustumCulled = first.frustumCulled;
    batch.customDepthMaterial = first.customDepthMaterial; batch.customDistanceMaterial = first.customDistanceMaterial;
    batch.matrixAutoUpdate = false; batch.userData.staticBatchSources = bucket.map(({ mesh }) => mesh.name);
    for (const { mesh } of bucket) { retired.add(mesh.geometry); mesh.removeFromParent(); }
    root.add(batch); result.mergedMeshes += bucket.length; result.batches++;
  }
  // A skipped instance/transparent mesh may share a source geometry: retain it.
  root.traverse(object => { const geometry = (object as THREE.Mesh).geometry; if (geometry) retired.delete(geometry); });
  retired.forEach(geometry => geometry.dispose()); result.retiredGeometries = retired.size;
  return result;
}
