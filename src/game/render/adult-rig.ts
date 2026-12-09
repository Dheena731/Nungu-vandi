import * as THREE from 'three';

/** Original project-authored skeletal candidate, not a finished human asset. */
export const ADULT_BONE_NAMES = [
  'hips', 'spine', 'chest', 'neck', 'head',
  'leftUpperArm', 'leftForearm', 'leftHand', 'leftHandEnd',
  'rightUpperArm', 'rightForearm', 'rightHand', 'rightHandEnd',
  'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'leftToe',
  'rightUpperLeg', 'rightLowerLeg', 'rightFoot', 'rightToe',
] as const;
export type AdultBoneName = typeof ADULT_BONE_NAMES[number];
export type AdultBones = Record<AdultBoneName, THREE.Bone>;
type Point = readonly [number, number, number];
type BoneSpec = { name: AdultBoneName; parent: AdultBoneName | null; at: Point };
type Influence = { a: AdultBoneName; b?: AdultBoneName; blend?: number };
type TubeRing = { at: Point; x: number; z: number };
type VertexBucket = { position: number[]; normal: number[]; uv: number[]; index: number[]; weight: number[] };
export interface AdultRigOptions {
  proportions?: 'adult' | 'child';
  skinColor?: string;
  trouserColor?: string;
  footwearColor?: string;
}

const BIND: readonly BoneSpec[] = [
  { name: 'hips', parent: null, at: [0, 0.95, 0] },
  { name: 'spine', parent: 'hips', at: [0, 1.08, 0] },
  { name: 'chest', parent: 'spine', at: [0, 1.31, 0] },
  { name: 'neck', parent: 'chest', at: [0, 1.47, 0] },
  { name: 'head', parent: 'neck', at: [0, 1.60, 0] },
  { name: 'leftUpperArm', parent: 'chest', at: [-0.20, 1.40, 0] },
  { name: 'leftForearm', parent: 'leftUpperArm', at: [-0.245, 1.103, 0] },
  { name: 'leftHand', parent: 'leftForearm', at: [-0.27, 0.814, -0.005] },
  { name: 'leftHandEnd', parent: 'leftHand', at: [-0.27, 0.710, -0.015] },
  { name: 'rightUpperArm', parent: 'chest', at: [0.20, 1.40, 0] },
  { name: 'rightForearm', parent: 'rightUpperArm', at: [0.245, 1.103, 0] },
  { name: 'rightHand', parent: 'rightForearm', at: [0.27, 0.814, -0.005] },
  { name: 'rightHandEnd', parent: 'rightHand', at: [0.27, 0.710, -0.015] },
  { name: 'leftUpperLeg', parent: 'hips', at: [-0.095, 0.945, 0] },
  { name: 'leftLowerLeg', parent: 'leftUpperLeg', at: [-0.105, 0.515, 0] },
  { name: 'leftFoot', parent: 'leftLowerLeg', at: [-0.105, 0.085, -0.015] },
  { name: 'leftToe', parent: 'leftFoot', at: [-0.105, 0.035, -0.160] },
  { name: 'rightUpperLeg', parent: 'hips', at: [0.095, 0.945, 0] },
  { name: 'rightLowerLeg', parent: 'rightUpperLeg', at: [0.105, 0.515, 0] },
  { name: 'rightFoot', parent: 'rightLowerLeg', at: [0.105, 0.085, -0.015] },
  { name: 'rightToe', parent: 'rightFoot', at: [0.105, 0.035, -0.160] },
];

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const rigid = (a: AdultBoneName) => () => ({ a });

// A child is not a uniformly scaled adult: legs/torso shorten more than the
// head, with a narrower shoulder span and smaller footwear/hands.
const CHILD_Y: readonly (readonly [number, number])[] = [
  [0, 0], [.085, .055], [.515, .290], [.945, .525], [.95, .530],
  [1.08, .615], [1.31, .745], [1.40, .805], [1.47, .855], [1.488, .865], [1.60, .960], [1.719, 1.050],
];
function childShape(y: number) {
  let segment = 0;
  while (segment < CHILD_Y.length - 2 && y > CHILD_Y[segment + 1][0]) segment++;
  const [a, b] = [CHILD_Y[segment], CHILD_Y[segment + 1]], dy = (b[1] - a[1]) / (b[0] - a[0]);
  const t = clamp01((y - 1.40) / .10), smooth = t * t * (3 - 2 * t), slope = t > 0 && t < 1 ? 6 * t * (1 - t) / .10 : 0;
  return { y: a[1] + (y - a[0]) * dy, dy, x: .63 + .21 * smooth, z: .67 + .17 * smooth, dx: .21 * slope, dz: .17 * slope };
}
function childPoint(p: THREE.Vector3) { const shape = childShape(p.y); return p.set(p.x * shape.x, shape.y, p.z * shape.z); }

