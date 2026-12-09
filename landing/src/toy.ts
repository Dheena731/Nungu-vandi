import * as THREE from "three";

/**
 * Nungu Vandi kit, modelled procedurally at a higher fidelity than the
 * first pass. Geometry follows the design doc's part list (section 04):
 * a lathe-profiled palm-fruit shell per wheel, a tapered guide rod with a
 * hand wrap, a grip shell, binding wraps and a wooden axle.
 *
 * No photographic or licensed assets are used. Every mesh is generated here.
 */

export type PartId = "rod" | "axle" | "wheelL" | "wheelR" | "grip";

export interface Part {
  id: PartId;
  object: THREE.Object3D;
  assembled: THREE.Vector3;
  exploded: THREE.Vector3;
}

// ---------- Deterministic noise (keeps the model stable between reloads) ----------

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Smooth 1D value noise for organic outlines
function vnoise(x: number, seed: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i + seed * 17.0) * (1 - u) + hash(i + 1 + seed * 17.0) * u;
}

// ---------- Textures (canvas-generated, no external files) ----------

function canvasTexture(
  size: number,
  paint: (ctx: CanvasRenderingContext2D, s: number) => void
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  paint(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Fibrous outer husk: streaks running around the shell, with dark mottling. */
function huskTexture(): THREE.CanvasTexture {
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = "#5a4a30";
    ctx.fillRect(0, 0, s, s);
    // long fibres along U (around the shell)
    for (let i = 0; i < 900; i++) {
      const y = Math.random() * s;
      const x = Math.random() * s;
      const len = 40 + Math.random() * 120;
      const shade = Math.random() < 0.5 ? "rgba(40,30,18,0.35)" : "rgba(150,120,80,0.22)";
      ctx.strokeStyle = shade;
      ctx.lineWidth = 0.6 + Math.random() * 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len * 0.5, y + (Math.random() - 0.5) * 6, x + len, y + (Math.random() - 0.5) * 3);
      ctx.stroke();
    }
    // dark weathering blotches
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const r = 10 + Math.random() * 40;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(25,20,12,0.45)");
      g.addColorStop(1, "rgba(25,20,12,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
}

/** Pale cut face of the shell with faint concentric fibre rings. */
function cutTexture(): THREE.CanvasTexture {
  return canvasTexture(512, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s / 2);
    g.addColorStop(0, "#e6d6b0");
    g.addColorStop(0.7, "#cdb68a");
    g.addColorStop(1, "#9d8358");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "rgba(120,92,56,0.25)";
    for (let r = 20; r < s / 2; r += 9) {
      ctx.lineWidth = 1 + Math.random();
      ctx.beginPath();
      ctx.arc(s / 2 + (Math.random() - 0.5) * 3, s / 2 + (Math.random() - 0.5) * 3, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}

/** Wood grain along the length of a rod. */
function woodTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = "#8a5d3a";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 140; i++) {
      const y = Math.random() * s;
      ctx.strokeStyle = Math.random() < 0.6 ? "rgba(60,36,18,0.32)" : "rgba(200,150,100,0.18)";
      ctx.lineWidth = 0.6 + Math.random() * 1.8;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= s; x += 16) {
        ctx.lineTo(x, y + Math.sin(x * 0.04 + i) * 2.2);
      }
      ctx.stroke();
    }
  });
}

/** Cord binding wrap: diagonal windings. */
function bindingTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = "#3b2f20";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#8b7350";
    ctx.lineWidth = 7;
    for (let x = -s; x < s * 2; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + s, s);
      ctx.stroke();
    }
  });
}

// ---------- Materials ----------

function materials() {
  const husk = huskTexture();
  const cut = cutTexture();
  const wood = woodTexture();
  const binding = bindingTexture();
  return {
    husk: new THREE.MeshStandardMaterial({
      map: husk,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.0,
      bumpMap: husk,
      bumpScale: 0.6,
    }),
    cut: new THREE.MeshStandardMaterial({ map: cut, roughness: 0.55, metalness: 0.0, side: THREE.DoubleSide }),
    wood: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.62, metalness: 0.0 }),
    binding: new THREE.MeshStandardMaterial({ map: binding, roughness: 0.9, metalness: 0.0 }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x3e2a18, roughness: 0.7 }),
  };
}

let matCache: ReturnType<typeof materials> | null = null;
function mats() {
  if (!matCache) matCache = materials();
  return matCache;
}

// ---------- Palm-fruit shell (lathe with organic outline) ----------

/**
 * A palm-fruit shell is a hollow, roughly hemispherical half-shell with a
 * flattened profile and a rim. We lathe a profile with noise so no two
 * shells look identical, then add a pale cut face on the open side.
 */
function shellGeometry(radius: number, seed: number): THREE.BufferGeometry {
  const profile: THREE.Vector2[] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 at the pole, 1 at the rim
    const angle = t * (Math.PI / 2);
    // bulge: rounder near the middle, flatter at the rim
    const bulge = 1 + 0.06 * Math.sin(t * Math.PI);
    const r = radius * Math.sin(angle) * bulge;
    const y = radius * 0.46 * Math.cos(angle);
    profile.push(new THREE.Vector2(Math.max(r, 0.0001), y));
  }
  const geom = new THREE.LatheGeometry(profile, 72);
  // Organic irregularity around the rim
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ang = Math.atan2(v.z, v.x);
    const n = vnoise(ang * 1.6 + 8, seed) - 0.5;
    const scale = 1 + n * 0.07;
    v.x *= scale;
    v.z *= scale;
    v.y += (vnoise(ang * 3.1, seed + 3) - 0.5) * 0.025;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geom.computeVertexNormals();
  return geom;
}

