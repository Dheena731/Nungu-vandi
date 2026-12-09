import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { createVillageFrontage, FRONTAGE_LIMITS } from '../src/game/render/village-frontage.ts';

function resources(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const surface of Array.isArray(object.material) ? object.material : [object.material]) materials.add(surface);
  });
  return { geometries, materials };
}
test('village frontage creates finite geometry within its declared local bounds without a browser', () => {
  const frontage = createVillageFrontage();
  try {
    frontage.root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(frontage.root), limits = FRONTAGE_LIMITS;
    assert.ok(bounds.min.x >= -limits.halfWidth - 1e-5 && bounds.max.x <= limits.halfWidth + 1e-5);
    assert.ok(bounds.min.y >= -1e-5 && bounds.max.y <= limits.maxHeight + 1e-5);
    assert.ok(bounds.min.z >= limits.back - 1e-5 && bounds.max.z <= limits.front + 1e-5);
    assert.ok(bounds.getSize(new THREE.Vector3()).x > 5 && bounds.getSize(new THREE.Vector3()).y > 3);
    frontage.root.traverse(object => {
      assert.ok(object.matrixWorld.elements.every(Number.isFinite));
      if (!(object instanceof THREE.Mesh)) return;
      for (const attribute of Object.values(object.geometry.attributes)) assert.ok(Array.from(attribute.array).every(Number.isFinite));
      if (object instanceof THREE.InstancedMesh) {
        assert.ok(Array.from(object.instanceMatrix.array).every(Number.isFinite));
        const localNormal = new THREE.Vector3().fromBufferAttribute(object.geometry.getAttribute('normal'), 3);
        for (let i = 0; i < object.count; i++) {
          const matrix = new THREE.Matrix4(); object.getMatrixAt(i, matrix); matrix.premultiply(object.matrixWorld);
          assert.ok(localNormal.clone().transformDirection(matrix).y > .8, 'roof tile faces must remain visible from above on both slopes');
        }
      }
    });
    assert.equal(frontage.root.userData.collision, 'none');
    assert.ok(frontage.root.getObjectByName('layered-clay-tiles'));
    assert.ok(frontage.root.getObjectByName('threshold-step'));
  } finally { frontage.dispose(); }
});
test('the proposed replacement anchor keeps the entire frontage outside the existing practice yard', () => {
  const frontage = createVillageFrontage();
  try {
    frontage.root.position.set(-19, 0, -13); frontage.root.rotation.y = 1.15; frontage.root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(frontage.root);
    assert.ok(bounds.max.x < -14.5, 'roof, threshold and props must stay beyond the x=-12 yard boundary');
    assert.ok(bounds.min.z > -17 && bounds.max.z < -8.5);
  } finally { frontage.dispose(); }
});
test('frontage instances own separate resources and dispose idempotently without affecting siblings', () => {
  const first = createVillageFrontage(), second = createVillageFrontage(), scene = new THREE.Scene(); scene.add(first.root, second.root);
  const a = resources(first.root), b = resources(second.root);
  const disposed = new Map<object, number>();
  for (const resource of [...a.geometries, ...a.materials, ...b.geometries, ...b.materials]) resource.addEventListener('dispose', () => disposed.set(resource, (disposed.get(resource) ?? 0) + 1));
  for (const geometry of a.geometries) assert.ok(!b.geometries.has(geometry));
  for (const surface of a.materials) assert.ok(!b.materials.has(surface));
  first.dispose(); first.dispose();
  assert.equal(first.root.parent, null); assert.equal(second.root.parent, scene);
  for (const resource of [...a.geometries, ...a.materials]) assert.equal(disposed.get(resource), 1);
  for (const resource of [...b.geometries, ...b.materials]) assert.equal(disposed.get(resource), undefined);
  second.dispose(); second.dispose();
  for (const resource of [...b.geometries, ...b.materials]) assert.equal(disposed.get(resource), 1);
});
test('the environment provenance manifest identifies the original candidate and matching bounds', async () => {
  const manifest = JSON.parse(await readFile(new URL('../public/assets/environment/manifest.json', import.meta.url), 'utf8'));
  const asset = manifest.assets.find((item: {id: string}) => item.id === 'village-frontage-v1');
  assert.ok(asset); assert.equal(manifest.schemaVersion, 1);
  assert.deepEqual(asset.thirdPartyAssets, []); assert.equal(asset.collision, 'none');
  assert.deepEqual(asset.localBounds.min, [-FRONTAGE_LIMITS.halfWidth, 0, FRONTAGE_LIMITS.back]);
  assert.deepEqual(asset.localBounds.max, [FRONTAGE_LIMITS.halfWidth, FRONTAGE_LIMITS.maxHeight, FRONTAGE_LIMITS.front]);
});
