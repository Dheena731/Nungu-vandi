import * as THREE from 'three';
import { mountsForBuild, GRIP, JOINT } from './parts.ts';
import type { PartId } from './parts.ts';
import { buildStats, component, DEFAULT_BUILD } from './catalog.ts';
import type { Build } from './catalog.ts';

export function beam(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material, sides = 9): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.85, radius, a.distanceTo(b), sides), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function shellTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#322e20'; ctx.fillRect(0, 0, 512, 256);
  let seed = 821;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let x = 0; x < 512; x++) {
    const band = Math.pow(Math.max(0, Math.sin(x / 512 * Math.PI * 6 + 0.3)), 8);
    ctx.fillStyle = `rgba(158,143,55,${band * 0.65})`; ctx.fillRect(x, 0, 1, 256);
  }
  for (let i = 0; i < 8500; i++) {
    const x = random() * 512, y = random() * 256;
    ctx.strokeStyle = random() > 0.55 ? 'rgba(200,161,93,.16)' : 'rgba(9,13,9,.22)';
    ctx.lineWidth = 0.4 + random() * 0.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (random() - 0.5) * 4, y + 2 + random() * 17); ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export interface VandiModel {
  root: THREE.Group;
  parts: Map<PartId, THREE.Object3D>;
  gripSocket: THREE.Object3D;
  update: (wheelAngle: number, explode: number, selected: PartId | null) => void;
  dispose: () => void;
}
export interface VandiOptions { textures?: boolean; proceduralOnly?: boolean }
let assetFactory: ((build: Build) => VandiModel | null) | null = null;
export function installVandiAssetFactory(factory: ((build: Build) => VandiModel | null) | null): void { assetFactory = factory; }

