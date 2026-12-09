import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { batchStaticMeshes } from '../src/game/render/static-batch.ts';
import { createPalm, createEnvironment } from '../src/game/render/environment.ts';

function near(actual: number[], expected: number[], epsilon = 2e-5) {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, index) => assert.ok(Math.abs(value - expected[index]) < epsilon, `${index}: ${value} versus ${expected[index]}`));
}
function meshes(root: THREE.Object3D) {
  const result: THREE.Mesh[] = []; root.traverse(object => { if (object instanceof THREE.Mesh) result.push(object); }); return result;
}
function worldTriangles(root: THREE.Object3D) {
  root.updateWorldMatrix(true, true);
  const positions: number[] = [], normals: number[] = [];
  for (const mesh of meshes(root)) {
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    for (let offset = 0; offset < geometry.attributes.position.count; offset += 3) {
      const order = mesh.matrixWorld.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
      for (const corner of order) {
        positions.push(...new THREE.Vector3().fromBufferAttribute(geometry.attributes.position, offset + corner).applyMatrix4(mesh.matrixWorld).toArray());
        normals.push(...new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal, offset + corner).applyMatrix3(normalMatrix).normalize().toArray());
      }
    }
    geometry.dispose();
  }
  return { positions, normals };
}

test('batching preserves transformed triangles, reflected winding, normals and bounds', () => {
  const root = new THREE.Group(), nested = new THREE.Group(), material = new THREE.MeshStandardMaterial({ roughness: 0.83 });
  root.position.set(4, 2, -5); root.rotation.set(0.1, 0.5, -0.2); root.scale.set(1.4, 0.8, 1.2);
  nested.position.set(-1, 3, 0.4); nested.rotation.set(0.3, -0.4, 0.2); nested.scale.set(0.8, 1.7, 0.9); root.add(nested);
  for (const sign of [1, -1]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.7), material);
    mesh.position.set(sign * 2, 1, sign); mesh.rotation.set(0.4, 0.2, -0.3); mesh.scale.set(sign * 1.2, 0.9, 1.5); nested.add(mesh);
  }
  const before = worldTriangles(root), bounds = new THREE.Box3().setFromObject(root, true);
  const result = batchStaticMeshes(root), after = worldTriangles(root), merged = meshes(root)[0];
  assert.equal(result.mergedMeshes, 2); assert.equal(result.batches, 1); assert.equal(meshes(root).length, 1);
  near(after.positions, before.positions); near(after.normals, before.normals);
  const afterBounds = new THREE.Box3().setFromObject(root, true);
  near(afterBounds.min.toArray(), bounds.min.toArray()); near(afterBounds.max.toArray(), bounds.max.toArray());
  assert.ok(merged.geometry.boundingSphere); assert.equal(merged.material, material); assert.equal(material.roughness, 0.83);
});

test('batching retires replaced shared geometry once and retains resources used by exclusions', () => {
  const root = new THREE.Group(), geometry = new THREE.BoxGeometry(), retained = new THREE.BoxGeometry();
  const material = new THREE.MeshStandardMaterial(), translucent = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5 });
  let retired = 0, retainedDisposals = 0, materialDisposals = 0;
  geometry.addEventListener('dispose', () => retired++); retained.addEventListener('dispose', () => retainedDisposals++); material.addEventListener('dispose', () => materialDisposals++);
  root.add(new THREE.Mesh(geometry, material), new THREE.Mesh(geometry, material), new THREE.Mesh(retained, material), new THREE.Mesh(retained, material));
  const transparent = new THREE.Mesh(retained, translucent), instances = new THREE.InstancedMesh(retained, material, 1);
  root.add(transparent, instances);
  const result = batchStaticMeshes(root);
  assert.equal(result.retiredGeometries, 1); assert.equal(retired, 1); assert.equal(retainedDisposals, 0); assert.equal(materialDisposals, 0);
  assert.ok(root.children.includes(transparent)); assert.ok(root.children.includes(instances));
  const batch = root.children.find(object => object.name.startsWith('static-batch-')) as THREE.Mesh;
  let batchDisposals = 0; batch.geometry.addEventListener('dispose', () => batchDisposals++); batch.geometry.dispose();
  assert.equal(batchDisposals, 1); assert.equal(retainedDisposals, 0);
});

