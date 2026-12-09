import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { ADULT_BONE_NAMES, createAdultRig } from '../src/game/render/adult-rig.ts';

interface GLTFNode { name?: string; children?: number[]; mesh?: number; skin?: number; translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[]; extras?: Record<string, unknown> }
interface GLTFAccessor { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string; normalized?: boolean; min?: number[]; max?: number[] }
interface CharacterDocument {
  asset: { version: string }; nodes: GLTFNode[];
  skins: { joints: number[]; inverseBindMatrices: number; skeleton?: number }[];
  meshes: { primitives: { attributes: Record<string, number>; material?: number }[] }[];
  accessors: GLTFAccessor[]; bufferViews: { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number }[];
  buffers: { byteLength: number; uri?: string }[]; materials: { pbrMetallicRoughness?: { baseColorFactor?: number[] } }[];
  images?: { uri?: string }[]; animations?: unknown[];
}

async function characterAsset() {
  const bytes = await fs.readFile(new URL('../public/assets/character/adult-v1.glb', import.meta.url));
  const manifest = JSON.parse(await fs.readFile(new URL('../public/assets/character/manifest.json', import.meta.url), 'utf8'));
  assert.equal(bytes.readUInt32LE(0), 0x46546c67); assert.equal(bytes.readUInt32LE(4), 2); assert.equal(bytes.readUInt32LE(8), bytes.length);
  assert.equal(bytes.readUInt32LE(16), 0x4e4f534a);
  const jsonLength = bytes.readUInt32LE(12), binHeader = 20 + jsonLength;
  const doc = JSON.parse(bytes.subarray(20, binHeader).toString().trim()) as CharacterDocument;
  assert.equal(bytes.readUInt32LE(binHeader + 4), 0x004e4942);
  const binaryLength = bytes.readUInt32LE(binHeader); assert.equal(binHeader + 8 + binaryLength, bytes.length);
  const binary = bytes.subarray(binHeader + 8);
  const readAccessor = (id: number): number[][] => {
    const a = doc.accessors[id]; assert.ok(a);
    const view = doc.bufferViews[a.bufferView]; assert.ok(view); assert.equal(view.buffer, 0);
    const width = ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 } as Record<string, number>)[a.type]; assert.ok(width);
    const size = ({ 5121: 1, 5123: 2, 5125: 4, 5126: 4 } as Record<number, number>)[a.componentType]; assert.ok(size);
    const start = (view.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = view.byteStride ?? size * width;
    assert.ok(start >= 0 && start + (a.count - 1) * stride + size * width <= (view.byteOffset ?? 0) + view.byteLength);
    assert.ok((view.byteOffset ?? 0) + view.byteLength <= binary.length);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, component) => {
      const offset = start + i * stride + component * size;
      let value = a.componentType === 5126 ? binary.readFloatLE(offset) : a.componentType === 5123 ? binary.readUInt16LE(offset) : a.componentType === 5121 ? binary.readUInt8(offset) : binary.readUInt32LE(offset);
      if (a.normalized && a.componentType !== 5126) value /= a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 4294967295;
      assert.ok(Number.isFinite(value)); return value;
    }));
  };
  return { bytes, manifest, doc, binary, readAccessor };
}

test('adult GLB is an embedded candidate export with verified provenance and hash', async () => {
  const { bytes, manifest, doc, binary } = await characterAsset();
  assert.equal(doc.asset.version, '2.0'); assert.equal(doc.buffers.length, 1); assert.equal(doc.buffers[0].uri, undefined);
  assert.ok(doc.buffers[0].byteLength <= binary.length);
  assert.equal(manifest.bytes, bytes.length); assert.equal(manifest.sha256, createHash('sha256').update(bytes).digest('hex'));
  assert.equal(manifest.runtimeExport, 'adult-v1.glb'); assert.equal(manifest.exporterSource, 'tools/export-character.mjs');
  assert.equal(manifest.source, 'src/game/render/adult-rig.ts'); assert.equal(manifest.runtimeExportUsed, false);
  const source = await fs.readFile(new URL('../src/game/render/adult-rig.ts', import.meta.url));
  const exporter = await fs.readFile(new URL('../tools/export-character.mjs', import.meta.url));
  assert.equal(manifest.sourceSHA256, createHash('sha256').update(source).digest('hex'));
  assert.equal(manifest.exporterSHA256, createHash('sha256').update(exporter).digest('hex'));
  const storySource = await fs.readFile(new URL('../src/game/render/story-rig.ts', import.meta.url));
  assert.equal(manifest.storyVariants.sourceSHA256, createHash('sha256').update(storySource).digest('hex'));
  assert.equal(manifest.productionApproved, false); assert.equal(manifest.authoredAnimationClips, 0);
  assert.deepEqual(manifest.externalAssetSources, []); assert.equal(doc.animations?.length ?? 0, 0);
  const root = doc.nodes.find(node => node.name === 'adult-rig-candidate')!;
  assert.equal(root.extras?.units, 'metres'); assert.equal(root.extras?.forward, '-Z');
  assert.equal(root.extras?.authoredAnimationClips, 0);
  assert.equal(root.extras?.sourceSHA256, manifest.sourceSHA256);
  assert.equal(doc.materials.length, 6); assert.equal(doc.images?.length ?? 0, 0);
  for (const material of doc.materials) assert.equal(material.pbrMetallicRoughness?.baseColorFactor?.length, 4);
});