function shellWithCut(radius: number, seed: number): THREE.Group {
  const m = mats();
  const g = new THREE.Group();
  const outer = new THREE.Mesh(shellGeometry(radius, seed), m.husk);
  outer.castShadow = true;
  outer.receiveShadow = true;
  g.add(outer);

  // Pale cut face: a flat disc set at the rim plane, slightly inset
  const cutGeom = new THREE.CircleGeometry(radius * 0.97, 72);
  const cut = new THREE.Mesh(cutGeom, m.cut);
  cut.rotation.x = -Math.PI / 2;
  cut.position.y = radius * 0.46 * 0.02;
  cut.castShadow = false;
  g.add(cut);
  return g;
}

// ---------- Wood parts ----------

/** Tapered guide rod with a slightly thicker grip end. */
function rodMesh(length: number): THREE.Mesh {
  const m = mats();
  // Profile: thin tip near the wheel, thicker hand end
  const geo = new THREE.CylinderGeometry(0.035, 0.058, length, 28, 1, false);
  const mesh = new THREE.Mesh(geo, m.wood);
  mesh.castShadow = true;
  return mesh;
}

/** Cord wrap band, placed around a part. */
function bindingBand(radius: number, height: number): THREE.Mesh {
  const m = mats();
  const geo = new THREE.CylinderGeometry(radius, radius, height, 40, 1, true);
  const mesh = new THREE.Mesh(geo, m.binding);
  return mesh;
}

// ---------- Assembly ----------

export function buildToy(): { root: THREE.Group; parts: Part[] } {
  const m = mats();
  const root = new THREE.Group();
  const parts: Part[] = [];

  const wheelRadius = 0.5;

  // Wheels: a shell mounted on an axle hub, rotating about the X axis.
  const makeWheel = (seed: number): THREE.Group => {
    const wheel = new THREE.Group();
    // shell, facing outward; the lathe's pole points along +Y, so tilt to face X
    const shell = shellWithCut(wheelRadius, seed);
    shell.rotation.z = Math.PI / 2;
    wheel.add(shell);
    // hub binding ring
    const hub = bindingBand(0.11, 0.1);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);
    return wheel;
  };
  const wheelL = makeWheel(1);
  const wheelR = makeWheel(2);

  // Axle: a wooden dowel across the hubs, long enough to span both wheels
  const axleLen = 1.7;
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, axleLen, 24), m.darkWood);
  axle.rotation.z = Math.PI / 2;
  axle.castShadow = true;

  // Guide rod: tapered, angled up toward the player
  const rodLen = 3.6;
  const rod = rodMesh(rodLen);
  rod.rotation.z = Math.PI / 2 - 0.42;
  const rodGroup = new THREE.Group();
  rodGroup.add(rod);
  // hand wrap near the player end
  const wrap = bindingBand(0.065, 0.42);
  wrap.position.y = rodLen / 2 - 0.45;
  rod.add(wrap);

  // Grip shell: a smaller shell with a dark cord cap, at the player end
  const grip = new THREE.Group();
  const gripShell = shellWithCut(0.2, 5);
  grip.add(gripShell);
  const gripCap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.42, 24), m.binding);
  gripCap.rotation.z = Math.PI / 2 - 0.42;
  grip.add(gripCap);

  // Assembled poses sit around the origin; exploded offsets pull each part outward.
  const rodAssembled = new THREE.Vector3(-0.9, 0.9, 0);
  const rodExploded = new THREE.Vector3(0.3, 2.6, 1.4);
  const axleAssembled = new THREE.Vector3(0, 0, 0);
  const axleExploded = new THREE.Vector3(0, -1.6, -1.2);
  const wheelLAssembled = new THREE.Vector3(-0.8, 0, 0);
  const wheelLExploded = new THREE.Vector3(-2.6, -0.2, 0.8);
  const wheelRAssembled = new THREE.Vector3(0.8, 0, 0);
  const wheelRExploded = new THREE.Vector3(2.6, -0.2, 0.8);
  const gripAssembled = new THREE.Vector3(-1.9, 1.7, 0);
  const gripExploded = new THREE.Vector3(-2.6, 3.2, 1.6);

  const add = (id: PartId, object: THREE.Object3D, a: THREE.Vector3, e: THREE.Vector3) => {
    object.position.copy(a);
    root.add(object);
    parts.push({ id, object, assembled: a.clone(), exploded: e.clone() });
  };

  add("rod", rodGroup, rodAssembled, rodExploded);
  add("axle", axle, axleAssembled, axleExploded);
  add("wheelL", wheelL, wheelLAssembled, wheelLExploded);
  add("wheelR", wheelR, wheelRAssembled, wheelRExploded);
  add("grip", grip, gripAssembled, gripExploded);

  // Wheel groups are exposed so the animation loop can roll them.
  root.userData.wheels = [wheelL, wheelR];
  return { root, parts };
}