/** Rounded, tapered footwear; the flat sole is a separate dark surface. */
function shoeUpper(x: number): THREE.BufferGeometry {
  const rings = [
    [.068,.021,.050], [.058,.035,.078], [.025,.044,.092], [-.035,.050,.081],
    [-.105,.051,.051], [-.158,.041,.032], [-.180,.018,.018], [-.184,.004,.010],
  ];
  const position: number[] = [], uv: number[] = [], indices: number[] = [], segments = 18;
  rings.forEach(([z,width,height], ring) => {
    for (let i = 0; i <= segments; i++) {
      const theta = i / segments * Math.PI * 2, sine = Math.sin(theta);
      position.push(x + Math.cos(theta) * width, .018 + sine * (sine >= 0 ? height : .004), z);
      uv.push(i / segments, ring / (rings.length - 1));
      if (ring < rings.length - 1 && i < segments) { const a = ring * (segments + 1) + i, b = a + segments + 1; indices.push(a,b,a+1,a+1,b,b+1); }
    }
  });
  for (const end of [0, rings.length - 1]) {
    const center = position.length / 3; position.push(x, .018, rings[end][0]); uv.push(.5, end ? 1 : 0);
    for (let i = 0; i < segments; i++) { const a = end * (segments + 1) + i; indices.push(center, end ? a + 1 : a, end ? a : a + 1); }
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(position,3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}
function shoeSole(x: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-.030, -.068); shape.quadraticCurveTo(-.043,-.070,-.045,-.025);
  shape.lineTo(-.052,.105); shape.quadraticCurveTo(-.051,.178,-.015,.186);
  shape.quadraticCurveTo(.041,.194,.052,.125); shape.lineTo(.044,-.024);
  shape.quadraticCurveTo(.042,-.068,.030,-.068); shape.closePath();
  return new THREE.ExtrudeGeometry(shape,{depth:.016,bevelEnabled:false,curveSegments:7}).rotateX(-Math.PI/2).translate(x,0,0);
}

/** Closed elliptical rings in body space. Profile order is bottom to top. */
function tube(rings: readonly TubeRing[], segments = 14): THREE.BufferGeometry {
  const position: number[] = [], uv: number[] = [], indices: number[] = [];
  for (let ring = 0; ring < rings.length; ring++) {
    const p = rings[ring];
    for (let segment = 0; segment <= segments; segment++) {
      const theta = segment / segments * Math.PI * 2;
      position.push(p.at[0] + Math.cos(theta) * p.x, p.at[1], p.at[2] + Math.sin(theta) * p.z);
      uv.push(segment / segments, ring / (rings.length - 1));
      if (ring < rings.length - 1 && segment < segments) {
        const a = ring * (segments + 1) + segment, b = a + segments + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  for (const top of [false, true]) {
    const ring = top ? rings.length - 1 : 0, p = rings[ring], center = position.length / 3;
    position.push(...p.at); uv.push(0.5, top ? 1 : 0);
    for (let i = 0; i < segments; i++) {
      const a = ring * (segments + 1) + i;
      indices.push(center, top ? a + 1 : a, top ? a : a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

export interface AdultRig {
  root: THREE.Group;
  bones: AdultBones;
  skeleton: THREE.Skeleton;
  skin: THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial[]>;
  /** Immutable parent-local bind translations; bind rotations are identity. */
  restLocal: Readonly<Record<AdultBoneName, Point>>;
  /** Bone-local bind direction to the next named joint in each IK chain. */
  restDirections: Readonly<Partial<Record<AdultBoneName, Point>>>;
  resetPose: () => void;
  dispose: () => void;
}

/** Metre-scale adult in a relaxed bind pose, origin at the soles, facing -Z.
 * The stitched parametric surfaces are an editable integration candidate.
 * They are not finished topology, garment design, facial art or animation. */
export function createAdultRig(shirtColor = '#ddd0b6', options: AdultRigOptions = {}): AdultRig {
  const root = new THREE.Group(); root.name = 'adult-rig-candidate';
  root.userData.assetStatus = 'original-skeletal-candidate';
  const bones = {} as AdultBones, indices = {} as Record<AdultBoneName, number>;
  const bindPositions = {} as Record<AdultBoneName, THREE.Vector3>;
  const restLocal = {} as Record<AdultBoneName, Point>;
  for (const spec of BIND) {
    const bone = new THREE.Bone(); bone.name = spec.name;
    const at = new THREE.Vector3(...spec.at); if (options.proportions === 'child') childPoint(at); bindPositions[spec.name] = at;
    bone.position.copy(at);
    if (spec.parent) { bone.position.sub(bindPositions[spec.parent]); bones[spec.parent].add(bone); }
    restLocal[spec.name] = Object.freeze([bone.position.x, bone.position.y, bone.position.z]) as Point;
    indices[spec.name] = ADULT_BONE_NAMES.indexOf(spec.name); bones[spec.name] = bone;
  }
  const restDirections: Partial<Record<AdultBoneName, Point>> = {};
  for (const [from, to] of [
    ['leftUpperArm', 'leftForearm'], ['leftForearm', 'leftHand'],
    ['rightUpperArm', 'rightForearm'], ['rightForearm', 'rightHand'],
    ['leftUpperLeg', 'leftLowerLeg'], ['leftLowerLeg', 'leftFoot'],
    ['rightUpperLeg', 'rightLowerLeg'], ['rightLowerLeg', 'rightFoot'],
  ] as const) {
    const d = bindPositions[to].clone().sub(bindPositions[from]).normalize();
    restDirections[from] = Object.freeze([d.x, d.y, d.z]) as Point;
  }
  const materials = [
    new THREE.MeshStandardMaterial({ color: options.skinColor ?? '#855c3d', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.96 }),
    new THREE.MeshStandardMaterial({ color: options.trouserColor ?? '#414940', roughness: 0.97 }),
    new THREE.MeshStandardMaterial({ color: options.footwearColor ?? '#3b3025', roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: '#211e19', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#ded1b8', roughness: 0.72 }),
  ];
  const buckets: VertexBucket[] = materials.map(() => ({ position: [], normal: [], uv: [], index: [], weight: [] }));
  const append = (geometry: THREE.BufferGeometry, material: number, weights: (p: THREE.Vector3) => Influence) => {
    const source = geometry.index ? geometry.toNonIndexed() : geometry, bucket = buckets[material], p = new THREE.Vector3(), normal = new THREE.Vector3();
    const positions = source.getAttribute('position'), normals = source.getAttribute('normal'), uvs = source.getAttribute('uv');
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i); const influence = weights(p), blend = clamp01(influence.blend ?? 0);
      normal.fromBufferAttribute(normals, i);
      if (options.proportions === 'child') {
        const shape = childShape(p.y), nx = normal.x / shape.x, nz = normal.z / shape.z;
        normal.set(nx, (normal.y - nx * p.x * shape.dx - nz * p.z * shape.dz) / shape.dy, nz).normalize(); childPoint(p);
      }
      bucket.position.push(p.x, p.y, p.z); bucket.normal.push(normal.x, normal.y, normal.z);
      bucket.uv.push(uvs?.getX(i) ?? 0, uvs?.getY(i) ?? 0);
      bucket.index.push(indices[influence.a], indices[influence.b ?? influence.a], 0, 0);
      bucket.weight.push(1 - blend, blend, 0, 0);
    }
    source.dispose(); if (source !== geometry) geometry.dispose();
  };
  const torsoWeights = (p: THREE.Vector3): Influence => p.y < 1.08
    ? { a: 'hips', b: 'spine', blend: clamp01((p.y - 0.95) / 0.13) }
    : { a: 'spine', b: 'chest', blend: clamp01((p.y - 1.08) / 0.23) };
  append(tube([
    { at: [0, 0.99, 0], x: 0.145, z: 0.095 }, { at: [0, 1.04, 0], x: 0.148, z: 0.100 },
    { at: [0, 1.13, 0], x: 0.145, z: 0.097 }, { at: [0, 1.23, 0], x: 0.165, z: 0.106 },
    { at: [0, 1.33, 0], x: 0.188, z: 0.110 }, { at: [0, 1.39, 0], x: 0.198, z: 0.100 },
    { at: [0, 1.43, 0], x: 0.160, z: 0.084 },
  ], 18), 1, torsoWeights);
  append(tube([
    {at:[0,.991,0],x:.147,z:.097},{at:[0,1.001,0],x:.149,z:.101},{at:[0,1.012,0],x:.148,z:.100},
  ],18),1,torsoWeights);
  const pocketShape = new THREE.Shape(); pocketShape.moveTo(.045,1.31); pocketShape.lineTo(.111,1.31);
  pocketShape.lineTo(.111,1.244); pocketShape.quadraticCurveTo(.078,1.220,.045,1.244); pocketShape.closePath();
  const pocket = new THREE.ShapeGeometry(pocketShape,8).rotateY(Math.PI);
  for (let i=0;i<pocket.attributes.position.count;i++) {
    const x=pocket.attributes.position.getX(i); pocket.attributes.position.setZ(i,-.108*Math.sqrt(Math.max(.1,1-(x/.18)**2))-.0025);
  }
  pocket.computeVertexNormals(); append(pocket,1,torsoWeights);
  append(tube([
    { at: [0, 0.84, 0.006], x: 0.135, z: 0.083 }, { at: [0, 0.93, 0.003], x: 0.169, z: 0.100 },
    { at: [0, 1.015, 0], x: 0.143, z: 0.093 },
  ]), 2, rigid('hips'));
  append(new THREE.CylinderGeometry(0.039, 0.044, 0.105, 14).translate(0, 1.462, 0), 0, p => ({ a: 'chest', b: 'neck', blend: clamp01((p.y - 1.41) / 0.10) }));
  append(new THREE.TorusGeometry(0.043, 0.006, 5, 18).rotateX(Math.PI / 2).translate(0, 1.431, 0), 1, rigid('chest'));

  for (const side of [-1, 1] as const) {
    const prefix = side < 0 ? 'left' : 'right';
    const upperArm = `${prefix}UpperArm` as AdultBoneName, forearm = `${prefix}Forearm` as AdultBoneName;
    const hand = `${prefix}Hand` as AdultBoneName, thigh = `${prefix}UpperLeg` as AdultBoneName;
    const shin = `${prefix}LowerLeg` as AdultBoneName, foot = `${prefix}Foot` as AdultBoneName, toe = `${prefix}Toe` as AdultBoneName;
    const armWeights = (p: THREE.Vector3): Influence => ({ a: upperArm, b: forearm, blend: clamp01((1.18 - p.y) / 0.15) });
    append(tube([
      { at: [side * 0.227, 1.235, 0], x: 0.050, z: 0.048 },
      { at: [side * 0.218, 1.32, 0], x: 0.055, z: 0.053 },
      { at: [side * 0.192, 1.399, 0], x: 0.057, z: 0.056 },
    ]), 1, rigid(upperArm));
    append(tube([
      {at:[side*.227,1.236,0],x:.051,z:.049},{at:[side*.226,1.246,0],x:.053,z:.051},{at:[side*.225,1.256,0],x:.052,z:.050},
    ]),1,rigid(upperArm));
    append(tube([
      { at: [side * 0.270, 0.808, -0.005], x: 0.025, z: 0.023 },
      { at: [side * 0.265, 0.90, -0.003], x: 0.032, z: 0.030 },
      { at: [side * 0.254, 1.02, -0.001], x: 0.040, z: 0.037 },
      { at: [side * 0.245, 1.103, 0], x: 0.038, z: 0.035 },
      { at: [side * 0.235, 1.19, 0], x: 0.043, z: 0.041 },
      { at: [side * 0.224, 1.27, 0], x: 0.046, z: 0.045 },
    ]), 0, armWeights);
    append(new THREE.SphereGeometry(1,14,10).scale(.030,.037,.017).translate(side*.270,.783,-.008),0,rigid(hand));
    for (let digit = 0; digit < 4; digit++) {
      const length = [0.044, 0.052, 0.049, 0.039][digit];
      const x=side*.270+(digit-1.5)*.012;
      append(tube([
        {at:[x,.753-length,-.017],x:.0025,z:.003},{at:[x,.753-length*.79,-.019],x:.005,z:.0055},
        {at:[x,.753-length*.42,-.016],x:.006,z:.006},{at:[x,.756,-.009],x:.0065,z:.0065},
      ],8),0,rigid(hand));
    }
    append(tube([
      {at:[side*.230,.746,-.019],x:.0035,z:.004},{at:[side*.232,.761,-.017],x:.007,z:.007},
      {at:[side*.242,.785,-.006],x:.009,z:.008},
    ],9),0,rigid(hand));
    append(tube([
      { at: [side * 0.105, 0.105, -0.012], x: 0.038, z: 0.036 },
      { at: [side * 0.105, 0.24, -0.008], x: 0.047, z: 0.045 },
      { at: [side * 0.105, 0.39, -0.003], x: 0.050, z: 0.047 },
      { at: [side * 0.105, 0.515, 0], x: 0.052, z: 0.049 },
      { at: [side * 0.101, 0.64, 0], x: 0.063, z: 0.060 },
      { at: [side * 0.097, 0.80, 0.003], x: 0.077, z: 0.072 },
      { at: [side * 0.095, 0.945, 0], x: 0.077, z: 0.074 },
    ]), 2, p => ({ a: thigh, b: shin, blend: clamp01((0.615 - p.y) / 0.20) }));
    const shoeWeights=(p:THREE.Vector3):Influence=>({a:foot,b:toe,blend:clamp01((-p.z-.085)/.075)*.7});
    append(shoeUpper(side*.105),3,shoeWeights); append(shoeSole(side*.105),4,shoeWeights);
    append(new THREE.TorusGeometry(.031,.004,5,16).rotateX(Math.PI/2).scale(1,1,.88).translate(side*.105,.108,.008),3,rigid(foot));
    for (const [z,y] of [[-.012,.110],[-.036,.102],[-.060,.092]]) append(new THREE.CylinderGeometry(.0018,.0018,.060,5).rotateZ(Math.PI/2).translate(side*.105,y,z),1,rigid(foot));
  }
  append(new THREE.SphereGeometry(1, 20, 14).scale(0.086, 0.112, 0.092).translate(0, 1.600, 0), 0, rigid('head'));
  append(new THREE.SphereGeometry(1, 20, 9, 0, Math.PI * 2, 0, Math.PI * 0.53).scale(0.089, 0.117, 0.095).translate(0, 1.602, 0.003), 4, rigid('head'));
  for (const side of [-1, 1]) {
    append(new THREE.SphereGeometry(1, 8, 6).scale(0.012, 0.020, 0.016).translate(side * 0.085, 1.595, 0.002), 0, rigid('head'));
    append(new THREE.SphereGeometry(1, 10, 7).scale(0.011, 0.005, 0.004).translate(side * 0.029, 1.613, -0.089), 5, rigid('head'));
    append(new THREE.SphereGeometry(0.0035, 8, 6).translate(side * 0.029, 1.613, -0.093), 4, rigid('head'));
    append(new THREE.BoxGeometry(0.023, 0.0035, 0.004).translate(side * 0.029, 1.632, -0.089), 4, rigid('head'));
  }
  append(new THREE.ConeGeometry(0.009, 0.026, 7).rotateX(-Math.PI / 2).translate(0, 1.586, -0.100), 0, rigid('head'));
  append(new THREE.BoxGeometry(0.030, 0.003, 0.003).translate(0, 1.559, -0.086), 4, rigid('head'));

  const geometry = new THREE.BufferGeometry(), attributes = { position: [] as number[], normal: [] as number[], uv: [] as number[], index: [] as number[], weight: [] as number[] };
  let start = 0;
  buckets.forEach((bucket, material) => {
    const count = bucket.position.length / 3;
    if (count) geometry.addGroup(start, count, material); start += count;
    for (const key of ['position', 'normal', 'uv', 'index', 'weight'] as const) attributes[key].push(...bucket[key]);
  });
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(attributes.position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(attributes.normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(attributes.uv, 2));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(attributes.index, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(attributes.weight, 4));
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  const skin = new THREE.SkinnedMesh(geometry, materials); skin.name = 'adult-weighted-skin-candidate';
  skin.castShadow = skin.receiveShadow = true;
  // The rig adapter must update posed bounds before enabling frustum culling.
  skin.frustumCulled = false;
  skin.add(bones.hips); root.add(skin); root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(ADULT_BONE_NAMES.map(name => bones[name]));
  skin.bind(skeleton); skin.normalizeSkinWeights(); skeleton.update();
  let disposed = false;
  return {
    root, bones, skeleton, skin, restLocal: Object.freeze(restLocal), restDirections: Object.freeze(restDirections),
    resetPose() {
      for (const name of ADULT_BONE_NAMES) {
        bones[name].position.fromArray(restLocal[name]); bones[name].quaternion.identity(); bones[name].scale.set(1, 1, 1);
      }
      root.updateMatrixWorld(true); skeleton.update();
    },
    dispose() {
      if (disposed) return; disposed = true;
      geometry.dispose(); materials.forEach(material => material.dispose()); skeleton.dispose();
      root.removeFromParent(); root.clear();
    },
  };
}