test('adult GLB retains the real semantic hierarchy and valid inverse bind matrices', async () => {
  const { doc, readAccessor } = await characterAsset();
  assert.equal(doc.skins.length, 1); const skin = doc.skins[0]; assert.equal(skin.joints.length, 21);
  const names = skin.joints.map(index => doc.nodes[index].name);
  assert.deepEqual(new Set(names), new Set(ADULT_BONE_NAMES));
  const named = (name: string) => doc.nodes.findIndex(node => node.name === name);
  assert.ok(doc.nodes[named('rightForearm')].children!.includes(named('rightHand')));
  assert.ok(doc.nodes[named('leftLowerLeg')].children!.includes(named('leftFoot')));
  assert.ok(doc.nodes.some(node => node.skin === 0 && node.mesh !== undefined));
  const parents = new Map<number, number>(); doc.nodes.forEach((node, i) => node.children?.forEach(child => { assert.equal(parents.has(child), false); parents.set(child, i); }));
  const worlds = new Map<number, THREE.Matrix4>();
  const world = (id: number): THREE.Matrix4 => {
    if (worlds.has(id)) return worlds.get(id)!;
    const node = doc.nodes[id], local = node.matrix ? new THREE.Matrix4().fromArray(node.matrix) : new THREE.Matrix4().compose(
      new THREE.Vector3().fromArray(node.translation ?? [0, 0, 0]), new THREE.Quaternion().fromArray(node.rotation ?? [0, 0, 0, 1]), new THREE.Vector3().fromArray(node.scale ?? [1, 1, 1]));
    const result = parents.has(id) ? world(parents.get(id)!).clone().multiply(local) : local; worlds.set(id, result); return result;
  };
  const inverse = readAccessor(skin.inverseBindMatrices); assert.equal(inverse.length, 21);
  const identity = new THREE.Matrix4();
  skin.joints.forEach((joint, i) => {
    const bound = world(joint).clone().multiply(new THREE.Matrix4().fromArray(inverse[i]));
    bound.elements.forEach((value, component) => assert.ok(Math.abs(value - identity.elements[component]) < 2e-6));
  });
  const head = new THREE.Vector3().setFromMatrixPosition(world(named('head'))), hips = new THREE.Vector3().setFromMatrixPosition(world(named('hips')));
  assert.ok(Math.abs(head.y - 1.6) < 1e-6 && Math.abs(hips.y - 0.95) < 1e-6);
});

test('adult GLB keeps finite positions, normalised blend weights and source metre bounds', async () => {
  const { doc, readAccessor } = await characterAsset();
  const source = createAdultRig();
  try {
    const bound = source.skin.geometry.boundingBox!, seen = new Set<number>(); let minY = Infinity, maxY = -Infinity, blends = 0;
    for (const mesh of doc.meshes) for (const primitive of mesh.primitives) {
      assert.notEqual(primitive.attributes.POSITION, undefined); assert.notEqual(primitive.attributes.JOINTS_0, undefined); assert.notEqual(primitive.attributes.WEIGHTS_0, undefined);
      const positions = readAccessor(primitive.attributes.POSITION), joints = readAccessor(primitive.attributes.JOINTS_0), weights = readAccessor(primitive.attributes.WEIGHTS_0);
      assert.equal(positions.length, joints.length); assert.equal(positions.length, weights.length);
      for (let i = 0; i < positions.length; i++) {
        for (const joint of joints[i]) assert.ok(Number.isInteger(joint) && joint >= 0 && joint < 21);
        for (const weight of weights[i]) assert.ok(weight >= 0 && weight <= 1);
        assert.ok(Math.abs(weights[i].reduce((a, b) => a + b, 0) - 1) < 1e-6);
        if (weights[i].filter(weight => weight > 0).length > 1) blends++;
      }
      if (!seen.has(primitive.attributes.POSITION)) {
        seen.add(primitive.attributes.POSITION);
        const sourcePositions = source.skin.geometry.getAttribute('position');
        assert.equal(positions.length, sourcePositions.count, 'export must preserve the current source geometry');
        positions.forEach((p, index) => {
          assert.deepEqual(p, [sourcePositions.getX(index), sourcePositions.getY(index), sourcePositions.getZ(index)]);
          minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
        });
      }
    }
    assert.ok(blends > 100); assert.ok(Math.abs(minY - bound.min.y) < 1e-6 && Math.abs(maxY - bound.max.y) < 1e-6);
    assert.ok(maxY - minY > 1.68 && maxY - minY < 1.78);
  } finally { source.dispose(); }
});