test('pickable, dynamic and nested child meshes stay intact; render flags use separate batches', () => {
  const root = new THREE.Group(), material = new THREE.MeshStandardMaterial();
  for (const flags of [{}, { castShadow: true }, { receiveShadow: true }, { renderOrder: 2 }, { layer: 2 }]) for (let index = 0; index < 2; index++) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
    Object.assign(mesh, flags); if ('layer' in flags) mesh.layers.set(flags.layer!); root.add(mesh);
  }
  const part = new THREE.Group(); part.userData.partId = 'left-shell';
  const pickable = new THREE.Mesh(new THREE.BoxGeometry(), material); part.add(pickable); root.add(part);
  const moving = new THREE.Group(); moving.userData.staticBatchExclude = true;
  const movingMesh = new THREE.Mesh(new THREE.BoxGeometry(), material); moving.add(movingMesh); root.add(moving);
  const parent = new THREE.Mesh(new THREE.BoxGeometry(), material), child = new THREE.Mesh(new THREE.BoxGeometry(), material);
  child.userData.dynamic = true; parent.add(child); root.add(parent);
  const result = batchStaticMeshes(root);
  assert.equal(result.batches, 5); assert.equal(pickable.parent, part); assert.equal(movingMesh.parent, moving); assert.equal(child.parent, parent); assert.equal(parent.parent, root);
  const batches = root.children.filter(object => object.name.startsWith('static-batch-'));
  assert.equal(batches.filter(object => object.castShadow).length, 1); assert.equal(batches.filter(object => object.receiveShadow).length, 1);
  assert.equal(batches.filter(object => object.layers.mask === 4).length, 1); assert.equal(batches.filter(object => object.renderOrder === 2).length, 1);
  root.updateMatrixWorld(true); assert.ok(new THREE.Raycaster(new THREE.Vector3(0, 0, 3), new THREE.Vector3(0, 0, -1)).intersectObject(part, true).length);
});

test('palms collapse to three static meshes while retaining independent resources', () => {
  const first = createPalm(8, 0.2), second = createPalm(8, 0.2);
  const firstMeshes = meshes(first), secondMeshes = meshes(second);
  assert.equal(firstMeshes.length, 3); assert.equal(secondMeshes.length, 3);
  const size = new THREE.Box3().setFromObject(first).getSize(new THREE.Vector3());
  assert.ok(size.y > 8 && size.y < 9); assert.ok(size.x > 5 && size.x < 6);
  const firstGeometry = new Set(firstMeshes.map(mesh => mesh.geometry)), firstMaterials = new Set(firstMeshes.map(mesh => mesh.material));
  secondMeshes.forEach(mesh => { assert.ok(!firstGeometry.has(mesh.geometry)); assert.ok(!firstMaterials.has(mesh.material)); });
  let otherDisposals = 0; secondMeshes.forEach(mesh => mesh.geometry.addEventListener('dispose', () => otherDisposals++));
  firstGeometry.forEach(geometry => geometry.dispose()); assert.equal(otherDisposals, 0);
});

test('yard static geometry is bounded while transparent overlays and instanced tiles survive', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillStyle: '', fillRect() {} }) }) } });
  try {
    const root = createEnvironment(new THREE.Scene()), objects = meshes(root);
    assert.ok(objects.length < 150, `yard mesh count ${objects.length}`);
    assert.equal(objects.filter(mesh => mesh instanceof THREE.InstancedMesh).length, 3);
    assert.equal(objects.filter(mesh => !Array.isArray(mesh.material) && mesh.material.transparent).length, 2);
    assert.ok(objects.some(mesh => mesh.name.startsWith('static-batch-') && mesh.geometry.attributes.position.count > 2000));
  } finally {
    if (previous) Object.defineProperty(globalThis, 'document', previous); else Reflect.deleteProperty(globalThis, 'document');
  }
});
