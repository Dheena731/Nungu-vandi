import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DEFAULT_BUILD, SLOTS } from './catalog.ts';
import type { Build } from './catalog.ts';
import { mountsForBuild } from './parts.ts';
import type { PartId } from './parts.ts';
import { installVandiAssetFactory, wrapVandi } from './model.ts';
import { readToyGLB } from './asset-contract.ts';

let loading: Promise<boolean> | null = null;
export function instantiateToyAsset(template: THREE.Group, build: Build = { ...DEFAULT_BUILD }) {
  const root = template.clone(true), parts = new Map<PartId, THREE.Object3D>();
  const geometries = new Map<THREE.BufferGeometry, THREE.BufferGeometry>(), materials = new Map<THREE.Material, THREE.Material>(), textures = new Map<THREE.Texture, THREE.Texture>();
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    if (!geometries.has(object.geometry)) geometries.set(object.geometry, object.geometry.clone()); object.geometry = geometries.get(object.geometry)!;
    object.material = (Array.isArray(object.material) ? object.material : [object.material]).map(original => {
      if (!materials.has(original)) {
        const material = original.clone();
        for (const [key, value] of Object.entries(material)) if (value instanceof THREE.Texture) {
          if (!textures.has(value)) textures.set(value, value.clone());
          (material as unknown as Record<string, unknown>)[key] = textures.get(value)!;
        }
        materials.set(original, material);
      }
      return materials.get(original)!;
    });
    if (object.material.length === 1) object.material = object.material[0]; object.castShadow = true; object.receiveShadow = true;
  });
  for (const mount of mountsForBuild(build)) {
    const part = root.getObjectByName(mount.id);
    if (!part) throw new Error(`Imported toy is missing node ${mount.id}.`);
    parts.set(mount.id, part); part.traverse(object => { object.userData.partId = mount.id; });
  }
  const socket = root.getObjectByName('GripSocket'); if (!socket) throw new Error('Imported toy has no grip socket.');
  root.userData.assetId = 'nungu-original-v1';
  return wrapVandi(root, parts, build, socket);
}

/** Invalid/missing art cannot overwrite gameplay state; the original proxy remains usable. */
export function loadToyAssets(): Promise<boolean> {
  loading ??= (async () => {
    const response = await fetch(`${import.meta.env.BASE_URL}assets/toy/original-v1.glb`);
    if (!response.ok) throw new Error(`Toy asset request failed (${response.status}).`);
    const bytes = await response.arrayBuffer(); readToyGLB(new Uint8Array(bytes));
    const gltf = await new GLTFLoader().parseAsync(bytes, '');
    const template = gltf.scene;
    // Validate runtime node types once, before changing the shared factory.
    const probe = instantiateToyAsset(template); probe.dispose();
    installVandiAssetFactory(build => SLOTS.every(slot => build[slot] === DEFAULT_BUILD[slot]) ? instantiateToyAsset(template, build) : null);
    return true;
  })().catch(error => { console.warn('Original toy asset unavailable; using the source-generated fallback.', error); return false; });
  return loading;
}
