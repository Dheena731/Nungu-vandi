import RAPIER from '@dimforge/rapier3d-compat';
import { initializePhysics, YardPhysics } from '../core/physics.ts';
import { FIXED_DT, NEUTRAL } from '../core/simulation.ts';
import type { VehicleState } from '../core/simulation.ts';
import type { Build } from '../vehicle/catalog.ts';
import type { PartId } from '../vehicle/parts.ts';
import { DEFAULT_BUILD, validateBuild } from '../vehicle/catalog.ts';
import { battleAI } from './ai.ts';
import type { BattleCommands, Tactics } from './ai.ts';
import { BATTLE_SECONDS, battleReward, componentHealth, damagePart, drawObjective, durability, functional, resolveBattle, ringOutTime } from './rules.ts';
import type { BattleOutcome, Components, Objective } from './rules.ts';

export interface Fighter {
  name: string; build: Readonly<Build>; physics: YardPhysics; previous: VehicleState; parts: Components;
  outside: number; cooldown: number; burst: number; chargeHeld: boolean; guarding: boolean; tactics: Tactics;
}
export interface Detachment { fighter: number; part: PartId; time: number }
export interface DebrisSpec {
  part: PartId;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; w: number };
  velocity: { x: number; y: number; z: number };
  angularVelocity: { x: number; y: number; z: number };
}
export async function createBattle(build: Build, id: string, objective?: Objective): Promise<BattleSession> {
  await initializePhysics(); return new BattleSession(build, id, objective);
}
export class BattleSession {
  readonly id: string;
  readonly objective: Objective;
  readonly world: RAPIER.World;
  readonly fighters: Fighter[] = [];
  readonly detached: Detachment[] = [];
  private debrisBodies = new Set<RAPIER.RigidBody>();
  private events = new RAPIER.EventQueue(true);
  private contactCooldown = 0;
  state: 'reveal' | 'countdown' | 'fighting' | 'finished' = 'reveal';
  reveal = 3; countdown = 3; elapsed = 0;
  winner: 0 | 1 | null = null; reason = ''; outcome: BattleOutcome = 'draw'; reward = 0;
  impactCount = 0; lastImpact = '';
  constructor(build: Build, id: string, trialObjective?: Objective) {
    if (!validateBuild(build)) throw new Error('Incompatible battle build.');
    this.id = id;
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); this.world.timestep = FIXED_DT;
    const ground = this.world.createCollider(RAPIER.ColliderDesc.cuboid(100, 0.1, 100).setTranslation(0, -0.1, 0).setFriction(1));
    const shared = { world: this.world, ground, boundaries: new Set<number>(), surface: () => 'dry' as const, gripScale: 1, battle: true };
    // Both immutable loadouts are fixed before the shared objective is drawn.
    const builds = [Object.freeze({ ...build }), Object.freeze({ ...DEFAULT_BUILD, wheels: 'shell-wrapped', axle: 'axle-wide', frame: 'frame-four' })];
    for (let i = 0; i < 2; i++) {
      const physics = new YardPhysics(builds[i], shared), previous = physics.reset({ x: i ? 2.8 : -2.8, z: i ? -0.1 : 0.1, heading: i ? Math.PI / 2 : -Math.PI / 2 });
      this.fighters.push({ name: i ? 'Kavin' : 'You', build: builds[i], physics, previous, parts: componentHealth(builds[i]), outside: 0, cooldown: 0, burst: 0, chargeHeld: false, guarding: false, tactics: { retreat: 0, stuck: 0 } });
    }
    this.objective = trialObjective ?? drawObjective();
  }
  tick(player: BattleCommands = NEUTRAL, autoplay = false): void {
    if (this.state === 'finished') return;
    if (this.state === 'reveal') { this.reveal = Math.max(0, this.reveal - FIXED_DT); if (this.reveal <= 1e-8) this.state = 'countdown'; }
    else if (this.state === 'countdown') { this.countdown = Math.max(0, this.countdown - FIXED_DT); if (this.countdown <= 1e-8) this.state = 'fighting'; }
    else this.elapsed += FIXED_DT;
    this.contactCooldown = Math.max(0, this.contactCooldown - FIXED_DT);
    const velocities = this.fighters.map(f => f.physics.velocity());
    for (let i = 0; i < 2; i++) {
      const f = this.fighters[i]; f.previous = { ...f.physics.state };
      f.cooldown = Math.max(0, f.cooldown - FIXED_DT); f.burst = Math.max(0, f.burst - FIXED_DT); f.tactics.retreat = Math.max(0, f.tactics.retreat - FIXED_DT);
      const command: BattleCommands = this.state !== 'fighting' ? { ...NEUTRAL, brake: true } : i === 0 && !autoplay ? player : battleAI(f.physics.state, this.fighters[1 - i].physics.state, f.tactics, i);
      f.guarding = !!command.guard && this.state === 'fighting';
      if (command.charge && !f.chargeHeld && f.cooldown === 0 && !f.guarding && this.state === 'fighting') {
        f.burst = 0.5; f.cooldown = 2.8;
        f.physics.impulse(-Math.sin(f.physics.state.heading) * f.physics.stats.mass * 1.6, -Math.cos(f.physics.state.heading) * f.physics.stats.mass * 1.6);
      }
      f.chargeHeld = !!command.charge;
      const condition = durability(f.parts), running = functional(f.parts);
      f.physics.prepare(command, { speed: running ? (0.55 + 0.45 * condition) * (f.guarding ? 0.55 : f.burst > 0 ? 1.3 : 1) : 0,
        acceleration: running ? (0.35 + 0.65 * condition) * (f.burst > 0 ? 1.8 : 1) : 0,
        steering: running ? 0.5 + 0.5 * condition : 0, grip: (0.45 + 0.55 * condition) * (f.guarding ? 1.6 : 1) });
    }
    this.world.step(this.events);
    this.fighters.forEach(f => f.physics.finishStep());
    let strongest: { impulse: number; a: PartId; b: PartId } | null = null;
    this.events.drainContactForceEvents(event => {
      const a = this.fighters[0].physics.partForCollider(event.collider1()) ?? this.fighters[0].physics.partForCollider(event.collider2());
      const b = this.fighters[1].physics.partForCollider(event.collider1()) ?? this.fighters[1].physics.partForCollider(event.collider2());
      if (!a || !b) return; // Ground, debris and runners cannot damage a toy.
      const impulse = event.totalForceMagnitude() * FIXED_DT;
      if (!strongest || impulse > strongest.impulse) strongest = { impulse, a, b };
    });
    // Events are per collider, but one collision is one impact, not several multiplied hits.
    const hit = strongest as { impulse: number; a: PartId; b: PartId } | null;
    if (this.state === 'fighting' && hit && this.contactCooldown === 0) {
      const relativeSpeed = Math.hypot(velocities[0].x - velocities[1].x, velocities[0].z - velocities[1].z);
      if (relativeSpeed > 0.8 && hit.impulse > 0.2) {
        this.contactCooldown = 0.45; this.impactCount++;
        this.fighters.forEach(f => f.tactics.retreat = 1.2);
        this.lastImpact = this.objective === 'break-it' ? `Toy contact: ${hit.a.replaceAll('-', ' ')} / ${hit.b.replaceAll('-', ' ')}` : 'Toy contact. Keep pushing toward the chalk line.';
        if (this.objective === 'break-it') for (let i = 0; i < 2; i++) {
          const f = this.fighters[i], amount = Math.min(58, Math.max(0, hit.impulse - 0.15) * 16) * (f.guarding ? 0.55 : 1);
          const part = i ? hit.b : hit.a;
          const detached = damagePart(f.parts, part, amount);
          // Shock travels through the axle lashing even on a wheel-to-wheel collision.
          if (part.endsWith('shell')) detached.push(...damagePart(f.parts, part.includes('rear') ? 'secondary-axle' : 'axle', amount * 0.2));
          for (const part of new Set(detached)) { f.physics.disablePart(part); this.detached.push({ fighter: i, part, time: this.elapsed }); }
        }
      }
    }
    if (this.state !== 'fighting') return;
    for (const f of this.fighters) f.outside = ringOutTime(f.outside, f.physics.state.x, f.physics.state.z, FIXED_DT);
    const snapshots = this.fighters.map(f => ({ parts: f.parts, outside: f.outside, x: f.physics.state.x, z: f.physics.state.z }));
    const result = resolveBattle(this.objective, snapshots[0], snapshots[1], this.elapsed >= BATTLE_SECONDS);
    if (result) {
      this.winner = result.winner; this.reason = result.reason; this.outcome = this.winner === null ? 'draw' : this.winner === 0 ? 'win' : 'loss';
      this.reward = battleReward(this.outcome); this.state = 'finished'; this.fighters.forEach(f => f.physics.halt());
    }
  }
  /** Physics construction stays in the lazily loaded session, not the scene renderer. */
  spawnDebris(spec: DebrisSpec): RAPIER.RigidBody {
    const { part, position, rotation } = spec;
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(position.x, position.y, position.z).setRotation(rotation).setCcdEnabled(true));
    const shape = part.endsWith('shell') || part === 'grip' ? RAPIER.ColliderDesc.ball(part === 'grip' ? 0.05 : 0.145)
      : part === 'guide-rod' ? RAPIER.ColliderDesc.cuboid(0.025, 0.42, 0.62).setTranslation(0, 0.42, 0.62)
      : RAPIER.ColliderDesc.cuboid(0.25, 0.025, 0.03);
    this.world.createCollider(shape.setMass(0.1).setFriction(0.7).setRestitution(0.1).setCollisionGroups(0x00020002), body);
    body.setLinvel(spec.velocity, true); body.setAngvel(spec.angularVelocity, true);
    this.debrisBodies.add(body); return body;
  }
  removeDebris(body: RAPIER.RigidBody): boolean {
    if (!this.debrisBodies.delete(body)) return false;
    this.world.removeRigidBody(body); return true;
  }
  dispose(): void {
    this.fighters.forEach(f => f.physics.dispose()); this.debrisBodies.clear(); this.events.free(); this.world.free();
  }
}
