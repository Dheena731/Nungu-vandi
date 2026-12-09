import RAPIER from '@dimforge/rapier3d-compat';
import { initializePhysics, YardPhysics } from '../core/physics.ts';
import { FIXED_DT, NEUTRAL } from '../core/simulation.ts';
import type { Commands, VehicleState } from '../core/simulation.ts';
import { DEFAULT_BUILD } from '../vehicle/catalog.ts';
import type { Build } from '../vehicle/catalog.ts';
import { raceAI } from './ai.ts';
import { RaceProgress, raceReward } from './progress.ts';
import { projectTrack, raceSurface, sampleTrack } from './tracks.ts';
import type { Track } from './tracks.ts';

export interface Racer {
  id: string; name: string; build: Build; physics: YardPhysics; progress: RaceProgress;
  previous: VehicleState; lane: number; stuckTime: number; offRoadTime: number;
}
export async function createRace(track: Track, build: Build, id: string): Promise<RaceSession> {
  await initializePhysics(); return new RaceSession(track, build, id);
}
export class RaceSession {
  readonly track: Track;
  readonly id: string;
  readonly world: RAPIER.World;
  readonly racers: Racer[] = [];
  countdown = 3;
  elapsed = 0;
  state: 'countdown' | 'racing' | 'finished' = 'countdown';
  playerPlace = 0;
  reward = 0;
  constructor(track: Track, build: Build, id: string) {
    this.track = track; this.id = id;
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); this.world.timestep = FIXED_DT;
    const ground = this.world.createCollider(RAPIER.ColliderDesc.cuboid(150, 0.1, 150).setTranslation(0, -0.1, 0).setFriction(1));
    const boundaries = new Set<number>();
    for (let i = 0; i < track.points.length; i++) {
      const a = track.points[i], b = track.points[(i + 1) % track.points.length];
      const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      for (const side of [-1, 1]) {
        const offset = side * (track.width / 2 + 1.2);
        const collider = this.world.createCollider(RAPIER.ColliderDesc.cuboid(0.055, 0.3, length / 2 + 0.035)
          .setTranslation((a.x + b.x) / 2 - dz / length * offset, 0.3, (a.z + b.z) / 2 + dx / length * offset)
          .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }).setFriction(0.04));
        boundaries.add(collider.handle);
      }
    }
    const shared = { world: this.world, ground, boundaries, surface: (x: number, z: number) => raceSurface(track, { x, z }, this.elapsed), gripScale: track.gripScale };
    const builds = [build, { ...DEFAULT_BUILD, rod: 'rod-bamboo' }, { ...DEFAULT_BUILD, wheels: 'shell-wrapped' }, { ...DEFAULT_BUILD, frame: 'frame-four', axle: 'axle-wide' }];
    for (let i = 0; i < 4; i++) {
      const physics = new YardPhysics(builds[i], shared), lane = i % 2 ? 1 : -1;
      const spawn = sampleTrack(track, -4 - Math.floor(i / 2) * 2.4, lane);
      const initial = physics.reset(spawn);
      this.racers.push({ id: i === 0 ? 'player' : `ai-${i}`, name: ['You', 'Arun', 'Malar', 'Kavin'][i], build: { ...builds[i] }, physics, progress: new RaceProgress(track, spawn), previous: initial, lane: lane * 0.7, stuckTime: 0, offRoadTime: 0 });
    }
  }
  tick(playerCommand: Commands, autoplayPlayer = false, waitForAll = false): void {
    if (this.state === 'finished') return;
    if (this.state === 'countdown') {
      this.countdown = Math.max(0, this.countdown - FIXED_DT);
      if (this.countdown <= 1e-8) this.state = 'racing';
    } else this.elapsed += FIXED_DT;
    const states = this.racers.map(r => r.physics.state);
    for (let index = 0; index < this.racers.length; index++) {
      const r = this.racers[index]; r.previous = { ...r.physics.state };
      let command: Commands = { ...NEUTRAL, brake: true };
      if (this.state === 'racing' && r.progress.finishTime === null && r.progress.recoverySeconds <= 0) command = index === 0 && !autoplayPlayer ? playerCommand : raceAI(this.track, r.physics.state, r.physics.stats, r.lane, states.filter((_, i) => i !== index));
      r.physics.prepare(command);
    }
    this.world.step();
    for (const r of this.racers) {
      const current = r.physics.finishStep();
      if (this.state !== 'racing' || r.progress.finishTime !== null) continue;
      r.progress.recoverySeconds = Math.max(0, r.progress.recoverySeconds - FIXED_DT);
      r.progress.update(current, this.elapsed);
      r.offRoadTime = projectTrack(this.track, current).distance > this.track.width / 2 + 0.7 ? r.offRoadTime + FIXED_DT : 0;
      r.stuckTime = current.speed < 0.25 && r.progress.recoverySeconds === 0 ? r.stuckTime + FIXED_DT : 0;
      // AI uses the same checkpoint-safe recovery and three-second delay as the player.
      if (r.offRoadTime > 1.25 || (r.id !== 'player' && r.stuckTime > 5)) this.recover(r.id);
    }
    if (this.racers[0].progress.finishTime !== null && (!waitForAll || this.racers.every(r => r.progress.finishTime !== null))) {
      this.playerPlace = this.order().findIndex(r => r.id === 'player') + 1;
      this.reward = raceReward(this.playerPlace); this.state = 'finished';
      this.racers.forEach(r => r.physics.halt());
    }
  }
  recover(id = 'player'): void {
    if (this.state !== 'racing') return;
    const r = this.racers.find(r => r.id === id)!;
    const spawn = r.progress.recover(); r.physics.reset(spawn); r.previous = { ...r.physics.state };
    r.stuckTime = 0; r.offRoadTime = 0;
  }
  order(): Racer[] { return [...this.racers].sort((a, b) => b.progress.score(b.physics.state) - a.progress.score(a.physics.state)); }
  dispose(): void { this.racers.forEach(r => r.physics.dispose()); this.world.free(); }
}