export function createVandi(build: Build = { ...DEFAULT_BUILD }, options: VandiOptions = {}): VandiModel {
  if (!options.proceduralOnly && assetFactory) { const asset = assetFactory(build); if (asset) return asset; }
  const root = new THREE.Group();
  root.name = 'nungu-vandi';
  const parts = new Map<PartId, THREE.Group>();
  const definitions = mountsForBuild(build);
  const stats = buildStats(build);
  const rod = component(build.rod);
  const shellMap = options.textures === false ? null : shellTexture();
  const shell = new THREE.MeshStandardMaterial({ name: 'ShellSkin', map: shellMap, bumpMap: shellMap, bumpScale: 0.004, roughness: 0.8, metalness: 0 });
  const wood = new THREE.MeshStandardMaterial({ name: 'Wood', color: build.rod === 'rod-bamboo' ? '#b3a16d' : '#a57b45', roughness: 0.92 });
  const fiber = new THREE.MeshStandardMaterial({ name: 'Fibre', color: '#bc9b62', roughness: 1 });
  const cut = new THREE.MeshStandardMaterial({ name: 'CutEdge', color: '#c8ad75', roughness: 0.97, side: THREE.DoubleSide });
  const points = [[0, -0.14], [0.065, -0.125], [0.11, -0.095], [0.145, -0.04], [0.155, 0.025], [0.143, 0.075], [0.119, 0.107], [0.099, 0.107], [0.118, 0.073], [0.13, 0.024], [0.117, -0.035], [0.085, -0.08], [0.035, -0.105], [0, -0.105]].map(([r, y]) => new THREE.Vector2(r, y));
  const shellGeometry = new THREE.LatheGeometry(points, 56);
  const positions = shellGeometry.attributes.position;
  // Small organic variation preserves the round rolling surface and handmade feel.
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    const theta = Math.atan2(z, x);
    const scale = 1 + 0.012 * Math.sin(theta * 7 + y * 5) + 0.006 * Math.cos(theta * 11);
    positions.setXYZ(i, x * scale, y, z * scale);
  }
  shellGeometry.computeVertexNormals();

  for (const definition of definitions) {
    const part = new THREE.Group();
    part.name = definition.id;
    part.userData.partId = definition.id;
    part.position.fromArray(definition.position);
    parts.set(definition.id, part);
    root.add(part);
    if (definition.id.endsWith('shell')) {
      const side = definition.id.startsWith('left') ? -1 : 1;
      const bowl = new THREE.Mesh(shellGeometry, shell.clone());
      bowl.rotation.z = -side * Math.PI / 2;
      bowl.castShadow = true; bowl.receiveShadow = true;
      const rim = new THREE.Mesh(new THREE.RingGeometry(0.099, 0.119, 56), cut.clone());
      rim.rotation.y = side * Math.PI / 2;
      // Offset the pale cut surface from the shell's coplanar annulus.
      rim.position.x = side * 0.108;
      part.add(bowl, rim);
      if (build.wheels === 'shell-wrapped') for (const tilt of [-0.65, 0.65]) {
        const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.0035, 6, 48), fiber.clone());
        wrap.rotation.set(tilt, Math.PI / 2, 0); wrap.castShadow = true; part.add(wrap);
      }
    } else if (definition.id === 'axle' || definition.id === 'secondary-axle') {
      const span = stats.halfTrack + 0.105;
      part.add(beam(new THREE.Vector3(-span, 0, 0), new THREE.Vector3(span, 0, 0), build.axle === 'axle-wide' ? 0.024 : 0.018, wood.clone()));
    } else if (definition.id === 'frame') {
      for (const side of [-1, 1]) {
        part.add(beam(new THREE.Vector3(side * 0.13, 0.035, -0.035), new THREE.Vector3(side * 0.13, 0.035, 0.515), 0.022, wood.clone()));
        part.add(beam(new THREE.Vector3(side * 0.18, 0.015, 0), new THREE.Vector3(-side * 0.18, 0.015, 0.48), 0.008, fiber.clone()));
      }
    } else if (definition.id === 'guide-rod') {
      const end = new THREE.Vector3(...GRIP).sub(new THREE.Vector3(...JOINT));
      part.add(beam(new THREE.Vector3(0, 0.018, 0), end, rod.rodRadius!, wood.clone()));
      for (const t of [0.23, 0.48, 0.73]) {
        const center = end.clone().multiplyScalar(t);
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), wood.clone());
        node.position.copy(center); node.scale.set(1, 0.7, 1); part.add(node);
      }
    } else if (definition.id === 'grip') {
      const grip = new THREE.Mesh(new THREE.SphereGeometry(0.054, 24, 16), shell.clone());
      grip.scale.set(1, 0.65, 1); grip.castShadow = true; part.add(grip);
    } else {
      part.add(beam(new THREE.Vector3(-0.044, 0.015, 0), new THREE.Vector3(0.044, 0.015, 0), 0.026, wood.clone()));
      for (let i = 0; i < 6; i++) {
        const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.003, 5, 12), fiber.clone());
        wrap.rotation.y = Math.PI / 2; wrap.position.set(-0.022 + i * 0.009, 0.015, 0); part.add(wrap);
      }
    }
    part.traverse(object => {
      object.userData.partId = definition.id;
    });
  }

  const gripSocket = new THREE.Object3D(); gripSocket.name = 'GripSocket';
  gripSocket.position.set(GRIP[0] - JOINT[0], GRIP[1] - JOINT[1], GRIP[2] - JOINT[2]); parts.get('guide-rod')!.add(gripSocket);
  return wrapVandi(root, parts, build, gripSocket, [shell, wood, fiber, cut], shellMap ? [shellMap] : []);
}

/** Shared behaviour for source-generated and imported parts; instances own resources. */
export function wrapVandi(root: THREE.Group, parts: Map<PartId, THREE.Object3D>, build: Build, gripSocket: THREE.Object3D,
  extraMaterials: THREE.Material[] = [], extraTextures: THREE.Texture[] = []): VandiModel {
  const definitions = mountsForBuild(build);
  return {
    root, parts, gripSocket,
    update(wheelAngle, explode, selected) {
      for (const definition of definitions) {
        const part = parts.get(definition.id)!;
        if (part.userData.detached) continue;
        part.position.fromArray(definition.position).addScaledVector(new THREE.Vector3(...definition.explode), explode);
        if (definition.id.endsWith('shell')) part.rotation.x = wheelAngle;
        part.traverse(object => {
          if (!(object instanceof THREE.Mesh)) return;
          for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
            if (!(material instanceof THREE.MeshStandardMaterial)) continue;
            material.emissive.set(selected === definition.id ? '#6b3f12' : '#000000');
            material.emissiveIntensity = selected === definition.id ? 0.38 : 0;
          }
        });
      }
    },
    dispose() {
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>(extraMaterials), textures = new Set<THREE.Texture>(extraTextures);
      root.traverse(object => { if (object instanceof THREE.Mesh) { geometries.add(object.geometry); for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material); } });
      for (const material of materials) for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
      geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()); textures.forEach(texture => texture.dispose());
    },
  };
}
