import RAPIER from '@dimforge/rapier3d-compat';
import { FIXED_DT, initialState } from './simulation.ts';
import type { Commands, VehicleState } from './simulation.ts';
import { buildStats, component, DEFAULT_BUILD, validateBuild } from '../vehicle/catalog.ts';
import type { Build, BuildStats } from '../vehicle/catalog.ts';
import type { PartId } from '../vehicle/parts.ts';
import { OBSTACLES, surfaceAt, YARD_BOUNDS } from './yard.ts';

let initialization: Promise<void> | null = null;
export async function initializePhysics(): Promise<void> { initialization ??= RAPIER.init(); await initialization; }
export async function createPhysics(build: Build = { ...DEFAULT_BUILD }): Promise<YardPhysics> {
  await initializePhysics();
  return new YardPhysics(build);
}
export interface SharedPhysics {
  world: RAPIER.World; ground: RAPIER.Collider; boundaries: Set<number>;
  surface: (x: number, z: number) => 'dry' | 'wet'; gripScale: number;
  battle?: boolean;
}
export interface DriveTuning { speed?: number; acceleration?: number; steering?: number; grip?: number }

/** Hybrid prototype: physical contact/gravity, force-driven traction, upright runner-assisted toy. */
export class YardPhysics {
  readonly world: RAPIER.World;
  private events: RAPIER.EventQueue;
  private body!: RAPIER.RigidBody;
  private wheels: RAPIER.Collider[] = [];
  private components = new Map<number, PartId>();
  private ground: RAPIER.Collider;
  private boundaries = new Set<number>();
  private shared?: SharedPhysics;
  private pending!: { before: { x: number; y: number; z: number }; velocity: { x: number; y: number; z: number }; fx: number; fz: number; grounded: boolean };
  stats!: BuildStats;
  state = initialState();

  constructor(build: Build, shared?: SharedPhysics) {
    this.shared = shared;
    this.world = shared?.world ?? new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = FIXED_DT;
    this.world.integrationParameters.numSolverIterations = 8;
    this.events = new RAPIER.EventQueue(true);
    this.ground = shared?.ground ?? this.world.createCollider(RAPIER.ColliderDesc.cuboid(150, 0.1, 150).setTranslation(0, -0.1, 0).setFriction(1));
    if (shared) this.boundaries = shared.boundaries;
    if (!shared) {
    const b = YARD_BOUNDS;
    for (const [x, z, halfX, halfZ] of [[-b.halfWidth - 0.08, -12, 0.08, 21], [b.halfWidth + 0.08, -12, 0.08, 21], [0, b.minZ - 0.08, 12.2, 0.08], [0, b.maxZ + 0.08, 12.2, 0.08]]) {
      const collider = this.world.createCollider(RAPIER.ColliderDesc.cuboid(halfX, 0.3, halfZ).setTranslation(x, 0.3, z).setRestitution(0.04));
      this.boundaries.add(collider.handle);
    }
    for (const obstacle of OBSTACLES) {
      this.world.createCollider(RAPIER.ColliderDesc.cuboid(obstacle.halfX, obstacle.height / 2, obstacle.halfZ).setTranslation(obstacle.x, obstacle.height / 2, obstacle.z).setRestitution(0.06).setFriction(0.4));
    }
    }
    this.setBuild(build);
  }

