import * as THREE from 'three';

/** Original visual candidate. Decorative only: this module creates no colliders. */
export const FRONTAGE_LIMITS = Object.freeze({ halfWidth: 3.2, back: -2.2, front: 3.4, maxHeight: 3.8 });
export interface VillageFrontage { root: THREE.Group; dispose: () => void }

/** SI metres; front is local +Z. Each call owns its resources independently. */
export function createVillageFrontage(): VillageFrontage {
  const root = new THREE.Group(); root.name = 'village-frontage-v1';
  root.userData.assetId = 'village-frontage-v1'; root.userData.collision = 'none';
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), instances: THREE.InstancedMesh[] = [];
  const own = <T extends THREE.BufferGeometry>(geometry: T): T => { geometries.add(geometry); return geometry; };
  const material = (color: string, roughness = 1, metalness = 0) => {
    const result = new THREE.MeshStandardMaterial({ color, roughness, metalness }); materials.add(result); return result;
  };
  const plaster = material('#e5ddca'), wornPlaster = material('#cfc3ad'), inside = material('#353b30');
  const wood = material('#70583f', .93), wornWood = material('#97754e', .94), shutter = material('#59634f', .95);
  const stone = material('#a29178'), potClay = material('#a16b4e', .94), fibre = material('#ab9871');
  const pail = material('#78796c', .75, .12);
  const tiles = [material('#92513e', .96), material('#a36048', .97), material('#af7153', .96)];
  function mesh(name: string, geometry: THREE.BufferGeometry, surface: THREE.Material, parent: THREE.Object3D = root) {
    const object = new THREE.Mesh(geometry, surface); object.name = name; object.castShadow = object.receiveShadow = true; parent.add(object); return object;
  }
  function box(name: string, width: number, height: number, depth: number, x: number, y: number, z: number, surface: THREE.Material, parent: THREE.Object3D = root) {
    const object = mesh(name, own(new THREE.BoxGeometry(width, height, depth)), surface, parent); object.position.set(x, y, z); return object;
  }
  function beam(name: string, start: THREE.Vector3, end: THREE.Vector3, radius: number, surface: THREE.Material) {
    const direction = end.clone().sub(start);
    const object = mesh(name, own(new THREE.CylinderGeometry(radius * .94, radius, direction.length(), 8)), surface);
    object.position.copy(start).add(end).multiplyScalar(.5); object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); return object;
  }

  // Shallow walls around a genuine doorway rather than a painted door on a solid box.
  box('raised-plinth', 5.6, .18, 3.8, 0, .09, -.02, stone);
  box('interior-floor', 5.2, .06, 3.4, 0, .2, -.02, stone);
  box('left-wall', .16, 2.47, 3.64, -2.62, 1.415, -.02, plaster);
  box('right-wall', .16, 2.47, 3.64, 2.62, 1.415, -.02, plaster);
  box('rear-wall', 5.4, 2.47, .16, 0, 1.415, -1.76, wornPlaster);
  box('facade-left', 2.6, 2.47, .17, -1.4, 1.415, 1.72, plaster);
  box('facade-right', 1.9, 2.47, .17, 1.75, 1.415, 1.72, plaster);
  box('door-lintel-wall', .9, .52, .17, .35, 2.39, 1.72, plaster);
  box('wall-base-left', 2.6, .18, .012, -1.4, .29, 1.812, wornPlaster);
  box('wall-base-right', 1.9, .18, .012, 1.75, .29, 1.812, wornPlaster);
  box('doorway-shadow', .86, 1.92, .025, .35, 1.15, 1.45, inside);
  for (const x of [-.13, .83]) box('doorframe-post', .07, 1.99, .12, x, 1.175, 1.83, wood);
  box('doorframe-lintel', 1.04, .09, .12, .35, 2.19, 1.83, wornWood);
  for (const side of [-1, 1]) {
    const leaf = new THREE.Group(); leaf.name = side < 0 ? 'door-left-leaf' : 'door-right-leaf';
    leaf.position.set(side < 0 ? -.085 : .785, .18, 1.805); leaf.rotation.y = side < 0 ? -.3 : .06; root.add(leaf);
    const centre = side < 0 ? .215 : -.215;
    box('door-leaf', .43, 1.91, .035, centre, .955, 0, wood, leaf);
    for (const y of [.34, 1.46]) box('door-cross-batten', .4, .055, .022, centre, y, .028, wornWood, leaf);
    for (const offset of [-.105, .105]) box('door-board-seam', .008, 1.87, .004, centre + offset, .955, .021, inside, leaf);
  }

  for (const x of [-1.73, 1.92]) {
    box('window-shadow', .79, .91, .025, x, 1.47, 1.815, inside);
    for (const dx of [-.405, .405]) box('window-frame-side', .045, .99, .095, x + dx, 1.47, 1.835, wornWood);
    for (const y of [1.0, 1.94]) box('window-frame-horizontal', .84, .055, .095, x, y, 1.835, wood);
    for (const side of [-1, 1]) {
      box('timber-shutter', .355, .83, .045, x + side * .192, 1.47, 1.85, shutter);
      for (let slat = 0; slat < 5; slat++) box('shutter-slat', .325, .045, .018, x + side * .192, 1.15 + slat * .15, 1.885, wornWood);
    }
    box('window-sill', .94, .075, .18, x, .99, 1.87, stone);
  }

  // One shaded veranda and an intentionally small, unobstructed threshold.
  box('veranda-platform', 5.9, .16, 1.28, 0, .08, 2.35, stone);
  box('threshold-step', 1.7, .065, .42, .35, .0325, 3.18, wornPlaster);
  box('threshold-top', .96, .055, .35, .35, .1875, 1.91, wornWood);
  for (const x of [-2.35, 2.35]) {
    beam('veranda-post', new THREE.Vector3(x, .16, 2.86), new THREE.Vector3(x, 2.43, 2.86), .055, wood);
    box('post-foot', .16, .13, .16, x, .225, 2.86, stone);
  }
  box('veranda-front-beam', 4.86, .1, .1, 0, 2.43, 2.86, wood);

  const ridge = new THREE.Vector3(0, 3.59, -.2);
  const slopes = [new THREE.Vector3(0, 2.65, -2.06), new THREE.Vector3(0, 2.39, 3.04)];
  // Side gables close the space above the walls; the longer front slope shades the veranda.
  const sideOutline = [[-1.84, 2.62], [-1.84, 2.76], [-.2, 3.55], [1.8, 2.85], [1.8, 2.62]];
  for (const side of [-1, 1]) {
    const vertices = sideOutline.flatMap(([z, y]) => [side * 2.68, y, z]);
    const geometry = own(new THREE.BufferGeometry()); geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(side < 0 ? [0, 2, 1, 0, 3, 2, 0, 4, 3] : [0, 1, 2, 0, 2, 3, 0, 3, 4]); geometry.computeVertexNormals();
    mesh('plastered-gable', geometry, plaster);
  }
  const tilePositions: number[] = [], tileIndices: number[] = [];
  for (let row = 0; row < 2; row++) for (let arc = 0; arc <= 6; arc++) {
    const angle = -Math.PI / 2 + arc / 6 * Math.PI;
    tilePositions.push(Math.sin(angle) * .105, Math.cos(angle) * .024, (row ? .5 : -.5) * .33);
    if (!row && arc < 6) { const a = arc, b = arc + 7; tileIndices.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const tileGeometry = own(new THREE.BufferGeometry()); tileGeometry.setAttribute('position', new THREE.Float32BufferAttribute(tilePositions, 3)); tileGeometry.setIndex(tileIndices); tileGeometry.computeVertexNormals();
  const transforms: THREE.Matrix4[][] = [[], [], []], transform = new THREE.Object3D();
  slopes.forEach((edge, slope) => {
    const direction = edge.clone().sub(ridge), length = direction.length();
    // Keep tile face normals upward on both slopes (the geometry is symmetric in Z).
    const rotation = Math.atan2(-direction.y, Math.abs(direction.z)) * (direction.z < 0 ? -1 : 1);
    const normal = new THREE.Vector3(0, Math.abs(direction.z) / length, -Math.sign(direction.z) * direction.y / length);
    const underRoof = mesh('roof-underlay', own(new THREE.BoxGeometry(6.2, .045, length)), tiles[0]);
    underRoof.position.copy(ridge).add(edge).multiplyScalar(.5); underRoof.rotation.x = rotation;
    const rows = slope ? 12 : 8;
    for (let row = 0; row < rows; row++) for (let column = 0; column < 28; column++) {
      const t = (row + .5) / rows;
      transform.position.copy(ridge).lerp(edge, t).addScaledVector(normal, .039);
      transform.position.x = (column - 13.5) * .22;
      transform.rotation.set(rotation, 0, 0); transform.scale.setScalar(1); transform.updateMatrix();
      transforms[(column * 7 + row * 11 + slope) % 3].push(transform.matrix.clone());
    }
  });
  transforms.forEach((matrices, index) => {
    const roof = new THREE.InstancedMesh(tileGeometry, tiles[index], matrices.length); roof.name = 'layered-clay-tiles'; roof.castShadow = roof.receiveShadow = true;
    matrices.forEach((matrix, i) => roof.setMatrixAt(i, matrix)); roof.instanceMatrix.needsUpdate = true; root.add(roof); instances.push(roof);
  });
  const ridgeGeometry = own(new THREE.CylinderGeometry(.075, .075, .375, 10));
  for (let i = 0; i < 16; i++) {
    const cap = mesh('ridge-tile', ridgeGeometry, tiles[i % 3]); cap.rotation.z = Math.PI / 2; cap.position.set((i - 7.5) * .39, 3.615, -.2);
  }

  const potPoints = [[0, 0], [.1, 0], [.145, .035], [.17, .17], [.145, .285], [.085, .345], [.074, .36], [.055, .36], [.065, .325], [.12, .27], [.14, .17], [.09, .04], [0, .04]].map(([x, y]) => new THREE.Vector2(x, y));
  const pot = mesh('plain-clay-pot', own(new THREE.LatheGeometry(potPoints, 20)), potClay); pot.position.set(-2.36, .16, 2.43);
  const bucket = mesh('plain-utility-pail', own(new THREE.CylinderGeometry(.112, .09, .22, 16, 1, true)), pail); bucket.position.set(1.86, .275, 2.48);
  const bucketBase = mesh('pail-base', own(new THREE.CircleGeometry(.09, 16)), pail); bucketBase.rotation.x = -Math.PI / 2; bucketBase.position.set(1.86, .17, 2.48);
  const rim = mesh('pail-rim', own(new THREE.TorusGeometry(.111, .009, 5, 20)), pail); rim.rotation.x = Math.PI / 2; rim.position.set(1.86, .386, 2.48);
  const handleCurve = new THREE.EllipseCurve(1.86, .386, .12, .14, 0, Math.PI, false, 0).getPoints(16);
  const handle = new THREE.CatmullRomCurve3(handleCurve.map(p => new THREE.Vector3(p.x, p.y, 2.48)));
  mesh('pail-handle', own(new THREE.TubeGeometry(handle, 16, .006, 5, false)), pail);
  const broomBottom = new THREE.Vector3(-1.98, .17, 2.63), broomTop = new THREE.Vector3(-1.81, 1.16, 2.4);
  beam('plain-broom-handle', broomBottom.clone().lerp(broomTop, .18), broomTop, .009, wornWood);
  for (let i = 0; i < 11; i++) beam('broom-fibres', new THREE.Vector3(-2.07 + i * .018, .17, 2.64 + Math.sin(i) * .025), broomBottom.clone().lerp(broomTop, .3), .005, fibre);

  let disposed = false;
  return {
    root,
    dispose() {
      if (disposed) return;
      disposed = true; root.removeFromParent();
      instances.forEach(instance => instance.dispose()); geometries.forEach(geometry => geometry.dispose()); materials.forEach(surface => surface.dispose());
    },
  };
}
