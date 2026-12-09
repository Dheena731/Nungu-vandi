import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { readToyGLB, validateToyDocument } from '../src/game/vehicle/asset-contract.ts';
import { instantiateToyAsset } from '../src/game/vehicle/assets.ts';
import { createVandi } from '../src/game/vehicle/model.ts';
import { DEFAULT_BUILD } from '../src/game/vehicle/catalog.ts';
import { GRIP } from '../src/game/vehicle/parts.ts';

const asset = new URL('../public/assets/toy/original-v1.glb', import.meta.url);
test('exported original GLB has stable pivots, embedded textures and a verified source hash', async () => {
  const bytes = await fs.readFile(asset), manifest = JSON.parse(await fs.readFile(new URL('../public/assets/toy/manifest.json', import.meta.url), 'utf8'));
  const doc = readToyGLB(bytes);
  assert.equal(doc.asset.extras.units, 'metres'); assert.equal(doc.images.length, 3);
  assert.equal(manifest.bytes, bytes.byteLength); assert.equal(manifest.sha256, createHash('sha256').update(bytes).digest('hex'));
});
test('import contract rejects missing/duplicate parts, changed pivots, wrong axes and orphaned socket', async () => {
  const original = readToyGLB(await fs.readFile(asset));
  for (const mutate of [
    (doc: typeof original) => { doc.nodes = doc.nodes.filter(node => node.name !== 'axle'); },
    (doc: typeof original) => { doc.nodes.push(structuredClone(doc.nodes.find(node => node.name === 'left-shell')!)); },
    (doc: typeof original) => { doc.nodes.find(node => node.name === 'left-shell')!.translation = [4,0,0]; },
    (doc: typeof original) => { doc.asset.extras.forward = '+Z'; },
    (doc: typeof original) => { doc.nodes.find(node => node.name === 'guide-rod')!.children = []; },
  ]) { const copy = structuredClone(original); mutate(copy); assert.throws(() => validateToyDocument(copy)); }
});
test('import contract rejects external images, out-of-bounds buffers and truncated binary data', async () => {
  const bytes = await fs.readFile(asset), doc = readToyGLB(bytes);
  const external = structuredClone(doc); external.images[0].uri = 'https://example.invalid/image.png'; assert.throws(() => validateToyDocument(external));
  const bounds = structuredClone(doc); bounds.bufferViews[0].byteLength = Number.MAX_SAFE_INTEGER; assert.throws(() => validateToyDocument(bounds));
  assert.throws(() => readToyGLB(bytes.subarray(0, bytes.length - 4)));
});
test('imported instances own their mutable resources and keep grip attached through assembly', () => {
  const source = createVandi({ ...DEFAULT_BUILD }, { textures: false, proceduralOnly: true });
  const image = new THREE.DataTexture(new Uint8Array([255,255,255,255]), 1, 1);
  const mesh = source.parts.get('left-shell')!.children.find(child => child instanceof THREE.Mesh) as THREE.Mesh;
  (mesh.material as THREE.MeshStandardMaterial).map = image;
  const first = instantiateToyAsset(source.root), second = instantiateToyAsset(source.root);
  const a = first.parts.get('left-shell')!.children.find(child => child instanceof THREE.Mesh) as THREE.Mesh;
  const b = second.parts.get('left-shell')!.children.find(child => child instanceof THREE.Mesh) as THREE.Mesh;
  assert.notEqual(a.geometry, b.geometry); assert.notEqual(a.material, b.material);
  assert.notEqual((a.material as THREE.MeshStandardMaterial).map, (b.material as THREE.MeshStandardMaterial).map);
  first.update(2, 1, null); first.update(0, 0, null); first.root.updateMatrixWorld(true);
  assert.ok(first.gripSocket.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(...GRIP)) < 1e-6);
  first.dispose(); second.update(1, 0, null); assert.equal(second.parts.get('left-shell')!.rotation.x, 1);
  second.dispose(); source.dispose();
});