  setBuild(build: Build): void {
    if (!validateBuild(build)) throw new Error('Incompatible build.');
    if (this.body) this.world.removeRigidBody(this.body);
    this.stats = buildStats(build);
    const s = this.stats;
    this.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(0, s.wheelRadius + 0.008, 3).enabledRotations(false, true, false)
      .setAdditionalMass(component(build.rod).mass + component(build.frame).mass + 0.1)
      .setCcdEnabled(true).setCanSleep(false));
    this.wheels = [];
    this.components.clear();
    for (const z of s.wheelCount === 4 ? [0, 0.48] : [0]) {
      for (const side of [-1, 1]) {
        const wheel = this.world.createCollider(RAPIER.ColliderDesc.ball(s.wheelRadius)
          .setTranslation(side * s.halfTrack, 0, z).setMass(component(build.wheels).mass)
          .setFriction(0.012).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
          .setRestitution(0.03).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), this.body);
        this.wheels.push(wheel);
        this.components.set(wheel.handle, `${side < 0 ? 'left' : 'right'}-${z ? 'rear-' : ''}shell` as PartId);
      }
      const axle = this.world.createCollider(RAPIER.ColliderDesc.cuboid(s.halfTrack, 0.018, 0.018).setTranslation(0, 0, z)
        .setMass(component(build.axle).mass).setFriction(0.04).setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), this.body);
      this.components.set(axle.handle, z ? 'secondary-axle' : 'axle');
    }
    if (this.shared?.battle) {
      const add = (id: PartId, shape: RAPIER.ColliderDesc) => { const c = this.world.createCollider(shape.setMass(0), this.body); this.components.set(c.handle, id); };
      add('joint', RAPIER.ColliderDesc.ball(0.06).setTranslation(0, 0.025, 0));
      const angle = -Math.atan2(0.825, 1.24);
      add('guide-rod', RAPIER.ColliderDesc.cuboid(0.025, 0.025, 0.744).setTranslation(0, 0.4125, 0.62).setRotation({ x: Math.sin(angle / 2), y: 0, z: 0, w: Math.cos(angle / 2) }));
      if (s.wheelCount === 4) add('frame', RAPIER.ColliderDesc.cuboid(0.16, 0.035, 0.24).setTranslation(0, 0.035, 0.24));
      for (const handle of this.components.keys()) {
        const c = this.world.getCollider(handle); c.setCollisionGroups(0x00010001);
        c.setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS | RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS);
        c.setContactForceEventThreshold(0.1);
      }
    }
    this.reset();
  }

  reset(spawn: { x?: number; z?: number; heading?: number } = {}): VehicleState {
    const heading = spawn.heading ?? 0;
    this.body.setTranslation({ x: spawn.x ?? 0, y: this.stats.wheelRadius + 0.008, z: spawn.z ?? 3 }, true);
    this.body.setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) }, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.body.resetForces(true); this.body.resetTorques(true);
    if (!this.shared) for (let i = 0; i < 24; i++) this.world.step();
    const position = this.body.translation();
    this.state = { ...initialState(), x: position.x, y: position.y - this.stats.wheelRadius, z: position.z, heading, surface: this.surface(position.x, position.z) };
    return { ...this.state };
  }
  halt(): VehicleState {
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.state = { ...this.state, speed: 0, lateralSlip: 0, impact: 0 };
    return { ...this.state };
  }

  private surface(x: number, z: number) { return this.shared ? this.shared.surface(x, z) : surfaceAt(x, z); }
  partForCollider(handle: number): PartId | undefined { return this.components.get(handle); }
  velocity() { return this.body.linvel(); }
  disablePart(id: PartId): void { for (const [handle, part] of this.components) if (part === id) { const c = this.world.getCollider(handle); c.setEnabled(false); c.setMass(0); } }
  impulse(x: number, z: number): void { this.body.applyImpulse({ x, y: 0, z }, true); }
  prepare(command: Commands, tuning: DriveTuning = {}): void {
    const s = this.stats, before = this.body.translation(), velocity = this.body.linvel();
    const rotation = this.body.rotation();
    const heading = Math.atan2(2 * rotation.w * rotation.y, 1 - 2 * rotation.y * rotation.y);
    const fx = -Math.sin(heading), fz = -Math.cos(heading), rx = Math.cos(heading), rz = -Math.sin(heading);
    const forward = velocity.x * fx + velocity.z * fz, lateral = velocity.x * rx + velocity.z * rz;
    const surface = this.surface(before.x, before.z);
    let grounded = false;
    for (const wheel of this.wheels) if (wheel.isEnabled()) this.world.contactPair(wheel, this.ground, manifold => { if (manifold.numSolverContacts() > 0) grounded = true; });
    const wet = surface === 'wet';
    // Tiny isotropic friction models rolling resistance. Lateral traction is force-driven below.
    for (const wheel of this.wheels) wheel.setFriction(wet ? 0.003 : 0.012);
    if (grounded) {
      const driving = command.push || command.reverse;
      const acceleration = command.brake ? 7.5 : driving ? s.acceleration * (tuning.acceleration ?? 1) : 1.15;
      const desired = command.brake || !driving ? 0 : s.maxSpeed * (tuning.speed ?? 1) * (command.reverse ? -0.65 : 1);
      const delta = Math.max(-acceleration * FIXED_DT, Math.min(acceleration * FIXED_DT, desired - forward));
      const slide = command.drift && Math.abs(forward) > 1.4;
      const traction = s.grip * (tuning.grip ?? 1) * (this.shared?.gripScale ?? 1) * (wet ? 0.16 : 1) * (slide ? 0.3 : 1);
      const sidewaysDelta = -lateral * (1 - Math.exp(-traction * FIXED_DT));
      const mass = this.body.mass();
      this.body.applyImpulse({ x: (fx * delta + rx * sidewaysDelta) * mass, y: 0, z: (fz * delta + rz * sidewaysDelta) * mass }, true);
      const inputSpeed = Math.max(Math.abs(forward), this.shared?.battle ? 0.9 : command.push ? 0.3 : 0);
      const turn = -Math.max(-1, Math.min(1, command.steer)) * s.steering * (tuning.steering ?? 1) * Math.min(inputSpeed / 0.9, 1) / (1 + Math.abs(forward) * 0.14);
      this.body.setAngvel({ x: 0, y: turn, z: 0 }, true);
    }
    this.pending = { before, velocity, fx, fz, grounded };
  }
  finishStep(): VehicleState {
    const s = this.stats, { before, velocity, fx, fz, grounded } = this.pending;
    let impact = Math.max(0, this.state.impact - FIXED_DT * 4);
    this.events.drainCollisionEvents((a, b, began) => {
      if (!began || a === this.ground.handle || b === this.ground.handle) return;
      const ca = this.world.getCollider(a), cb = this.world.getCollider(b);
      if (ca?.parent()?.handle === this.body.handle || cb?.parent()?.handle === this.body.handle) impact = Math.max(impact, Math.hypot(velocity.x, velocity.z));
    });
    let boundaryContact = false;
    for (let i = 0; i < this.body.numColliders(); i++) this.world.contactPairsWith(this.body.collider(i), other => { if (this.boundaries.has(other.handle)) boundaryContact = true; });
    const after = this.body.translation(), v = this.body.linvel(), q = this.body.rotation();
    const nextHeading = Math.atan2(2 * q.w * q.y, 1 - 2 * q.y * q.y);
    const travel = Math.hypot(after.x - before.x, after.z - before.z);
    const roll = (after.x - before.x) * fx + (after.z - before.z) * fz;
    this.state = {
      x: after.x, y: after.y - s.wheelRadius, z: after.z, heading: nextHeading,
      speed: Math.hypot(v.x, v.z), distance: this.state.distance + travel,
      wheelAngle: this.state.wheelAngle - roll / s.wheelRadius,
      boundaryContact, grounded, surface: this.surface(after.x, after.z), lateralSlip: Math.abs(v.x * Math.cos(nextHeading) - v.z * Math.sin(nextHeading)), impact,
    };
    return { ...this.state };
  }
  step(command: Commands): VehicleState {
    this.prepare(command); this.world.step(this.events); return this.finishStep();
  }
  dispose(): void { this.events.free(); if (this.shared) this.world.removeRigidBody(this.body); else this.world.free(); }
}
