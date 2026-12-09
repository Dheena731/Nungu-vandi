import * as THREE from 'three';
import { beam } from '../vehicle/model.ts';
import { OBSTACLES, WET_PATCH, YARD_BOUNDS } from '../core/yard.ts';
import { createVillageFrontage } from './village-frontage.ts';
import { batchStaticMeshes } from './static-batch.ts';

export function groundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ad8c63'; context.fillRect(0, 0, 512, 512);
  let seed = 615;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 27000; i++) {
    context.fillStyle = random() > 0.5 ? 'rgba(70,46,25,.14)' : 'rgba(255,227,167,.2)';
    const size = 0.3 + random() * 2;
    context.fillRect(random() * 512, random() * 512, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(35, 35); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createPalm(height: number, lean: number): THREE.Group {
  const palm = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#615c43', roughness: 1 });
  const leaf = new THREE.MeshStandardMaterial({ color: '#586146', roughness: 1, side: THREE.DoubleSide });
  const crown = new THREE.Vector3(lean, height, 0);
  palm.add(beam(new THREE.Vector3(), crown, 0.17, wood, 10));
  for (let i = 0; i < 18; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16 - i * 0.001, 0.012, 4, 10), wood);
    ring.rotation.x = Math.PI / 2; ring.position.set(lean * i / 18, height * i / 18, 0); palm.add(ring);
  }
  for (let i = 0; i < 11; i++) {
    const angle = i / 11 * Math.PI * 2;
    const group = new THREE.Group(); group.position.copy(crown); group.rotation.y = angle;
    const start = new THREE.Vector3(0, 0, 0);
    const fanCenter = new THREE.Vector3(0, 0.25 + Math.sin(i) * 0.25, 1.45);
    group.add(beam(start, fanCenter, 0.022, wood, 5));
    for (let j = 0; j < 10; j++) {
      const spread = (j / 9 - 0.5) * 1.6;
      const tip = new THREE.Vector3(Math.sin(spread) * 0.95, fanCenter.y - 0.1 - Math.abs(spread) * 0.35, 1.6 + Math.cos(spread) * 1.1);
      const edge = tip.clone(); edge.x += 0.11; edge.z -= 0.07;
      const geometry = new THREE.BufferGeometry().setFromPoints([fanCenter, tip, edge]);
      geometry.computeVertexNormals();
      const blade = new THREE.Mesh(geometry, leaf); blade.castShadow = true; group.add(blade);
    }
    palm.add(group);
  }
  batchStaticMeshes(palm);
  return palm;
}

export function house(width: number, color: string): THREE.Group {
  const group = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(width, 2.6, 3.8), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  wall.position.y = 1.3; wall.castShadow = true; wall.receiveShadow = true; group.add(wall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), new THREE.MeshStandardMaterial({ color: '#7b4f38', roughness: 1 }));
  roof.rotation.y = Math.PI / 4; roof.scale.set(width * 0.85, 1.25, 3.1); roof.position.y = 3; roof.castShadow = true; group.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.7, 0.04), new THREE.MeshStandardMaterial({ color: '#4b4a3c', roughness: 1 }));
  door.position.set(0.2, 0.85, 1.93); group.add(door);
  const veranda = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.16, 1), new THREE.MeshStandardMaterial({ color: '#a2957d', roughness: 1 }));
  veranda.position.set(0, 0.08, 2.25); veranda.receiveShadow = true; group.add(veranda);
  const windowMaterial = new THREE.MeshStandardMaterial({ color: '#687767', roughness: 1 });
  for (const x of [-width * 0.3, width * 0.3]) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.63, 0.045), windowMaterial);
    window.position.set(x, 1.5, 1.94); group.add(window);
  }
  return group;
}

export function createEnvironment(scene: THREE.Scene) {
  scene.background = new THREE.Color('#d8d0b6');
  scene.fog = new THREE.Fog('#d8d0b6', 27, 115);
  const environment = new THREE.Group(); scene.add(environment);
  const texture = groundTexture();
  const earth = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: texture, roughness: 1, color: '#d2bd92' }));
  earth.rotation.x = -Math.PI / 2; earth.receiveShadow = true; environment.add(earth);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(25, 44), new THREE.MeshStandardMaterial({ color: '#b9966c', transparent: true, opacity: 0.23, roughness: 1, depthWrite: false }));
  yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.005, -12); environment.add(yard);

  // Faint chalk oval: orientation aid only, not a race or checkpoint system.
  const path: THREE.Vector3[] = [];
  for (let i = 0; i <= 100; i++) {
    const a = i / 100 * Math.PI * 2;
    path.push(new THREE.Vector3(Math.sin(a) * 6.5, 0.018, -12 + Math.cos(a) * 15));
  }
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path), new THREE.LineDashedMaterial({ color: '#e2cba1', dashSize: 0.35, gapSize: 0.35, transparent: true, opacity: 0.6 }));
  line.computeLineDistances(); environment.add(line);
  const start = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.06), new THREE.MeshBasicMaterial({ color: '#e6d4b0' }));
  start.rotation.x = -Math.PI / 2; start.position.set(0, 0.02, 1.5); environment.add(start);

  const border = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-12, 0.02, 8.7), new THREE.Vector3(-12, 0.02, -32.7), new THREE.Vector3(12, 0.02, -32.7), new THREE.Vector3(12, 0.02, 8.7),
  ]), new THREE.LineDashedMaterial({ color: '#dcc5a0', dashSize: 0.4, gapSize: 0.6, transparent: true, opacity: 0.5 }));
  border.computeLineDistances(); environment.add(border);

  const wet = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: '#655f43', roughness: 0.12, metalness: 0.16, transparent: true, opacity: 0.72, depthWrite: false }));
  wet.rotation.x = -Math.PI / 2; wet.scale.set(WET_PATCH.radiusX, WET_PATCH.radiusZ, 1); wet.position.set(WET_PATCH.x, 0.014, WET_PATCH.z); environment.add(wet);
  const wetEdge = new THREE.EllipseCurve(WET_PATCH.x, WET_PATCH.z, WET_PATCH.radiusX, WET_PATCH.radiusZ, 0, Math.PI * 2, false, 0).getPoints(64);
  const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(wetEdge.map(point => new THREE.Vector3(point.x, 0.018, point.y))), new THREE.LineBasicMaterial({ color: '#c1b692', transparent: true, opacity: 0.3 })); environment.add(edge);
  for (const obstacle of OBSTACLES) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(obstacle.halfX * 2, obstacle.height, obstacle.halfZ * 2), new THREE.MeshStandardMaterial({ color: obstacle.color, roughness: 1 }));
    block.position.set(obstacle.x, obstacle.height / 2, obstacle.z); block.castShadow = true; block.receiveShadow = true; environment.add(block);
    if (obstacle.id === 'timber') for (const x of [-0.8, 0.8]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.025, obstacle.height + 0.01, obstacle.halfZ * 2 + 0.01), new THREE.MeshStandardMaterial({ color: '#b6a077', roughness: 1 }));
      band.position.set(obstacle.x + x, obstacle.height / 2, obstacle.z); environment.add(band);
    }
  }
  const railMaterial = new THREE.MeshStandardMaterial({ color: '#9e8a5b', roughness: 1 });
  const bounds = YARD_BOUNDS;
  for (const x of [-bounds.halfWidth, bounds.halfWidth]) {
    for (const y of [0.18, 0.43]) environment.add(beam(new THREE.Vector3(x, y, bounds.minZ), new THREE.Vector3(x, y, bounds.maxZ), 0.026, railMaterial));
    for (let z = bounds.minZ; z <= bounds.maxZ; z += 3) environment.add(beam(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, 0.6, z), 0.04, railMaterial));
  }
  for (const z of [bounds.minZ, bounds.maxZ]) {
    for (const y of [0.18, 0.43]) environment.add(beam(new THREE.Vector3(-bounds.halfWidth, y, z), new THREE.Vector3(bounds.halfWidth, y, z), 0.026, railMaterial));
    for (let x = -bounds.halfWidth; x <= bounds.halfWidth; x += 3) environment.add(beam(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, 0.6, z), 0.04, railMaterial));
  }

  for (const [x, z, h] of [[-17, -4, 8], [-21, -19, 9], [-16, -32, 7.8], [20, -13, 8.6], [24, -34, 10], [13, -43, 8], [-9, -47, 9], [-23, 12, 8.5], [22, 14, 9]]) {
    const palm = createPalm(h, Math.sin(x) * 0.5); palm.position.set(x, 0, z); environment.add(palm);
  }
  for (const [index, [x, z, yaw]] of [[-19, -13, 1.15], [-18, -24, 1.3], [21, -24, -1.5], [13, -42, 0.2], [-1, -46, 0.1]].entries()) {
    const home = index === 0 ? createVillageFrontage().root : house(5 + Math.abs(Math.sin(x)), x < 0 ? '#c0ab83' : '#c9b68e');
    home.position.set(x, 0, z); home.rotation.y = yaw; environment.add(home);
  }
  const stone = new THREE.MeshStandardMaterial({ color: '#817c62', roughness: 1 });
  const grass = new THREE.MeshStandardMaterial({ color: '#848663', roughness: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 95; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (12.7 + (Math.sin(i * 4.3) + 1) * 3.4), z = -34 + i * 0.49;
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08 + (i % 4) * 0.025, 0), stone);
    rock.scale.y = 0.6; rock.position.set(x, 0.05, z); rock.castShadow = true; environment.add(rock);
    for (let j = 0; j < 3; j++) {
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.3 + j * 0.08), grass);
      blade.position.set(x + j * 0.09, 0.15, z + 0.3); blade.rotation.y = i + j; blade.rotation.z = (j - 1) * 0.25; environment.add(blade);
    }
  }
  const ambient = new THREE.HemisphereLight('#faf1d8', '#726850', 2.5); scene.add(ambient);
  const sunlight = new THREE.DirectionalLight('#fff0ca', 3.1); sunlight.position.set(-14, 22, 12);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048);
  sunlight.shadow.camera.left = -32; sunlight.shadow.camera.right = 32;
  sunlight.shadow.camera.top = 32; sunlight.shadow.camera.bottom = -32;
  sunlight.shadow.normalBias = 0.025; sunlight.shadow.bias = -0.0001;
  sunlight.shadow.camera.near = 1; sunlight.shadow.camera.far = 100;
  sunlight.target.position.set(0, 0, -10); scene.add(sunlight, sunlight.target);
  batchStaticMeshes(environment);
  return environment;
}
